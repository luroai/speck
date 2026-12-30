// 0810: the questions an initiative's owner asks the user. In its round it asks one with `speck owner ask`, or takes one
// back with `speck owner withdraw`. Each counts under Needs you until the user answers it with `speck owner answer`, which
// makes the next round due, and that round's brief gives the owner the answer. They're kept in the main checkout's
// speck/.cache/owners/<initiative>.questions.json, answered and withdrawn ones too, so no number is ever used again.
// This module keeps and shows them, importing little, as much else imports it. The commands are owner-ask.mjs's.
import fs from 'node:fs';
import path from 'node:path';
import { SpeckError } from './core.mjs';
import { sharedCacheDir } from './turns.mjs';

// ---------- the record ----------

const fileOf = (repo, id) => path.join(sharedCacheDir(repo, 'owners'), `${id}.questions.json`);

// Every question of initiative `id`, oldest first: { number, question, recommendation, other_options, why, needs_person,
// asked_at, round, state }, `round` being the token of the round that asked it and state waiting, answered (with answer,
// answered_at and, once a finished round was given it, given_at) or withdrawn (with withdrawn_round). 0811: one the
// project's director answered has answered_by 'director' and answer_why, its reason. 0816: one whose recommended option
// raises a limit has sets, { setting, from, to }, sets_commit, the base branch's commit when it was asked, and raised: true once the director's answer has raised it.
// 0820: one whose recommended option marks the initiative done has sets from active to done, and closed: true once it has.
// 0821: one whose recommended option sets a draft ready has sets, { setting: 'ready', ticket, from, to }, sets_text, the
// draft's fingerprint when it was asked, in place of sets_commit, and readied: true once the director's answer has.
// 0827: one whose answer from the director the user overruled has the user's answer and answered_at, no answered_by, and
// overruled, { answer, why, at }, the director's, with put_back, the change put back, or left, why it wasn't.
// 0835: one the director marked the same as an earlier answer of its has same_as, { ref, at }, and idea_note, the note that led to.
function readAll(repo, id) {
  const file = fileOf(repo, id);
  let text;
  try { text = fs.readFileSync(file, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return []; throw unreadable(file, e.code || e.message); }
  let v = null;
  try { v = JSON.parse(text); } catch { /* said below */ }
  if (!Array.isArray(v) || !v.every(whole)) throw unreadable(file, 'it isn\'t a list of questions');
  return v;
}
const whole = q => !!q && typeof q === 'object' && Number.isInteger(q.number) && ['question', 'recommendation', 'why', 'state'].every(k => typeof q[k] === 'string') && Array.isArray(q.other_options);
const unreadable = (file, why) => new SpeckError(`speck/.cache/owners/${path.basename(file)} can't be read (${why}), so nothing changed. Mend it, or move it away to start the initiative's questions afresh.`);
// For what only shows them: none when they can't be read.
const readShown = (repo, id) => { try { return readAll(repo, id); } catch { return []; } };
export { readShown as allQuestions }; // 0811

// Changes initiative `id`'s questions with change(all), which gives { all, out } or throws, one writer at a time, as the
// user may answer while a round asks. Returns `out`. A lock left for over 10 seconds by a process that ended is cleared.
export function update(repo, id, change) {
  const file = fileOf(repo, id), lock = `${file}.lock`, end = Date.now() + 15000;
  for (;;) {
    try { fs.mkdirSync(lock); break; } catch (e) { if (e.code !== 'EEXIST') throw new SpeckError(`Couldn't change initiative "${id}"'s questions (${e.code || e.message}), so nothing changed.`); }
    try { if (Date.now() - fs.statSync(lock).mtimeMs > 10000) { fs.rmdirSync(lock); continue; } } catch { /* gone: try again */ }
    if (Date.now() > end) throw new SpeckError(`Something else is changing initiative "${id}"'s questions, so nothing changed. Try again in a moment.`);
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20);
  }
  const tmp = `${file}.${process.pid}.tmp`;
  try {
    const { all, out } = change(readAll(repo, id));
    try { fs.writeFileSync(tmp, `${JSON.stringify(all, null, 2)}\n`); fs.renameSync(tmp, file); } catch (e) { throw new SpeckError(`Couldn't save initiative "${id}"'s questions (${e.code || e.message}), so nothing changed.`); }
    return out;
  } finally { fs.rmSync(tmp, { force: true }); try { fs.rmdirSync(lock); } catch { /* already gone */ } }
}

// `all` with its waiting question `number` changed by `to`. Refuses one that isn't waiting.
export function changeWaiting(all, id, number, to) {
  const q = all.find(x => x.number === number);
  if (!q) throw new SpeckError(`Initiative "${id}" has no question ${number}, so nothing changed.`);
  if (q.state !== 'waiting') throw new SpeckError(`Question ${number} of initiative "${id}" isn't waiting for an answer: it was ${q.state === 'answered' ? `answered${byDirector(q) ? ' by the director' : ''}, "${q.answer}"` : 'withdrawn'}. Nothing changed.`);
  const changed = { ...q, ...to(q) };
  return { all: all.map(x => (x === q ? changed : x)), out: changed };
}

// ---------- what shows them ----------

const byDirector = q => q.answered_by === 'director'; // 0811
// 0827: the answer the director gave question `q`, { answer, why, at }, overruled since or not, or null.
export const directorsAnswer = q => (q.state !== 'answered' ? null : byDirector(q) ? { answer: q.answer, why: q.answer_why, at: q.answered_at } : q.overruled ?? null);
export const answerCommand = (id, number) => `speck owner answer ${id} ${number} "<your answer>"`;
// What the round is told of an answer the user overruled: the director's, and what became of the change it made.
const overruledSays = ({ overruled: o, readied, sets }) => ` The director had answered: ${o.answer} (its reason: ${o.why}). ${o.put_back ? `Put back: ${o.put_back}.` : o.left ? `Not put back: ${o.left}.` : 'That had changed nothing, so nothing was put back.'}${readied === true && sets ? ` Only the user can set ticket ${sets.ticket} ready now.` : ''}`;
// 0816: the change a question names, in words, and what's said of it beside the recommended option, or ''.
export const setsText = s => `${s.setting} from ${s.from} to ${s.to}`;
export const closes = q => q.sets?.setting === 'status'; // 0820: marks the initiative done, rather than raising a limit
export const readies = q => q.sets?.setting === 'ready'; // 0821: sets a draft ready
export const setsSays = q => (q.sets ? `${closes(q) ? 'marks the initiative done' : readies(q) ? `sets ticket ${q.sets.ticket} ready` : `raises ${setsText(q.sets)}`} when the director chooses it` : '');
const recommended = q => `${q.recommendation}${q.sets ? ` (${setsSays(q)})` : ''}`;
// 0820: only an active initiative has rounds, so one told of a closing has been made active again.
const raisedSays = q => (q.closed === true ? ' That marked the initiative done, and it has been made active again since, so it isn\'t finished.' : q.readied === true && q.sets ? ` That set ticket ${q.sets.ticket} ready.` : q.raised === true && q.sets ? ` ${q.sets.setting} is now ${q.sets.to}, raised from ${q.sets.from}.` : '');

// Initiative `it`'s ({ id, title }) waiting questions, as `speck status --json` gives them, oldest first.
export const waitingQuestions = (repo, it) => readShown(repo, it.id).filter(q => q.state === 'waiting').map(q => ({
  initiative: it.id, initiative_title: it.title, number: q.number, question: q.question, recommendation: q.recommendation, other_options: q.other_options, why: q.why,
  needs_person: q.needs_person === true, ...(q.sets ? { sets: q.sets } : {}), asked_at: q.asked_at, command: answerCommand(it.id, q.number) }));

// Those that need the user, from `speck status --json`'s `initiatives`: the active ones' only. 0811: not one the
// project's director is to answer, or is answering (withDirector).
export const questionsOf = initiatives => (Array.isArray(initiatives) ? initiatives : []).filter(i => i && i.status === 'active').flatMap(i => (Array.isArray(i.questions) ? i.questions : [])).filter(forUser);
export const forUser = q => q.director_will !== true;
// Why the director left one with the user, or ''.
export const leftSays = q => (q.director_left ? `The director ${q.director_left.handed ? 'left it to you' : 'didn\'t answer it, so it waits for you'}: ${q.director_left.why}` : '');
// What `speck status` says of one that's the director's.
export const directorsLines = q => [`  The director will answer question ${q.number} of initiative "${q.initiative}" (${q.initiative_title}): ${q.question}`, `    To answer it first: ${q.command}`];
// What one says after its question: its options, its reason, that it needs a person, and the command that answers it.
export const questionFactsOf = q => [`Recommended: ${recommended(q)}`, `Other options: ${q.other_options.join('; ')}`, `Why: ${q.why}`, ...(q.needs_person ? ['It needs a person: paying, a password or signing in as you'] : []), ...(leftSays(q) ? [leftSays(q)] : [])];
export const questionLines = q => [`  Needs you: the owner of initiative "${q.initiative}" (${q.initiative_title}) asks, question ${q.number}: ${q.question}`,
  ...questionFactsOf(q).map(l => `    ${l}`), `    Answer with ${q.command}`];

// ---------- the round ----------

const undelivered = q => q.state === 'answered' && !q.given_at;
// When each answer no finished round has been given was given (ms), for ownerDue.
export const newAnswers = (repo, id) => readShown(repo, id).filter(undelivered).map(q => Date.parse(q.answered_at)).filter(Number.isFinite);

// What a round starts with: { waiting, answers }, every waiting question and every answer no finished round has been given.
export function forRound(repo, id) {
  const all = readShown(repo, id);
  return { waiting: all.filter(q => q.state === 'waiting'), answers: all.filter(undelivered) };
}
// The brief's part on them, or '' when there are none.
export function briefQuestions({ waiting, answers }) {
  const options = q => `Recommended: ${recommended(q)}. Other options: ${q.other_options.join('; ')}.`;
  return [
    ...(answers.length ? ['The answers to your questions, new since your last finished round:', ...answers.map(q => `- Question ${q.number}: ${q.question} ${options(q)} ${byDirector(q) ? `The director answered: ${q.answer} (its reason: ${q.answer_why})${raisedSays(q)}` : q.overruled ? `The user overruled the director, and answered: ${q.answer}.${overruledSays(q)}` : `The user answered: ${q.answer}`}`)] : []), // 0811, 0827
    ...(waiting.length ? ['Your questions still waiting for an answer:', ...waiting.map(q => `- Question ${q.number}: ${q.question} ${options(q)}`)] : []),
  ].join('\n');
}

// The lines the entry of the round `token`, which started with `given` (its answers), gets: what it asked, what it
// withdrew and the answers it was given.
export function entryQuestions(repo, id, token, given) {
  const all = readShown(repo, id);
  return [...all.filter(q => q.round === token).map(q => `- Asked (${q.number}): ${q.question} Recommended: ${recommended(q)}. Other options: ${q.other_options.join('; ')}.`),
    ...all.filter(q => q.withdrawn_round === token).map(q => `- Withdrew (${q.number}): ${q.question}`),
    ...given.map(q => `- Given ${byDirector(q) ? 'the director\'s' : 'your'} answer to (${q.number})${q.overruled ? ', overruling the director\'s' : ''}: ${q.question} Answer: ${q.answer}${q.overruled ? `.${overruledSays(q)}` : byDirector(q) && raisedSays(q) ? `.${raisedSays(q)}` : ''}`)];
}

// Marks `given`, the answers a finished round started with, so no later round is given them again. 0827: not one
// the user has overruled meanwhile, which that round never saw.
export function markGiven(repo, id, given, now = new Date()) {
  if (!given.length) return;
  const same = q => given.some(g => g.number === q.number && g.answered_at === q.answered_at && g.answer === q.answer);
  update(repo, id, all => ({ all: all.map(q => (same(q) && undelivered(q) ? { ...q, given_at: now.toISOString() } : q)) }));
}
