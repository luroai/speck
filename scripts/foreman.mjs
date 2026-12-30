// 0285: the Foreman, speck run's one status for the whole pipeline. speck run records, as it works, why each ready
// ticket isn't building and what shipping is waiting for (run.foreman.json in its runs folder). foremanView() turns that
// record, whether speck run is on and the blocked tickets into what the panel's header shows and `speck status` prints,
// so both say the same and neither works the reasons out for itself.
import fs from 'node:fs';
import path from 'node:path';
import { setting } from './core.mjs';
import { failingSays } from './full-suite.mjs';
import { bareMainNeeds } from './bare-main.mjs';
import { questionLines } from './owner-questions.mjs'; // 0810
import { askLines, isDirectorsAsk } from './watch-ask.mjs'; // 0828

// Not <id>.json, so nothing that reads the runs folder's build records takes it for one.
const FILE = 'run.foreman.json';

// Saves speck run's record, only when it has changed, so the panel's watch on the runs folder hears only of real
// changes. Written to a temporary file and renamed into place, so nothing reading it sees half a record. A record that
// can't be saved is left as it was: the next check tries again.
export function saveForeman(runs, record) {
  const file = path.join(runs, FILE), text = `${JSON.stringify(record, null, 2)}\n`;
  try { if (fs.readFileSync(file, 'utf8') === text) return; } catch { /* none yet */ }
  const tmp = `${file}.${process.pid}.tmp`;
  try { fs.writeFileSync(tmp, text); fs.renameSync(tmp, file); } catch { fs.rmSync(tmp, { force: true }); }
}

// speck run's last record, or null when there's none or it can't be read.
export function readForeman(runs) {
  try {
    const rec = JSON.parse(fs.readFileSync(path.join(runs, FILE), 'utf8'));
    return rec && typeof rec === 'object' && !Array.isArray(rec) ? rec : null;
  } catch { return null; }
}

// The reason a ready ticket isn't building, in a word or two, for the status: by the kind speck run recorded.
const SHORT = { after: 'other tickets', slots: 'build slots', switching: 'new code', uncommitted: 'not committed', stopped: 'stopped', unstarted: 'not started', chat: 'Cursor chat', builder: 'builder', limit: 'usage limit', budget: 'budget' }; // 0795

// 0286: watch (0487: was foreman_fixing), what the Foreman does with a blocked question: off (nothing), tell (counts it under Needs you)
// or fix (takes the recommendation of one that changes nothing you'd notice and has a clear winner). tell by default,
// and for any value speck doesn't know. 0564: or decide (everything fix does, and takes the recommendation whatever its facts).
export const FIXING = Object.freeze(['off', 'tell', 'fix', 'decide']);
// 0317: what each setting has the Foreman do, as its detail and `speck status` say it.
export const FIXING_SAYS = Object.freeze({
  off: 'off. speck leaves blocked questions to you, without counting them under Needs you.',
  tell: 'tell. speck leaves blocked questions to you, and counts them under Needs you.',
  fix: 'fix. speck takes the recommendation of a blocked question that changes nothing you\'d notice and has a clear winner, once per ticket.',
  decide: 'decide. speck takes the recommendation of every blocked question that has one, up to 3 per ticket, and leaves high-risk tickets to you.',
});
// 0576: what the setting has it do, with speck_name's name for it.
export const fixingSays = (fixing, name = 'speck') => (Object.hasOwn(FIXING_SAYS, fixing) ? FIXING_SAYS[fixing].replace('speck', name) : '');
// 0807: what it says instead while the project's director answers blocked questions.
const DIRECTOR_SAYS = 'the director answers blocked questions, so watch takes no recommendation itself.';
export const fixingOf = cfg => (FIXING.includes(setting(cfg, 'watch')) ? setting(cfg, 'watch') : 'tell');
// 0564: whether watch has speck act at all, as fix does: decide does everything fix does.
export const speckActs = fixing => fixing === 'fix' || fixing === 'decide';
// 0564: how many recommendations speck takes for one ticket with watch: decide.
export const MAX_DECIDED = 3;
// 0286: whether the Foreman may take a blocked ticket's recommendation, from what `speck status --json` gives (0283):
// a recommendation, no change you'd notice and a clear winner. Anything unknown is left for you.
// 0563: a block by the size guard goes by what it recommends instead: the split is taken, and raising the limit never is.
export const recommendsSplit = rec => typeof rec === 'string' && /^split\b/i.test(rec.trim()) && !/\b(rais|increas|lift)/i.test(rec);
// 0636: a question that asks for a check in the running app is never taken unchecked: the watch agent checks it (app-check.mjs), or it waits for you.
// 0680: a question asked at the review limit is never taken with watch: fix. 0801: with decide it is, which allows the ticket more rounds.
export const atReviewLimit = t => !!t && t.status === 'blocked' && t.blocked_review_limit === true;
export const checksInApp = t => !!t && typeof t.blocked_check_in_app === 'string' && t.blocked_check_in_app.trim() !== '';
export const fixable = t => !!t && t.status === 'blocked' && typeof t.blocked_recommendation === 'string' && t.blocked_recommendation !== '' && !checksInApp(t) && !atReviewLimit(t)
  && (t.blocked_size_guard === true ? recommendsSplit(t.blocked_recommendation) : t.blocked_noticeable === false && t.blocked_clear === true);
// 0564: whether watch: decide may take it: any recommendation, as long as the ticket is low risk. Raising the size limit is
// still never taken (0563), and anything unknown is left for you.
export const decidable = t => !!t && t.status === 'blocked' && typeof t.blocked_recommendation === 'string' && t.blocked_recommendation !== '' && !checksInApp(t)
  && t.risk === 'low' && (t.blocked_size_guard !== true || recommendsSplit(t.blocked_recommendation));
// 0564: whether `fixing` (watch) has speck take this ticket's recommendation, leaving aside how many it has taken.
export const speckTakes = (fixing, t) => (fixing === 'decide' ? decidable(t) : fixing === 'fix' && fixable(t));

const list = v => (Array.isArray(v) ? v : []);
const text = v => (typeof v === 'string' ? v : '');

// 0616: whether a ticket's build stopped before finishing, leaving it building or reviewing, and nothing will carry it on.
// speck run, while it's on, resumes a killed build once if it can, resumes a build its agent or your answer asked it to, and with
// watch fix or decide looks into one that exited. So it needs you with speck run off, a killed build already resumed
// once, or an exited one that speck isn't looking into, waiting to look into (only with fix or decide) or about to
// resume. `agent` is agentView's. templates/panel-model.js has the same rule for Build's groups.
export function stoppedForYou(t, { on, fixing, agent }) {
  if (!t || (t.status !== 'building' && t.status !== 'reviewing')) return false;
  const exit = t.build_exit && typeof t.build_exit === 'object' ? t.build_exit : null;
  if (!exit && t.build_stopped !== true) return false;
  if (!on) return true;
  if (!exit) return t.build_wont_resume === true;
  const id = String(t.id), a = agent && typeof agent === 'object' ? agent : {}, has = v => list(v).map(String).includes(id);
  if ((a.running && String(a.running.id) === id) || has(a.resuming) || isDirectorsAsk(a, id)) return false; // 0828: nor while the director is to answer speck's question about it
  return !(speckActs(fixing) && has(a.waiting));
}
const sentence = v => (/[.!?]$/.test(v) ? v : `${v}.`);

// 0299: a ticket's line while speck run switches to new code and nothing of its own holds it up. The detail says once,
// above its sections, what the switch is waiting for.
export const SWITCHING = 'waiting for speck run to switch to new code';
// 0299: the ready list speck run records while it switches to new code: each ready ticket not building, with its own
// reason when `own` gives one ({ kind, why } or null), such as tickets in its after: list not done yet.
export function switchingReady(tickets, running, own) {
  return list(tickets).filter(t => t.status === 'ready' && !running.has(t.id)).map(t => {
    const o = own(t);
    return o ? { id: t.id, kind: o.kind, why: o.why } : { id: t.id, kind: 'switching', why: SWITCHING };
  });
}

// The questions among foremanView's `blocked` that count under Needs you: those neither speck nor the director is dealing
// with, unless watch is off. 0807: one the director left with you counts whatever watch is.
export const questionsForYou = (blocked, fixing) => blocked.filter(b => !b.foreman && !b.checking && !b.director && (fixing !== 'off' || b.left));

// What the Foreman shows: `run` is speck run's state ({ on, pid }, see runState), `record` its last record (readForeman)
// and `tickets` the board's, each with its id, status, title and blocked_question. A record counts only while the
// speck run that wrote it holds the lock: one left by an earlier speck run is out of date. Returns
// { word, tone, building, ready: [{ id, why }], held: [message], ship: { running, hold, refused: [{ id, message }],
// waiting: [{ id, why }] } | null,
// blocked: [{ id, title, question }] }, word being the status in one or two words and tone its colour:
// off, idle, ok (building or shipping), warn (waiting) or bad (needs you). 0286: `fixing` is watch: with off,
// blocked tickets aren't counted under Needs you. 0287: `agent` is the Foreman agent's (agentView), given back as it is,
// its questions to you counted under Needs you. 0317: `fixing` is given back, each blocked ticket says whether the
// Foreman will take its recommendation (foreman_will on the board's ticket), those aren't counted under Needs you, and
// `took` lists the recommendations the Foreman took in the 24 hours before `now`, newest first.
// 0495: `base` is the base branch's name, given back as it is, and `why` the full reason while the word is Waiting, '' otherwise.
// 0576: `name` is what you call it (speck_name), given back as it is, for all that says it.
// 0749: `bare` is the main checkout's path while it isn't a work tree (bareMain), given back as bare_main with the command
// that sets it back, and counted under Needs you whether or not speck run is on, as nothing builds or ships until it's set back.
// 0810: `questions` are those the owners of active initiatives wait for your answer to (questionsOf), given back as
// owner_questions and each counted under Needs you, whether or not speck run is on and whatever watch is.
export function foremanView({ run, record, since = null, tickets, fixing = 'tell', agent = null, now = Date.now(), base = '', name = 'speck', bare = null, director = false, questions = [] }) { // 0807: director, whether it answers blocked questions
  const on = !!(run && run.on), called = text(name) || 'speck';
  const rec = on && record && record.lock === run.pid ? record : null;
  const all = list(tickets).filter(t => t && typeof t === 'object');
  // 0713: `checking`, speck is checking its question in the app (app_checking), keeps it out of Needs you as `foreman` does.
  const blocked = all.filter(t => t.status === 'blocked').map(t => ({ id: String(t.id), title: text(t.title), question: text(t.blocked_question), foreman: t.foreman_will === true, checking: t.app_checking === true, ...(t.director_will === true ? { director: true } : {}), ...(t.director_left ? { left: true } : {}) }));
  const took = all.flatMap(t => list(t.foreman_took).filter(w => w && typeof w.option === 'string' && Number.isFinite(Date.parse(w.at)) && now - Date.parse(w.at) <= 864e5)
    .map(w => ({ id: String(t.id), title: text(t.title), option: w.option, at: w.at }))).sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const yours = questionsForYou(blocked, fixing).length;
  const building = rec ? list(rec.building).map(String) : [];
  const said = new Map(rec ? list(rec.ready).filter(r => r && typeof r.id === 'string').map(r => [r.id, r]) : []);
  const ready = all.filter(t => t.status === 'ready' && !building.includes(String(t.id))).map(t => {
    const r = said.get(String(t.id));
    return { id: String(t.id), kind: on ? (r ? text(r.kind) : '') : 'off', why: on ? (r ? text(r.why) : 'speck run hasn\'t checked it yet') : 'speck run is off' };
  });
  const s = rec && rec.ship && typeof rec.ship === 'object' ? rec.ship : null;
  const ship = s ? {
    running: typeof s.running === 'string' ? s.running : null,
    hold: s.hold && typeof s.hold === 'object' ? { message: text(s.hold.message) } : null,
    refused: list(s.refused).filter(r => r && typeof r.id === 'string').map(r => ({ id: r.id, message: text(r.message) })),
  } : null;
  // 0299: every approved ticket auto_ship covers that isn't shipping now, with why. A record without the list (older
  // code) gives the refusals it had.
  if (ship) ship.waiting = Array.isArray(s.waiting) ? s.waiting.filter(w => w && typeof w.id === 'string').map(w => ({ id: w.id, why: text(w.why) }))
    : ship.refused.map(r => ({ id: r.id, why: r.message }));
  const switching = rec && rec.switching && typeof rec.switching === 'object';
  // 0299: what holds up every build or ship, said once above the detail's sections rather than on each ticket's line.
  const held = [];
  if (switching) held.push(text(rec.switching.why) || 'speck run is switching to new code');
  if (ship && ship.hold) held.push(`Shipping is ${ship.hold.message}`);
  const limit = rec && rec.limit && typeof rec.limit === 'object' ? rec.limit : null; // 0622: Claude's usage limit, while speck run waits it out
  if (limit && text(limit.why)) held.push(limit.why);
  const ag = agent && typeof agent === 'object' ? agent : { running: null, waiting: [], did: [], asks: [] };
  const asks = list(ag.asks).filter(a => a && !blocked.some(b => b.id === a.id));
  // 0616: each stopped build nothing will carry on, unless a question about it is counted already.
  const stopped = all.filter(t => stoppedForYou(t, { on, fixing, agent: ag }) && !asks.some(a => a && String(a.id) === String(t.id))).length;
  // 0630: the latest run of the full suite on the base branch failed, from speck run's record.
  const fr = rec && rec.full && typeof rec.full === 'object' && typeof rec.full.commit === 'string' ? rec.full : null;
  const failed = fr ? { base: text(fr.base), commit: fr.commit, status: Number.isInteger(fr.status) ? fr.status : 1, tests: list(fr.tests).map(String), at: text(fr.at) || null, log: text(fr.log) || null } : null; // 0655: when it ran and its log, for the panel
  if (failed && typeof fr.fixing === 'string' && /^\d+$/.test(fr.fixing)) failed.fixing = fr.fixing; // 0658: the fix ticket on its way, which keeps it out of Needs you
  const yoursToo = failed && !failed.fixing ? 1 : 0;
  const bareMain = typeof bare === 'string' && bare ? bareMainNeeds(bare) : null, bareToo = (bareMain ? 1 : 0) + list(questions).length; // 0749, 0810
  const view = (word, tone, why = '') => ({ word, tone, why, base: text(base), name: called, fixing, fixing_says: director ? DIRECTOR_SAYS : fixingSays(fixing, called), building, max: rec && Number.isInteger(rec.max) && rec.max > 0 ? rec.max : null, since: on ? since : null, ready: ready.map(({ id, why }) => ({ id, why })), held, ship, blocked, took, agent: ag, ...(failed ? { full: failed } : {}), ...(bareMain ? { bare_main: bareMain } : {}), ...(list(questions).length ? { owner_questions: questions } : {}) }); // 0592: max, the build slots, and since, when speck run started
  if (!on) return bareToo ? view(`Needs you ${bareToo}`, 'bad') : view('Off', 'off'); // 0749, 0810: the two things counted while speck run is off
  if (yours || asks.length || stopped || yoursToo || bareToo) return view(`Needs you ${yours + asks.length + stopped + yoursToo + bareToo}`, 'bad');
  if (limit && !(limit.reviewer === true && (building.length || (ship && ship.running)))) return view(`Waiting: usage limit${text(limit.until) ? ` until ${limit.until}` : ''}`, 'warn', text(limit.why)); // 0623: a reviewer's limit doesn't stop what's building
  if (ship && ship.running) return view(`Shipping ${ship.running}`, 'ok');
  if (building.length) return view(`Building ${building.length}`, 'ok');
  const short = ready.find(r => SHORT[r.kind]);
  const [why, full] = switching ? ['new code', held[0]] : ship && ship.hold ? ['on hold', held[held.length - 1]] : short ? [SHORT[short.kind], short.why]
    : ship && ship.refused.length ? ['new commit', ship.refused[0].message] : [null, ''];
  return why ? view(`Waiting: ${why}`, 'warn', full) : view('Idle', 'idle');
}

// The Foreman for `speck status`: its status, then each ready ticket's reason and shipping's state, one per line.
// Blocked tickets aren't repeated: speck status lists them with their questions.
// 0317: with watch fix (0564: or decide), the status says so and what fix does, and the recommendations the Foreman took lately follow.
// 0501: it names the watch setting, which was called Fixing.
// 0749: a main checkout that isn't a work tree comes first, under the status, as nothing else moves until it's set back.
export function foremanLines(v) {
  const name = text(v.name) || 'speck'; // 0576
  const lines = [`SPECK: ${v.word}${speckActs(v.fixing) ? ` · watch: ${v.fixing}` : ''}`, ...(v.bare_main ? [`  Needs you: ${v.bare_main.says}`] : []), ...list(v.owner_questions).flatMap(questionLines), ...(speckActs(v.fixing) ? [`  watch: ${v.fixing_says || fixingSays(v.fixing, name)}`] : [])];
  for (const h of v.held || []) lines.push(`  ${h}`); // 0299: once, before the tickets it holds up
  if (v.full) lines.push(`  ${failingSays(v.full.base || 'the base branch', v.full)} ${v.full.fixing ? `${name} is fixing it in fix ticket ${v.full.fixing}.` : 'It counts under Needs you until a full run on a newer commit passes.'}`); // 0630. 0658: or the fix ticket on its way
  for (const r of v.ready) lines.push(`  ${r.id} ready, not building: ${r.why}`);
  for (const w of v.ship ? v.ship.waiting : []) lines.push(`  ${w.id} waiting to ship: ${w.why}`);
  const a = v.agent; // 0287: the Foreman agent
  if (a?.running) lines.push(`  ${name} is looking into ${a.running.id}: ${a.running.what}`);
  for (const q of a?.asks || []) lines.push(`  ${name} asks you about ${q.id}: ${q.question}`, ...askLines(q).map(l => `    ${l}`), `    Answer with speck answer ${q.id} "<your answer>", or dismiss it with speck dismiss ${q.id}`); // 0318
  for (const q of a?.director_asks || []) lines.push(`  The director will answer ${name}'s question about ${q.id}: ${q.question}`, ...askLines(q).map(l => `    ${l}`), `    To answer it first: speck answer ${q.id} "<your answer>"`); // 0828
  for (const r of a?.scheduled || []) lines.push(`  ${name} will resume ${r.id} at ${r.at.slice(0, 16).replace('T', ' ')} UTC: ${r.why}`); // 0625
  // 0328: a question is asked about its ticket, followed by what became of it once it no longer waits for you
  for (const d of a?.did || []) {
    const said = typeof d.outcome === 'string' && d.outcome ? ` ${d.outcome}` : '';
    lines.push(`  ${name} ${d.did} ${d.action === 'ask' ? 'about' : 'for'} ${d.id}${d.text ? `: ${d.text}` : ''}. Why: ${said && d.why ? sentence(d.why) : d.why}${said}`);
  }
  for (const w of v.took || []) lines.push(`  ${name} went with the recommendation for ${w.id}: ${w.option} (${w.at.slice(0, 16).replace('T', ' ')} UTC)`);
  return lines;
}
