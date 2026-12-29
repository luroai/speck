// 0806: a project's director, one agent for the decisions wider than any one initiative. This is how a project turns it
// on, with `director` in speck/config.yml, and the page the user writes for it, speck/director.md: what they want, what
// the whole project may spend in a week and what must never happen. The page counts only as last committed on the base
// branch, so an edit nobody has committed, or one in a ticket's branch, is never taken as the user's word.
import fs from 'node:fs';
import path from 'node:path';
import { SpeckError, TEMPLATES, findRepoRoot, loadConfig, parseYaml, sh } from './core.mjs';
import { notTheUser } from './owner-ready.mjs';

export const DIRECTOR = Object.freeze(['off', 'on']);
export const DIRECTOR_PAGE = 'speck/director.md';
const SECTIONS = ['Priorities', 'Never'];
const EXPLAIN = `Whether the project has a director, on or off, to decide what reaches wider than one initiative, guided by the page you write in ${DIRECTOR_PAGE}: your priorities, what the whole project may spend in any seven days and what must never happen. Turning it on makes that page from a template when there's none. It decides nothing yet: this only sets it up. Only you can turn it on, and speck director shows the page and anything wrong with it.`;

// Only `on` turns it on: a missing value, or one written by hand that isn't either, is off.
export const directorOn = cfg => cfg?.director === 'on';
const isSet = v => v !== undefined && v !== null && v !== '' && !(typeof v === 'object' && !Object.keys(v).length);

// `speck config show`'s row for it, with the engineering manager's settings.
export function directorRow(cfg) {
  const value = isSet(cfg.director) ? cfg.director : 'off';
  return { key: 'director', value, is_default: value === 'off', speck_default: 'off', explain: EXPLAIN };
}

const lf = text => text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
// The page as last committed on the base branch, and as it is in this checkout: null where there's none.
function committedPage(repo, cfg) {
  const r = sh('git', ['show', `refs/heads/${cfg.base_branch}:./${DIRECTOR_PAGE}`], { cwd: repo });
  return r.status === 0 ? lf(r.stdout) : null;
}
function checkoutPage(repo) {
  try { return lf(fs.readFileSync(path.join(repo, DIRECTOR_PAGE), 'utf8')); } catch { return null; }
}

// A weekly total as written: any number above 0, or null.
function totalOf(v) {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN;
  return Number.isFinite(n) && n > 0 ? n : null;
}

// What a page's `text` says: { weekly_total, priorities, never, problems }, each null when it isn't there to read.
// Comments are taken out first, as they're hidden when the page is read, and a section written twice has both parts.
export function readPage(text) {
  const [, head = '', body = text] = text.match(/^---\n([\s\S]*?)\n---(?:\n([\s\S]*))?$/) ?? [];
  const found = new Map(), problems = [];
  let current = null;
  for (const line of body.replace(/<!--[\s\S]*?(?:-->|$)/g, '').split('\n')) {
    const heading = line.match(/^##\s+(.+?)\s*$/)?.[1].toLowerCase();
    if (heading) { current = heading; if (!found.has(current)) found.set(current, []); } else if (current) found.get(current).push(line);
  }
  const weekly_total = totalOf(parseYaml(head).weekly_total);
  if (weekly_total === null) problems.push('weekly_total isn\'t a number above 0');
  const [priorities, never] = SECTIONS.map(name => {
    const lines = found.get(name.toLowerCase()), said = lines?.join('\n').trim() ?? '';
    if (/[\p{L}\p{N}]/u.test(said)) return said;
    problems.push(lines ? `## ${name} has nothing written in it` : `it has no ## ${name} section`);
    return null;
  });
  return { weekly_total, priorities, never, problems };
}

// The project's director as it stands: { on, weekly_total, priorities, never, problems, differs }. `differs`: this
// checkout's page isn't the one committed on the base branch.
export function directorView(repo, cfg) {
  const text = committedPage(repo, cfg), on = directorOn(cfg), differs = checkoutPage(repo) !== text;
  const page = text === null ? { weekly_total: null, priorities: null, never: null, problems: [`${DIRECTOR_PAGE} isn't committed on ${cfg.base_branch}`] } : readPage(text);
  return { on, ...page, differs };
}

// The line `speck status` opens with while the director is on and its page has a problem, or null.
export function directorWarning(repo, cfg) {
  if (!directorOn(cfg)) return null;
  const { problems } = directorView(repo, cfg);
  return problems.length ? `The director is on, but does nothing until ${DIRECTOR_PAGE} is fixed on ${cfg.base_branch}: ${problems.join('; ')}.` : null;
}

// For `speck config set director <value>`, before speck/config.yml is written by `write`: refuses turning it on from
// anyone but the user, and makes the page when the project has none, taking it away again if the setting can't be saved.
export function setDirector(repo, value, write, env = process.env) {
  const who = value === 'on' ? notTheUser(env) : null;
  if (who) throw new SpeckError(`Only you can turn the director on, and this is ${who}, so nothing changed. Turning it off is allowed.`);
  const file = path.join(repo, DIRECTOR_PAGE);
  let made = false;
  try {
    if (value === 'on' && committedPage(repo, loadConfig(repo, { machine: false })) === null) {
      const text = fs.readFileSync(path.join(TEMPLATES, 'director.md'), 'utf8');
      try { fs.writeFileSync(file, text, { flag: 'wx' }); made = true; } catch (e) { if (e.code !== 'EEXIST') throw e; } // there already: yours
    }
    write();
  } catch (e) {
    if (made) fs.rmSync(file, { force: true });
    if (e instanceof SpeckError) throw e;
    throw new SpeckError(`Couldn't save the director setting (${e.code || e.message}), so nothing changed. Check that you can write in speck/, then run this again.`);
  }
  return made ? `Made ${DIRECTOR_PAGE}. Write in it what you want, what the project may spend and what must never happen, then commit it with speck/config.yml. speck director says what's missing.` : null;
}

const indent = text => (text === null ? '  (nothing)' : text.split('\n').map(l => (l.trim() ? `  ${l}` : '')).join('\n'));
const money = n => `$${!Number.isInteger(n) && Number(n.toFixed(2)) === n ? n.toFixed(2) : n}`;

// speck director: whether it's on, what the page says and what's wrong with it.
export function cmdDirector(args) {
  if (args.length) throw new SpeckError('Usage: speck director');
  const repo = findRepoRoot(), cfg = loadConfig(repo), v = directorView(repo, cfg), odd = isSet(cfg.director) && !DIRECTOR.includes(cfg.director);
  console.log([
    `Director: ${v.on ? 'on' : 'off'}${odd ? ` (director in speck/config.yml is ${JSON.stringify(cfg.director)}, which is neither on nor off)` : ''}`,
    `Page: ${DIRECTOR_PAGE}, as last committed on ${cfg.base_branch}`,
    `Weekly total: ${v.weekly_total === null ? '(none)' : `${money(v.weekly_total)} for the whole project in any seven days`}`,
    `\nPriorities:\n${indent(v.priorities)}`, `\nNever:\n${indent(v.never)}`,
    ...(v.problems.length ? [`\nWrong with the page:\n${v.problems.map(p => `  ✗ ${p}`).join('\n')}`] : []),
    ...(v.differs ? [`\n${DIRECTOR_PAGE} in this checkout differs from the one committed on ${cfg.base_branch}, and only the committed one counts.`] : []),
  ].join('\n'));
}
