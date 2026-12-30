// 0834: the answers of the project's director to a build's question that change how the work is checked. One is kept here
// and not taken until a second agent, of another make, agrees with it. The record is in the main checkout's run records,
// written only by speck director's commands, as a build writes its own ticket's Notes. The commands are in
// director-answer.mjs, and speck run's side in director-held-run.mjs.
import fs from 'node:fs';
import path from 'node:path';

const FILE = 'run.director-held.json'; // not <id>.json, so nothing takes it for a build's record
const object = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const usable = h => object(h) && ['key', 'option', 'why'].every(k => typeof h[k] === 'string') && Number.isFinite(Date.parse(h.at));
const secondOf = v => (object(v) && ['agree', 'hand-over'].includes(v.answer) && typeof v.why === 'string' ? v : null);

// The second agent's run in the director's record: never a ticket's id, so neither run passes for the other.
export const agreeName = id => `${id}:agree`;
export function agreeOf(name) {
  const m = String(name ?? '').match(/^(\d{4,}):agree$/);
  return m ? m[1] : null;
}
export const secondCalled = called => `second agent${called ? ` (${called})` : ''}`;

// Each ticket's kept answers, oldest first: { key, option, why, at, agent, called, make, second }, key being the
// question's and second the second agent's { answer: 'agree' | 'hand-over', why, at, agent, called, make }, or null.
function readHeld(runs) {
  let all = null;
  try { all = object(JSON.parse(fs.readFileSync(path.join(runs, FILE), 'utf8'))); } catch { /* none yet, or unreadable: nothing is held */ }
  return new Map(Object.entries(all ?? {}).map(([id, list]) => [id, (Array.isArray(list) ? list : []).filter(usable).map(h => ({ ...h, second: secondOf(h.second) }))]));
}
export const heldFor = (runs, id, key) => (readHeld(runs).get(String(id)) ?? []).find(h => h.key === key) ?? null;
// Keeps `held` for ticket `id`, in place of any kept for the same question.
export function saveHeld(runs, id, held) {
  const all = readHeld(runs), file = path.join(runs, FILE), tmp = `${file}.${process.pid}.tmp`;
  all.set(String(id), [...(all.get(String(id)) ?? []).filter(h => h.key !== held.key), held]);
  try { fs.writeFileSync(tmp, `${JSON.stringify(Object.fromEntries(all), null, 2)}\n`); fs.renameSync(tmp, file); } finally { fs.rmSync(tmp, { force: true }); }
}
// How many of its answers on ticket `id` were kept and never taken, but for the one to question `but`: a taken one is
// counted with the others.
export const heldCount = (runs, id, but = null) => (readHeld(runs).get(String(id)) ?? []).filter(h => h.second?.answer !== 'agree' && h.key !== but).length;

// ---------- whether an option changes a check ----------

const ROUNDS = /(?:\b(?:\d+|an?|one|two|three)\s+)?\b(?:more|another|further|extra|additional)\s+(?:(?:\d+|one|two|three)\s+)?(?:review\s+)?rounds?(?:\s+of\s+review)?(?![a-z])/gi;
const NAMES = /(?<![a-z])(?:(?:un|re)?(?:test|check|limit|review)(?:s|ed|ing|er|ers)?|(?:acceptance[ _-])?criteri(?:on|a)|ACs?[ _-]?\d+)(?![a-z])/i;
// The word by which an option names a test, a check, a limit, an acceptance criterion or a review, or null. `more` says
// that it allows more review rounds, whose own words don't count.
export function namesCheck(option, more = false) {
  const text = String(option).replace(/([a-z])([A-Z])/g, '$1 $2');
  return (more ? text.replace(ROUNDS, ' ') : text).match(NAMES)?.[0] ?? null;
}

// ---------- the board ----------

// Where the kept answer to question `key` of ticket `id` is, from the director's record `s`: null when none is kept,
// otherwise { second } while the second agent is to look at it or is looking, or { left } once it's the user's after all.
export function heldBoard(runs, s, id, key) {
  const held = heldFor(runs, id, key);
  if (!held) return null;
  const name = agreeName(id), choice = { option: held.option, why: held.why }, going = s.running?.id === name && s.running.key === key, gone = s.left[name];
  const left = (why, at, handed, called = '') => ({ left: { why, at: at ?? null, handed, by: 'second', called, choice } });
  if (held.second?.answer === 'hand-over') return left(held.second.why, held.second.at, true, held.second.called);
  if (!going && gone?.key === key) return left(gone.why, gone.at, false);
  if (!going && s.tried[name] === key) return left('its run ended without an answer', null, false);
  return { second: { ...choice, at: held.at } };
}

// What `speck status` says of each. The panel says the same (panel.js).
export const stopped = text => (/[.!?]$/.test(text) ? text : `${text}.`);
export const secondSays = d => `A second agent is to look at the director's choice before it's taken: ${d.option}`;
export const leftSays = left => (left.choice ? `The director chose: ${stopped(left.choice.option)} Its reason: ${stopped(left.choice.why)} It wasn't taken, so the question waits for you: ${left.handed ? `the ${secondCalled(left.called)} argued against it: ` : 'no second agent has agreed with it: '}${left.why}`
  : `The director ${left.handed ? 'left it to you' : 'didn\'t answer it, so it waits for you'}: ${left.why}`);
