// 0811: the questions initiatives' owners ask (owner-questions.mjs), as the project's director sees them: which it's to
// answer, which it left with the user, and the answers it gave. speck run's side is in director-run.mjs and the commands
// in director-answer.mjs. Its record of runs (director-board.mjs) names one <initiative>#<number>, never a ticket's id.
import crypto from 'node:crypto';
import path from 'node:path';
import { directorActs, readAct, readDirectorState } from './director-board.mjs';
import { allQuestions, answerCommand, directorsAnswer, readies } from './owner-questions.mjs';
import { findTicket, sh } from './core.mjs'; // 0821
import { ownerTickets, readRounds, runningRound } from './owner.mjs';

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

// 0827: one the user has overruled since included, as the director still gave it.
const byDirector = (all, now) => all.filter(q => { const a = directorsAnswer(q); return !!a && now - Date.parse(a.at) < WEEK_MS; });
// Why it may give initiative `id`, with every question `all`, no more answers for now, or null.
export const fullUp = (id, all, now = Date.now()) => (byDirector(all, now).length >= MAX_OWNER_ANSWERS ? `the director has already answered ${MAX_OWNER_ANSWERS} of initiative "${id}"'s questions in the last seven days` : null);

// 0821: what `git status` says of `file` in the checkout `at`: '' when it's committed as it is now.
export const gitSays = (at, file) => { const s = sh('git', ['status', '--porcelain', '--untracked-files=all', '--', path.relative(at, file)], { cwd: at }); return s.status === 0 ? s.stdout.trim() : '??'; };
const ticketOf = (at, id) => { try { return findTicket(at, id); } catch { return null; } };

// Whether the round that asked question `q` of initiative `id` is still running, with its tickets not committed yet.
export const roundGoing = (at, q) => typeof q.round === 'string' && runningRound(at)?.token === q.round;

// Why question `q` can't go to the director though its round has ended, or null: the ticket it names, or one its round
// made, has something not committed, as when that round couldn't commit. Once it's all committed, it can.
export function notCommitted(at, id, q) {
  const asked = Date.parse(q.asked_at), round = readRounds(at, id).find(r => Date.parse(r.started) <= asked && asked <= Date.parse(r.finished));
  const made = (Array.isArray(round?.tickets) ? round.tickets : []).map(String).filter(x => ownerTickets(at, id).includes(x));
  const loose = [...new Set([q.sets.ticket, ...made])].filter(x => {
    const t = ticketOf(at, x);
    return !!t && !!gitSays(at, t.file);
  });
  return loose.length ? `ticket${loose.length === 1 ? '' : 's'} ${loose.join(', ')} ${loose.length === 1 ? 'isn\'t' : 'aren\'t'} committed as ${loose.length === 1 ? 'it is' : 'they are'} now, so the director can't be asked to set ${q.sets.ticket} ready` : null;
}

// Initiative `it`'s waiting questions `asked` (waitingQuestions), each with director_will when the director is to answer
// it or is answering it, or director_left, { why, at, handed }, when it's the user's after all. One with neither is the
// user's as if there were no director, as is every one while the initiative has no owner to act on an answer. 0821: one that
// names a draft whose round has ended without committing it is the user's until it's committed.
export function withDirector(repo, cfg, runs, it, asked) {
  if (!asked.length || it.status !== 'active' || !it.owner?.agent || !directorActs(repo, cfg)) return asked;
  const s = readDirectorState(runs), all = allQuestions(repo, it.id), full = fullUp(it.id, all);
  return asked.map(q => {
    if (q.needs_person) return q;
    const ref = askRef(q), key = askKeyOf(q), now = s.running?.id === ref && s.running.key === key ? s.running : null, act = now ? readAct(runs, now.token) : null;
    const left = act?.done && act.action === 'hand-over' ? { why: String(act.why), at: act.at ?? null, handed: true }
      : !now && s.left[ref]?.key === key ? { why: s.left[ref].why, at: s.left[ref].at ?? null, handed: s.left[ref].handed === true }
      : !now && s.tried[ref] !== key && full ? { why: full, at: null, handed: false }
      : !now && s.tried[ref] !== key && readies(q) ? loose(repo, it.id, all.find(x => x.number === q.number) ?? q) : null; // 0821
    return left ? { ...q, director_left: left } : now || s.tried[ref] !== key ? { ...q, director_will: true } : q;
  });
}

const loose = (repo, id, q) => { const why = roundGoing(repo, q) ? null : notCommitted(repo, id, q); return why && { why, at: null, handed: false }; }; // 0821

// The entries `decided` in `speck status --json` gets for its answers to the questions of `initiatives` in the seven days
// before `now`. 0816: `sets` is the limit its recommended option raises, `made` when the answer raised it. 0820: or the initiative's
// status, `made` when the answer marked it done, whatever the status of `initiatives` now. 0821: or a draft, `made` when the answer set it ready.
// 0827: `command` is what overrules it, and once the user has, `overruled` is their answer, when they gave it and what was put back or left.
export function directorAsksDecided(repo, initiatives, now = Date.now()) {
  return initiatives.flatMap(it => byDirector(allQuestions(repo, it.id), now).map(q => [q, directorsAnswer(q)]).map(([q, a]) => ({ id: askRef({ initiative: it.id, number: q.number }), title: it.title, option: a.answer, at: a.at, criteria_changed: false, by: 'director',
    initiative: it.id, number: q.number, question: q.question, why: a.why ?? '', other_options: askOptions(q).filter(o => o !== a.answer),
    ...(q.overruled ? { overruled: { answer: q.answer, at: q.answered_at, put_back: a.put_back ?? null, left: a.left ?? null } } : { command: answerCommand(it.id, q.number) }),
    ...(q.sets ? { sets: { ...q.sets, made: q.raised === true || q.closed === true || q.readied === true } } : {}), ...(typeof q.idea_note === 'string' ? { idea_note: q.idea_note } : {}) }))); // 0835: the idea note it led to
}
