// 0595: what the bridge (0596) shows of one speck panel, from the board and status its /api/state is made of: its status
// word, how many tickets are building, queued and need you, what needs you, and what it shipped and spent in the last 7 days.
import { sumParts } from './spend.mjs';
import { buildTimes, LAST_SHIPPED } from './long-build.mjs';
import { questionsForYou, stoppedForYou } from './foreman.mjs';
import { questionFactsOf } from './owner-questions.mjs'; // 0810
import { projectLine, stationOf } from './panel-line.mjs';
import { isDirectorsAsk } from './watch-ask.mjs'; // 0828
import { autoShipFailed, carriedOn } from './carried-on.mjs'; // 0781

const WEEK_MS = 7 * 864e5;
const list = v => (Array.isArray(v) ? v : []);
const text = v => (typeof v === 'string' ? v : '');
const time = v => { const n = typeof v === 'string' ? Date.parse(v) : NaN; return Number.isFinite(n) ? n : null; };
const shipping = t => !!t.ship && typeof t.ship === 'object' && t.ship.running === true;

// Whether an approved ticket is waiting for you at Ship, as the page's model has it (to_ship, or a ship_hint on one whose
// auto-ship didn't finish). Nothing ships one auto_ship doesn't cover, or any while speck run is off.
function atShip(t, tickets, runOn, agent) {
  if (t.status !== 'approved' || shipping(t)) return false;
  // 0709: one built on a ticket that hasn't shipped (ships_after) waits for that one, not for you.
  if (runOn && t.director_ship?.will === true) return false; // 0830: the director's and a second agent's to decide
  if (runOn && isDirectorsAsk(agent, t.id)) return false; // 0828: nor while the director is to answer speck's question about it
  if (!autoShipFailed(t)) return !(typeof t.ships_after === 'string' && t.ships_after) && (t.auto_ship !== true || !runOn);
  // Unless speck run carries it on: handed back to its build since, which is at work on it or has other tickets on their way.
  return carriedOn(t, tickets, runOn) === null;
}

// `board` is speck status --json's data, `foreman` foremanView's and `run` panelRunState's. Each thing that needs you is
// { id, title, why, detail }, why being 'question', 'manager' (the engineering manager's question), 'ship' or 'high_risk'
// (waiting at Ship, and high risk), and detail the question's words. Blocked questions count as the status word counts them.
// 0697: so do 'stopped' (a build stopped that nothing will carry on, 0616) and 'full_suite' (the full suite failing on the
// base branch with no fix ticket on its way, 0630), its id '', and detail its failing tests or its exit code.
// 0749: and 'bare_main', the main checkout not a work tree, its id '' too. 0810: and 'owner_question'.
// 0764: and `line`, the factory floor's (panel-line.mjs), from `facts`, lineFacts', with the tickets at Ship: each
// approved one its build doesn't have back, or being shipped, and whether it waits for you, as Needs you counts it.
export function projectSummary({ board, foreman, run, now = Date.now(), facts = null }) {
  const tickets = list(board && board.tickets).filter(t => t && typeof t === 'object');
  const f = foreman && typeof foreman === 'object' ? foreman : {}, runOn = !!(run && run.on), since = now - WEEK_MS;
  const blocked = list(f.blocked).filter(b => b && typeof b === 'object'), byId = new Map(tickets.map(t => [String(t.id), t]));
  const questions = questionsForYou(blocked, f.fixing).map(b => ({ id: String(b.id), title: text(b.title), why: 'question', detail: text(b.question) }));
  const manager = list(f.agent && f.agent.asks).filter(a => a && byId.has(String(a.id)) && !blocked.some(b => String(b.id) === String(a.id)))
    .map(a => ({ id: String(a.id), title: text(byId.get(String(a.id)).title), why: 'manager', detail: text(a.question) }));
  const ship = tickets.filter(t => atShip(t, tickets, runOn, f.agent)).map(t => ({ id: String(t.id), title: text(t.title), why: t.risk === 'high' ? 'high_risk' : 'ship', detail: '' }));
  const asks = list(f.agent && f.agent.asks).filter(a => a && typeof a === 'object').map(a => String(a.id));
  const stopped = tickets.filter(t => stoppedForYou(t, { on: runOn, fixing: f.fixing, agent: f.agent }) && !asks.includes(String(t.id)))
    .map(t => ({ id: String(t.id), title: text(t.title), why: 'stopped', detail: '' }));
  const full = f.full && typeof f.full === 'object' && typeof f.full.commit === 'string' && !f.full.fixing ? f.full : null, failing = full ? list(full.tests).map(String) : [];
  const suite = full ? [{ id: '', title: `Full suite fails on ${text(full.base) || text(f.base) || 'the base branch'}`, why: 'full_suite',
    detail: `${full.commit.slice(0, 7)} · ${failing.length ? failing.join('; ') : `exit code ${Number.isInteger(full.status) ? full.status : 1}, and its output names no failing tests`}` }] : [];
  // 0749: a main checkout that isn't a work tree, first, its id '' and detail the command that sets it back.
  const b = f.bare_main && typeof f.bare_main === 'object' && typeof f.bare_main.command === 'string' ? f.bare_main : null;
  const bare = b ? [{ id: '', title: 'Main checkout isn\'t a work tree', why: 'bare_main', detail: `Set it back with ${b.command}` }] : [];
  // 0810: each question an initiative's owner asks you, its id '' too.
  const asked = list(f.owner_questions).map(q => ({ id: '', title: text(q.question), why: 'owner_question', detail: [`${q.initiative_title} (${q.initiative}), question ${q.number}`, ...questionFactsOf(q), `Answer with ${q.command}`].join(' · ') }));
  const needs = [...bare, ...asked, ...questions, ...manager, ...stopped, ...suite, ...ship];
  const building = tickets.filter(t => t.status === 'building' || t.status === 'reviewing').length;
  // 0579: speck's mood from the board, for its face: asleep while speck run is off, asking while anything needs you,
  // focused while a build is building or reviewing or a ticket is shipping, otherwise watching.
  const busy = !!(building || list(f.building).length || (f.ship && f.ship.running) || tickets.some(shipping));
  const mood = !runOn ? 'asleep' : needs.length ? 'asking' : busy ? 'focused' : 'watching';
  const spent = sumParts(tickets.flatMap(t => list(t.recent_spend)).filter(p => p && time(p.ended) !== null && time(p.ended) >= since));
  return {
    status: text(f.word), tone: text(f.tone), mood, busy, // 0596: for the bridge
    building,
    queued: tickets.filter(t => t.status === 'ready').length,
    needs_you: needs.length, needs,
    shipped_week: tickets.filter(t => t.status === 'done' && !shipping(t) && time(t.finished) !== null && time(t.finished) >= since).length,
    spent_week_usd: spent.total_cost_usd, spent_week_unknown: spent.total_cost_unknown.length > 0,
    build_minutes: buildTimes(tickets.filter(t => !shipping(t))).slice(0, LAST_SHIPPED).map(x => x.minutes), // 0596: each build's, so the bridge can take one median over every project
    line: lineOf({ board, facts, tickets, runOn, agent: f.agent }),
  };
}

// 0764: the line, with the tickets at Ship, or null should it fail, so the rest of the summary still reaches the bridge.
function lineOf({ board, facts, tickets, runOn, agent }) {
  try {
    return { ...projectLine({ board, facts }), ship: tickets.filter(t => shipping(t) || (t.status === 'approved' && !stationOf(t)))
      .map(t => ({ id: String(t.id), title: text(t.title), yours: atShip(t, tickets, runOn, agent), shipping: shipping(t) })) };
  } catch { return null; }
}

// 0579: speck's mood from the board, for its face, as projectSummary works it out. Its other moods aren't the board's:
// the page's SpeckMood.watcher and SpeckMood.beside add them.
export function speckMood({ board, foreman, run, now = Date.now() }) {
  return projectSummary({ board, foreman, run, now }).mood;
}
