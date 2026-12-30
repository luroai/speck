// 0807: what the project's director is doing about blocked questions, for the board, `speck status` and speck run: the
// question each blocked ticket asks, the line an answer leaves in the ticket's Notes, and speck run's record of the
// director's runs. The commands that answer are in director-answer.mjs, and speck run's side in director-run.mjs.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { contentLines } from './core.mjs';
import { directorOn, directorView } from './director-page.mjs';
import { questionFacts } from './question-facts.mjs';
import { heldBoard } from './director-held.mjs'; // 0834

// Whether the director is on and its page has no problem, so that it answers blocked questions and `watch` doesn't.
export const directorActs = (repo, cfg) => directorOn(cfg) && !directorView(repo, cfg).problems.length;

// How many answers it may give on one ticket.
export const MAX_ANSWERS = 3;

// ---------- the line in the Notes ----------

const minute = at => `${new Date(at).toISOString().slice(0, 16).replace('T', ' ')} UTC`;
// 0828: `stuck` when the question was speck's own, about stuck work.
export const answeredLine = (option, why, at, stuck = false) => `- The director answered${stuck ? ' speck\'s question' : ''}: ${option} (${minute(at)}). Why: ${why}`;
const LINE = /^\s*[-*]\s+The director answered( speck's question)?: (.+?) \((\d{4}-\d\d-\d\d) (\d\d:\d\d) UTC\)\. Why: (.*)$/;
// Each answer among a ticket's Notes `lines`, oldest first: { option, at, why }, with stuck: true for one to speck's own question.
export function directorAnswers(lines) {
  return (Array.isArray(lines) ? lines : []).flatMap(line => {
    const m = typeof line === 'string' ? line.match(LINE) : null, at = m ? Date.parse(`${m[3]}T${m[4]}:00Z`) : NaN;
    return Number.isFinite(at) ? [{ option: m[2], at: new Date(at).toISOString(), why: m[5].trim(), ...(m[1] ? { stuck: true } : {}) }] : [];
  });
}

// ---------- the question ----------

const STOPPED = /^Stopped by you on \d{4}-\d\d-\d\d\.$/; // what speck stop leaves (run.mjs), which asks nothing
// The question parsed ticket `t` is blocked on, as the director was started for it: its facts and a key that changes when
// the question does, or when the ticket blocks again. null when it isn't blocked on one.
export function questionOf(t) {
  if (t.fm.status !== 'blocked') return null;
  const lines = contentLines(t.sections['blocked question']);
  if (!lines.length || STOPPED.test(lines.join(' '))) return null;
  return { lines, facts: questionFacts(lines), key: crypto.createHash('sha256').update(JSON.stringify([String(t.fm.blocked_at ?? ''), lines])).digest('hex').slice(0, 16) };
}

// ---------- speck run's record ----------

// Neither is <id>.json, so nothing that reads the runs folder's build records takes one for one.
const STATE = 'run.director.json';
const actFile = (runs, token) => path.join(runs, `run.director-act.${token}.json`);
const readObject = file => { try { const v = JSON.parse(fs.readFileSync(file, 'utf8')); return v && typeof v === 'object' && !Array.isArray(v) ? v : null; } catch { return null; } };

// { running: { id, token, pid, key, agent, started, command } | null, tried: { <id>: key }, left: { <id>: { key, why, at,
// handed } } }: the run going now, the question each ticket's last run was for, and each question left with the user,
// `handed` when the director handed it over. 0832: and sorted: { at, given }, when a run to sort the ideas inbox last
// started, or couldn't, and the key of each note such a run has been given. 0833: and `waits`, the key of each it was
// refused a ticket for only because there was no room, which is given again once there is.
export function readDirectorState(runs) {
  const s = readObject(path.join(runs, STATE)) ?? {}, r = s.running;
  const map = (v, ok) => Object.assign(Object.create(null), Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).filter(([, x]) => ok(x))));
  const keys = v => (Array.isArray(v) ? v : []).filter(k => typeof k === 'string');
  const sorted = s.sorted && typeof s.sorted === 'object' ? s.sorted : {};
  return { sorted: { at: typeof sorted.at === 'string' ? sorted.at : null, given: keys(sorted.given), waits: keys(sorted.waits) }, running: r && typeof r === 'object' && typeof r.id === 'string' && typeof r.token === 'string' && /^[\w-]+$/.test(r.token) ? r : null,
    tried: map(s.tried, x => typeof x === 'string'), left: map(s.left, x => x && typeof x === 'object' && typeof x.key === 'string' && typeof x.why === 'string') };
}
export function saveDirectorState(runs, s) {
  const file = path.join(runs, STATE), tmp = `${file}.${process.pid}.tmp`;
  try { fs.writeFileSync(tmp, `${JSON.stringify(s, null, 2)}\n`); fs.renameSync(tmp, file); } finally { fs.rmSync(tmp, { force: true }); }
}

// The one thing the run `token` did, { action, option?, why, at, done }: written before it changes the ticket, only if
// it isn't there yet, so a second command in the run is refused even at the same moment, and marked done once it has.
export const readAct = (runs, token) => readObject(actFile(runs, token));
export const claimAct = (runs, token, act) => fs.writeFileSync(actFile(runs, token), `${JSON.stringify(act)}\n`, { flag: 'wx' });
export const finishAct = (runs, token, act) => fs.writeFileSync(actFile(runs, token), `${JSON.stringify({ ...act, done: true })}\n`);
export const dropAct = (runs, token) => fs.rmSync(actFile(runs, token), { force: true });

// ---------- the board ----------

// What the board gives for each parsed ticket: a function of the ticket, for one reading of the board. blocked_needs_person
// and blocked_question_key are the question's; director_will is whether the director is to answer it, or is answering it now;
// director_left is why it's the user's after all, { why, at, handed }; and director_took is every answer it gave.
// 0834: director_choice is its answer a second agent is to look at, { option, why, at }, and director_left then has `choice`,
// the answer that wasn't taken, `by` 'second' and what that agent is `called`.
export function directorBoard(repo, cfg, runs) {
  const acts = directorActs(repo, cfg), s = acts ? readDirectorState(runs) : null;
  const facts = t => {
    const q = questionOf(t), id = String(t.fm.id), mine = !!q && !(q.facts.checkInApp ?? '');
    const held = acts && mine ? heldBoard(runs, s, id, q.key) : null; // 0834
    let left = held?.left ?? null;
    if (acts && mine && !held) {
      const now = s.running?.id === id && s.running.key === q.key ? s.running : null, act = now ? readAct(runs, now.token) : null;
      if (act?.done && act.action === 'hand-over') left = { why: String(act.why), at: act.at ?? null, handed: true };
      else if (!now && s.left[id]?.key === q.key) left = { why: s.left[id].why, at: s.left[id].at ?? null, handed: s.left[id].handed === true };
    }
    const over = acts && mine && !held && !left && s.tried[id] === q.key && !(s.running?.id === id && s.running.key === q.key);
    return { blocked_needs_person: q?.facts.needsPerson === true, blocked_question_key: q?.key ?? null, director_will: acts && mine && !left && !over, director_left: left, director_choice: held?.second ?? null, director_took: directorAnswers(t.sections?.notes) };
  };
  return { acts, facts };
}

// The entries `decided` in `speck status --json` gets for its answers in the 7 days before `now`, from board entries.
// `changed` says whether an entry's criteria changed, and `callsOf(id)` gives what's kept of each choice made for a ticket.
export function directorDecided(entries, changed, callsOf, now = Date.now()) {
  return entries.flatMap(e => {
    const recent = (e.director_took ?? []).filter(w => now - Date.parse(w.at) <= 7 * 864e5);
    if (!recent.length) return [];
    const criteria_changed = changed(e) === true, calls = callsOf(e.id).filter(c => c.by === 'director');
    return recent.map(w => {
      const i = calls.findIndex(c => c.option === w.option && c.at.slice(0, 16) === w.at.slice(0, 16)), call = i < 0 ? null : calls.splice(i, 1)[0];
      return { id: e.id, title: e.title, option: w.option, at: w.at, criteria_changed, by: 'director', question: call?.question ?? null, why: w.why, other_options: call?.other_options ?? [], ...(call?.second ? { second: call.second } : {}), ...(call?.idea_note ? { idea_note: call.idea_note } : {}) }; // 0834: the second agent that agreed with it. 0835: the idea note it led to
    });
  });
}
