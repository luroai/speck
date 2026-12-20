// 0789: speck initiative measure, which takes a reading of an initiative's measure, the queue by which speck run takes
// them as tickets ship, and speck initiative show.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SpeckError, STATUSES, findRepoRoot, git, listTickets, loadConfig, padId, ticketRounds, totalSpent } from './core.mjs';
import { FOLDER, USAGE, baseCheckout, cmdInitiative as otherCommands, initiativesView, readInitiatives, shippedByWeek, shippedLine, showBudget, ticketInitiative } from './initiatives.mjs';
import { budgetLine } from './budget.mjs'; // 0795
import { setInitiative } from './initiative-set.mjs'; // 0791
import { cmdNote, cmdRound } from './owner-round.mjs'; // 0793
import { ownerLine, ownerView } from './owner.mjs';
import { addReading, againstTarget, measureView, metBy, numberIn, readReadings } from './measures.mjs';
import { markRun, runProcesses } from './procs.mjs';
import { runsOf, shown } from './spend-view.mjs';
import { sharedCacheDir } from './turns.mjs';
import { lastWeeks, when } from './weeks.mjs';

const CLI = fileURLToPath(new URL('./speck.mjs', import.meta.url));
// How long a measure's command may take. SPECK_MEASURE_MS is for speck's own tests.
const LIMIT_MS = 5 * 60000, DAY_MS = 864e5;
const limitMs = () => (Number(process.env.SPECK_MEASURE_MS) > 0 ? Number(process.env.SPECK_MEASURE_MS) : LIMIT_MS);

// The ticket among `tickets` ({ id, finished }) that shipped last, or null.
const lastShipped = tickets => tickets.filter(t => Number.isFinite(Date.parse(t.finished)))
  .sort((a, b) => Date.parse(b.finished) - Date.parse(a.finished) || b.id.localeCompare(a.id))[0]?.id ?? null;

// ---------- the last try ----------

// speck/.cache/measures/<id>.json in the main checkout: the last try at a reading, { at, after }, with why it failed.
const tryFile = (repo, id) => path.join(sharedCacheDir(repo, 'measures'), `${id}.json`);
function lastTry(repo, id) {
  try { const v = JSON.parse(fs.readFileSync(tryFile(repo, id), 'utf8')); return v && typeof v === 'object' && Number.isFinite(Date.parse(v.at)) ? v : null; } catch { return null; }
}
function writeWhole(file, v) {
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(v));
  fs.renameSync(tmp, file);
}
const noteTry = (repo, id, v) => writeWhole(tryFile(repo, id), v);

// ---------- a reading ----------

// The end of a file, at most 64 KB of it and from the start of a line, so a number cut short is never read as one.
function tailOf(file) {
  const keep = 65536, size = fs.statSync(file).size, buf = Buffer.alloc(Math.min(size, keep)), fd = fs.openSync(file, 'r');
  try { fs.readSync(fd, buf, 0, buf.length, size - buf.length); } finally { fs.closeSync(fd); }
  const out = buf.toString('utf8');
  return size <= keep ? out : out.includes('\n') ? out.slice(out.indexOf('\n') + 1) : '';
}
const lastLine = out => out.trim().split('\n').pop().trim().slice(0, 200);

// Runs `command` in `cwd` and gives { value }, or { why } when there's no number to read. Its output goes to files, so
// something it leaves running can't hold the reading up, and everything it started is ended at the time limit.
function runCommand(command, cwd) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'speck-measure-')), files = [path.join(dir, 'out'), path.join(dir, 'err')];
  const fds = files.map(f => fs.openSync(f, 'w')), { run, env } = markRun('SPECK_MEASURE_RUN'), ms = limitMs();
  try {
    const r = spawnSync('sh', ['-c', command], { cwd, env, stdio: ['ignore', ...fds], timeout: ms, killSignal: 'SIGKILL' });
    if (r.error?.code === 'ETIMEDOUT') {
      for (const pid of runProcesses(r.pid, 'SPECK_MEASURE_RUN', run)) try { process.kill(pid, 'SIGKILL'); } catch { /* gone already */ }
      return { why: `its command was still running at the time limit of ${ms >= 60000 ? `${ms / 60000} minutes` : `${ms / 1000} seconds`}, so it was stopped` };
    }
    if (r.error) return { why: `its command couldn't start (${r.error.message})` };
    const out = tailOf(files[0]);
    if (r.status !== 0) { const said = lastLine(tailOf(files[1])) || lastLine(out); return { why: `its command ended with ${r.signal ? `signal ${r.signal}` : `exit code ${r.status}`}${said ? `: ${said}` : ''}` }; }
    const value = numberIn(out);
    if (value !== null) return { value };
    return { why: out.trim() ? `there's no number on the last line it printed, which must be a number or JSON with a numeric "value". It was: ${lastLine(out)}` : 'its command printed nothing' };
  } finally {
    for (const fd of fds) fs.closeSync(fd);
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function find(repo, id) {
  const it = readInitiatives(repo).find(i => i.id === id);
  if (!it) throw new SpeckError(`No initiative "${id}" in ${FOLDER}/. \`speck initiative list\` lists them.`);
  return it;
}

function takeMeasure(repo, id) {
  const cfg = loadConfig(repo), base = cfg.base_branch, at = baseCheckout(repo, cfg);
  if (!at) throw new SpeckError(`${base} isn't checked out in any folder, and a measure is taken there, so none was. Check ${base} out, then run this again.`);
  const { type, measure, measureErrors } = find(at, id);
  if (measureErrors.length) throw new SpeckError(`"${id}"'s measure needs fixing, so none was taken: run speck check ${id}.`);
  if (!measure) throw new SpeckError(`"${id}" has no measure, so there's nothing to take. Add one to ${FOLDER}/${id}.md, with a command, a target and a direction.`);
  const own = listTickets(at).filter(t => t.fm.status === 'done' && ticketInitiative(t.fm) === id).map(t => ({ id: padId(t.fm.id), finished: t.fm.finished }));
  const tried = { at: new Date().toISOString(), after: lastShipped(own) }, commit = git(['rev-parse', 'HEAD'], at).trim();
  noteTry(repo, id, tried);
  let { value, why } = runCommand(measure.command, at);
  // With worktrees off, a build may have switched that folder to its own branch meanwhile.
  if (!why && baseCheckout(repo, cfg) !== at) why = `the folder was switched away from ${base} while its command ran, so the number may not be ${base}'s`;
  if (why) {
    noteTry(repo, id, { ...tried, failed: why });
    throw new SpeckError(`No reading of "${id}" was taken: ${why}.`);
  }
  const latest = { at: new Date().toISOString(), value, commit, after: tried.after };
  addReading(at, id, latest);
  console.log(`${id}: ${againstTarget({ measure, latest, ...metBy(measure, latest, type === 'standing') })}`);
}

// ---------- speck run ----------

// Starts `speck initiative measure <id>` in its own process group, so stopping speck run leaves it running, writing to
// `log`. done(code) is called once as it ends.
export function launchMeasure(repo, id, log, done) {
  let over = false;
  const end = code => { if (!over) { over = true; done(code); } }, fd = fs.openSync(log, 'w');
  try {
    const child = spawn(process.execPath, [CLI, 'initiative', 'measure', id], { cwd: repo, detached: true, stdio: ['ignore', fd, fd] });
    child.on('error', () => end(null));
    child.on('exit', code => end(code));
    child.unref();
  } finally { fs.closeSync(fd); }
}

// The tickets of initiative `id` whose ship speck run has taken a measure for, kept in the main checkout's cache so each
// ship gets one of its own, even after speck run restarts. Null before its first.
const seenFile = (repo, id) => path.join(sharedCacheDir(repo, 'measures'), `${id}.seen.json`);
function readSeen(repo, id) {
  try { const v = JSON.parse(fs.readFileSync(seenFile(repo, id), 'utf8')); return Array.isArray(v) ? v.map(String) : null; } catch { return null; }
}

// speck run's measures. check(tickets), on each of its checks, starts the next one due, one at a time: one for each
// ticket of an active initiative that ships, the earliest first, and otherwise once a day. A try that fails counts, so
// it waits for the next ship or day. Nothing here throws, so a measure never stops speck run or a ship.
export function measureQueue({ repo, readConfig, say = console.log, launch = launchMeasure, now = Date.now }) {
  let going = null, told = '';
  // The tickets seen once the measure due now has been taken, or null when none is due. `shipped` is { id, finished }s.
  const due = (id, at, shipped) => {
    const tries = [lastTry(repo, id), readReadings(at, id).at(-1)].filter(Boolean).map(t => Date.parse(t.at));
    if (!tries.length) return shipped.map(t => t.id); // its first covers every ticket that shipped before it
    const seen = readSeen(repo, id) ?? shipped.filter(t => Date.parse(t.finished) <= Math.max(...tries)).map(t => t.id);
    const next = shipped.filter(t => !seen.includes(t.id)).sort((a, b) => Date.parse(a.finished) - Date.parse(b.finished) || a.id.localeCompare(b.id))[0];
    if (next) return [...seen, next.id];
    return Math.min(...tries.map(t => Math.abs(now() - t))) >= DAY_MS ? seen : null;
  };
  const start = (id, seen, after) => {
    const log = path.join(sharedCacheDir(repo, 'measures'), `${id}.log`);
    writeWhole(seenFile(repo, id), seen);
    noteTry(repo, id, { at: new Date(now()).toISOString(), after });
    going = id;
    try {
      launch(repo, id, log, code => {
        going = null;
        let said = '';
        try { said = fs.readFileSync(log, 'utf8').trim(); } catch { /* it wrote nothing */ }
        say(code === 0 ? `Measured ${said || id}` : `${id}'s measure failed, which holds nothing up. ${said || 'It ended without saying why.'}`);
      });
    } catch (e) { going = null; throw e; }
  };
  const check = tickets => {
    if (going) return;
    try {
      const at = baseCheckout(repo, readConfig());
      if (!at) return; // a build has the only checkout: it's due once the base branch is back
      for (const i of readInitiatives(at)) {
        if (i.status !== 'active' || !i.measure) continue;
        // One whose ship is still running hasn't shipped yet.
        const shipped = tickets.filter(t => t.status === 'done' && t.initiative === i.id && t.ship?.running !== true && Number.isFinite(Date.parse(t.finished)));
        const seen = due(i.id, at, shipped);
        if (seen) return start(i.id, seen, lastShipped(shipped));
      }
      told = '';
    } catch (e) {
      if (told !== e.message) say(`speck run couldn't take an initiative's measure (${e.message}).`);
      told = e.message;
    }
  };
  return { check };
}

// ---------- speck initiative show ----------

// The Mondays the last eight weeks started on, this one's last, as YYYY-MM-DD.
export const lastEightWeeks = now => lastWeeks(8, now);

function showInitiative(repo, id, ticketsOf, busyOf) {
  const it = find(repo, id), cfg = loadConfig(repo), at = baseCheckout(repo, cfg) ?? repo;
  const all = ticketsOf(repo, cfg), standing = it.type === 'standing', own = all.filter(t => ticketInitiative(t.fm) === id), parts = [`${id}  ${it.title} (${standing ? 'standing, ' : ''}${it.status || 'no status'})\n\n${it.goal ?? 'No goal written yet.'}`];
  const done = own.filter(t => t.fm.status === 'done' && Number.isFinite(Date.parse(t.fm.finished))), owner = ownerView(at, it, done.map(t => ({ id: padId(t.fm.id), finished: t.fm.finished })), Date.now(), busyOf(repo, all)); // 0793. 0796
  const view = initiativesView([it], all, at, new Date(), busyOf(repo, all))[0]; // 0795: with its budget, which can hold its round
  if (owner) parts.push(ownerLine(view?.owner ?? owner));
  if (showBudget(view?.budget)) parts.push(budgetLine(view.budget));
  if (it.measureErrors.length) parts.push(`Its measure needs fixing: run speck check ${id}`);
  else if (!it.measure) parts.push('No measure.');
  else {
    const readings = readReadings(at, id), view = measureView(at, id, it.measure, standing), tried = lastTry(repo, id), time = iso => { const d = new Date(iso), two = n => String(n).padStart(2, '0'); return `${when(iso).day} ${two(d.getHours())}:${two(d.getMinutes())}`; };
    parts.push(`${view.latest ? 'Latest: ' : ''}${againstTarget(view)}${tried?.failed ? `\nLast try failed on ${time(tried.at)}: ${tried.failed}` : ''}`);
    const values = readings.map(r => String(r.value)), width = Math.max(...values.map(v => v.length));
    if (readings.length) parts.push(`READINGS (${readings.length})\n${readings.map((r, i) => `  ${time(r.at)}  ${values[i].padStart(width)}  ${r.after ? `after ${r.after}` : 'before any ticket shipped'}`).join('\n')}`);
  }
  const list = (name, of) => { if (of.length) parts.push(`${name} (${of.length})\n${of.map(t => `  ${padId(t.fm.id)}  ${t.fm.title}`).join('\n')}`); };
  for (const s of STATUSES) if (!(standing && s === 'done')) list(s.toUpperCase(), own.filter(t => t.fm.status === s));
  if (standing) { // 0792: in place of every ticket it has ever shipped
    const { current, last } = shippedByWeek(own), those = ids => own.filter(t => ids.includes(padId(t.fm.id)));
    parts.push(shippedLine(current.length, last.length));
    list('SHIPPED THIS WEEK', those(current));
    list('SHIPPED LAST WEEK', those(last));
  }
  if (!own.length) parts.push('No tickets.');
  const runs = runsOf(repo);
  const rows = lastEightWeeks().map(week => {
    const spent = done.filter(t => when(t.fm.finished).week === week).map(t => totalSpent(runs, t.fm.id, ticketRounds(t.raw).rounds));
    const known = spent.filter(x => x.total_cost_usd !== null);
    return `  ${week}  ${spent.length} shipped  ${shown({ cost_usd: known.length ? known.reduce((sum, x) => sum + x.total_cost_usd, 0) : null, cost_unknown: spent.some(x => x.total_cost_unknown.length) })}`;
  });
  parts.push(`LAST EIGHT WEEKS, by the Monday each began, with what the tickets shipped in it cost\n${rows.join('\n')}`);
  console.log(parts.join('\n\n'));
}

// speck initiative: `ticketsOf(repo, cfg)` gives every ticket, as speck status counts them, and `busyOf(repo, tickets)`
// the ids of those being built or reviewed now (0796).
export function cmdInitiative(args, ticketsOf, busyOf = () => []) {
  const [sub, id, ...rest] = args;
  if (sub === 'set') return setInitiative(findRepoRoot(), args.slice(1)); // 0791
  if (sub === 'round') return cmdRound(args.slice(1), repo => busyOf(repo, ticketsOf(repo, loadConfig(repo)))); // 0793. 0796
  if (sub === 'note') return cmdNote(findRepoRoot(), args.slice(1));
  if (sub !== 'measure' && sub !== 'show') return otherCommands(args, ticketsOf);
  if (!id || rest.length) throw new SpeckError(USAGE);
  return sub === 'measure' ? takeMeasure(findRepoRoot(), id) : showInitiative(findRepoRoot(), id, ticketsOf, busyOf);
}
