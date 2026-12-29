// 0820: marking an initiative done, which the project's director may do only by choosing the recommended option of a
// question whose owner named it (`speck owner ask --sets="status=done"`), within what's checked here, whatever the
// director was told. Also the way in to every change a question can name: this one, a raised limit (director-raise.mjs) and
// 0821: a draft set ready (director-ready.mjs).
import { SpeckError, listTickets, padId, parseTicket, sectionText } from './core.mjs';
import { budgetTickets } from './budget.mjs';
import { ticketInitiative } from './initiatives.mjs';
import { SETTINGS, typeOf } from './initiative-settings.mjs';
import { againstTarget, measureOf, measureView } from './measures.mjs';
import { closes, readies } from './owner-questions.mjs';
import { cantReady, readyArg, setReady } from './director-ready.mjs'; // 0821
import { CHANGES, applyChange, baseCommit, cantRaise, commitsSince, committed, fileOf, raiseArg, raiseLimit } from './director-raise.mjs';

const STATUS = SETTINGS.find(s => s.key === 'status');
// The statuses of a ticket whose work isn't over.
const OPEN = ['ready', 'building', 'reviewing', 'blocked', 'approved'];

const parsed = text => { try { return parseTicket(text.replace(/\r\n/g, '\n')); } catch { return null; } };
// What the closing goes by in an initiative's file, by the name each is told by, or null when it can't be read.
function judgedBy(text) {
  const t = text === null ? null : parsed(text);
  return t && { status: String(t.fm.status ?? ''), type: typeOf(t.fm), measure: JSON.stringify(t.fm.measure ?? ''), 'Done when': sectionText(t.sections['done when']) ?? '' };
}

// `--sets="<setting>=<value>"` for initiative `id`, as { sets: { setting, from, to }, commit }, `commit` being the base
// branch's when `from` was read, or { sets, text } for a ticket (readyArg). Throws when it's no change a question can name.
export function setsArg(at, cfg, id, given) {
  const no = why => new SpeckError(`${why} Nothing was saved.`), m = String(given).match(/^\s*([^=\s]+)\s*=\s*(.*?)\s*$/);
  if (!m) throw no(`--sets must be --sets="<setting>=<value>", with ${CHANGES}, such as --sets="owner.max_open=5".`);
  if (m[1] === 'ready') return readyArg(at, cfg, id, m[2], no); // 0821
  if (m[1] !== 'status') return raiseArg(at, cfg, id, m[1], m[2], no);
  if (m[2] !== 'done') throw no(`status can't be set to "${m[2]}" with --sets: it takes only status=done, which marks the initiative done.`);
  const commit = baseCommit(at, cfg), was = commit ? judgedBy(committed(at, commit, id)) : null;
  if (!was) throw no(`${fileOf(id)} can't be read on ${cfg.base_branch}, so the initiative can't be marked done.`);
  if (was.type !== 'goal') throw no(`initiative "${id}" is ${was.type}, and only a goal has an end, so it can't be marked done.`);
  if (was.status !== 'active') throw no(`initiative "${id}" is ${was.status || 'without a status'} on ${cfg.base_branch}, not active, so there's nothing to mark done.`);
  return { sets: { setting: 'status', from: 'active', to: 'done' }, commit };
}

// Why initiative `id` can't be marked done now, as question `q` asks, or null when it can.
function cantClose(at, cfg, id, q) {
  if (q.sets.from !== 'active' || q.sets.to !== 'done') return 'the change it names can\'t be made: an initiative can only go from active to done';
  const since = commitsSince(at, cfg, id, q), then = since && judgedBy(committed(at, q.sets_commit, id)), now = judgedBy(committed(at, `refs/heads/${cfg.base_branch}`, id));
  if (!since || !then) return `the history of ${fileOf(id)} on ${cfg.base_branch} can't be read, so what has changed can't be checked`;
  const later = [now, ...since.map(c => judgedBy(committed(at, c.hash, id)))], moved = Object.keys(then).filter(k => later.some(x => x?.[k] !== then[k]));
  if (moved.length) return `the initiative's ${moved.join(' and ')} ${moved.length === 1 ? 'has' : 'have'} changed since the question was asked`;
  if (now.type !== 'goal' || now.status !== 'active') return 'only an active goal can be marked done';
  // Both this checkout's copy of each ticket and the one in its own worktree, while it's being built there.
  const open = new Map([...listTickets(at), ...budgetTickets(at, cfg)].filter(t => ticketInitiative(t.fm) === id && OPEN.includes(t.fm.status)).map(t => [padId(t.fm.id), t.fm.status]));
  if (open.size) return `the initiative still has work under way: ${[...open].map(([ticket, status]) => `${ticket} is ${status}`).join(', ')}`;
  const { measure, errors } = measureOf(parsed(committed(at, `refs/heads/${cfg.base_branch}`, id)).fm);
  if (errors.length) return `the initiative's measure can't be used, so it can't show the goal is met: ${errors.join(' ').replace(/\.$/, '')}`;
  if (!measure) return null;
  const view = measureView(at, id, measure);
  return !view.latest ? 'the initiative\'s measure has no reading yet, so it can\'t show the goal is met' : view.reached ? null : `the initiative's measure is short of its target: ${againstTarget(view)}`;
}

// Why the change question `q` of initiative `id` names can't be made now, or null when it can.
export const cantChange = (at, cfg, id, q, now = Date.now()) => (readies(q) ? cantReady(at, cfg, id, q, now) : closes(q) ? cantClose(at, cfg, id, q) : cantRaise(at, cfg, id, q, now));

// Makes that change in the checkout `at`, committed alone, and returns a function that undoes it: it returns '' or why it
// couldn't. Throws, with nothing changed, when it can't be made. `why` is the director's reason, which a ticket's Notes keep.
export function makeChange(at, cfg, id, q, now = Date.now(), why = '') {
  if (readies(q)) return setReady(at, cfg, id, q, why, now);
  if (!closes(q)) return raiseLimit(at, cfg, id, q, now);
  return applyChange(at, id, q, { cant: cantClose(at, cfg, id, q), setting: STATUS, value: 'done', what: 'marked done', cannot: 'it can\'t be marked done now' });
}
