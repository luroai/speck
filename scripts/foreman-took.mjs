// 0317: what the Foreman will do about a blocked ticket and what it has done, from the ticket's Notes, where goWith
// records each recommendation taken and who chose it (0284, 0286), so the panel and `speck status` say the same.
import { chosenBySpeck, choseCount, goWithResumable } from './go-with.mjs';
import { speckTakes, fixingOf, MAX_DECIDED } from './foreman.mjs';
import { contentLines } from './core.mjs';
import { questionFacts } from './question-facts.mjs';
import { appChecking } from './app-check.mjs';
import { directorAnswers } from './director-board.mjs';
import { leftSays, secondSays } from './director-held.mjs'; // 0834

// Each "Went with the recommendation" line in a ticket's Notes, oldest first: { option, by, at }, `by` being 'foreman'
// when the Foreman chose it and 'user' when you pressed the panel's button, and `at` its time as an ISO string.
const LINE = /^\s*[-*]\s+Went with the recommendation: (.+) \((chosen by [^()]*), (\d{4}-\d\d-\d\d) (\d\d:\d\d) UTC\)\.?(?: (?:QA c|C)hecked in the app: .*| Left for you to check in the app: .*)?\s*$/; // 0636: and what a check in the app saw. 0651: or QA's. 0679: or the check left for you
export function wentWithLines(lines) {
  const out = [];
  for (const line of Array.isArray(lines) ? lines : []) {
    const m = typeof line === 'string' ? line.match(LINE) : null;
    if (!m || !Number.isFinite(Date.parse(`${m[3]}T${m[4]}:00Z`))) continue;
    out.push({ option: m[1], by: chosenBySpeck(m[2]) ? 'foreman' : 'user', at: new Date(`${m[3]}T${m[4]}:00Z`).toISOString() });
  }
  return out;
}

const lastChoice = notes => (Array.isArray(notes) ? notes : []).flatMap(line => [...wentWithLines([line]), ...directorAnswers([line]).map(({ option, at, stuck }) => ({ option, by: 'director', at, ...(stuck ? { stuck } : {}) }))]).pop() ?? null;

// What the board gives for ticket `t` (a parsed ticket) and `entry` (its board entry so far, with the blocked_* facts):
// went_with, the choice its build is carrying on with, until the ticket moves on (it's no longer building or reviewing,
// or it has been approved since); foreman_took, every recommendation the Foreman took for it; and foreman_will, whether
// the Foreman will take its recommendation: Fixing is fix, the question changes nothing you'd notice, it has a clear
// winner, the Foreman hasn't taken one for this ticket before, and speck run could resume its build. 0564: with decide,
// the question has a recommendation, the ticket isn't high risk, and speck has taken fewer than 3 for it. 0807: went_with
// can be the director's answer too, `by` 'director'.
export function foremanFacts(t, entry, fixing, resumable) {
  const all = wentWithLines(t.sections?.notes);
  const last = lastChoice(t.sections?.notes), approved = Date.parse(t.fm?.approved);
  const carrying = last && (t.fm.status === 'building' || t.fm.status === 'reviewing') && !(Number.isFinite(approved) && Date.parse(last.at) < approved);
  const took = all.filter(w => w.by === 'foreman').map(({ option, at }) => ({ option, at }));
  return {
    went_with: carrying ? last : null,
    foreman_took: took,
    foreman_will: speckTakes(fixing, entry) && (fixing === 'decide' ? choseCount(t.sections?.notes) < MAX_DECIDED : !took.length) && resumable === true,
  };
}

// `entry`, statusData's board entry for `t`, with the facts above.
export const withForeman = (t, fixing, entry) => ({ ...entry, ...foremanFacts(t, entry, fixing, entry.blocked_resumable) });

// A choice's time as the Notes give it, for the panel and `speck status`.
export const tookAt = at => (typeof at === 'string' && Number.isFinite(Date.parse(at)) ? `${new Date(at).toISOString().slice(0, 16).replace('T', ' ')} UTC` : '');
// Who went with it, as a ticket says it. 0576: `name` is what you call speck.
export const whoWent = (w, name = 'speck') => (w && w.by === 'director' ? `The director answered ${w.stuck ? 'speck\'s' : 'its'} question` : w && w.by === 'foreman' ? `${name} went with the recommendation` : 'You went with the recommendation');

// The board `speck status` gives the Foreman, from its parsed tickets: each with the facts above, as the panel has them.
// 0713: and app_checking (appChecking), from `agent`: { state, asks }, the watch agent's record and its questions to you.
// 0807: and the director's facts, from `director` (directorBoard); while it answers blocked questions, speck takes none.
export function foremanBoard(tickets, cfg, runs, agent = null, director = null) {
  return tickets.map(t => {
    const facts = questionFacts(contentLines(t.sections['blocked question']));
    const entry = { id: t.fm.id, status: t.fm.status, title: t.fm.title, risk: t.fm.risk, blocked_question: null, blocked_recommendation: facts.recommendation, blocked_noticeable: facts.noticeable, blocked_clear: facts.clear, blocked_size_guard: facts.sizeGuard, blocked_check_in_app: facts.checkInApp ?? null, blocked_review_limit: facts.reviewLimit === true };
    const app_checking = !!agent && appChecking(cfg, { ...entry, blocked_question: facts.question || null }, agent.state, agent.asks);
    return { ...entry, ...director?.facts(t), ...foremanFacts(t, entry, director?.acts ? 'tell' : fixingOf(cfg), t.fm.status === 'blocked' && goWithResumable(runs, t.fm.id, cfg)), app_checking };
  });
}
// 0568: the recommendations speck took in the 7 days before `now`, newest first, from statusData's board entries, for
// the panel's Decided for you list. `changed` says whether an entry's criteria changed, and is asked only about entries
// with one to list, as it can have to look through git.
export function decidedFor(entries, changed, now = Date.now()) {
  return entries.flatMap(e => {
    const recent = (e.foreman_took || []).filter(w => now - Date.parse(w.at) <= 7 * 864e5);
    if (!recent.length) return [];
    const criteria_changed = changed(e) === true;
    return recent.map(w => ({ id: e.id, title: e.title, option: w.option, at: w.at, criteria_changed }));
  }).sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}
// 0589: `decided` (decidedFor) with each call's question and other options, from what callsOf(id) kept for its ticket. A
// Notes line goes by minute, so each takes the first kept call with its option and minute, once. One with no kept call,
// because it was made before speck kept them or its record has gone, has them blank.
export function withCalls(decided, callsOf) {
  const kept = new Map();
  return decided.map(d => {
    if (!kept.has(d.id)) kept.set(d.id, callsOf(d.id).filter(c => c.by !== 'director')); // 0807: its answers are directorDecided's
    const calls = kept.get(d.id), i = calls.findIndex(c => c.option === d.option && c.at.slice(0, 16) === d.at.slice(0, 16));
    const call = i < 0 ? null : calls.splice(i, 1)[0];
    return { ...d, question: call?.question ?? null, other_options: call?.other_options ?? [] };
  });
}
// The lines `speck status` puts under a ticket from its board entry `b`: a blocked one's question `q` and whether it
// waits for the Foreman or for you, and who went with the recommendation its build is carrying on with. 0713: or that
// speck is checking it in the app (app_checking).
export function foremanTicketLines(b, q, name = 'speck') {
  const lines = [];
  if (b?.status === 'blocked' && q) lines.push(`        ? ${q}`);
  if (b?.status === 'blocked') lines.push(b.app_checking === true ? `        → ${name} is checking it in the app: ${b.blocked_check_in_app}`
    : b.foreman_will ? `        → ${name} will take its recommendation: ${b.blocked_recommendation}` : b.director_choice ? `        → ${secondSays(b.director_choice)}` : b.director_will ? '        → The director will answer it'
      : b.director_left ? `        → ${leftSays(b.director_left)}` : '        → Waiting for you'); // 0807
  if (b?.went_with) lines.push(`        ✓ ${whoWent(b.went_with, name)}: ${b.went_with.option} (${tookAt(b.went_with.at)})`);
  return lines;
}
