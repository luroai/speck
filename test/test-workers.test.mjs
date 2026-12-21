// The machine's test workers: a test command with {workers} in it gets a share of one budget every project on this
// machine draws on, so runs going at once never start more test processes than the machine has cores for.
import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { workerRequest, grantFor, fits, takeWorkers, workerBudget, workersDir, usesWorkers, BACKGROUND_PATIENCE_MS, WORKERS_DIR_ENV } from '../scripts/test-workers.mjs';
import { inTurn, runTestsInTurn, testWorkers, WORKERS_NOTE } from '../scripts/turns.mjs';
import { workersGiven, atOnce } from './support/suite.mjs';

// When this file itself runs in a run that has a share, as speck's own suite does, it starts without that run's marks.
delete process.env.SPECK_TEST_WORKERS; delete process.env[WORKERS_DIR_ENV];

const tmp = name => fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `speck-workers-${name}-`)));
// Budget 15, as a 16-core machine has: 3 kept back for small runs, 12 for the big ones.
const B = 15;
let n = 0;
const entry = (want, extra = {}) => ({ id: `e${String(++n).padStart(4, '0')}`, ...want, seq: n, granted: 0, ...extra });
const small = (files, extra) => entry(workerRequest(B, { files }), extra);
const big = (extra, priority = '') => entry(workerRequest(B, { priority }), extra);
const background = extra => entry(workerRequest(B, { lane: 'full' }), extra);

test('a run asks for workers by its kind: a few files, a suite, a ship, the full suite on the base branch', () => {
  assert.deepEqual(workerRequest(B, { files: 1 }), { kind: 'small', rank: 1, min: 1, max: 1 });
  assert.deepEqual(workerRequest(B, { files: 18 }), { kind: 'small', rank: 1, min: 2, max: 6 });
  assert.deepEqual(workerRequest(B, { files: 40 }), { kind: 'small', rank: 1, min: 2, max: 6 });
  assert.deepEqual(workerRequest(B, { files: 41 }), { kind: 'big', rank: 1, min: 6, max: 12 });
  assert.deepEqual(workerRequest(B), { kind: 'big', rank: 1, min: 6, max: 12 });
  assert.deepEqual(workerRequest(B, { priority: 'ship' }), { kind: 'big', rank: 0, min: 6, max: 12 });
  assert.deepEqual(workerRequest(B, { lane: 'full' }), { kind: 'background', rank: 2, min: 6, max: 6 });
  // The smallest machines still give every kind of run something to run with.
  for (const budget of [1, 2, 3]) for (const o of [{ files: 1 }, { files: 5 }, {}, { priority: 'ship' }, { lane: 'full' }]) {
    const want = workerRequest(budget, o);
    assert.ok(want.min >= 1 && want.min <= want.max && want.max <= budget, `${budget} ${JSON.stringify(o)} ${JSON.stringify(want)}`);
  }
  // A small run's most is two fifths of the budget rounded up, 2 when that's less, and never more than the budget.
  const most = budget => workerRequest(budget, { files: 30 });
  assert.deepEqual([1, 2, 3, 5, 6, 10, 20].map(budget => [most(budget).min, most(budget).max]), [[1, 1], [2, 2], [2, 2], [2, 2], [2, 3], [2, 4], [2, 8]]);
  assert.deepEqual(workerRequest(6, { files: 1 }), { kind: 'small', rank: 1, min: 1, max: 1 });
  assert.equal(usesWorkers('node --test --test-concurrency={workers} {files}'), true);
  assert.equal(usesWorkers('npm test'), false);
  assert.deepEqual(testWorkers('npm test', { files: 3 }), null);
  assert.deepEqual(testWorkers('x {workers}', { files: 3 }), { files: 3, priority: '' });
});

test('a big run takes the big share, and small runs beside it only what is kept back for them', () => {
  const suite = big();
  assert.equal(grantFor(suite, [suite], B), 12);
  suite.granted = 12;
  const a = small(18), b = small(18);
  assert.equal(grantFor(a, [suite, a, b], B), 3);
  a.granted = 3;
  assert.equal(grantFor(b, [suite, a, b], B), 0, 'nothing is free, so the second small run waits');
  // Never more than the budget, whatever is going.
  assert.ok(suite.granted + a.granted <= B);
});

test('a big run waits for small runs to end rather than start with less, and holds new small runs to the reserve', () => {
  const a = small(18, { granted: 6 }), b = small(18, { granted: 6 });
  const suite = big();
  assert.equal(grantFor(suite, [a, b, suite], B), 0, '3 are free, and it needs 12');
  const c = small(18);
  assert.equal(grantFor(c, [a, b, suite, c], B), 0, 'small runs already hold more than the reserve');
  assert.equal(grantFor(suite, [b, suite, c], B), 0, '9 free: still not its share');
  assert.equal(grantFor(suite, [suite, c], B), 12);
  assert.equal(grantFor(c, [suite, c], B), 3, 'with none going, a small run starts on the reserve beside the waiting suite');
  // With no big run waiting, small runs take what's free.
  const d = small(18), e = small(18), f = small(18);
  assert.equal(grantFor(d, [d, e, f], B), 6);
  d.granted = 6;
  assert.equal(grantFor(e, [d, e, f], B), 6);
  e.granted = 6;
  assert.equal(grantFor(f, [d, e, f], B), 3);
});

test('big runs go one at a time, a ship\'s first, then in the order they came', () => {
  const going = big({ granted: 12 });
  const build = big(), ship = big({}, 'ship'), later = big();
  const all = [going, build, ship, later];
  for (const e of [build, ship, later]) assert.equal(grantFor(e, all, B), 0);
  const waiting = [build, ship, later];
  assert.equal(grantFor(ship, waiting, B), 12);
  assert.equal(grantFor(build, waiting, B), 0);
  assert.equal(grantFor(build, [build, later], B), 12);
  assert.equal(grantFor(later, [build, later], B), 0);
});

test('the full suite on the base branch takes half the big share, after the big runs waiting, and leaves room for one beside it', () => {
  const full = background();
  assert.equal(grantFor(full, [full], B), 6);
  const ship = big({}, 'ship');
  assert.equal(grantFor(full, [full, ship], B), 0, 'a waiting ship goes first, though it came later');
  full.granted = 6;
  assert.equal(grantFor(ship, [full, ship], B), 6, 'a ship that comes while it runs gets the other half');
  ship.granted = 6;
  const s = small(18);
  assert.equal(grantFor(s, [full, ship, s], B), 3);
  // When it ends first, the ship keeps its half, and the next big run takes the half that's free: two at once, never
  // more than the big share between them.
  const build = big();
  assert.equal(grantFor(build, [full, ship, build], B), 0);
  assert.equal(grantFor(build, [ship, build], B), 6);
  build.granted = 6;
  assert.equal(fits(build, [ship], B), true);
  const third = big();
  assert.equal(grantFor(third, [ship, build, third], B), 0);
  assert.equal(fits({ ...third, granted: 6 }, [ship, build], B), false);
  // Once it has waited long enough, it goes ahead of big runs that came after it, but still after a ship.
  const old = background({ seq: 1000 }), newer = big({ seq: 2000 }), urgent = big({ seq: 3000 }, 'ship');
  assert.equal(grantFor(old, [old, newer], B, 2000 + 1), 0);
  assert.equal(grantFor(old, [old, newer], B, 1000 + BACKGROUND_PATIENCE_MS), 6);
  assert.equal(grantFor(newer, [old, newer], B, 1000 + BACKGROUND_PATIENCE_MS), 0);
  assert.equal(grantFor(old, [old, newer, urgent], B, 1000 + BACKGROUND_PATIENCE_MS), 0);
});

const who = dir => ({ pid: process.pid, cwd: dir, run: 'r', runs: dir });
const put = (dir, e) => fs.writeFileSync(path.join(dir, `w.${e.id}.json`), JSON.stringify(e));
const shares = dir => fs.readdirSync(dir).filter(f => f.startsWith('w.'));
const uuid = i => `00000000-0000-0000-0000-${String(i).padStart(12, '0')}`;

test('takeWorkers keeps a run\'s share in the folder while it runs, and frees the share of a run that died', () => {
  const dir = tmp('take');
  const said = [];
  const o = { held: text => JSON.parse(text).gone !== true && JSON.parse(text).pid === process.pid, say: m => said.push(m), budget: B, dir };
  const suite = takeWorkers(workerRequest(B), who(dir), o);
  assert.equal(suite.workers, 12);
  assert.equal(shares(dir).length, 1);
  const files = takeWorkers(workerRequest(B, { files: 18 }), who(dir), o);
  assert.equal(files.workers, 3);
  suite.release(); files.release();
  assert.deepEqual(shares(dir), []);
  assert.deepEqual(said, [], 'a run that needn\'t wait says nothing');
  // A share left by a run whose tests have ended too is cleared by the next run to come.
  put(dir, { id: uuid(1), ...who(dir), ...workerRequest(B), seq: 1, granted: 12, gone: true });
  // And so is a waiting run's, when its process has died.
  put(dir, { id: uuid(2), ...who(dir), pid: 2 ** 22 + 12345, ...workerRequest(B, { priority: 'ship' }), seq: 2, granted: 0 });
  const next = takeWorkers(workerRequest(B), who(dir), o);
  assert.equal(next.workers, 12);
  assert.equal(shares(dir).length, 1);
  next.release();
});

test('a run that gives up waiting says what it waited for, and gets its place back when it comes again soon', () => {
  const dir = tmp('giveup');
  let t = 1000;
  const said = [];
  const o = { held: () => true, say: m => said.push(m), budget: B, dir, now: () => t };
  const holder = { id: uuid(1), ...who('/somewhere/else'), ...workerRequest(B), seq: 1, granted: 12 };
  put(dir, holder);
  const giveUp = { at: 1000, error: () => new Error('gave up'), key: 'repo\nspeck test' };
  assert.throws(() => takeWorkers(workerRequest(B), who(dir), { ...o, giveUp }), /gave up/);
  assert.equal(said.length, 1);
  assert.match(said[0], /^Waiting for test workers on this machine: this run needs 6 to 12 of its 15, and 12 workers in \/somewhere\/else is in use\./);
  assert.equal(shares(dir).length, 1, 'only the holder is left');
  // Another build's run joins the line after it gave up, and then the holder ends.
  put(dir, { id: uuid(2), ...who(dir), ...workerRequest(B), seq: 5000, granted: 0 });
  fs.rmSync(path.join(dir, `w.${holder.id}.json`));
  t = 60 * 1000;
  const back = takeWorkers(workerRequest(B), who(dir), { ...o, giveUp: { ...giveUp, at: t } });
  assert.equal(back.workers, 12, 'it came first, so it goes first');
  back.release();
  // A run of another command has no place kept: it goes after the one waiting.
  assert.throws(() => takeWorkers(workerRequest(B), who(dir), { ...o, giveUp: { ...giveUp, at: t, key: 'repo\nspeck test --files a' } }), /gave up/);
});

test('a run that finds another took at the same moment gives its share back and waits, however long the other holds it', () => {
  const dir = tmp('race');
  const mine = () => JSON.parse(fs.readFileSync(path.join(dir, shares(dir).find(f => !f.includes(uuid(9)))), 'utf8')).granted;
  const rival = { id: uuid(9), ...who('/the/rival'), ...workerRequest(B), seq: 1, granted: 12 };
  const said = [], seen = [];
  let calls = 0;
  // now() is asked for between a run reading the shares and writing its own: the rival writes its share just then, as
  // a run in another process can, and holds it for ten hours before it ends.
  const now = () => {
    calls++;
    if (calls === 2) put(dir, rival);
    if (calls > 2) seen.push(mine());
    if (calls === 4) fs.rmSync(path.join(dir, `w.${rival.id}.json`));
    return calls < 3 ? 1000 : 1000 + 10 * 60 * 60 * 1000;
  };
  const got = takeWorkers(workerRequest(B), who(dir), { held: () => true, say: m => said.push(m), budget: B, dir, now });
  assert.equal(got.workers, 12);
  assert.deepEqual(seen.slice(0, 2), [0, 0], 'it gave its share back, and took none while the rival held its own');
  assert.equal(said.length, 1);
  assert.match(said[0], /12 workers in \/the\/rival is in use/);
  got.release();
  // What fits: no more than the budget in all, and no more than the big share between the big and background runs.
  const held = (kind, granted) => ({ kind, granted });
  assert.equal(fits(held('big', 12), [held('small', 3)], B), true);
  assert.equal(fits(held('big', 12), [held('small', 4)], B), false);
  assert.equal(fits(held('big', 6), [held('background', 6), held('small', 3)], B), true);
  assert.equal(fits(held('big', 7), [held('background', 6)], B), false);
  assert.equal(fits(held('small', 6), [held('big', 12)], B), false);
  assert.equal(fits(held('small', 3), [held('big', 12)], B), true);
});

test('a run that was read as waiting, then took its share and lost its process, keeps the share while its tests run', () => {
  const dir = tmp('stale');
  const file = path.join(dir, `w.${uuid(7)}.json`);
  // Its process is gone, and what the next run reads says it's waiting. By the time that run asks whether it's still
  // there, it has taken its share and its tests are running: `held` answers for the run, not for what was read.
  const rival = { id: uuid(7), ...who('/the/rival'), pid: 2 ** 22 + 4321, ...workerRequest(B), seq: 1, granted: 0 };
  put(dir, rival);
  let asked = 0;
  const held = text => {
    if (JSON.parse(text).id !== rival.id) return true;
    if (asked++ === 0) { assert.equal(JSON.parse(text).granted, 0); put(dir, { ...rival, granted: 12 }); }
    return true;
  };
  let t = 1000;
  const giveUp = { at: 2000, error: () => new Error('gave up') };
  assert.throws(() => takeWorkers(workerRequest(B), who(dir), { held, say: () => {}, budget: B, dir, now: () => (t += 600), giveUp }), /gave up/);
  assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).granted, 12, 'its share is still there');
  const beside = takeWorkers(workerRequest(B, { files: 18 }), who(dir), { held, say: () => {}, budget: B, dir });
  assert.equal(beside.workers, 3, 'and counts: a small run gets only what is left');
  beside.release();
});

// The test above pins what a run does when another takes at the same moment. This one is the real thing end to end:
// runs in processes of their own, a ship's among them, all coming at once and each seeing the others' shares.
test('runs in many processes at once never hold more than the budget between them', async () => {
  const dir = tmp('many');
  const module = fileURLToPath(new URL('../scripts/test-workers.mjs', import.meta.url));
  const code = `
    import { takeWorkers, workerRequest } from ${JSON.stringify(module)};
    const [dir, kind, at] = process.argv.slice(1); // with -e, the arguments start at 1
    while (Date.now() < Number(at)); // every run takes at the same moment
    const alive = text => { try { process.kill(JSON.parse(text).pid, 0); return true; } catch { return false; } };
    const got = takeWorkers(workerRequest(${B}, kind === 'small' ? { files: 18 } : { priority: kind }), { pid: process.pid, cwd: dir, run: 'r', runs: dir }, { held: alive, say: () => {}, budget: ${B}, dir });
    const from = Date.now();
    await new Promise(done => setTimeout(done, 60));
    const to = Date.now();
    got.release();
    console.log(JSON.stringify({ kind, workers: got.workers, from, to }));`;
  const kinds = ['', 'small', 'small', 'ship', 'small', 'small', 'small'];
  const at = String(Date.now() + 400);
  const runs = await Promise.all(kinds.map(kind => new Promise((done, fail) => {
    const child = spawn(process.execPath, ['--input-type=module', '-e', code, dir, kind, at], { stdio: ['ignore', 'pipe', 'inherit'] });
    let out = '';
    child.stdout.on('data', d => { out += d; });
    child.on('error', fail);
    child.on('close', status => (status === 0 ? done(JSON.parse(out)) : fail(new Error(`a run ended with ${status}`))));
  })));
  assert.equal(runs.length, kinds.length);
  for (const r of runs) assert.ok(r.workers >= (r.kind === 'small' ? 2 : 6), JSON.stringify(r));
  // At each moment a run started, what the runs going then held between them.
  for (const r of runs) {
    const going = runs.filter(o => o.from <= r.from && r.from < o.to);
    const sum = list => list.reduce((n, o) => n + o.workers, 0);
    assert.ok(sum(going) <= B, `more than the budget at once: ${JSON.stringify(going)}`);
    assert.ok(sum(going.filter(o => o.kind !== 'small')) <= 12, `more than the big share at once: ${JSON.stringify(going)}`);
  }
  assert.deepEqual(shares(dir), [], 'every share was given back');
});

// Your settings for every project, in this file's own folder (tmp.mjs), with 10 workers: 2 kept back, 8 for big runs.
fs.mkdirSync(process.env.SPECK_HOME_SETTINGS_DIR, { recursive: true });
fs.writeFileSync(path.join(process.env.SPECK_HOME_SETTINGS_DIR, 'config.yml'), 'machine_test_workers: 10\n');
const ran = (repo, cmd, opts, inside = false) => {
  const out = path.join(repo, 'out.txt');
  const r = inside ? inTurn(repo, {}, () => runTestsInTurn(repo, {}, cmd, undefined, out, undefined, opts)) : runTestsInTurn(repo, {}, cmd, undefined, out, undefined, opts);
  assert.equal(r.ended, '0');
  return fs.readFileSync(out, 'utf8').trim();
};

test('a test command with {workers} runs with its share, by machine_test_workers, and frees it when it ends', () => {
  const repo = tmp('repo');
  assert.equal(workerBudget(), 10);
  const lines = [];
  const log = console.log;
  console.log = m => lines.push(m);
  try {
    assert.equal(ran(repo, 'echo got {workers} $SPECK_TEST_WORKERS and {workers}'), 'got 8 8 and 8');
    assert.equal(ran(repo, 'echo got {workers}', { priority: 'ship' }), 'got 8');
    assert.equal(ran(repo, 'echo got {workers}', { files: 3 }), 'got 3');
    assert.equal(ran(repo, 'echo got {workers}', { files: 30 }), 'got 4');
    // While it runs, its share is in the folder, as a run in this repo.
    assert.equal(ran(repo, `cat ${JSON.stringify(workersDir())}/w.*.json; echo " got {workers}"`).replace(/^.*"granted":(\d+).*$/, '$1'), '8');
  } finally { console.log = log; }
  assert.deepEqual(lines.slice(0, 3), [`${WORKERS_NOTE}8 of this machine's 10.`, `${WORKERS_NOTE}8 of this machine's 10.`, `${WORKERS_NOTE}3 of this machine's 10.`]);
  assert.deepEqual(shares(workersDir()), []);
  assert.equal(process.env.SPECK_TEST_WORKERS, undefined);
  assert.equal(process.env[WORKERS_DIR_ENV], undefined);
});

test('a command without {workers} takes no share and runs as it always has', () => {
  const repo = tmp('plain');
  fs.rmSync(workersDir(), { recursive: true, force: true });
  assert.equal(ran(repo, 'echo plain ${SPECK_TEST_WORKERS:-none}'), 'plain none');
  assert.equal(fs.existsSync(workersDir()), false);
});

test('a share whose speck process died is kept while the tests it started still run, whatever it was last read as', () => {
  const repo = tmp('orphan'), runs = tmp('orphan-runs');
  const dir = workersDir();
  fs.mkdirSync(dir, { recursive: true });
  // A run in another repo: its process is gone, its tests (this process, for the test) still run.
  const run = '0a0a0a0a-0000-0000-0000-000000000001';
  fs.mkdirSync(path.join(runs, `run.${run}.started`));
  fs.writeFileSync(path.join(runs, `run.${run}.pid`), String(process.pid));
  const orphan = granted => ({ id: uuid(5), pid: 2 ** 22 + 999, cwd: '/another/repo', run, runs, ...workerRequest(10), seq: 1, granted });
  const log = console.log;
  console.log = () => {};
  try {
    put(dir, orphan(8));
    assert.equal(ran(repo, 'echo got {workers}', { files: 30 }), 'got 2', 'only what is kept back for small runs is free');
    // Read as waiting, it is asked about the same way, so a share it took since is never cleared.
    put(dir, orphan(0));
    assert.equal(ran(repo, 'echo got {workers}', { files: 30 }), 'got 2');
    assert.deepEqual(shares(dir), [`w.${uuid(5)}.json`]);
    // Once its tests have ended too, it's cleared and the workers are free.
    fs.writeFileSync(path.join(runs, `run.${run}.pid`), String(2 ** 22 + 998));
    assert.equal(ran(repo, 'echo got {workers}', { files: 30 }), 'got 4');
    assert.deepEqual(shares(dir), []);
  } finally { console.log = log; }
});

test('a run started inside another takes no share of its own', () => {
  const repo = tmp('nested');
  fs.rmSync(workersDir(), { recursive: true, force: true });
  // In a turn this process holds without a share: a second try at failing tests after a suite with no {workers}.
  assert.equal(ran(repo, 'echo got {workers}', {}, true), 'got 2');
  // By the tests of a run that has a share, here or in another project.
  process.env[WORKERS_DIR_ENV] = workersDir();
  try { assert.equal(ran(repo, 'echo got {workers}'), 'got 2'); } finally { delete process.env[WORKERS_DIR_ENV]; }
  assert.equal(fs.existsSync(workersDir()), false, 'neither wrote a share');
  // The second try at a suite's failing tests runs with the suite's share.
  const out = path.join(repo, 'retry.txt');
  inTurn(repo, {}, (files, workers) => { assert.equal(workers, 8); runTestsInTurn(repo, {}, 'echo retry {workers}', undefined, out); }, { workers: testWorkers('suite {workers}') });
  assert.equal(fs.readFileSync(out, 'utf8').trim(), 'retry 8');
});

test('the suite runner takes --workers=<n>', () => {
  assert.equal(workersGiven(['--quick']), undefined);
  assert.equal(workersGiven(['--quick', '--workers=6']), 6);
  for (const bad of ['--workers=', '--workers=0', '--workers={workers}', '--workers=1.5']) assert.throws(() => workersGiven([bad]), /isn't a number of test files to run at once/);
  // The files running at once never come to more than the workers given, heavy ones and the others together.
  const others = ['a', 'b', 'c'], heavies = ['h', 'i'];
  assert.deepEqual(atOnce(others, heavies, { concurrency: 7, limit: 2 }), [[others, 7], [heavies, 2]], 'without --workers, as before');
  assert.deepEqual(atOnce(others, [], { concurrency: 15, limit: null }), [[others, 15]]);
  assert.deepEqual(atOnce(others, heavies, { concurrency: 7, workers: 6, limit: 2 }), [[others, 4], [heavies, 2]]);
  assert.deepEqual(atOnce(others, heavies, { concurrency: 7, workers: 2, limit: 2 }), [[others, 1], [heavies, 1]]);
  assert.deepEqual(atOnce([], heavies, { concurrency: 7, workers: 3, limit: 2 }), [[heavies, 2]]);
  assert.deepEqual(atOnce(others, [], { concurrency: 15, workers: 12, limit: null }), [[others, 12]]);
  for (let workers = 2; workers <= 8; workers++) assert.equal(atOnce(others, heavies, { concurrency: 7, workers, limit: 2 }).reduce((n, [, at]) => n + at, 0), workers);
});
