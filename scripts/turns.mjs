// Turns at running the tests (0109). Builds work in parallel, but no more than max_parallel_tests test runs, full or
// --files (0239), go at once in a repo, from any of its worktrees, so a heavy suite can't run the machine out of memory.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { SpeckError, sh, findRepoRoot, loadConfig, worktreeList } from './core.mjs';
import { testRun, showRecordedRun, filesRun } from './results.mjs';
import { fullCommand } from './full-suite.mjs';
import { relatedTests, relatedReport } from './related.mjs';
import { nextRunFiles } from './tap.mjs';
import { checkFiles } from './checks.mjs';
import { homeSettingsDir, machineParallelTests } from './home-settings.mjs';
import { WORKERS, WORKERS_ENV, WORKERS_DIR_ENV, NESTED_WORKERS, usesWorkers, workersDir, workerBudget, workerRequest, takeWorkers } from './test-workers.mjs';

export { checkFiles }; // 0657: in its own module, so the test runner reads it without naming this one

const POLL_MS = 500;
const sleep = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const pidAlive = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };

export function maxParallelTests(cfg) {
  const max = cfg.max_parallel_tests ?? 1;
  if (!Number.isInteger(max) || max < 1)
    throw new SpeckError(`max_parallel_tests in speck/config.yml must be a whole number of 1 or more (got ${JSON.stringify(max)}). Fix it with \`speck config set max_parallel_tests 1\`, then run this again.`);
  return max;
}

// A folder `name` in the main checkout's speck/.cache/ (which git ignores), so every worktree shares it.
export function sharedCacheDir(repo, name) {
  let main = repo;
  try { main = worktreeList(repo)[0]?.path || repo; } catch { /* not a git checkout: this one */ }
  const root = path.join(main, 'speck', '.cache');
  const dir = path.join(root, name);
  fs.mkdirSync(dir, { recursive: true });
  const ignore = path.join(root, '.gitignore');
  if (!fs.existsSync(ignore)) fs.writeFileSync(ignore, '# Working files for reviews in progress. Review history is in each ticket.\n*\n');
  return dir;
}

// The queue's folder.
const turnsDir = repo => sharedCacheDir(repo, 'tests');

const read = f => { try { return fs.readFileSync(f, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } };
const parse = text => { try { const v = JSON.parse(text); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
const alive = pid => Number.isInteger(pid) && pid > 0 && pidAlive(pid);
// A run's files beside its claim: the pid of the shell running its tests, the folder that shell makes just before
// starting them, and the file saying how they ended.
const runFiles = (dir, run) => (typeof run === 'string' && /^[0-9a-f-]+$/.test(run)
  ? { pid: path.join(dir, `run.${run}.pid`), started: path.join(dir, `run.${run}.started`), ended: path.join(dir, `run.${run}.ended`) } : null);

// The shell that runs the tests: it records its pid, makes the started folder, then becomes node ($4) running stall.mjs
// ($5), which runs the test command ($3), ends it if it stalls for $6 ms, and writes how it ended to file $7, copying its
// output to file $8 if that isn't blank (0152). If the started folder is already there, a waiter has taken the turn
// over from this run, so it stops without running anything.
export const TEST_SHELL = 'printf %s "$$" > "$1" && mkdir "$2" 2>/dev/null && exec "$4" "$5" "$3" "$6" "$7" "$8"';
const STALL_SCRIPT = fileURLToPath(new URL('./stall.mjs', import.meta.url));

// How long a test run may write nothing before it's ended as stalled (0152), in ms. SPECK_STALL_MS sets it directly,
// for speck's own tests, which can't wait minutes.
export function testStallMs(cfg) {
  const minutes = cfg.test_stall_minutes ?? 5;
  if (!Number.isSafeInteger(minutes) || minutes < 1)
    throw new SpeckError(`test_stall_minutes in speck/config.yml must be a whole number of 1 or more (got ${JSON.stringify(minutes)}). Fix it with \`speck config set test_stall_minutes 5\`, then run this again.`);
  const ms = Number(process.env.SPECK_STALL_MS);
  return Number.isSafeInteger(ms) && ms > 0 ? ms : minutes * 60 * 1000;
}

// Whether a claim on a turn is held: while the speck process that made it is alive, or the shell running its tests
// is, so tests left running by a speck process that was killed still hold it. A claim that can't be read as one is
// free. When the speck process has gone and its tests haven't started, this makes the started folder itself, so they
// never can: either that or the shell's mkdir comes first, never both.
function held(dir, text) {
  const { pid, run, runs } = parse(text);
  if (alive(pid)) return true;
  const files = runFiles(typeof runs === 'string' && runs ? runs : dir, run); // 0678: a turn on this machine names its repo's folder
  if (!files) return false;
  try { fs.mkdirSync(files.started); return false; } catch (e) { if (e.code === 'ENOENT') return false; if (e.code !== 'EEXIST') throw e; } // 0678: ENOENT, its repo's gone
  return alive(Number(read(files.pid)));
}

// Removes a claim. Our own run's files go with it, once its shell has ended. Another run's started folder stays, as
// its shell might still be about to make it: run files no claim names are cleared once they're a day old.
const forget = (file, text, own = false) => {
  fs.rmSync(file, { force: true });
  const files = own && runFiles(path.dirname(file), parse(text).run);
  if (files) { fs.rmSync(files.pid, { force: true }); fs.rmSync(files.started, { recursive: true, force: true }); fs.rmSync(files.ended, { force: true }); }
};
const DAY_MS = 24 * 60 * 60 * 1000;

// The claims on turn `n`, oldest first. Each is a file slot-<n>.g<k>.lock, numbered so that two runs taking over the
// same turn at once can't both link the same claim.
function claims(dir, n) {
  const re = new RegExp(`^slot-${n}\\.g(\\d+)\\.lock$`);
  return fs.readdirSync(dir).flatMap(f => { const m = f.match(re); return m ? [{ k: Number(m[1]), file: path.join(dir, f) }] : []; })
    .sort((a, b) => a.k - b.k);
}

// Links our claim file `mine` as claim number k on turn n, which is atomic, so nobody sees half a file. The claim is
// kept only if no other claim on the turn is held, however it's numbered, so a run that claimed from a listing already
// out of date backs off. Two runs that claim at once may both back off, but never both keep their claims. Returns the
// claim's file, or null.
export function claimTurn(dir, n, k, mine) {
  const file = path.join(dir, `slot-${n}.g${k}.lock`);
  try { fs.linkSync(mine, file); } catch (e) { if (e.code === 'EEXIST') return null; throw e; }
  const others = claims(dir, n).filter(c => c.file !== file).map(c => ({ ...c, text: read(c.file) })).filter(c => c.text !== null);
  if (others.some(c => held(dir, c.text))) { fs.rmSync(file, { force: true }); return null; }
  // The others are of no use now: clear them.
  for (const c of others) if (read(c.file) === c.text) forget(c.file, c.text);
  return file;
}

// Claims turn `n` if it's free, as the next number after its latest claim.
function takeTurn(dir, n, mine) {
  const top = claims(dir, n).at(-1);
  if (top) { const text = read(top.file); if (text !== null && held(dir, text)) return null; }
  return claimTurn(dir, n, top ? top.k + 1 : 0, mine);
}

// The runs holding turns, for the message saying what a run waits for.
function holders(dir, max) {
  const out = [];
  for (let n = 0; n < max; n++) {
    const top = claims(dir, n).at(-1);
    const text = top && read(top.file);
    if (text && held(dir, text)) { const { pid, cwd } = parse(text); out.push(`process ${pid}${typeof cwd === 'string' ? ` in ${cwd}` : ''}`); }
  }
  return out;
}

// 0744: how long `speck test` waits for a turn before it gives up its place in the queue, so it ends before a builder's
// 10-minute shell limit stops it, and the command to run again. Only `speck test` sets it: ship and the full suite wait.
export const GAVE_UP_EXIT = 19;
const GIVE_UP_MINUTES = 8;
let giveUp = null;
// SPECK_TURN_WAIT_MS sets the wait directly, for speck's own tests, which can't wait minutes.
export function turnWaitMs() {
  const ms = Number(process.env.SPECK_TURN_WAIT_MS);
  return Number.isSafeInteger(ms) && ms > 0 ? ms : GIVE_UP_MINUTES * 60 * 1000;
}
const gaveUp = () => {
  const { ms } = giveUp, minutes = ms / 60000, seconds = Math.ceil(ms / 1000);
  return `Gave up this run's place in the queue after waiting ${Number.isInteger(minutes) ? `${minutes} minute${minutes === 1 ? '' : 's'}` : `${seconds} second${seconds === 1 ? '' : 's'}`} for a turn to run the tests, so a shell's time limit doesn't stop it partway. No tests were run. Run the same command again, \`${giveUp.command}\`, to wait for the next free turn.`;
};

// The turn this process holds now, if any, as its folder, its run's files and its share of the machine's test workers
// (null for none): a run started while it holds one runs in it (0239). 0678: and the folder of the turn it holds on
// this machine, if any.
let holding = null, machineHolding = '';

// A run's own turns in its repo when it runs with a share of the machine's test workers: there's always one free, as
// the workers are what limit those runs, not max_parallel_tests.
const WORKER_TURNS = Array.from({ length: 256 }, (_, i) => `w${i}`);

// 0678: the turns on this machine are kept in the home folder, beside machine_parallel_tests. While a process holds one,
// its tests run with MACHINE_TURN naming that folder, so a test run they start runs in their turn.
const MACHINE_TURN = 'SPECK_MACHINE_TURN';
const machineTurnsDir = () => { const d = homeSettingsDir(); return d ? path.join(d, 'test-turns') : ''; };

// Clears what speck processes that were killed left in the queue's folder `dir`: claim files made while waiting, and old
// files of killed runs. Then writes this run's claim file, to be linked as its turn, and returns it.
function claimFile(dir, run, text) {
  fs.mkdirSync(dir, { recursive: true });
  const named = new Set(fs.readdirSync(dir).filter(f => f.endsWith('.lock')).map(f => parse(read(path.join(dir, f))).run));
  for (const f of fs.readdirSync(dir)) {
    const m = f.match(/^turn\.(\d+)\..*\.tmp$/), r = f.match(/^run\.([0-9a-f-]+)\.(pid|started|ended)$/);
    const old = () => { try { return Date.now() - fs.statSync(path.join(dir, f)).mtimeMs > DAY_MS; } catch { return false; } };
    if ((m && !alive(Number(m[1]))) || (r && !named.has(r[1]) && old())) fs.rmSync(path.join(dir, f), { recursive: true, force: true });
  }
  const mine = path.join(dir, `turn.${process.pid}.${run}.tmp`);
  fs.writeFileSync(mine, text);
  return mine;
}

// One of the turns `slots` in `dir` if one is free now, as its claim's file, or null.
function freeTurn(dir, slots, mine) {
  for (const n of slots) { const lock = takeTurn(dir, n, mine); if (lock) return lock; }
  return null;
}

// Runs fn() once this process has a turn in `repo`, waiting for one if max_parallel_tests runs are already going, and
// frees the turn afterwards, returning what fn returns. fn gets the run's files (see runFiles), for one run at a time.
// In a turn this process already holds, fn runs straight away, in that turn, with the same files (0239). 0630: with
// `lane` ('full'), it takes that one turn of its own instead, beside max_parallel_tests's, so no other run waits for it.
// 0678: with machine_parallel_tests set, it takes a turn on this machine too, shared by every project of yours, lane or
// not, unless it already holds one or runs in a test run that does. It takes the two together, never holding one while
// it waits for the other, so a run waiting for the machine can't keep its repo's turn from a test run started in a turn
// on the machine.
// With `workers` ({ files, priority }, for a test command with {workers} in it), the run takes a share of the machine's
// test workers instead (test-workers.mjs), waiting for it as it would for a turn: then neither max_parallel_tests nor
// machine_parallel_tests holds it back, and fn gets how many workers it has as well. A `lane` run still takes its lane's
// one turn. A run started in a turn, or by the tests of a run that has a share, takes none of its own.
export function inTurn(repo, cfg, fn, { lane = '', workers = null } = {}) {
  const max = maxParallelTests(cfg);
  const dir = turnsDir(repo);
  if (holding?.dir === dir) return fn(holding.files, holding.workers);
  const run = crypto.randomUUID();
  const wdir = workers ? workersDir() : '';
  const share = !workers ? null
    : holding || (wdir && process.env[WORKERS_DIR_ENV] === wdir) ? { workers: NESTED_WORKERS, dir: '', release: () => {} }
    : takeWorkers(workerRequest(workerBudget(), { ...workers, lane }), { pid: process.pid, cwd: repo, run, runs: dir }, {
      held: text => held(dir, text),
      giveUp: giveUp && { at: Date.now() + giveUp.ms, error: () => new SpeckError(gaveUp(), GAVE_UP_EXIT), key: `${repo}\n${giveUp.command}` },
    });
  try { return inTurns(repo, dir, run, max, fn, lane, share); } finally { share?.release(); }
}

function inTurns(repo, dir, run, max, fn, lane, share) {
  const mdir = machineTurnsDir(), inMachineTurn = share || !mdir || machineHolding === mdir || process.env[MACHINE_TURN] === mdir;
  const mmax = inMachineTurn ? null : machineParallelTests();
  if (mmax) {
    try { fs.mkdirSync(mdir, { recursive: true }); }
    catch (e) { throw new SpeckError(`Can't make ${mdir}, where the turns machine_parallel_tests shares are kept (${e.message}). Make it writable, or remove the limit with \`speck config set machine_parallel_tests ""\`, then run this again.`); }
  }
  const text = JSON.stringify({ pid: process.pid, cwd: repo, run }), mtext = JSON.stringify({ pid: process.pid, cwd: repo, run, runs: dir });
  const slots = lane ? [lane] : share ? WORKER_TURNS : [...Array(max).keys()], mslots = [...Array(mmax ?? 0).keys()];
  const mine = claimFile(dir, run, text), mmine = mmax ? claimFile(mdir, run, mtext) : '';
  let lock = null, mlock = null, saidRepo = false, saidMachine = false;
  const giveUpAt = giveUp ? Date.now() + giveUp.ms : Infinity;
  try {
    for (;;) {
      lock = freeTurn(dir, slots, mine);
      if (lock && !mmax) break;
      if (lock) {
        mlock = freeTurn(mdir, mslots, mmine);
        if (mlock) break;
        if (read(lock) === text) forget(lock, text); // not while it waits for the machine
        lock = null;
        if (!saidMachine) {
          const going = holders(mdir, mmax);
          console.log(`Waiting for a turn on this machine to run the tests: machine_parallel_tests is ${mmax}, and ${going.length === 1 ? 'a run is' : `${going.length || mmax} runs are`} already going across your projects${going.length ? ` (${going.join('; ')})` : ''}. This run starts when one ends.`);
          saidMachine = true;
        }
      } else if (!saidRepo && lane) { console.log(`Waiting for the ${lane} suite's own turn to run the tests: another run in it is already going. This run starts when it ends.`); saidRepo = true; }
      else if (!saidRepo) {
        const going = holders(dir, max);
        console.log(`Waiting for a turn to run the tests: max_parallel_tests is ${max}, and ${going.length === 1 ? 'a run is' : `${going.length || max} runs are`} already going${going.length ? ` (${going.join('; ')})` : ''}. This run starts when one ends.`);
        saidRepo = true;
      }
      if (Date.now() >= giveUpAt) throw new SpeckError(gaveUp(), GAVE_UP_EXIT); // 0744: holds no turn here
      sleep(POLL_MS * (0.5 + Math.random())); // spread out, so runs that backed off together don't clash again
    }
  } catch (e) { if (lock && read(lock) === text) forget(lock, text); throw e; }
  finally { fs.rmSync(mine, { force: true }); if (mmine) fs.rmSync(mmine, { force: true }); }
  const saved = process.env[MACHINE_TURN], outer = holding, env = { [WORKERS_ENV]: process.env[WORKERS_ENV], [WORKERS_DIR_ENV]: process.env[WORKERS_DIR_ENV] };
  if (mlock) { machineHolding = mdir; process.env[MACHINE_TURN] = mdir; }
  if (share) { process.env[WORKERS_ENV] = String(share.workers); if (share.dir) process.env[WORKERS_DIR_ENV] = share.dir; }
  holding = { dir, files: runFiles(dir, run), workers: share ? share.workers : null };
  try { return fn(holding.files, holding.workers); } finally {
    holding = outer;
    for (const [k, v] of Object.entries(env)) if (v === undefined) delete process.env[k]; else process.env[k] = v;
    if (mlock) {
      machineHolding = '';
      if (saved === undefined) delete process.env[MACHINE_TURN]; else process.env[MACHINE_TURN] = saved;
      if (read(mlock) === mtext) forget(mlock, mtext);
    }
    if (read(lock) === text) forget(lock, text, true);
  }
}

// Runs the test command `cmd` in `repo` once this process has a turn (see inTurn), and frees the turn afterwards. A turn left by a run that was killed is freed when someone next needs
// it. onStart runs once the turn is ours. A run that writes nothing for test_stall_minutes is ended (0152). With
// `output` (a file path), the output, stdout and stderr together, is copied to it. Returns { status, signal, ended },
// where ended is how the run ended: the exit code as text, `signal <name>`, `stalled`, or '' if it never said. Once the
// turn is ours, `reuse` gives a recorded result to use instead, if there is one now: then the tests don't run, the turn
// is freed straight away and this returns { reused }, with that result (0237).
// A `cmd` with {workers} in it runs with a share of the machine's test workers (see inTurn), {workers} standing for how
// many it got: `files` is how many test files a --files run names, `priority` 'ship' for a ship's run. Started in a turn
// that has no share, it gets what a run inside another gets.
export function runTestsInTurn(repo, cfg, cmd, onStart = () => {}, output = '', reuse = () => null, { files: count = null, priority = '' } = {}) {
  const stallMs = testStallMs(cfg);
  return inTurn(repo, cfg, (files, share) => {
    const reused = reuse();
    if (reused) return { reused };
    onStart();
    const workers = share ?? NESTED_WORKERS, shared = usesWorkers(cmd);
    if (shared) console.log(`${WORKERS_NOTE}${workers} of this machine's ${workerBudget()}.`);
    try {
      const r = sh('sh', ['-c', TEST_SHELL, 'sh', files.pid, files.started, shared ? cmd.replaceAll(WORKERS, String(workers)) : cmd, process.execPath, STALL_SCRIPT, String(stallMs), files.ended, output], { cwd: repo, stdio: 'inherit' });
      const ended = (read(files.ended) || '').split('\n')[0].trim();
      return { status: ended === 'stalled' && r.status === 0 ? 1 : r.status, signal: r.signal, ended };
    } finally { for (const f of [files.pid, files.started, files.ended]) fs.rmSync(f, { recursive: true, force: true }); }
  }, { workers: testWorkers(cmd, { files: count, priority }) });
}

// What a run of `cmd` asks inTurn for: a share of the machine's test workers when the command has {workers} in it.
export const testWorkers = (cmd, { files = null, priority = '' } = {}) => (usesWorkers(cmd) ? { files, priority } : null);
// The start of the line a run with a share says how many workers it has with.
export const WORKERS_NOTE = 'Test workers for this run: ';

// A word the shell reads back as exactly `s`.
export const shellWord = s => `'${s.replaceAll("'", `'\\''`)}'`;

// The start of the line a failing `speck test --related` run ends with, giving the command to run next (0676).
export const NEXT_RUN = 'Once the failure is fixed, run only the files that failed and your own: ';
const printNext = files => console.log(`${NEXT_RUN}speck test --files ${files.map(f => f.startsWith('-') ? `./${f}` : f).map(f => /^[\w./@%+=:,-]+$/.test(f) ? f : shellWord(f)).join(' ')}`);

// `speck test`: runs commands.test in this checkout when it has a turn, and exits with its exit code. A result recorded
// for the same code is reused instead, unless --fresh. `speck test --files <file>…` runs commands.test_files with just
// those files (0113), from the repo root, taking a turn as a full run does (0239). 0677: it and --related reuse a pass
// recorded for the same code as it stands, test command and files (see filesRun), unless --fresh comes first. `speck test
// --recorded` runs no tests: it prints the result recorded for the same code, if any, and exits with its exit code (0238),
// the full suite's when there's one (0632).
// `speck test --related [<file>…]` runs, as --files does, the test files the branch's change affects (0437), with any
// files it's given, after printing each one it chose and why. With none chosen and none given, it runs nothing. When it
// fails with an exit code, it ends with a line giving the `speck test --files` command to run next (0676), unless its
// output doesn't say which file each failing test is in. A run that stalled or was stopped gets no line.
export function cmdTest(args) {
  // 0744: only while this command runs, as another command may run later in the same process (0231).
  giveUp = { ms: turnWaitMs(), command: ['speck', 'test', ...args].map(a => /^[\w./@%+=:,-]+$/.test(a) ? a : shellWord(a)).join(' ') };
  try { return testCommand(args); } finally { giveUp = null; }
}

function testCommand(args) {
  // 0677: --fresh comes first, or just after --files or --related.
  const listed = a => a === '--files' || a === '--related';
  const at = args[0] === '--fresh' && listed(args[1]) ? 0 : listed(args[0]) && args[1] === '--fresh' ? 1 : -1;
  const freshFiles = at >= 0;
  if (freshFiles) args = args.filter((_, i) => i !== at);
  const related = args[0] === '--related';
  let files = args[0] === '--files' || related ? args.slice(1) : null;
  const fresh = args.length === 1 && args[0] === '--fresh';
  const recordedOnly = args.length === 1 && args[0] === '--recorded';
  if (files && !files.length && !related) throw new SpeckError('Usage: speck test --files <file>… (name at least one test file)');
  if (args.length && !fresh && !recordedOnly && !files) throw new SpeckError('Usage: speck test [--fresh], speck test --recorded, or speck test --files <file>… (or --related [<file>…]), with --fresh first to run them even when a passing result is recorded');
  const option = related && files.find(f => f.startsWith('--'));
  if (option) throw new SpeckError(`Usage: speck test --related [<file>…] (got ${option}, which isn't a test file: name the files on their own). No tests were run.`);
  const repo = findRepoRoot();
  const cfg = loadConfig(repo);
  const given = files ? files.map(f => path.resolve(f)) : [];
  if (related) {
    const chosen = relatedTests(repo, cfg.base_branch);
    console.log(relatedReport(chosen, cfg.base_branch));
    if (!chosen.length && !files.length) return;
    files = [...new Set([...given, ...chosen.map(c => path.join(repo, c.test))])];
  }
  const only = files && String(cfg.commands?.test_files || '').trim();
  const checks = files ? checkFiles(repo, cfg) : [];
  if (only) {
    if (!only.includes('{files}')) throw new SpeckError(`commands.test_files in speck/config.yml has no {files} to stand for the test files (got ${JSON.stringify(only)}). Fix it with \`speck config set commands.test_files "node --test {files}"\`, then run this again.`);
    // Relative to the repo root, where the command runs. One starting with - gets ./ so it isn't read as an option.
    const rels = files.map(f => path.relative(repo, path.resolve(f)) || '.');
    const words = [...new Set([...rels, ...checks])].map(rel => shellWord(rel.startsWith('-') ? `./${rel}` : rel));
    const output = path.join(sharedCacheDir(repo, 'results'), `run.${crypto.randomUUID()}.out`);
    let r, next = null;
    try {
      r = filesRun(repo, cfg, only.replaceAll('{files}', () => words.join(' ')), output, freshFiles, words.length);
      if (r.reused) return;
      if (related && /^\d+$/.test(r.ended) && r.ended !== '0') { let text = ''; try { text = fs.readFileSync(output, 'utf8'); } catch { /* it wrote nothing */ } next = nextRunFiles(text, given, repo, process.cwd()); }
    } finally { fs.rmSync(output, { force: true }); }
    if (next) printNext(next);
    const signal = r.signal || r.ended.match(/^signal (\w+)$/)?.[1];
    if (r.status !== 0) throw new SpeckError(signal ? `The tests were stopped by ${signal}.` : '', r.status ?? 1);
    return;
  }
  if (files) console.log('commands.test_files is blank in speck/config.yml, so this runs the whole suite (commands.test) instead.');
  const cmd = (cfg.commands?.test || '').trim();
  if (!cmd) throw new SpeckError('No test command is set. Set commands.test in speck/config.yml (for example `speck config set commands.test "npm test"`), then run this again.');
  if (recordedOnly) {
    const kept = showRecordedRun(repo, cmd, fullCommand(cfg));
    if (!kept) { console.log('No test result is recorded for this code and test command, so no tests are listed as failing. Nothing was run.'); return; }
    if (kept.status !== 0) throw new SpeckError('', kept.status);
    return;
  }
  const r = testRun(repo, cfg, cmd, { reuse: fresh || freshFiles ? 'none' : 'any', hint: ' Run `speck test --fresh` to run the suite anyway.' });
  // --related with commands.test_files blank runs the whole suite, and ends with the same line when it fails (0676).
  const next = related && r.status !== 0 && !r.signal && !r.stalled ? nextRunFiles(r.output || '', given, repo, process.cwd()) : null;
  if (next) printNext(next);
  if (r.status !== 0) throw new SpeckError(r.signal ? `The tests were stopped by ${r.signal}.` : '', r.status ?? 1);
}
