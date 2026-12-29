// 0816: raising an initiative's limit, one of the changes the project's director may make for one: the others are marking
// it done (0820, director-close.mjs) and setting its owner's draft ready (0821, director-ready.mjs). An owner's question can name a limit its recommended option raises (`speck owner ask
// --sets`). When the director takes that option, the limit is raised in the initiative's file on the base branch, within
// the bounds checked here, whatever the director was told.
import fs from 'node:fs';
import path from 'node:path';
import { SpeckError, parseTicket, sh } from './core.mjs';
import { commitTicketOnly } from './close.mjs';
import { FOLDER } from './initiatives.mjs';
import { SETTINGS, refusalOf, settingValue } from './initiative-settings.mjs';
import { writeSetting } from './initiative-set.mjs';
import { setsText } from './owner-questions.mjs';
import { DIRECTOR_PAGE, directorView, money } from './director-page.mjs';

const RAISABLE = ['budget.weekly_cost', 'owner.max_open', 'owner.max_per_week'];
const LIST = `${RAISABLE.slice(0, -1).join(', ')} or ${RAISABLE.at(-1)}`;
const WEEK_MS = 7 * 864e5;
// What `speck owner ask --sets` takes.
export const CHANGES = `${LIST} and a higher number, status=done or ready=<ticket>`;
const settingOf = key => (RAISABLE.includes(key) ? SETTINGS.find(s => s.key === key) : null);
export const fileOf = id => `${FOLDER}/${id}.md`;
const shown = (key, n) => (key === 'budget.weekly_cost' ? money(n) : String(n));

// What the text of an initiative's file holds for setting `s`: a number, or null when it has none that can be read.
function numberIn(text, s) {
  try { const v = settingValue(parseTicket(text.replace(/\r\n/g, '\n')).fm, s); return typeof v === 'number' ? v : null; } catch { return null; }
}
export function committed(at, ref, id) {
  const r = sh('git', ['show', `${ref}:./${fileOf(id)}`], { cwd: at });
  return r.status === 0 ? r.stdout : null;
}
// The base branch's commit now, or ''.
export const baseCommit = (at, cfg) => sh('git', ['rev-parse', '--verify', '-q', `refs/heads/${cfg.base_branch}^{commit}`], { cwd: at }).stdout.trim();
const valueNow = (at, cfg, id, s) => numberIn(committed(at, `refs/heads/${cfg.base_branch}`, id) ?? '', s);

// Limit `key` raised to `value` for initiative `id`, as setsArg gives it. Throws no(why) when it isn't a higher number for
// one of the three limits, already set to a number on the base branch.
export function raiseArg(at, cfg, id, key, value, no) {
  const s = settingOf(key);
  if (!s) throw no(`${key} can't be named in --sets: it takes ${CHANGES}.`);
  const why = value === '' ? `--sets needs a number for ${key}.` : refusalOf(s, value);
  if (why) throw no(why);
  const commit = baseCommit(at, cfg);
  const from = commit ? numberIn(committed(at, commit, id) ?? '', s) : null, to = Number(value);
  if (from === null) throw no(`${key} isn't set to a number in ${fileOf(id)} on ${cfg.base_branch}, so there's no limit to raise.`);
  if (!(to > from)) throw no(`${key} is ${from}, and --sets takes only a higher number (got ${to}).`);
  return { sets: { setting: key, from, to }, commit };
}

// The commits of the base branch's own line that changed initiative `id`'s file, newest first, as { hash, at (ms) }, so a
// merged change counts from its merge. Only those after commit `after`, when it's given. null when git can't say. A
// commit's date is only what its maker's clock said, so none counts as made before one it follows.
function commitsOf(at, cfg, id, after = '') {
  const log = sh('git', ['log', '--first-parent', '--format=%H %ct', `${after && `${after}..`}refs/heads/${cfg.base_branch}`, '--', fileOf(id)], { cwd: at });
  if (log.status !== 0) return null;
  const out = log.stdout.split('\n').filter(Boolean).map(l => l.split(' ')).map(([hash, seconds]) => ({ hash, at: Number(seconds) * 1000 }));
  for (let i = out.length - 2; i >= 0; i--) out[i].at = Math.max(out[i].at, out[i + 1].at);
  return out;
}

// Those since question `q` was asked, told by the commits themselves, never by their dates. null when git can't say.
export function commitsSince(at, cfg, id, q) {
  const held = /^[0-9a-f]{40,64}$/.test(q.sets_commit ?? '') && sh('git', ['merge-base', '--is-ancestor', q.sets_commit, `refs/heads/${cfg.base_branch}`], { cwd: at }).status === 0;
  return held ? commitsOf(at, cfg, id, q.sets_commit) : null;
}

// `why` to start a sentence with, leaving a setting's name as it's written.
export const sentence = why => why.replace(/^the /, 'The ');

// Why the change question `q` of initiative `id` names can't be made now, or null when it can.
export function cantRaise(at, cfg, id, q, now = Date.now()) {
  const { setting, from, to } = q.sets ?? {}, s = settingOf(setting);
  if (!s || typeof from !== 'number' || typeof to !== 'number' || refusalOf(s, String(to)) || !(to > from)) return `the change it names can't be made: only a higher number for ${LIST} can`;
  const all = commitsOf(at, cfg, id), since = commitsSince(at, cfg, id, q), valueAt = c => numberIn(committed(at, c.hash, id) ?? '', s), current = valueNow(at, cfg, id, s);
  if (!all?.length || !since) return `the history of ${fileOf(id)} on ${cfg.base_branch} can't be read, so the change can't be checked`;
  if (current !== from || since.some(c => valueAt(c) !== from)) return `${setting} has changed since the question was asked, when it was ${from}`;
  if (setting === 'budget.weekly_cost') {
    const { weekly_total } = directorView(at, cfg);
    if (weekly_total === null || to > weekly_total) return `${setting} can't go above the project's weekly_total in ${DIRECTOR_PAGE}${weekly_total === null ? ', which can\'t be read' : `, ${money(weekly_total)}`}`;
  }
  const before = all.findIndex(c => c.at <= now - WEEK_MS), week = before < 0 ? all : all.slice(0, before + 1); // the one in force as the week began included
  const low = Math.min(current, ...week.map(valueAt).filter(v => v !== null));
  return to > 2 * low ? `${setting} can't go above ${shown(setting, 2 * low)}, twice its lowest value in the last seven days (${shown(setting, low)})` : null;
}

// Makes that change, as applyChange does.
export function raiseLimit(at, cfg, id, q, now = Date.now()) {
  const { setting, to } = q.sets ?? {};
  return applyChange(at, id, q, { cant: cantRaise(at, cfg, id, q, now), setting: settingOf(setting), value: String(to), what: q.sets && setsText(q.sets), cannot: `${setting} can't be raised now` });
}

// Sets `setting` of initiative `id` to `value` in the checkout `at`, committed alone as the director's answer to question
// `q`, and returns a function that undoes it: it returns '' or why it couldn't. Throws, with nothing changed, when it can't
// be made: for `cant`, or saying `cannot` when the file has uncommitted changes. `what` is the change in words.
export function applyChange(at, id, q, { cant, setting, value, what, cannot }) {
  const rel = fileOf(id), file = path.join(at, rel);
  if (cant) throw new SpeckError(`${sentence(cant)}, so nothing changed.`);
  const by = `the project's director (question ${q.number})`;
  // Someone's edit in progress is theirs to commit, and never goes in as the director's.
  const check = () => {
    const s = sh('git', ['status', '--porcelain', '--', rel], { cwd: at });
    if (s.status !== 0 || s.stdout.trim()) throw new SpeckError(`${rel} has changes nobody has committed, so ${cannot} and nothing changed.`);
  };
  const { raw, text } = writeSetting(at, id, setting, value, { check, message: `speck: initiative ${id}: ${what}, by ${by}` });
  return () => {
    try {
      if (fs.readFileSync(file, 'utf8') !== text) return `${rel} has changed since`;
      fs.writeFileSync(file, raw);
      const c = commitTicketOnly(at, file, text, `speck: initiative ${id}: ${setting.key} back to ${q.sets.from}, as the answer of ${by} wasn't saved`);
      return c.status === 0 ? '' : (c.stderr || c.stdout || 'git refused').trim().split('\n').at(-1);
    } catch (e) { return e.code || e.message; }
  };
}
