// 0811: the questions initiatives' owners ask (owner-questions.mjs), as the project's director sees them: which it's to
// answer, which it left with the user, and the answers it gave. speck run's side is in director-run.mjs and the commands
// in director-answer.mjs. Its record of runs (director-board.mjs) names one <initiative>#<number>, never a ticket's id.
import crypto from 'node:crypto';
import { directorActs, readAct, readDirectorState } from './director-board.mjs';
import { allQuestions } from './owner-questions.mjs';

const WEEK_MS = 7 * 864e5;
// How many answers it may give one initiative in seven days, so an owner and it can't start each other's runs without end.
export const MAX_OWNER_ANSWERS = 5;

export const askRef = q => `${q.initiative}#${q.number}`;
// { initiative, number } from such a name, or null for anything else.
export function refOf(text) {
  const m = String(text ?? '').match(/^([a-z][a-z0-9-]*)#([1-9]\d{0,8})$/);
  return m ? { initiative: m[1], number: Number(m[2]) } : null;
}
export const askName = ({ initiative, number }) => `question ${number} of initiative "${initiative}"`;
// A key that's another when the number names another question, as when the initiative's record was started afresh.
export const askKeyOf = q => crypto.createHash('sha256').update(JSON.stringify([q.asked_at ?? '', q.question, ...(q.sets ? [q.sets] : [])])).digest('hex').slice(0, 16);
export const askOptions = q => [...new Set([q.recommendation, ...q.other_options])];

const byDirector = (all, now) => all.filter(q => q.state === 'answered' && q.answered_by === 'director' && now - Date.parse(q.answered_at) < WEEK_MS);
// Why it may give initiative `id`, with every question `all`, no more answers for now, or null.
export const fullUp = (id, all, now = Date.now()) => (byDirector(all, now).length >= MAX_OWNER_ANSWERS ? `the director has already answered ${MAX_OWNER_ANSWERS} of initiative "${id}"'s questions in the last seven days` : null);

// Initiative `it`'s waiting questions `asked` (waitingQuestions), each with director_will when the director is to answer
// it or is answering it, or director_left, { why, at, handed }, when it's the user's after all. One with neither is the
// user's as if there were no director, as is every one while the initiative has no owner to act on an answer.
export function withDirector(repo, cfg, runs, it, asked) {
  if (!asked.length || it.status !== 'active' || !it.owner?.agent || !directorActs(repo, cfg)) return asked;
  const s = readDirectorState(runs), full = fullUp(it.id, allQuestions(repo, it.id));
  return asked.map(q => {
    if (q.needs_person) return q;
    const ref = askRef(q), key = askKeyOf(q), now = s.running?.id === ref && s.running.key === key ? s.running : null, act = now ? readAct(runs, now.token) : null;
    const left = act?.done && act.action === 'hand-over' ? { why: String(act.why), at: act.at ?? null, handed: true }
      : !now && s.left[ref]?.key === key ? { why: s.left[ref].why, at: s.left[ref].at ?? null, handed: s.left[ref].handed === true }
      : !now && s.tried[ref] !== key && full ? { why: full, at: null, handed: false } : null;
    return left ? { ...q, director_left: left } : now || s.tried[ref] !== key ? { ...q, director_will: true } : q;
  });
}

// The entries `decided` in `speck status --json` gets for its answers to the questions of `initiatives` in the seven days
// before `now`. 0816: `sets` is the limit its recommended option raises, `made` when the answer raised it. 0820: or the initiative's
// status, `made` when the answer marked it done, whatever the status of `initiatives` now.
export function directorAsksDecided(repo, initiatives, now = Date.now()) {
  return initiatives.flatMap(it => byDirector(allQuestions(repo, it.id), now).map(q => ({ id: askRef({ initiative: it.id, number: q.number }), title: it.title, option: q.answer, at: q.answered_at, criteria_changed: false, by: 'director',
    initiative: it.id, number: q.number, question: q.question, why: q.answer_why ?? '', other_options: askOptions(q).filter(o => o !== q.answer),
    ...(q.sets ? { sets: { ...q.sets, made: q.raised === true || q.closed === true } } : {}) })));
}
