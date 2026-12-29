// speck run, pause, play and stop: start a build for each ready ticket, and hold, carry on or end one.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { logSpend, recordDelegatedSpend, ticketsElsewhere, ticketRounds, waitFields, addPaused, pausedSince, speckSays } from './core.mjs';
import { SpeckError, sh, findRepoRoot, loadConfig, setField, syncHeader, findTicket, worktreeList, readableLog, buildPaused, statusData, replaceSection, commitTicketOnly, shipQueue } from './speck.mjs';
import { resumeFor, resumedRecord, handBackQueue } from './hand-back.mjs';
import { goWithQueue, newBuildKeeps } from './go-with.mjs';
import { foremanFixQueue } from './foreman-fix.mjs'; import { afterWait, clashTips } from './built-on.mjs'; import { budgetWait } from './budget.mjs'; import { totalWatch } from './weekly-total.mjs'; import { cancelledQueue } from './cancelled-build.mjs'; // 0675. 0686
import { fullSuiteQueue } from './full-suite.mjs'; import { measureQueue } from './initiative-measure.mjs'; // 0789
import { foremanAgentQueue, buildStuck } from './foreman-agent.mjs'; import { ownerQueue } from './owner-round.mjs'; import { directorQueue } from './director-run.mjs'; // 0807
import { readyAgentsEvery } from './your-agents.mjs';
import { fillSession, timedArgv } from './codex-build.mjs';
import { countStop, sleepQueue, sleepWatch } from './stop-wait.mjs';
import { limitQueues } from './reviewer-limit.mjs';
import { endBuild } from './stop-end.mjs';
import { saveForeman, switchingReady } from './foreman.mjs';
import { prMode } from './pull-request.mjs';
import { prQueue } from './pr-queue.mjs';
import { buildEnv } from './build-env.mjs';
import { stopPanelsOfRun } from './build-panels.mjs';
import { builderModelNote } from './build-model.mjs';
import { builderSettings, liveSettings } from './run-settings.mjs';
import { launchPlan, launchAgent, ignoredBuildersNote, launchTicket } from './ticket-builder.mjs'; import { builderStandIn } from './builder-stand-in.mjs'; import { buildTakeOver } from './build-take-over.mjs';
import { pidAlive, codeHash, handedOver, codeSwitch, awaitGo } from './run-switch.mjs';
import { claimResumed, sessionProcess, processTable, adoptedAs } from './seen-builds.mjs';
import { recordedRun, keepsLock } from './run-lock.mjs';
import { timeRunOutput } from './run-times.mjs';
export { pidAlive, runState } from './run-switch.mjs';
import { processRows, signalBuild, carryOn } from './build-procs.mjs';
export { processRows, buildProcesses, sessionInUse, runningPids } from './build-procs.mjs';
import { resumeHint, saveRecord, stoppedBySpeck, buildKilled, lastTicketCommit, buildTicket, readyOnBase, markStillReady, readyAgain, readyAfterStop, heldByStop, clashWaited, clashOf } from './build-records.mjs';
export { DEFAULT_RESUME_COMMAND, resumeHint, resumeCommandOf, buildKilled, buildTicket } from './build-records.mjs';
import { machineClaims, machineBuildWait, hasBuildRoom } from './build-turns.mjs'; // 0726

// ---------- run (start a non-interactive build for each ready ticket) ----------

const RUN_POLL_MS = 5000;

// The folder for speck run's records and logs, inside speck/.cache/, which git ignores.
export function runsDir(repo) {
  const root = path.join(repo, 'speck', '.cache'), dir = path.join(root, 'runs');
  fs.mkdirSync(dir, { recursive: true });
  const ignore = path.join(root, '.gitignore');
  if (!fs.existsSync(ignore)) fs.writeFileSync(ignore, '# Working files for reviews in progress. Review history is in each ticket.\n*\n');
  return dir;
}

// One speck run per repo: a lock file holding its pid. The file is made complete and then linked into place, which
// is atomic, so no runner ever sees a half-written lock. A lock whose process is gone (killed outright) is taken
// over, but only while holding a second, short-lived recovery lock, so two runners can't both take over the same one.
function takeRunLock(repo) {
  const dir = runsDir(repo);
  const lock = path.join(dir, 'run.lock'), recover = path.join(dir, 'run.lock.recover');
  const mine = path.join(dir, `run.lock.${process.pid}.tmp`);
  fs.writeFileSync(mine, String(process.pid));
  const link = to => { try { fs.linkSync(mine, to); return true; } catch (e) { if (e.code === 'EEXIST') return false; throw e; } };
  const holder = f => { try { return fs.readFileSync(f, 'utf8').trim(); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } };
  const busy = pid => { const n = Number(pid); return Number.isInteger(n) && n > 0 && n !== process.pid && pidAlive(n); };
  const already = pid => new SpeckError(`speck run is already running in this repo (process ${pid}). Stop that one first, or leave it running. If it isn't speck run, delete ${path.relative(repo, lock)}.`);
  try {
    const recorded = recordedRun(repo, dir); if (recorded) throw already(recorded); // 0321: one the Foreman's record names, its lock gone
    for (let tries = 0; tries < 5; tries++) {
      if (link(lock)) return lock;
      const pid = holder(lock);
      if (pid === null) continue; // removed just now: try again
      if (busy(pid)) throw already(pid);
      // A stale lock. Take it over only while holding the recovery lock, and only if it's still the same stale one.
      if (!link(recover)) {
        const other = holder(recover);
        if (other !== null && !busy(other))
          throw new SpeckError(`A speck run was stopped while taking over a stale lock. If no speck run is running, delete ${path.relative(repo, recover)}, then run this again.`);
        throw new SpeckError(`Another speck run is starting in this repo (process ${other}). Leave that one running.`);
      }
      try {
        if (holder(lock) === pid) fs.rmSync(lock, { force: true });
        if (link(lock)) return lock;
      } finally { fs.rmSync(recover, { force: true }); }
    }
    throw new SpeckError('speck run couldn\'t take its lock file. Try again.');
  } finally { fs.rmSync(mine, { force: true }); }
}

// Takes the lock, and releases it as this process exits.
function holdRunLock(repo) {
  const lock = takeRunLock(repo);
  process.on('exit', () => { try { if (fs.readFileSync(lock, 'utf8').trim() === String(process.pid)) fs.rmSync(lock, { force: true }); } catch { /* already gone */ } });
}

// A file for the panel to hear one speck run's refusal in, and its text once read, deleting it (0220).
export const refusalFile = repo => path.join(runsDir(repo), `run.refusal.${crypto.randomUUID()}.tmp`);
export function takeRefusal(file) {
  try { return fs.readFileSync(file, 'utf8').trim(); } catch { return ''; } finally { fs.rmSync(file, { force: true }); }
}

// Writes a refusal to start to the file the panel named in SPECK_RUN_REFUSAL as well (0220), so the panel shows only this
// speck run's words. The variable is dropped first, so no build or ship this speck run starts inherits it.
export function cmdRun() {
  if (process.argv[2] === 'run') timeRunOutput(); // 0460: only in speck run's own process, not a command run inside another
  const refusal = process.env.SPECK_RUN_REFUSAL;
  delete process.env.SPECK_RUN_REFUSAL;
  try { runOn(false); } catch (e) {
    if (refusal && e instanceof SpeckError) try { fs.writeFileSync(refusal, e.message); } catch { /* the panel shows the exit code */ }
    throw e;
  }
}

// speck run on new code, started by the one it replaces (0247), timing its output as the first one does (0460).
export const runWorker = () => { timeRunOutput(); runOn(true); };

// Watches the board: starts a build for each ready ticket that isn't waiting on another, up to max_parallel_builds at
// once, and ships approved ones (shipQueue). Each runs in its own process group, so stopping speck run leaves it running.
// When its code changes, it switches to the new code once no ship it started is running, and the new code watches the
// builds that were running (run-switch.mjs).
function runOn(worker) {
  const code = process.env.SPECK_RUN_CODE || codeHash(), { launched: before, running: carried } = handedOver();
  const repo = findRepoRoot();
  const cfg = loadConfig(repo);
  // 0549: the builder settings each build starts or resumes with, read afresh on each check (settings, below)
  const { command, words, max } = builderSettings(cfg, { starting: true });
  const live = liveSettings(() => loadConfig(repo));
  let now = { cfg, command, words, max }, last = now; // last: the latest settings that could start a build
  const settings = () => now;
  const branch = sh('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: repo }).stdout.trim();
  if (branch !== cfg.base_branch)
    throw new SpeckError(`This checkout is on "${branch}", not ${cfg.base_branch}. speck run starts builds from ${cfg.base_branch}, so switch to it, then run this again.`);
  if (!worker) holdRunLock(repo); // the process you started holds it throughout: speck run on new code runs under it
  let started = false, loop = null;
  const stop = () => {
    if (!started) process.exit(0); // new code not yet watching: the speck run it was to replace says it has stopped
    console.log(`speck run stopped.${running.size ? ` ${running.size} build${running.size === 1 ? ' is' : 's are'} still running: ${[...running].join(', ')}.` : ''}${ships.note()}`);
    process.exit(0);
  };
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, stop);

  const launched = new Set(before); // every ticket this speck run, or the one it replaced, launched: none is launched twice
  const held = new Set(); // ready tickets whose last build speck stop ended, each reported once
  const uncommitted = new Set(); // ready tickets not yet committed as ready on the base branch, each reported once
  const slots = machineClaims(); // 0726: machine_parallel_builds claims for builds this speck run counts
  // The builds running, and the approved tickets to ship (0193), handing back each that needs work on it (0194).
  const running = new Set(), ships = shipQueue(repo, cfg, { handBack: h => handBacks.keep(h), waiting: id => handBacks.waiting(id), stuck: x => agents.stuck(x) });
  const prs = prMode(cfg) ? prQueue(repo, cfg, { handBack: h => handBacks.keep(h), waiting: id => handBacks.waiting(id) }) : null; // 0295: in pull request mode, it opens pull requests instead of shipping; 0323: handing back a conflict
  const pollMs = Number(process.env.SPECK_RUN_POLL_MS) > 0 ? Number(process.env.SPECK_RUN_POLL_MS) : RUN_POLL_MS;
  let lastError = null;

  // Adds the exit to a build's run record, keeping what's there, so the board can tell a build that has finished, with
  // what its builder spent (logSpend) when its log says. Written to a temporary file and renamed into place, so
  // nothing reading it sees half a record. 0534: then keeps what Codex sessions run in the ticket's worktree spent.
  const recordExit = (id, file, code) => {
    const tmp = `${file}.${process.pid}.tmp`;
    try {
      const rec = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (!rec || typeof rec !== 'object' || Array.isArray(rec)) throw new Error('it isn\'t a JSON object');
      const builder = logSpend(path.dirname(file), id, rec); // 0530: read with the command it started with, for its model
      const { builder: _, ...kept } = rec;
      fs.writeFileSync(tmp, `${JSON.stringify({ ...kept, exited: new Date().toISOString(), exit_code: code, ...(builder ? { builder } : {}) }, null, 2)}\n`);
      fs.renameSync(tmp, file);
    } catch (e) {
      fs.rmSync(tmp, { force: true, recursive: true });
      console.error(`${id}: couldn't save its exit in ${path.relative(repo, file)} (${e.message}), so the board won't show that this build has finished.`);
    }
    try { const t = ticketsElsewhere(repo, cfg, id)[0]; if (t) recordDelegatedSpend(path.dirname(file), id, { worktree: t.at, rounds: ticketRounds(t.raw).rounds, started: t.fm.started }); } catch (e) { console.error(`${id}: couldn't record what Codex sessions started in its worktree spent (${e.message}).`); }
  };

  // True for a build that was killed while its ticket is building or reviewing, which is left without an exit so the
  // next check resumes it. Any other build that has gone gets its exit recorded, as before.
  const killedInHand = id => {
    if (!buildKilled(runsDir(repo), id)) return false;
    try { return ['building', 'reviewing'].includes(statusData(repo).tickets.find(t => t.id === id)?.status); } catch { return true; }
  };

  // 0301: from handing over to new code, a build's end is kept, not handled: the new code watches the build and handles
  // its end. If the new code can't start, each kept end is handled then. The process you started keeps them for good.
  let kept = null;
  const finished = (...end) => { if (kept) kept.push(end); else endOf(...end); };
  const endOf = (id, log, code, signal, failed, recordFile) => {
    running.delete(id);
    slots.drop(id);
    fill(id);
    if (recordFile) stopPanelsOfRun(id, recordFile); if (!failed) cancels.ended(id); // 0619. 0686: a ticket its build cancelled on its branch, cancelled on the base branch too
    if (failed) console.log(`${id} build couldn't start: ${failed}`);
    else if (stoppedBySpeck(recordFile)) {
      console.log(`${id} build ended by \`speck stop\`.`);
      recordExit(id, recordFile, signal ? null : code);
      return tick();
    } else {
      console.log(`${id} build exited with ${signal ? `signal ${signal}` : `code ${code}`}.`);
      // A build killed by a signal is left without an exit, so the next check can resume it.
      const inHand = signal && killedInHand(id);
      if (!inHand) recordExit(id, recordFile, signal ? null : code);
      limits.keepUsage(log, recordFile); if (!signal && limits.ended(id, log, recordFile)) return tick(); // 0642: the usage it reported. 0622: speck run carries it on once the limit resets
      reportIfStillReady(id, log);
      if (!inHand) lookInto(id, log);
    }
    tick();
  };

  // 0287: a build that ended leaving its ticket neither approved nor blocked, for the Foreman agent to look into.
  const lookInto = (id, log) => {
    let status = null;
    try { status = statusData(repo).tickets.find(t => t.id === id)?.status ?? null; } catch { return; }
    const what = buildStuck(status);
    if (what) agents.stuck({ id, what, log });
  };

  // A build that ended with its ticket still ready never started it: say so, with the end of its log. 0327: its run
  // record keeps the ticket's last commit, so it's launched again once the ticket is committed since (ownWait).
  const reportIfStillReady = (id, log) => {
    let t = null;
    // From the same reading as the board, so a build's own worktree copy of the ticket counts.
    try { t = statusData(repo).tickets.find(x => x.id === id) ?? null; } catch { /* unreadable: nothing to say */ }
    if (t?.status !== 'ready') return;
    let tail = '', text = '', again = 'until its ticket is set ready again and committed';
    try { text = readableLog(fs.readFileSync(log, 'utf8')); tail = text.replace(/\s+$/, '').split('\n').slice(-5).join('\n'); } catch { /* no log */ }
    const clash = clashOf(t, text); // 0737: it couldn't start on approved work that clashes with the base branch
    if (clash) again = `until ${clash} has shipped or its approved work no longer clashes with ${cfg.base_branch}, or its ticket is set ready again and committed`;
    try { markStillReady(runsDir(repo), id, lastTicketCommit(t.worktree || repo, t.path), clash, clash ? clashTips(repo, cfg, clash) : ''); } catch { again = 'until speck run restarts, as its run record couldn\'t be updated'; }
    console.log(`${id} is still ready, so the build never started it. speck run won't launch it again ${again}. Last lines of ${path.relative(repo, log)}:\n${tail}`);
  };

  // Builds an earlier speck run launched: each run file with no exit recorded. One whose process is still running is
  // left alone and watched until it stops; it counts towards max_parallel_builds meanwhile. One whose process has
  // gone gets its exit recorded now. Its exit code can't be known, as it isn't this speck run's child. 0301: one that
  // the speck run this one replaced had running is watched even if it has gone, so its end is handled as that one would
  // have (checkAdopted), rather than just recorded.
  const adopted = new Map();
  const adoptEarlierBuilds = () => {
    const dir = runsDir(repo);
    for (const name of fs.readdirSync(dir).filter(f => /^[^.]+\.json$/.test(f)).sort()) {
      const id = name.slice(0, -'.json'.length), file = path.join(dir, name);
      fill(id);
      let rec;
      try { rec = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { continue; }
      if (!rec || typeof rec !== 'object' || Array.isArray(rec) || Object.hasOwn(rec, 'exited')) continue;
      const pid = rec.pid, valid = Number.isInteger(pid) && pid > 0 && pid !== process.pid, ran = carried.includes(id);
      if (!(valid && (ran || pidAlive(pid)))) { stopPanelsOfRun(id, file); cancels.ended(id); if (!killedInHand(id)) { recordExit(id, file, null); limits.keepUsage(path.join(dir, `${id}.log`), file); limits.ended(id, path.join(dir, `${id}.log`), file); } continue; } // 0619; 0686: one its build cancelled on its branch; 0622: one that stopped on Claude's usage limit while speck run was off
      adopt(id, file, rec, ran ? 'carries on through the switch' : adoptedAs(rec)); // 0690: one outside speck run is said to be, as on a later check
    }
  };
  const adopt = (id, file, rec, what) => {
    const dir = runsDir(repo), pid = rec.pid, fresh = !launched.has(id);
    launched.add(id);
    running.add(id);
    try { slots.adopt(typeof rec.cwd === 'string' ? rec.cwd : repo, id, pid); } catch (e) { console.error(`${id}: couldn't claim a build slot on this machine (${e.message}).`); } // 0726
    const session = rec.session ?? 'unknown';
    adopted.set(id, { pid, session, file, log: path.join(dir, `${id}.log`), seen: rec.seen === true, fresh });
    console.log(`${id} ${what} (session ${session}, process ${pid}), so speck run won't launch it. It counts towards max_parallel_builds until it stops.${buildPaused(dir, id) ? ` It's paused: run \`speck play ${id}\` to carry it on.` : ''}`);
  };
  // 0300: a build outside speck run whose conversation carries on once it has approved or blocked its ticket no longer
  // counts. Checked before anything waits for builds to end, such as switching to new code. A ticket speck run never
  // launched may be launched once it's ready again.
  const inHandOf = tickets => new Set((tickets || []).filter(t => t.status === 'building' || t.status === 'reviewing').map(t => t.id));
  const releaseSeen = tickets => {
    const inHand = inHandOf(tickets);
    for (const t of tickets || []) {
      const b = adopted.get(t.id);
      if (!b?.seen || inHand.has(t.id)) continue;
      adopted.delete(t.id);
      running.delete(t.id);
      slots.drop(t.id);
      if (b.fresh) launched.delete(t.id);
      recordExit(t.id, b.file, null);
      console.log(`${t.id} is ${t.status}, so its build outside speck run no longer counts towards max_parallel_builds.`);
    }
  };
  // 0300: on each check, the builds started since outside speck run: a run record no build of speck run's has, naming
  // a build that's running, as the commands of a build speck run didn't start write it (noteBuild). And a ticket in hand
  // whose build stopped, resumed by hand since: its record is given the resumed build's process (claimResumed).
  // 0319: a running build another speck run launched is found the same way, and isn't said to be outside speck run.
  const adoptSeen = tickets => {
    const dir = runsDir(repo);
    let rows = null; // the processes, listed once a check and only if needed
    const find = session => sessionProcess(session, rows ??= processTable());
    const inHand = inHandOf(tickets);
    for (const t of tickets || []) {
      if (running.has(t.id) || !inHand.has(t.id)) continue;
      if (claimResumed(dir, t.id, { find })) console.log(`${t.id}'s build was resumed outside speck run.`);
    }
    for (const name of fs.readdirSync(dir).filter(f => /^[^.]+\.json$/.test(f)).sort()) {
      const id = name.slice(0, -'.json'.length), file = path.join(dir, name);
      if (running.has(id)) continue;
      let rec;
      try { rec = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { continue; }
      if (!rec || typeof rec !== 'object' || Array.isArray(rec) || Object.hasOwn(rec, 'exited')) continue;
      if (rec.seen === true && !inHand.has(id)) continue; // kept by a conversation whose build is over: see above
      if (Number.isInteger(rec.pid) && rec.pid > 0 && rec.pid !== process.pid && pidAlive(rec.pid)) adopt(id, file, rec, adoptedAs(rec));
    }
  };
  const checkAdopted = () => {
    for (const [id, b] of adopted) {
      if (pidAlive(b.pid)) continue;
      b.session = fill(id)?.session ?? b.session;
      adopted.delete(id);
      running.delete(id);
      slots.drop(id);
      stopPanelsOfRun(id, b.file); cancels.ended(id); // 0619. 0686
      if (b.seen && b.fresh) launched.delete(id);
      const byStop = stoppedBySpeck(b.file), inHand = killedInHand(id);
      if (!inHand) recordExit(id, b.file, null);
      limits.keepUsage(b.log, b.file); if (byStop) { console.log(`${id} build (session ${b.session}) ended by \`speck stop\`.`); continue; } // 0642: the usage it reported
      console.log(`${id} build (session ${b.session}, process ${b.pid}) stopped.`);
      if (!inHand && limits.ended(id, b.log, b.file)) continue; // 0622
      reportIfStillReady(id, b.log);
      if (!inHand) lookInto(id, b.log);
    }
  };

  // A Codex build (0289) chooses its own session, so its record has none until it's read from its log (fill). It's
  // marked `agent: codex`, and its processes are found by the fresh UUID in their environment (env_session). A Cursor
  // build (0290) runs in a chat made for it first, whose id is its session; when that can't be made, the ticket stays
  // ready, said once until the reason changes, and the next check tries again. 0312: with build_command blank, each
  // ticket is built with the builder it records (launchPlan), marked with its agent, so it's resumed as one; a ticket
  // whose builder can't be started stays ready the same way.
  const failed = new Map();
  const launch = (t, standIn = false) => { // 0647: a stand-in builds with its own command. 0659: on its ticket's own model and effort, or none for a stand-in
    const plan = launchPlan(now.cfg, launchTicket(t, standIn, id => findTicket(repo, id).fm, now.cfg), { command: standIn ? '' : now.command, words: now.words, repo, failed, standIn }); // 0764: its record says so
    if (!plan) return;
    const id = t.id, tag = plan.tag;
    const session = plan.agent === 'codex' ? null : tag;
    const argv = plan.words.map(w => w.replace(/\{id\}/g, id).replace(/\{session\}/g, tag));
    const started = new Date().toISOString();
    const own = plan.agent === 'codex' ? { agent: 'codex', env_session: tag } : plan.agent ? { agent: plan.agent } : {};
    const kept = newBuildKeeps(runsDir(repo), id); // 0523, 0589: as this build's record and log replace theirs
    const record = pid => `${JSON.stringify({ id, session, ...own, ...plan.record, cwd: repo, started, pid, command: argv, ...kept }, null, 2)}\n`;
    startBuild(id, argv, repo, session, 'w', record, tag);
  };

  // 0289: a Codex build's session id, read from its log into its run record once Codex has written it. Its record.
  const fill = id => fillSession(runsDir(repo), id, saveRecord);

  // Carries on a build that was killed, once: its own session, from the folder it started in, logging to the end of
  // its log. Its record keeps everything, with the time it was resumed added, so it's never resumed a second time.
  const resumeKilled = (id, rec) => {
    const { argv, why } = resumeFor(now.words, now.cfg, id, rec);
    if (!argv) return reportStopped(id, rec, `speck run can't resume it: ${why}`);
    const recordFile = path.join(runsDir(repo), `${id}.json`);
    // 0217: the time it waited, stopped, is left out of its build time, counted while it can't be writing the ticket.
    const note = countStop(repo, id);
    if (note) console.log(`${id}:${note}`);
    const cwd = typeof rec.cwd === 'string' && fs.existsSync(rec.cwd) ? rec.cwd : repo;
    try { if (!slots.takeForStart(cwd, id)) return; } catch (e) { console.log(`${id} build couldn't start: ${e.message}`); return; } // 0726: claim before marking resumed
    const resumed = { ...resumedRecord(rec), resumed: new Date().toISOString(), resume_command: argv };
    try { saveRecord(recordFile, resumed); } catch (e) { slots.drop(id); return reportStopped(id, rec, `speck run couldn't save its run record (${e.message}), so it wasn't resumed`); }
    console.log(`${id} build (session ${rec.session}) stopped unexpectedly, so speck run is resuming it once.`);
    if (startBuild(id, argv, cwd, rec.session, 'a', pid => `${JSON.stringify({ ...resumed, pid: pid ?? rec.pid }, null, 2)}\n`, rec.env_session ?? rec.session) === false) slots.drop(id);
  };

  // A killed build speck run won't resume, said once per speck run, with the command that resumes it by hand.
  const stoppedReported = new Set();
  const reportStopped = (id, rec, why) => {
    if (stoppedReported.has(id)) return;
    stoppedReported.add(id);
    console.log(`${id} build (session ${rec.session ?? 'unknown'}) stopped unexpectedly, and ${why}. ${resumeHint(last.cfg, rec)}`);
  };

  // Starts a build in its own process group, logging to <id>.log (opened with `flags`), and keeps its run record:
  // record(pid) is its text, written with pid null before it starts and again with its pid once it has. `shown` is the
  // session it reports, and `session` the one in its environment (buildEnv): the same, unless it's a Codex build's (0289).
  const startBuild = (id, command, cwd, shown, flags, record, session = shown) => { // 0726: machine slot first
    try { if (!slots.takeForStart(cwd || repo, id)) return false; }
    catch (e) { console.log(`${id} build couldn't start: ${e.message}`); return false; }
    const argv = timedArgv(command); // 0342: a Codex build through codex-times.mjs, so its log has times
    launched.add(id); running.add(id);
    const dir = runsDir(repo);
    const log = path.join(dir, `${id}.log`);
    const recordFile = path.join(dir, `${id}.json`);
    let fd = null, child;
    try {
      // Written before the build starts, so a record that can't be written stops the build from starting at all.
      if (flags === 'w') fs.writeFileSync(recordFile, record(null));
      fd = fs.openSync(log, flags);
      child = spawn(argv[0], argv.slice(1), { cwd, detached: true, stdio: ['ignore', fd, fd], env: buildEnv(argv, session) });
    } catch (e) { if (fd !== null) fs.closeSync(fd); return finished(id, log, null, null, e.message); }
    fs.closeSync(fd);
    let done = false;
    child.on('error', e => { if (!done) { done = true; finished(id, log, null, null, e.message); } });
    child.on('exit', (code, signal) => { if (!done) { done = true; finished(id, log, code, signal, null, recordFile); } });
    child.unref();
    if (child.pid) {
      slots.point(id, child.pid);
      try { fs.writeFileSync(recordFile, record(child.pid)); } catch (e) {
        console.error(`${id}: couldn't save its process id in ${path.relative(repo, recordFile)} (${e.message}). The build is running as process ${child.pid}, session ${shown ?? 'not known yet'}.`);
      }
      console.log(`${flags === 'a' ? 'Resumed' : 'Launched'} ${id} (session ${shown ?? 'read from its log once Codex writes it'}). Log: ${path.relative(repo, log)}`);
    }
    return true;
  };

  const limits = limitQueues({ repo, runs: () => runsDir(repo), settings, running, startBuild, resumeHint, countStop, statusOf: id => statusData(repo).tickets.find(t => t.id === id)?.status ?? null, takeOver: buildTakeOver({ repo, runs: () => runsDir(repo), startBuild, countStop, heldAgent: agent => limits.holdsAgent(agent), readyAgents: readyAgentsEvery(repo), speak: text => console.log(speckSays(text)) }) }), heldBuild = id => limits.holdsBuild(id), standIns = builderStandIn({ repo, heldAgent: agent => limits.holdsAgent(agent), readyAgents: readyAgentsEvery(repo), speak: text => console.log(speckSays(text)), fmOf: id => findTicket(repo, id).fm }); // 0622: Claude's usage limit holds every start on Claude until it resets. 0623: and a reviewer's, each build that stopped on it. 0648: or moves it to builder_bench
  const cancels = cancelledQueue({ repo, readConfig: () => loadConfig(repo) }), handBacks = handBackQueue({ repo, cfg, settings, running, startBuild, saveRecord, resumeHint, runs: () => runsDir(repo), fill, heldBuild }); // 0686: cancels, for a ticket its build cancelled on its branch
  const goWiths = goWithQueue({ repo, cfg, settings, running, startBuild, saveRecord, resumeHint, runs: () => runsDir(repo), heldBuild }); // 0284
  const sleeps = sleepQueue({ repo, readConfig: () => loadConfig(repo), running, runs: () => runsDir(repo), watch: sleepWatch({ pollMs }) }); // 0344
  const foremanFixes = foremanFixQueue({ repo, running, readConfig: () => loadConfig(repo) }), fullRuns = fullSuiteQueue({ repo, readConfig: () => loadConfig(repo) }), measures = measureQueue({ repo, readConfig: () => loadConfig(repo) }), owners = ownerQueue({ repo, readConfig: () => loadConfig(repo), heldAgent: agent => limits.holdsAgent(agent) }), total = totalWatch({ repo, readConfig: () => loadConfig(repo) }); // 0809. 0789. 0793: an initiative owner's rounds. 0286. 0630: the full suite on the base branch
  const directors = directorQueue({ repo, runs: () => runsDir(repo), readConfig: () => loadConfig(repo), running, heldAgent: agent => limits.holdsAgent(agent), agentLimited: (agent, log) => limits.agentEnded(agent, log), readyAgents: readyAgentsEvery(repo) }), agents = foremanAgentQueue({ repo, runs: () => runsDir(repo), readConfig: () => loadConfig(repo), cfg, settings, running, startBuild, ships, heldBuild, heldAgent: agent => limits.holdsAgent(agent), agentLimited: (agent, log) => limits.agentEnded(agent, log), readyAgents: readyAgentsEvery(repo) }); // 0287: the Foreman agent, for stops speck has no steps for. 0637: on another of your agents while its own is held

  const switchWhenIdle = codeSwitch({ worker, code, busy: () => ships.running(), launched: () => [...launched], running: () => [...running],
    stopLoop: () => clearInterval(loop), handOver: () => { kept = []; }, stayed: () => { const ends = kept || []; kept = null; for (const end of ends) endOf(...end); } });
  // 0285: the Foreman's record of this check: the builds running, why each ready ticket isn't building and shipping's
  // state. `lock` is the pid holding speck run's lock (the process you started), so a record left by an earlier speck
  // run isn't read as this one's.
  const lock = worker ? process.ppid : process.pid;
  const holding = keepsLock(() => runsDir(repo), lock, stop); // 0321: one no longer holding the lock stops, leaving its builds and ship running
  const foreman = (tickets, ready, switching = null) => holding() && // 0321: only the speck run holding the lock writes it
    saveForeman(runsDir(repo), { lock, max: last.max, building: [...running].sort(), switching, ready, ship: { ...ships.state(tickets, { switching: !!switching }), ...(prs ? { waiting: [] } : {}) }, ...(limits.view() ? { limit: limits.view() } : {}), ...fullRuns.view() }); // 0299; 0630: a failing full run; 0295: none waits to ship in pull request mode; 0622
  // 0299: a ready ticket's own hold-up ({ kind, why } or null), checked before what holds up every build
  const ownWait = t => {
    if (limits.waiting(t.id)) return { kind: 'limit', why: 'its build stopped on its agent\'s usage limit, and speck run will carry it on' }; // 0622; 0644: Claude's, Codex's or Cursor's
    if (afterWait(t)) return { kind: 'after', why: afterWait(t) }; if (budgetWait(t)) return budgetWait(t); // 0675: not one that can start on the approved ticket it waits for. 0795: nor one its initiative's budget holds, or the project's weekly total (0809)
    const runs = runsDir(repo);
    // 0327: committed since its build ended still ready. 0376: or committed ready since `speck stop` ended its build.
    if (launched.has(t.id) && (readyAgain(repo, runs, t) || readyAfterStop(repo, runs, t) || clashWaited(runs, t, on => clashTips(repo, cfg, on)))) launched.delete(t.id); // 0737: or it ended unstarted on clashing work that has moved since
    if (heldByStop(repo, runs, t) || (launched.has(t.id) && stoppedBySpeck(path.join(runs, `${t.id}.json`)))) {
      if (!held.has(t.id)) console.log(`${t.id} was ended by \`speck stop\`, so speck run won't launch it again until its ticket is set ready again and committed.`);
      held.add(t.id);
      return { kind: 'stopped', why: 'ended by speck stop: set it ready again and commit it to build it' };
    }
    held.delete(t.id); // 0376: stopped again later, it's said again
    if (launched.has(t.id)) return { kind: 'unstarted', why: 'its build ended without starting it: set it ready again and commit it to build it' };
    if (!readyOnBase(repo, cfg.base_branch, t.path)) {
      if (!uncommitted.has(t.id)) console.log(`${t.id} is ready but not committed as ready on ${cfg.base_branch}, so speck run is waiting for it to be committed before launching it.`);
      uncommitted.add(t.id);
      return { kind: 'uncommitted', why: `not committed as ready on ${cfg.base_branch}` };
    }
    return null;
  };
  const readTickets = () => {
    try { const tickets = statusData(repo).tickets; lastError = null; return tickets; } catch (e) {
      const msg = e instanceof SpeckError ? e.message : String(e?.message || e);
      if (msg !== lastError) console.error(`speck run couldn't read the tickets, and will try again: ${msg}`);
      lastError = msg;
      return null;
    }
  };
  function tick() {
    if (!holding()) return;
    // Handing over to new code, which watches the builds from now on: nothing is checked or started meanwhile.
    if (switchWhenIdle()) {
      const tickets = readTickets() || [], builds = [...running], ship = ships.running();
      const why = `speck run is switching to new code${ship ? ` once the ship of ${ship} ends` : ''}`;
      return foreman(tickets, switchingReady(tickets, running, ownWait), { builds, ship, why }); // 0299: each ticket's own reason first
    }
    for (const id of running) fill(id); cancels.check(); // 0686: each ticket not yet cancelled on the base branch as its build's branch has it
    now = live(); // 0549: null while the settings can't start a build, which starts none until they can
    if (now) last = now;
    checkAdopted();
    if ([...adopted.values()].some(b => b.seen)) { const tickets = readTickets(); if (tickets) releaseSeen(tickets); }
    const tickets = readTickets();
    if (!tickets) return;
    adoptSeen(tickets); sleeps.check(tickets); // 0344: time asleep since the last check isn't build time for builds in hand through it
    limits.check(tickets); standIns.check(); // 0622: once Claude's usage limit has reset, each build that stopped on it, before anything else takes a slot
    if (prs) prs.check(tickets); else ships.check(tickets);
    total.check(); measures.check(tickets); owners.check(tickets); fullRuns.check(); directors.check(tickets); foremanFixes.check(tickets); // 0807: the director's next question. 0630: a full run of the base branch's newest commit. 0286: the Foreman takes the recommendation of each blocked ticket it may, for goWiths to resume
    goWiths.check(tickets); // 0284: blocked tickets you went with the recommendation for, before any killed build's resume
    agents.check(tickets); // 0287: the Foreman agent's next look, and the builds it asked to resume
    // Builds that were killed with their ticket in hand: each resumed once.
    const runs = runsDir(repo);
    for (const t of tickets) {
      if (running.has(t.id) || (t.status !== 'building' && t.status !== 'reviewing')) continue;
      const rec = buildKilled(runs, t.id);
      if (!rec || heldBuild(t.id)) continue;
      if (Object.hasOwn(rec, 'resumed')) { reportStopped(t.id, rec, 'speck run had already resumed it once, so it won\'t resume it again'); continue; }
      if (now && hasBuildRoom(running.size, now.max)) resumeKilled(t.id, rec);
    }
    handBacks.check(tickets);
    const ready = []; // 0285: why each ready ticket it doesn't launch isn't building
    const wait = (t, kind, why) => ready.push({ id: t.id, kind, why });
    for (const t of tickets) {
      if (t.status !== 'ready' || running.has(t.id)) continue;
      const own = ownWait(t);
      if (own) { wait(t, own.kind, own.why); continue; }
      if (t.ship?.running === true) continue; // 0196: a ship of it is running, whatever its copy here says
      if (!now) { wait(t, 'builder', live.why()); continue; }
      const room = hasBuildRoom(running.size, now.max);
      const limited = limits.heldSays(launchAgent(now.cfg, now.command, t)), on = limited && standIns.pick(now.cfg, now.command, t, room); if (limited && !on) { wait(t, 'limit', limited); continue; } // 0622; 0644: Codex's and Cursor's too. 0647: or on builder_bench
      if (!room) { wait(t, 'slots', machineBuildWait() || `all ${now.max} build slot${now.max === 1 ? '' : 's'} in use`); continue; }
      if (on) launch({ ...t, builder: on }, true); else launch(t);
      if (!launched.has(t.id) && failed.has(t.id)) wait(t, failed.get(t.id).kind, failed.get(t.id).why);
    }
    foreman(tickets, ready);
  }
  const watchBoard = () => { started = true; tick(); loop = setInterval(tick, pollMs); };
  if (worker) return awaitGo(adoptEarlierBuilds, watchBoard, stop);
  const modelNote = builderModelNote(cfg);
  if (modelNote) console.log(modelNote);
  const ignored = ignoredBuildersNote(cfg, readTickets()); // 0312
  if (ignored) console.log(ignored);
  console.log(`speck run: watching for ready tickets every ${pollMs / 1000}s, up to ${max} build${max === 1 ? '' : 's'} at a time. Press Ctrl+C to stop.`);
  adoptEarlierBuilds();
  watchBoard();
}

// ---------- pause and play ----------
function runRecord(repo, args, usage) { // build record in speck/.cache/runs/

  if (!args[0]) throw new SpeckError(`Usage: speck ${usage} <id>`);
  if (process.platform === 'win32') throw new SpeckError(`speck ${usage} needs signals that Windows doesn't have, so it works on macOS and Linux only.`);
  const t = findTicket(repo, args[0]);
  const id = t.fm.id;
  let main = repo;
  try { main = worktreeList(repo)[0]?.path || repo; } catch { /* not a git checkout: this one */ }
  const file = path.join(main, 'speck', '.cache', 'runs', `${id}.json`);
  let rec = null;
  try { rec = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* no record */ }
  if (!rec || typeof rec !== 'object' || Array.isArray(rec)) rec = null;
  const pid = rec?.pid;
  // Running: no exit, and its pid still leads its process group, as a build speck run launched does.
  const running = !!rec && !Object.hasOwn(rec, 'exited') && Number.isInteger(pid) && pid > 0 && pidAlive(pid)
    && processRows().some(([p, , g]) => p === pid && g === pid);
  return { id, rec, pid, running, mark: path.join(path.dirname(file), `${id}.paused`), paused: running && buildPaused(path.dirname(file), id) };
}

// Stops the build, then marks it paused (panel's pause icon uses the return value).
export function pauseBuild(repo, args) {
  const b = runRecord(repo, args, 'pause');
  if (!b.running) throw new SpeckError(`${b.id} has no running build launched by speck run, so there's nothing to pause.`);
  if (b.paused) throw new SpeckError(`${b.id} is already paused. Run \`speck play ${b.id}\` to carry it on.`);
  const { sent, error } = signalBuild(b, 'SIGSTOP');
  if (error) { carryOn(sent); throw new SpeckError(`Couldn't pause ${b.id}: ${error} It's still running.`); }
  try { saveRecord(b.mark, { session: b.rec.session ?? null, pid: b.pid, paused: new Date().toISOString() }); } catch (e) {
    carryOn(sent);
    throw new SpeckError(`Couldn't mark ${b.id} paused in ${b.mark} (${e.message}), so it's still running.`);
  }
  return `${b.id} paused (session ${b.rec.session ?? 'unknown'}). Run \`speck play ${b.id}\` to carry it on.`;
}
export function cmdPause(args) { console.log(pauseBuild(findRepoRoot(), args)); }

// Adds paused time to the ticket's waited_seconds while still stopped; mark restarts from now.
function countPause(repo, b) {
  let at, t;
  try { ({ at, t } = buildTicket(repo, loadConfig(repo), b.id)); } catch { return ' Its paused time couldn\'t be added to its ticket, which wasn\'t found.'; }
  const now = Date.now(), text = addPaused(t, pausedSince(b.mark), now);
  if (text === t.raw) return '';
  let commit;
  try { fs.writeFileSync(t.file, text); commit = commitTicketOnly(at, t.file, t.raw, `speck(${b.id}): paused time`); } catch { commit = { status: 1 }; try { fs.writeFileSync(t.file, t.raw); } catch { /* never written */ } }
  if (commit.status !== 0) return ` Its paused time couldn't be recorded in ${at}, so its ticket is unchanged and the time will count as build time.`;
  try { saveRecord(b.mark, { ...JSON.parse(fs.readFileSync(b.mark, 'utf8')), paused: new Date(now).toISOString() }); } catch { /* play removes the mark next */ }
  return '';
}

// Counts paused time, carries on, then drops the mark (stays marked until all of that works).
export function playBuild(repo, args) {
  const b = runRecord(repo, args, 'play');
  if (!b.paused) throw new SpeckError(`${b.id} isn't paused, so there's nothing to play.`);
  const note = countPause(repo, b);
  const { error } = signalBuild(b, 'SIGCONT');
  if (error) throw new SpeckError(`Couldn't play ${b.id}: ${error} It may be only partly playing, so it's still marked paused. Run \`speck play ${b.id}\` again.`);
  try { fs.rmSync(b.mark, { force: true }); } catch (e) {
    throw new SpeckError(`${b.id} is playing, but its paused mark ${b.mark} couldn't be removed (${e.message}). Run \`speck play ${b.id}\` again.`);
  }
  return `${b.id} playing again (session ${b.rec.session ?? 'unknown'}).${note}`;
}
export function cmdPlay(args) { console.log(playBuild(findRepoRoot(), args)); }

// ---------- stop ----------
// Ends the build, blocks its ticket, leaves <id>.stopped first so speck run knows. `say` gets each report line.
export function stopBuild(repo, args, say) {
  const cfg = loadConfig(repo);
  const b = runRecord(repo, args, 'stop');
  if (!b.running) throw new SpeckError(`${b.id} has no running or paused build launched by speck run, so there's nothing to stop.`);
  const stopMark = path.join(path.dirname(b.mark), `${b.id}.stopped`);
  const pausedAt = b.paused ? pausedSince(b.mark) : null;
  const ticketCommit = () => { try { const { at, t } = buildTicket(repo, cfg, b.id); return lastTicketCommit(at, path.relative(at, t.file)); } catch { return null; } };
  const mark = { session: b.rec.session ?? null, pid: b.pid, stopped: new Date().toISOString(), ticket_commit: ticketCommit() };
  try { saveRecord(stopMark, mark); } catch (e) {
    throw new SpeckError(`Couldn't mark ${b.id} stopped in ${stopMark} (${e.message}), so it's still ${b.paused ? 'paused' : 'running'}.`);
  }
  const { sent, error } = signalBuild(b, 'SIGSTOP');
  if (error) {
    if (!b.paused) carryOn(sent);
    fs.rmSync(stopMark, { force: true });
    throw new SpeckError(`Couldn't stop ${b.id}: ${error} It's still ${b.paused ? 'paused' : 'running'}.`);
  }
  let left;
  try { left = endBuild(b, sent); } catch (e) {
    throw new SpeckError(`${b.id}'s build may be only partly stopped: ${e.message} Its ticket is unchanged. Run \`speck stop ${b.id}\` again. If it says there's nothing to stop, end any of its processes still running yourself, then block its ticket with \`speck set ${b.id} status blocked\`.`);
  }
  if (left.length)
    throw new SpeckError(`Couldn't end all of ${b.id}'s build: process${left.length === 1 ? '' : 'es'} ${left.join(', ')} ${left.length === 1 ? 'is' : 'are'} still running. End ${left.length === 1 ? 'it' : 'them'} with \`kill -9 ${left.join(' ')}\`. Its ticket is unchanged.`);
  fs.rmSync(b.mark, { force: true });
  say(`${b.id} stopped (session ${b.rec.session ?? 'unknown'}).`);
  const now = ticketCommit();
  if (now !== mark.ticket_commit) try { saveRecord(stopMark, { ...mark, ticket_commit: now }); } catch { /* the earlier commit stays: it's still held */ }
  const { at, t } = buildTicket(repo, cfg, b.id);
  if (['approved', 'done', 'cancelled'].includes(t.fm.status)) { say(`Its ticket is ${t.fm.status}, so it was left as it is.`); return; }
  const d = new Date();
  const question = `Stopped by you on ${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.`;
  const comments = old => (old.match(/<!--[\s\S]*?-->/g) || []).map(c => `${c}\n`).join('');
  let text = waitFields(setField(addPaused(t, pausedAt), 'status', 'blocked'), t.fm.status, 'blocked'); // 0166: pause ends where the block begins
  text = /^## Blocked question[ \t]*$/m.test(text) ? replaceSection(text, 'Blocked question', old => `${comments(old)}${question}`, t.file)
    : `${text.replace(/\s*$/, '')}\n\n## Blocked question\n${question}\n`;
  fs.writeFileSync(t.file, syncHeader(text));
  const commit = commitTicketOnly(at, t.file, t.raw, `speck(${b.id}): stopped`);
  if (commit.status !== 0)
    throw new SpeckError(`${b.id}'s build is stopped, but its ticket couldn't be committed in ${at}, so it's unchanged:\n${(commit.stderr || commit.stdout || '').trim().split('\n').slice(-5).join('\n')}\nFix that, then run \`speck set ${b.id} status blocked\` there and commit it.`);
  const branched = sh('git', ['for-each-ref', '--format=%(refname)', `refs/heads/${cfg.branch_prefix}${b.id}-*`], { cwd: repo }).stdout.trim(); // 0219: no branch yet
  say(branched ? `${b.id} is blocked, with its branch and work kept. Resume its session, or run /speck-build ${b.id}, to carry on.`
    : `${b.id} is blocked. It was stopped before it started its ticket, so it has no branch or work yet. /speck-build ${b.id} starts it again.`);
}
export function cmdStop(args) { stopBuild(findRepoRoot(), args, line => console.log(line)); }
