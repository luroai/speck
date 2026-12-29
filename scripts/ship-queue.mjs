// speck run's ship queue (0193): ships each approved ticket that auto_ship covers, one at a time, once whatever stopped
// its last ship has changed, so none waits for the user after its build's own auto-ship didn't finish.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { sh, ticketBranches } from './core.mjs';
import { shipState, otherShipRunning, shipsRunning } from './ship.mjs';
import { sharedCacheDir } from './turns.mjs';
import { foremanOnly } from './foreman-agent.mjs';
import { bareMain, bareMainHold } from './bare-main.mjs';
import { holdSayer } from './director-hold.mjs';

const list = v => (Array.isArray(v) ? v : []);
const CLI = fileURLToPath(new URL('./speck.mjs', import.meta.url));

// The approved tickets speck run may ship, from `speck status --json`'s tickets, in the order it ships them: fix
// tickets first, then the one approved earliest. auto_ship there is what `speck ship --auto` decides. A ticket whose
// build is still running, such as one handed back to it (0194), waits for that build to end.
export function shipOrder(tickets) {
  const at = t => { const ms = Date.parse(t.approved); return Number.isFinite(ms) ? ms : Infinity; };
  return tickets.filter(t => t.status === 'approved' && t.auto_ship === true && !t.build_running)
    .sort((a, b) => (b.type === 'fix') - (a.type === 'fix') || (at(a) - at(b) || 0) || String(a.id).localeCompare(String(b.id)));
}

// The commit a local branch is at, or '' if it isn't there.
const headOf = (repo, branch) => { const r = sh('git', ['rev-parse', '--verify', '-q', `refs/heads/${branch}`], { cwd: repo }); return r.status === 0 ? r.stdout.trim() : ''; };

// The commits the base branch and the ticket's branch are at: '' for one that isn't there, or when there's more than one.
export function refsOf(repo, cfg, id) {
  let branches = [];
  try { branches = ticketBranches(repo, cfg, id); } catch { /* unreadable: no branch */ }
  return { base: headOf(repo, cfg.base_branch), head: branches.length === 1 ? headOf(repo, branches[0]) : '' };
}

// An earlier auto-ship of the ticket that ended without shipping (its build's own, or one an earlier speck run started)
// counts as its last try when neither branch has a commit since it started. Commit times are in whole seconds, so a
// commit in the same second counts as newer: at worst the ticket is tried once more. Returns its message, or null.
function earlierTry(repo, runs, id, refs) {
  const s = shipState(runs, id);
  if (!s || s.running || !s.ended) return null;
  const started = Date.parse(s.started);
  const older = sha => { if (!sha) return false; const r = sh('git', ['show', '-s', '--format=%ct', sha], { cwd: repo }); return r.status === 0 && Number(r.stdout.trim()) * 1000 + 1000 <= started; };
  return older(refs.base) && older(refs.head) ? s.message || '' : null;
}

// The last line a ship wrote to its log, which is its refusal when it didn't ship.
function lastLine(log) {
  try { return fs.readFileSync(log, 'utf8').trim().split('\n').pop().trim(); } catch { return ''; }
}

// Starts `speck ship <id> --auto` from the repo in its own process group, so stopping speck run leaves it running,
// writing to `log`. SPECK_SHIP_ALONE has it exit 15, changing nothing, if another ship is running as it starts. done(code, error) is called once as it ends: its exit code (null if a signal ended it), or the error
// that stopped it starting.
export function launchShip(repo, id, log, done) {
  let fd = null, over = false;
  const end = (code, error = null) => { if (!over) { over = true; done(code, error); } };
  try {
    fd = fs.openSync(log, 'w');
    const child = spawn(process.execPath, [CLI, 'ship', id, '--auto'], { cwd: repo, detached: true, stdio: ['ignore', fd, fd], env: { ...process.env, SPECK_SHIP_ALONE: '1' } });
    child.on('error', e => end(null, e.message));
    child.on('exit', code => end(code));
    child.unref();
  } catch (e) { end(null, e.message); }
  finally { if (fd !== null) fs.closeSync(fd); }
}

// The refusals a ticket's build has steps for, by the exit code of the ship, so speck run hands the ticket back (0194):
// a conflict, the tests failing on the ticket merged with the base branch while the base branch's own pass, and the
// base branch's own tests failing. 0506: and files under speck/ holding private words or the home folder's path.
const HAND_BACK = { 13: 'conflict', 16: 'tests', 14: 'base', 17: 'private' };

// speck run's queue. check(tickets), on each of speck run's checks, starts the next ship if one may start now. running()
// is the ticket whose ship it has going, or null (0247). note() is what speck run adds when it stops. `launch` starts
// a ship (launchShip), `say` prints a line, and `handBack` gets { id, kind, why, head } for a refusal the ticket's
// build has steps for, head being its branch as the ship tried it.
// A ticket for which `waiting(id)` is true has a hand-back still to run, so it isn't shipped until that has run.
// state(tickets) is what shipping is waiting for, for the Foreman's record (0285). 0287: `stuck` gets { id, what, log }
// for a refusal no build has steps for, for the Foreman agent to look into, and again(id) ships a ticket once more
// without a new commit. Commits only the Foreman made (its notes) don't count as new.
export function shipQueue(repo, cfg, { say = console.log, launch = launchShip, handBack = () => {}, waiting = () => false, stuck = () => {} } = {}) {
  const runs = sharedCacheDir(repo, 'runs');
  const base = cfg.base_branch;
  const last = new Map(); // each ticket's refs at its last try
  let current = null; // the ship this speck run has going
  let hold = null; // the base branch's commit a ship found failing (exit 14): only fix tickets ship while it's still there
  const killed = new Map(); // 0212: each ticket's refs when a ship of it killed partway was last tried again at once
  const said = new Map(); // 0285: each ticket's message from its last try that didn't ship, and why the hold started
  let holdWhy = '';
  const forced = new Set(); // 0287: tickets the Foreman asked to ship once more
  const after = new Set(); // 0675: approved tickets it has said wait to ship after the ticket they were built on
  const sayHeld = holdSayer(say); // 0808
  let bare = null; // 0740: the main checkout's path while it isn't a work tree: no ship starts until it's set back
  // Checks the main checkout again, saying once when it stops being a work tree and when it's one again.
  const checkBare = () => {
    const now = bareMain(repo);
    if (now && now !== bare) say(`Shipping is ${bareMainHold(now, base)}`);
    else if (!now && bare) say(`The main checkout at ${bare} is a work tree again, so speck run is shipping again.`);
    bare = now;
    return bare;
  };
  const same = (id, prev, refs) => prev.base === refs.base && (prev.head === refs.head || foremanOnly(repo, id, prev.head, refs.head));

  const ended = (id, prev, refs, log, since, code, error) => {
    current = null;
    if (code === 0) { said.delete(id); return say(`Shipped ${id}.`); }
    // Another ship started just before it: not a try, so it's tried again once that one has ended.
    if (code === 15) return prev ? last.set(id, prev) : last.delete(id);
    // The record's message is this ship's only if the ship took the record after it started.
    const rec = shipState(runs, id);
    // 0212: a ship killed partway left its record without an end. That's no answer about the ticket, so it's tried
    // again on the next check, once for these refs: killed again with nothing new, it waits for a new commit.
    const key = `${refs.base} ${refs.head}`;
    if (rec && !rec.running && !rec.ended && rec.started >= since && killed.get(id) !== key) {
      killed.set(id, key);
      prev ? last.set(id, prev) : last.delete(id);
      return say(`${id}'s ship was stopped partway, so speck run will try it again.`);
    }
    const why = error || (rec?.started >= since && rec.message) || lastLine(log) || (code === null ? 'it was stopped' : `it exited with ${code}`);
    // 0216: merged but not pushed, so the ticket is done and won't be tried again: its message says how to push it.
    if (!error && rec?.unpushed && rec.started >= since) return say(`${id} merged into ${base} but wasn't pushed: ${why}`);
    // 0740: refused while the main checkout isn't a work tree, which says nothing about the ticket, so it's tried
    // again once the main checkout is set back, without a new commit, and isn't handed back or looked into. Its
    // ship record goes too, so it doesn't count as the ticket's last try (earlierTry), even after a restart.
    if (bareMain(repo)) {
      prev ? last.set(id, prev) : last.delete(id);
      if (rec?.started >= since) try { fs.rmSync(path.join(runs, `${id}.ship.json`), { force: true }); } catch { /* left: it counts as a try */ }
      return say(`${id} didn't ship: ${why}`);
    }
    say(`${id} didn't ship: ${why}\nspeck run will try it again once ${base} or its branch has a new commit.`);
    said.set(id, why);
    if (code === 14) {
      hold = headOf(repo, base); // as the ship ended: it may have tested commits made while it ran
      holdWhy = `${id}'s ship found ${base}'s own tests failing`;
      say(`Shipping is on hold until ${base} passes: speck run won't start another ship, other than a fix ticket's, until ${base} has a new commit.`);
    }
    if (!error && HAND_BACK[code]) handBack({ id, kind: HAND_BACK[code], why, head: refs.head });
    else stuck({ id, what: `its ship was refused: ${why}`, log }); // 0287
  };

  const check = tickets => {
    sayHeld(tickets);
    for (const t of list(tickets)) {
      // 0710: one built on a ticket that was cancelled never ships after it: said once, with the ways on.
      const gone = typeof t.built_on_cancelled === 'string' && t.built_on_cancelled;
      if (t.status !== 'approved' || !(t.ships_after || gone) || after.has(t.id)) continue;
      after.add(t.id);
      say(gone ? `${t.id} is approved but can't ship: ${t.auto_ship_why || `it was built on ${gone}, which was cancelled`}.` : `${t.id} is approved and waits to ship after ${t.ships_after}, which it was built on and which hasn't shipped yet.`);
    }
    if (current) return;
    if (checkBare()) return;
    if (hold !== null && headOf(repo, base) !== hold) {
      hold = null;
      say(`${base} has a new commit, so speck run is shipping again.`);
    }
    for (const t of shipOrder(tickets)) {
      // 0263: on hold, only a fix ticket ships, as it's what gives the base branch the commit that lifts the hold.
      if (hold !== null && t.type !== 'fix') continue;
      if (waiting(t.id)) continue;
      const refs = refsOf(repo, cfg, t.id);
      if (!last.has(t.id) && !forced.has(t.id)) {
        const message = earlierTry(repo, runs, t.id, refs);
        if (message !== null) {
          last.set(t.id, refs);
          said.set(t.id, message || 'its last auto-ship didn\'t finish');
          say(`${t.id}'s last auto-ship didn't finish${message ? `: ${message}` : '.'}\nspeck run will ship it once ${base} or its branch has a new commit.`);
        }
      }
      const prev = last.get(t.id);
      if (prev && !forced.has(t.id) && same(t.id, prev, refs)) continue;
      if (otherShipRunning(runs)) return; // another ship: wait for it to end
      forced.delete(t.id);
      const log = path.join(runs, `${t.id}.ship.log`), since = new Date().toISOString();
      current = t.id;
      last.set(t.id, refs);
      if (hold !== null) say(`${t.id} is a fix ticket, so speck run is shipping it despite the hold on ${base}.`);
      say(`Shipping ${t.id}: speck ship ${t.id} --auto. Log: ${path.relative(repo, log)}`);
      launch(repo, t.id, log, (code, error) => ended(t.id, prev, refs, log, since, code, error));
      return;
    }
  };

  // 0285: shipping's state: the ship running, whoever started it (this queue, the panel's Ship button or speck ship),
  // the hold and each ticket refused that waits for a new commit, with its message. A ticket the hold covers is left
  // out of `refused`, and one waiting for its hand-back says so. 0299: `waiting` gives every approved ticket auto_ship
  // covers that isn't shipping now, in the order they'd ship, with why: its hand-back or its build, the hold, its last
  // try's refusal, speck run switching to new code (`switching`), another ship running, or that it's next.
  const state = (tickets, { switching = false } = {}) => {
    const shipping = current || shipsRunning(runs)[0] || null, refused = [], queued = [];
    const order = shipOrder(tickets), building = list(tickets).filter(t => t.status === 'approved' && t.auto_ship === true && t.build_running);
    let next = null;
    for (const t of [...order, ...building]) {
      if (t.id === shipping) continue;
      const wait = (kind, why) => queued.push({ id: t.id, kind, why });
      if (waiting(t.id)) {
        refused.push({ id: t.id, message: 'handed back to its build, which is working on it' });
        wait('handback', 'handed back to its build, which is working on it');
        continue;
      }
      if (t.build_running) { wait('build', 'its build is still running'); continue; }
      if (bare || (hold !== null && t.type !== 'fix')) { wait('hold', 'shipping is on hold'); continue; }
      const prev = last.get(t.id);
      if (prev && !forced.has(t.id) && same(t.id, prev, refsOf(repo, cfg, t.id))) {
        const message = `waiting for a new commit on ${base} or its branch. Its last try: ${said.get(t.id) || 'it didn\'t ship'}`;
        refused.push({ id: t.id, message });
        wait('refused', message);
        continue;
      }
      if (switching) wait('switching', 'waiting for speck run to switch to new code');
      else if (shipping) wait('running', `waiting for the ship of ${shipping} to end`);
      else { wait('next', next ? `next to ship after ${next}` : 'next to ship'); next = t.id; }
    }
    const held = bare ? { message: bareMainHold(bare, base) } // 0740
      : hold === null ? null : { message: `on hold until ${base} has a new commit: ${holdWhy}. Only a fix ticket ships meanwhile.` };
    return { running: shipping, hold: held, refused, waiting: queued };
  };

  const again = id => { forced.add(String(id)); };
  return { check, state, again, running: () => current, note: () => (current ? ` The ship of ${current} is still running, and carries on to its end.` : '') };
}
