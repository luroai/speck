// 0793: an initiative's owner, an agent speck starts in rounds to read what shipped and write the next tickets as drafts.
// Its settings are owner.* in the initiative's file (initiative-settings.mjs). This module keeps what's shared: the round
// running now and the records of past rounds, both in the main checkout's speck/.cache/owners/, what a round may and may
// not do (checked by the token speck gives the round, never the agent's word), when the next round is due and what
// `speck status` says of it. The round itself is owner-round.mjs's.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { SpeckError, padId } from './core.mjs';
import { sharedCacheDir } from './turns.mjs';
import { pidAlive } from './run-switch.mjs';
import { everyMs, ownerOf } from './initiative-settings.mjs';
import { heldBack, nextAllowed } from './owner-hours.mjs'; // 0796
import { newAnswers } from './owner-questions.mjs'; // 0810

export const TOKEN_ENV = 'SPECK_OWNER_ROUND';
export const RESULTS = Object.freeze(['ok', 'failed', 'timeout', 'limit']);
const RUNNING = 'running.json';

export const ownersDir = repo => sharedCacheDir(repo, 'owners');
const readJson = file => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } };
function writeWhole(file, v) {
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(v, null, 2)}\n`);
  fs.renameSync(tmp, file);
}
const isObject = v => !!v && typeof v === 'object' && !Array.isArray(v);

// ---------- the round running now: one at a time in a project ----------

// The round running now, { initiative, token, pid, started, tickets, note }, or null when none is, or the process that
// held it has ended.
export function runningRound(repo, alive = pidAlive) {
  const r = readJson(path.join(ownersDir(repo), RUNNING));
  return liveRound(r, alive) && typeof r.initiative === 'string' ? { ...r, tickets: Array.isArray(r.tickets) ? r.tickets.map(String) : [] } : null;
}

// Takes the project's one round for `initiative`: the round it was given, or null when another is running. The file is
// written whole beside it and linked into place, so no one ever reads it half written, and a link fails when another
// claimant got there first. One left by a process that has ended is removed under a second lock, and only while it's
// still the one that was seen, so no claimant ever removes another's live round. `step(name)` is for tests: it's called
// once another's round is found ('taken'), once it has been read ('seen') and before one left by an ended process is
// removed ('reaping').
export function claimRound(repo, round, alive = pidAlive, step = () => {}) {
  const dir = ownersDir(repo), file = path.join(dir, RUNNING), tmp = `${file}.${process.pid}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(round, null, 2)}\n`);
  try {
    for (let i = 0; i < 5; i++) {
      try { fs.linkSync(tmp, file); return round; } catch (e) { if (e.code !== 'EEXIST') throw e; }
      step('taken');
      const seen = readText(file);
      step('seen');
      if (seen === null) continue; // given up meanwhile: try again
      if (liveRound(parsed(seen), alive) || !reapStale(dir, file, seen, step)) return null;
    }
    return null;
  } finally { fs.rmSync(tmp, { force: true }); }
}
const readText = file => { try { return fs.readFileSync(file, 'utf8'); } catch { return null; } };
const parsed = text => { try { return JSON.parse(text); } catch { return null; } };
const liveRound = (r, alive) => isObject(r) && typeof r.token === 'string' && Number.isInteger(r.pid) && alive(r.pid);
// Removes `file` when it still holds `seen`, the text of a round whose process has ended, under the lock running.reap:
// false when another claimant holds that lock. Every round's text has a token of its own, so a round taken since is
// never the one seen. A reap lock left for over 30 seconds by a process that ended while holding it is cleared.
function reapStale(dir, file, seen, step) {
  const reap = path.join(dir, 'running.reap');
  try { fs.mkdirSync(reap); } catch (e) {
    if (e.code !== 'EEXIST') throw e;
    try { if (Date.now() - fs.statSync(reap).mtimeMs > 30000) fs.rmdirSync(reap); } catch { /* gone already */ }
    return false;
  }
  try {
    const still = readText(file) === seen;
    step('reaping');
    if (still) fs.rmSync(file, { force: true });
    return true;
  } finally { fs.rmSync(reap, { recursive: true, force: true }); }
}
export function releaseRound(repo, token) {
  const file = path.join(ownersDir(repo), RUNNING), r = readJson(file);
  if (isObject(r) && r.token === token) fs.rmSync(file, { force: true });
}
// Changes the round running now, only when it's the one with `token`.
function updateRound(repo, token, change) {
  const file = path.join(ownersDir(repo), RUNNING), r = readJson(file);
  if (!isObject(r) || r.token !== token) return null;
  const next = change({ ...r, tickets: Array.isArray(r.tickets) ? r.tickets : [] });
  writeWhole(file, next);
  return next;
}

// The round this process runs in: the round running now when the token speck gave it in its environment is that
// round's, otherwise null. `env` and `alive` are for tests.
export function thisRound(repo, { env = process.env, alive = pidAlive } = {}) {
  const token = env[TOKEN_ENV];
  if (!token) return null;
  const r = runningRound(repo, alive);
  return r && r.token === token ? r : null;
}
// Whether this process was started by a round at all, even one that has since ended: what a round may never do is
// refused to it whatever its token.
export const inAnyRound = (env = process.env) => !!env[TOKEN_ENV];

// ---------- records of past rounds ----------

const recordsFile = (repo, id) => path.join(ownersDir(repo), `${id}.rounds.json`);
// Initiative `id`'s rounds, newest first: { started, finished, agent, model, cost_usd, tokens, tickets, result, why }, and
// from 0797 on, decided: what its note said it decided.
export function readRounds(repo, id) {
  const v = readJson(recordsFile(repo, id));
  return Array.isArray(v) ? v.filter(r => isObject(r) && Number.isFinite(Date.parse(r.started))).sort((a, b) => Date.parse(b.started) - Date.parse(a.started)) : [];
}
export function addRound(repo, id, rec) { writeWhole(recordsFile(repo, id), [rec, ...readRounds(repo, id)]); }

// 0811: what each run of the project's director for a question of initiative `id`'s owner cost, newest first: { run,
// number, ended, agent, cost_usd, tokens }, the last two null when it reported neither. Each run is kept once.
export const DIRECTOR_RUNS = '.director-runs.json';
export function readDirectorRuns(repo, id) {
  const v = readJson(path.join(ownersDir(repo), `${id}${DIRECTOR_RUNS}`));
  return Array.isArray(v) ? v.filter(r => isObject(r) && typeof r.run === 'string' && Number.isFinite(Date.parse(r.ended))) : [];
}
export function addDirectorRun(repo, id, rec) {
  const was = readDirectorRuns(repo, id);
  if (!was.some(r => r.run === rec.run)) writeWhole(path.join(ownersDir(repo), `${id}${DIRECTOR_RUNS}`), [rec, ...was]);
}

// The tickets initiative `id`'s owner has created, in every round, the one running now included.
export function ownerTickets(repo, id) {
  const r = runningRound(repo), now = r && r.initiative === id ? r.tickets : [];
  return [...new Set([...readRounds(repo, id).flatMap(x => (Array.isArray(x.tickets) ? x.tickets.map(String) : [])), ...now])];
}

// ---------- what a round may do ----------

// Refuses what no round may do: setting a ticket ready, shipping and changing an initiative's settings.
export function refuseInRound(what, env = process.env) {
  if (inAnyRound(env)) throw new SpeckError(`An initiative's owner can't ${what} in its round, so nothing changed. Under its initiative's standing approval it sets its own drafts ready with speck owner ready; otherwise they wait for the user. Say what you'd do in your round's note instead.`);
}

// `speck set <id> <key>` in a round: only on a draft its owner created, and never its status.
export function checkRoundSet(repo, t, key, env = process.env) {
  if (!inAnyRound(env)) return;
  if (key === 'status') refuseInRound('change a ticket\'s status', env);
  const r = thisRound(repo, { env }), id = padId(t.fm.id);
  if (!r || !ownerTickets(repo, r.initiative).includes(id) || t.fm.status !== 'draft')
    throw new SpeckError(`An initiative's owner may change only the draft tickets it created, and ${id} isn't one, so nothing changed. Leave the user an idea note about it instead.`);
}

// `speck cancel <id>` in a round: only a ticket its owner created.
export function checkRoundCancel(repo, t, env = process.env) {
  if (!inAnyRound(env)) return;
  const r = thisRound(repo, { env }), id = padId(t.fm.id);
  if (!r || !ownerTickets(repo, r.initiative).includes(id))
    throw new SpeckError(`An initiative's owner may cancel only the tickets it created, and ${id} isn't one, so nothing changed. Leave the user an idea note about it instead.`);
}

// Whether linking a ticket to initiative `it` ({ id, owner }) is allowed here: refused while it has an owner, except
// in that owner's own round. `speck new` in a round must link its ticket to the round's initiative.
export function checkLink(repo, it, env = process.env) {
  const r = inAnyRound(env) ? thisRound(repo, { env }) : null;
  if (inAnyRound(env) && (!r || r.initiative !== it.id)) throw new SpeckError(`This round works towards initiative "${r ? r.initiative : '?'}", so it can't link a ticket to "${it.id}". Nothing changed.`);
  if (it.owner?.agent && !r) throw new SpeckError(`initiative "${it.id}" has an owner, ${it.owner.agent}, and only its rounds link tickets to it, so nothing changed. Leave the owner an idea note in speck/ideas/ saying what you'd like done, which it reads at its next round, or clear its owner first with \`speck initiative set ${it.id} owner.agent ""\`.`);
}
// `speck new` in a round, with no --initiative: refused, as a round's tickets serve its initiative.
export function checkRoundNew(repo, initiative, env = process.env) {
  if (!inAnyRound(env) || initiative) return;
  const r = thisRound(repo, { env });
  throw new SpeckError(`A round's tickets serve its initiative, so give it: speck new "<title>" --initiative=${r ? r.initiative : '<id>'}. Nothing was made.`);
}
// Notes a ticket `speck new` made in a round as its owner's, so speck commits it at the round's end.
export function noteRoundTicket(repo, id, env = process.env) {
  const token = env[TOKEN_ENV];
  if (token) updateRound(repo, token, r => ({ ...r, tickets: [...new Set([...r.tickets, padId(id)])] }));
}
export function noteRound(repo, token, note) { return updateRound(repo, token, r => ({ ...r, note })); }

// ---------- when a round is due ----------

// When initiative `it`'s next round is due, from its `rounds` (newest first), the `shipped` tickets of it ({ id,
// finished }) and the time `now` in ms: { due, at, after_ship, waiting }. `at` is the time a round on the timer is due
// (ms, or null), `waiting` why one that's due waits. The first round is due as soon as it has an owner and a reason to
// run; one stopped by a usage limit is tried again once the limit has reset, whatever else is due.
// 0796: a round that's due waits while its hours, days or owner.when_idle hold it back (`busy` the ids of the tickets
// being built or reviewed), and `at` is the time they next allow.
// 0810: `answers` is when you, or the director (0811), gave each answer no finished round has been given (ms, newAnswers). One given since the last
// round started makes the next due, whatever its settings. One that round had, and didn't finish with, waits for the next
// round due anyway, so a round that keeps failing isn't started over and over.
export function ownerDue(it, rounds, shipped, now = Date.now(), busy = [], answers = []) {
  const d = dueBy(it, rounds, shipped, now, answers), owner = it.owner ?? ownerOf({});
  if (!d.due) return d.at === null ? d : { ...d, at: nextAllowed(owner, d.at) ?? d.at };
  const held = heldBack(owner, now, busy);
  return held ? { ...d, due: false, at: held.at, waiting: held.waiting } : d;
}
function dueBy(it, rounds, shipped, now, answers) {
  const owner = it.owner ?? ownerOf({}), every = everyMs(owner.every), none = { due: false, at: null, after_ship: false, waiting: null };
  if (!owner.agent || it.status !== 'active') return none;
  const last = rounds[0], answered = answers.some(ms => !last || ms >= Date.parse(last.started));
  if (!owner.after_ship && every === null && !answered && !(answers.length && last?.result === 'limit')) return { ...none, waiting: `neither owner.after_ship nor owner.every is set, so it runs only when you start a round${answers.length ? ', which will be given the answer to its question' : ''}` };
  if (!last) return { due: true, at: now, after_ship: owner.after_ship, waiting: null };
  if (last.result === 'limit') {
    const retry = Date.parse(last.retry_at);
    if (Number.isFinite(retry) && retry > now) return { due: false, at: retry, after_ship: false, waiting: `its last round was stopped by the usage limit, which resets at ${new Date(retry).toISOString().slice(0, 16).replace('T', ' ')} UTC` };
    return { due: true, at: now, after_ship: owner.after_ship, waiting: null };
  }
  const since = Date.parse(last.started), at = every === null ? null : since + every;
  const shippedSince = owner.after_ship && shipped.some(t => Date.parse(t.finished) > since);
  return { due: answered || shippedSince || (at !== null && at <= now), at, after_ship: owner.after_ship, waiting: null };
}

// The tickets of initiative `id` among `tickets` (`speck status --json`'s) that have shipped: { id, finished }.
export const shippedOf = (tickets, id) => tickets.filter(t => t.status === 'done' && t.initiative === id && t.ship?.running !== true && Number.isFinite(Date.parse(t.finished))).map(t => ({ id: String(t.id), finished: t.finished }));

// ---------- what speck status says ----------

const utc = ms => `${new Date(ms).toISOString().slice(0, 16).replace('T', ' ')} UTC`;

// `owner` as `speck status --json` gives it for initiative `it`: its settings, whether a round is running, the last
// round, when the next is due and, when one is waiting, why. Null when it has no owner. `shipped` as ownerDue takes.
// 0796: `busy` as ownerDue takes it.
export function ownerView(repo, it, shipped, now = Date.now(), busy = []) {
  const owner = it.owner ?? ownerOf({});
  if (!owner.agent) return null;
  const rounds = readRounds(repo, it.id), r = runningRound(repo), last = rounds[0] ?? null, d = ownerDue(it, rounds, shipped, now, busy, newAnswers(repo, it.id));
  const running = !!r && r.initiative === it.id;
  let waiting = d.waiting;
  if (!running && d.due && r) waiting = `the round of initiative "${r.initiative}" is running, and one runs at a time`;
  return {
    ...owner, running, running_since: running ? r.started : null,
    last: last ? { started: last.started, finished: last.finished ?? null, result: last.result, why: last.why ?? null, tickets: Array.isArray(last.tickets) ? last.tickets : [] } : null,
    due_now: !running && d.due, next_due: running ? null : d.due ? new Date(now).toISOString() : d.at === null ? null : new Date(d.at).toISOString(),
    waiting: running ? null : waiting,
  };
}

// The same in a line, for `speck status` and `speck initiative show`.
export function ownerLine(o) {
  if (!o) return '';
  const on = [o.model, o.effort].filter(Boolean).join(', '), parts = [`Owner: ${o.agent}${on ? ` (${on})` : ''}`];
  // 0794: its standing approval, with any limits
  if (o.ready) parts.push(`sets its own tickets ready${[o.max_open != null ? `, at most ${o.max_open} open` : '', o.max_per_week != null ? `, ${o.max_per_week} a week` : ''].join('')}`);
  if (o.running) parts.push(`a round is running, since ${utc(Date.parse(o.running_since))}`);
  if (o.last) parts.push(`last round ${utc(Date.parse(o.last.started))}: ${o.last.result}${o.last.tickets.length ? `, tickets ${o.last.tickets.join(', ')}` : ', no tickets'}`);
  else if (!o.running) parts.push('no rounds yet');
  if (o.waiting) parts.push(`waiting: ${o.waiting}`);
  else if (o.due_now) parts.push('next round due now');
  else if (!o.running) {
    const when = [o.next_due ? utc(Date.parse(o.next_due)) : '', o.after_ship ? 'after its next ticket ships' : ''].filter(Boolean).join(' or ');
    if (when) parts.push(`next round ${when}`);
  }
  return parts.join(' · ');
}

// A ticket `speck new` makes in a round, with a line in its Notes saying its initiative's owner made it.
export function roundTicketText(text, initiative, env = process.env) {
  if (!inAnyRound(env)) return text;
  return text.replace(/^## Notes\n(<!--.*-->\n)?/m, m => `${m}- Made by the owner of initiative "${initiative}" in its round of ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC.\n`);
}
