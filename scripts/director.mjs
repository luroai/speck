// 0806: a project's director, one agent for the decisions wider than any one initiative. This is how a project turns it
// on, with `director` in speck/config.yml, and the page the user writes for it, speck/director.md: what they want, what
// the whole project may spend in a week and what must never happen. The page counts only as last committed on the base
// branch, so an edit nobody has committed, or one in a ticket's branch, is never taken as the user's word.
import fs from 'node:fs';
import path from 'node:path';
import { SpeckError, TEMPLATES, findRepoRoot, loadConfig } from './core.mjs';
import { notTheUser } from './owner-ready.mjs';
import { baseCheckout } from './initiatives.mjs';
import { DIRECTOR_PAGE, committedPage, directorOn, directorView, money } from './director-page.mjs';
import { cmdDirectorAct } from './director-answer.mjs'; // 0807
import { projectHold, projectWeek, weekCost } from './weekly-total.mjs'; // 0809

export const DIRECTOR = Object.freeze(['off', 'on']);
const EXPLAIN = `Whether the project has a director, on or off, to decide what reaches wider than one initiative, guided by the page you write in ${DIRECTOR_PAGE}: your priorities, what the whole project may spend in any seven days and what must never happen. Turning it on makes that page from a template when there's none. While it's on and its page has no problem, it answers the questions blocked builds ask, whatever the ticket's risk, in place of watch taking their recommendations, up to 3 on one ticket, and the questions initiatives' owners ask, up to 5 for one initiative in seven days, raising an initiative's limit when one asks for that and it agrees, and the questions speck asks about stuck work, which count towards a ticket's 3, and leaves with you what only you can do. It also sets a complete fix ticket speck wrote ready when it agrees it's worth building, up to 5 in seven days, unless it's high risk, and at most once a day drops the inbox notes something else already covers, which speck restore brings back, and makes draft tickets, for you to set ready, from up to 3 worth building. An approved ticket held back only because its criteria changed ships when it and a second agent of another make both let it. And speck starts no new work once the project has cost the page's weekly_total. Only you can turn it on, and speck director shows the page and anything wrong with it.`;

const isSet = v => v !== undefined && v !== null && v !== '' && !(typeof v === 'object' && !Object.keys(v).length);

// `speck config show`'s row for it, with the engineering manager's settings.
export function directorRow(cfg) {
  const value = isSet(cfg.director) ? cfg.director : 'off';
  return { key: 'director', value, is_default: value === 'off', speck_default: 'off', explain: EXPLAIN };
}

// The lines `speck status` opens with while the director is on: one when its page has a problem, and one while the
// project's weekly total holds new work (0809).
export function directorLines(repo, cfg) {
  if (!directorOn(cfg)) return [];
  const { problems, weekly_total } = directorView(repo, cfg), hold = projectHold(baseCheckout(repo, cfg) ?? repo, cfg);
  return [problems.length ? `The director is on, but does nothing${weekly_total === null ? '' : ' beyond holding the project to its weekly total'} until ${DIRECTOR_PAGE} is fixed on ${cfg.base_branch}: ${problems.join('; ')}.` : '', hold ? `${hold.text}.` : ''].filter(Boolean);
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

// speck director answer|hand-over: what the director may do about a blocked question, or one an owner asked (0811), agree|hand-over about an answer of its that changes a check (0834), let-ship|hand-over about changed criteria (0830), ready|hand-over about a fix ticket speck wrote (0829), drop, for an inbox note something else covers (0832), and ticket, to make a draft from one (0833). speck director: whether it's on, what the page says, what the project has cost against its total and what's wrong.
export function cmdDirector(args) {
  if (['answer', 'agree', 'let-ship', 'ready', 'drop', 'ticket', 'hand-over'].includes(args[0])) return cmdDirectorAct(args); // 0807: the director's own
  if (args.length) throw new SpeckError('Usage: speck director');
  const repo = findRepoRoot(), cfg = loadConfig(repo), v = directorView(repo, cfg), odd = isSet(cfg.director) && !DIRECTOR.includes(cfg.director);
  const at = baseCheckout(repo, cfg) ?? repo, now = Date.now(), week = projectWeek(at, cfg, now), hold = projectHold(at, cfg, now); // 0809
  console.log([
    `Director: ${v.on ? 'on' : 'off'}${odd ? ` (director in speck/config.yml is ${JSON.stringify(cfg.director)}, which is neither on nor off)` : ''}`,
    `Page: ${DIRECTOR_PAGE}, as last committed on ${cfg.base_branch}`,
    `Weekly total: ${v.weekly_total === null ? '(none)' : `${money(v.weekly_total)} for the whole project in any seven days`}`,
    `Cost so far: ${weekCost(week)} in the last seven days${week.unknown ? ', as some of its work has a cost speck doesn\'t know' : ''}`,
    ...(hold ? [`${hold.text}.`] : []),
    `\nPriorities:\n${indent(v.priorities)}`, `\nNever:\n${indent(v.never)}`,
    ...(v.problems.length ? [`\nWrong with the page:\n${v.problems.map(p => `  ✗ ${p}`).join('\n')}`] : []),
    ...(v.differs ? [`\n${DIRECTOR_PAGE} in this checkout differs from the one committed on ${cfg.base_branch}, and only the committed one counts.`] : []),
  ].join('\n'));
}
