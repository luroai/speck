// 0829: the complete fix tickets speck's watch agent drafts (watch-fix.mjs), as the project's director sees them: which it's
// to decide on, which it left with you and which it set ready, with `speck director ready` and hand-over. It's the third
// exception to Gate 1, and works only while the director is on, which only the user turns on. The watch agent's own record
// of its action says it wrote a draft, never the ticket's type. speck run's side is in director-fix-run.mjs.
import { SpeckError, findTicket, padId } from './core.mjs';
import { directorActs, readAct, readDirectorState } from './director-board.mjs';
import { gitSays } from './director-asks.mjs';
import { commitReady } from './director-ready.mjs';
import { failsCheck, fixReadies, fixReadyLine, notDraft, notOnBase } from './owner-ready.mjs';
import { readActions } from './foreman-agent.mjs';
import { projectHold } from './weekly-total.mjs';
import { textKey } from './watch-fix.mjs';

const WEEK_MS = 7 * 864e5;
// How many it may set ready in seven days, so a slow build and a fix whose own build is slow can't start each other without end.
export const MAX_FIXES = 5;

// A run's name in the director's record: never a ticket's id, as the fix ticket's own build can ask a question later.
export const fixName = id => `${id}:fix`;
export function fixOf(name) {
  const m = String(name ?? '').match(/^(\d{4,}):fix$/);
  return m ? m[1] : null;
}

// Each complete draft the watch agent wrote, by its id: { id, about, key, at }, `about` the ticket it was looking into and
// `key` its text's (textKey).
export const watchFixes = runs => new Map(readActions(runs).filter(a => a.action === 'fix' && /^\d{4,}$/.test(a.fix_id) && typeof a.fix_text === 'string')
  .map(a => [a.fix_id, { id: a.fix_id, about: a.id, key: a.fix_text, at: a.at }]));

const ticketOf = (at, id) => { try { return findTicket(at, id); } catch { return null; } };
// Why ticket `t`, or null, isn't the draft known as `key` any more, or null when it is.
function moved(t, id, key) {
  if (!t) return `ticket ${id} can't be read`;
  return notDraft(t) ?? (textKey(t.raw) === key ? null : `ticket ${id} has changed since speck wrote it`);
}
// That draft as the checkout `at` has it, or null once it has changed, gone or is no longer a draft.
export function openFix(at, id, key) { const t = ticketOf(at, id); return moved(t, id, key) ? null : t; }

// How many it has set ready in the seven days before `now`, those put back to a draft since included.
export const fixesThisWeek = (tickets, now = Date.now()) => fixReadies(tickets).filter(r => now - Date.parse(r.at) <= WEEK_MS).length;

// Why draft `id`, known as `key`, can't be set ready in the checkout `at` now, or null when it can. `tickets` are that checkout's, parsed.
export function cantFix(at, cfg, id, key, tickets, now = Date.now()) {
  if (!directorActs(at, cfg)) return 'the director isn\'t on with a page that has no problem now';
  const t = ticketOf(at, id), not = notOnBase(at, cfg) ?? moved(t, id, key);
  if (not) return not;
  if (gitSays(at, t.file)) return `ticket ${id} has changes nobody has committed`;
  if (t.fm.risk === 'high') return `ticket ${id} is high risk, so only the user can set it ready`;
  const fails = failsCheck(cfg, t);
  if (fails) return fails;
  if (fixesThisWeek(tickets, now) >= MAX_FIXES) return `the director has already set ${MAX_FIXES} of speck's fix tickets ready in the last seven days`;
  return projectHold(at, cfg, now)?.text ?? null;
}

const Cap = s => `${s[0].toUpperCase()}${s.slice(1)}`;
// The one thing its run for draft `id` does, in the checkout `at`. director-answer.mjs has checked that this is the run
// speck run started for it. `tickets()` gives the checkout's tickets.
export function actOnFix(at, cfg, { id, key, action, said, why, now, tickets, usage, claim, drop, finish }) {
  if (!['ready', 'hand-over'].includes(action)) throw new SpeckError(`This run is only asked whether ticket ${id} is set ready, so nothing changed. ${usage}`);
  if (said) throw new SpeckError(`speck director ${action} takes only the ticket and --why, so nothing changed. ${usage}`);
  if (!why) throw new SpeckError(`Say why with --why="<why, in a sentence>", so nothing changed. ${usage}`);
  const t = ticketOf(at, id), gone = moved(t, id, key), act = { action, why, at: now.toISOString(), done: false };
  if (gone) throw new SpeckError(`${Cap(gone)}, so nothing changed. Stop here.`);
  if (action === 'hand-over') {
    claim(act);
    finish(act);
    return `Left with the user: ${id} stays a draft, and speck status shows your reason with it. Stop here.`;
  }
  const cant = cantFix(at, cfg, id, key, tickets(), now.getTime());
  if (cant) throw new SpeckError(`${Cap(cant)}, so nothing changed. Hand it over with speck director hand-over instead.`);
  claim(act);
  try { commitReady(at, t, fixReadyLine(why, now), `speck(${id}): ready, by the project's director (a fix speck wrote)`, x => failsCheck(cfg, x)); } catch (e) { drop(); throw e; }
  finish(act);
  return `Set ticket ${id} ready, and committed it. speck run builds it before other work. Stop here.`;
}

// ---------- the board ----------

// Each of those drafts, among `tickets` (parsed), that's the director's to decide on or that it left with you, by its id:
// { will: true, full }, full once it can set no more ready this week, or { left: { why, handed } }. Empty while it doesn't act.
export function fixBoard(repo, cfg, runs, tickets, now = Date.now()) {
  const drafts = new Map(tickets.filter(t => t.fm.status === 'draft').map(t => [padId(t.fm.id), t])), out = new Map();
  if (!directorActs(repo, cfg)) return out;
  const s = readDirectorState(runs), full = fixesThisWeek(tickets, now) >= MAX_FIXES;
  for (const { id, key } of watchFixes(runs).values()) {
    const t = drafts.get(id), name = fixName(id);
    if (!t) continue;
    const going = s.running?.id === name && s.running.key === key ? s.running : null, act = going ? readAct(runs, going.token) : null, gone = s.left[name];
    if (act?.done && act.action === 'hand-over') out.set(id, { left: { why: String(act.why), handed: true } });
    else if (!going && gone?.key === key) out.set(id, { left: { why: gone.why, handed: gone.handed === true } });
    else if (textKey(t.raw) === key && (going || s.tried[name] !== key)) out.set(id, { will: true, full: full && !going });
  }
  return out;
}
// The line `speck status` puts under such a draft, or none.
export function fixLines(f) {
  if (f?.will) return [`        → The director will decide whether to set it ready${f.full ? `, once it has set fewer than ${MAX_FIXES} of speck's fix tickets ready in seven days` : ''}`];
  return f?.left ? [`        → ${f.left.handed ? 'The director left setting it ready to you' : 'The director didn\'t decide whether to set it ready, so it waits for you'}: ${f.left.why}`] : [];
}

// The entries `decided` in `speck status --json` gets for those it set ready in the seven days before `now`.
export const fixesDecided = (tickets, now = Date.now()) => fixReadies(tickets).filter(r => now - Date.parse(r.at) <= WEEK_MS)
  .map(r => ({ id: r.id, title: r.title, option: 'Set speck\'s fix ticket ready', at: r.at, criteria_changed: false, by: 'director', question: null, why: r.why, other_options: ['Leave it a draft'] }));
