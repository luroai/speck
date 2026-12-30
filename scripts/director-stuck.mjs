// 0828: the questions speck's agent asks about stuck work (`speck watch ask`), as the project's director sees them: which
// it's to answer and which it left with you. Its runs are named <id>:stuck in the director's record (director-board.mjs),
// as one ticket can have a build's question and one of these over time. speck run's side is in director-stuck-run.mjs and
// the answer in director-stuck-act.mjs.
import { directorActs, directorAnswers, readAct, readDirectorState } from './director-board.mjs';
import { askOptionsOf } from './watch-ask.mjs';
import { askKey, readReplies } from './foreman-answer.mjs';
import { callsOf } from './go-with.mjs';
import { heldCount } from './director-held.mjs'; // 0834
import { readAgentState } from './foreman-agent.mjs';

export const stuckName = id => `${id}:stuck`;
export function stuckOf(name) {
  const m = String(name ?? '').match(/^(\d{4,}):stuck$/);
  return m ? m[1] : null;
}

// Whether the director is to be asked about question `q` (agentView's) of a ticket at `status`: one with options, about a
// ticket that isn't blocked, as a blocked one's was asked while checking the app, which the director can't look at.
// One with no time that can be read can't be answered by a command, so it's yours.
const forDirector = (q, status) => status !== 'blocked' && askOptionsOf(q).length > 0 && Number.isFinite(Date.parse(q.at));

// agentView's `view` with the questions the director is to answer, or is answering, moved from asks to director_asks, and
// each one it left with you given director_left, { why, at, handed }. While the director doesn't act, it's `view` as it is.
export function withDirectorAsks(repo, cfg, runs, view, tickets) {
  if (!directorActs(repo, cfg)) return view;
  const statusOf = new Map((Array.isArray(tickets) ? tickets : []).map(t => [String(t.id), t.status]));
  // Its answers speck run hasn't carried out yet: those builds are about to carry on, so they don't need you.
  const done = new Set(readAgentState(runs).answered);
  const going = readReplies(runs).filter(r => r.by === 'director' && r.carry === 'resume' && !done.has(r.key) && statusOf.get(r.id) === r.status).map(r => r.id);
  const s = readDirectorState(runs), asks = [], theirs = [];
  for (const q of view.asks) {
    const name = stuckName(q.id), key = askKey(q.id, q.at);
    if (!forDirector(q, statusOf.get(q.id))) { asks.push(q); continue; }
    const now = s.running?.id === name && s.running.key === key ? s.running : null, act = now ? readAct(runs, now.token) : null, gone = now ? null : s.left[name];
    const left = act?.done && act.action === 'hand-over' ? { why: String(act.why), at: act.at ?? null, handed: true }
      : gone?.key === key ? { why: gone.why, at: gone.at ?? null, handed: gone.handed === true } : null;
    if (left) asks.push({ ...q, director_left: left });
    else if (now || s.tried[name] !== key) theirs.push(q);
    else asks.push(q);
  }
  return { ...view, asks, ...(theirs.length ? { director_asks: theirs } : {}), ...(going.length ? { resuming: [...new Set([...view.resuming, ...going])] } : {}) };
}

// Its answers to speck's questions about ticket `id`, as callsOf gives those to a build's.
export const stuckCalls = (runs, id) => readReplies(runs).filter(r => r.id === id && r.by === 'director' && r.action === 'answer')
  .map(r => ({ question: r.question || null, option: r.text, other_options: askOptionsOf(r).filter(o => o !== r.text), at: r.at, by: 'director' }));

// How many answers it has given on ticket `id`, whose Notes are `notes`: to its build's questions and to these. 0834: and
// those kept for a second agent and not taken, but for the one to question `but`.
export const givenOn = (runs, id, notes, but = null) => Math.max(directorAnswers(notes).length, callsOf(runs, id).filter(c => c.by === 'director').length + stuckCalls(runs, id).length) + heldCount(runs, id, but);
