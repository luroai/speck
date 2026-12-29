// 0788: a project's initiatives: goals with an end, or standing work with none (0792), each with many tickets. Each is a file,
// speck/initiatives/<id>.md, and a ticket's `initiative:` names the one it serves.
import fs from 'node:fs';
import path from 'node:path';
import { SpeckError, STATUSES, TEMPLATES, findRepoRoot, loadConfig, padId, parseTicket, sectionText, setField, slugify, worktreeList } from './core.mjs';
import { INITIATIVE_STATUSES, INITIATIVE_TYPES, SETTINGS, budgetOf, ownerOf, refusalOf, settingValue, settingsOf, typeOf } from './initiative-settings.mjs';
import { budgetLine, budgetView } from './budget.mjs'; // 0795
import { projectHold } from './weekly-total.mjs'; // 0809
import { checkLink, ownerLine, ownerView } from './owner.mjs'; // 0793
import { waitingQuestions } from './owner-questions.mjs'; // 0810
import { withDirector } from './director-asks.mjs'; // 0811
import { runsOf } from './spend-view.mjs';
import { againstTarget, measureOf, measureView } from './measures.mjs';
import { lastWeeks, when } from './weeks.mjs';

const SECTIONS = ['Goal', 'Why', 'Done when'];
// An id starts with a letter, so it's never taken for a ticket's number.
const INITIATIVE_ID = /^[a-z][a-z0-9-]*$/;
export const USAGE = 'Usage: speck initiative new "<title>" [--standing], speck initiative list, speck initiative show <id>, speck initiative measure <id>, speck initiative set <id> <key> <value> or speck initiative round <id>';
export const FOLDER = 'speck/initiatives';

const text = v => (['string', 'number', 'boolean'].includes(typeof v) ? String(v).trim() : '');
const realDate = v => /^\d{4}-\d\d-\d\d$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().startsWith(v);
const parsed = raw => { try { return parseTicket(raw.replace(/\r\n/g, '\n')); } catch { return null; } };

// What's wrong with the file of initiative `id` that holds `raw`: nothing when it has the shape above.
export function initiativeShape(id, raw) {
  const t = parsed(raw);
  if (!t) return ['It has no frontmatter. Copy the lines between the two --- from an initiative `speck initiative new` makes.'];
  const { fm, sections } = t, errors = [];
  if (!INITIATIVE_ID.test(id)) errors.push(`Its file name gives the id "${id}", which must start with a lower-case letter and have only lower-case letters, digits and hyphens.`);
  else if (text(fm.id) !== id) errors.push(`id must be "${id}", as its file is named (got "${text(fm.id)}").`);
  if (!text(fm.title)) errors.push('title is empty.');
  if (!INITIATIVE_STATUSES.includes(fm.status)) errors.push(`status must be active, done or dropped (got "${text(fm.status)}").`);
  const type = typeOf(fm);
  if (!INITIATIVE_TYPES.includes(type)) errors.push(`type must be goal or standing (got "${type}").`); // 0792
  if (!realDate(text(fm.created))) errors.push(`created must be a date, as YYYY-MM-DD (got "${text(fm.created)}").`);
  errors.push(...measureOf(fm).errors); // 0789
  for (const s of SETTINGS.filter(x => x.key.startsWith('budget.'))) { const v = settingValue(fm, s); if (typeof v !== 'number' && v !== '') errors.push(refusalOf(s, String(v))); } // 0795
  for (const s of SECTIONS) {
    if (s === 'Done when' && type === 'standing') continue;
    const lines = sections[s.toLowerCase()];
    if (!sectionText(lines)) errors.push(`The "${s}" section is ${lines ? 'empty' : 'missing'}.`);
  }
  return errors;
}

// Every initiative in `repo`, the oldest first, as { id, title, type, status, created, goal, done_when, measure,
// measureErrors, settings, errors }. One whose frontmatter can't be read has the status ''.
export function readInitiatives(repo) {
  const dir = path.join(repo, FOLDER);
  let names;
  try { names = fs.readdirSync(dir).filter(f => f.endsWith('.md')); } catch { return []; } // none yet
  return names.map(f => {
    const id = f.slice(0, -3);
    let raw;
    try { raw = fs.readFileSync(path.join(dir, f), 'utf8'); } catch (e) { return { id, title: '', type: 'goal', status: '', created: '', goal: null, done_when: null, measure: null, measureErrors: [], settings: [], owner: ownerOf({}), budget: budgetOf({}), errors: [`It can't be read (${e.code || e.message}).`] }; }
    const { fm, sections } = parsed(raw) ?? { fm: {}, sections: {} };
    const m = measureOf(fm); // 0789
    return { id, title: text(fm.title), type: typeOf(fm), status: text(fm.status), created: text(fm.created), goal: sectionText(sections.goal), done_when: sectionText(sections['done when']), measure: m.measure, measureErrors: m.errors, settings: settingsOf(fm), owner: ownerOf(fm), budget: budgetOf(fm), errors: initiativeShape(id, raw) };
  }).sort((a, b) => a.created.localeCompare(b.created) || a.id.localeCompare(b.id));
}

// ---------- a ticket's link ----------

// The initiative ticket `fm` names, trimmed: '' when it names none.
export const ticketInitiative = fm => text(fm?.initiative);

// The repo a ticket's file is in: the folder above speck/tickets/ or speck/tickets/done/.
export function repoOf(file) {
  const dir = path.dirname(file);
  return path.resolve(path.basename(dir) === 'done' ? path.dirname(dir) : dir, '..', '..');
}

function notListed(id, all) {
  const active = all.filter(i => i.status === 'active').map(i => i.id);
  return `initiative "${id}" isn't in ${FOLDER}/. ${active.length ? `Use an active one (${active.join(', ')})` : 'This project has no active ones: make one with `speck initiative new "<title>"`'}, or leave it blank.`;
}

const stateOf = it => (it.status ? `is ${it.status}` : 'has no status');
// Refuses an `id` that isn't an active initiative of `repo`.
function checkInitiative(id, repo) {
  const all = readInitiatives(repo), it = all.find(i => i.id === id);
  if (!it) throw new SpeckError(notListed(id, all));
  if (it.status !== 'active') throw new SpeckError(`initiative "${id}" ${stateOf(it)}, and only an active one can be given, so nothing changed. Check ${FOLDER}/${id}.md.`);
  checkLink(repo, it); // 0793: while it has an owner, only its rounds link tickets to it
}
export const checkTicketInitiative = (id, file) => checkInitiative(id, repoOf(file));

// The initiative given to `speck new` as --initiative=<id>, checked: '' when it wasn't given.
export function initiativeArg(args, repo) {
  const given = args.filter(a => a === '--initiative' || a.startsWith('--initiative='));
  if (!given.length) return '';
  const id = given[0].slice('--initiative='.length).trim();
  if (given.length > 1 || !id) throw new SpeckError('--initiative must be --initiative=<id>, given once, with the id of an active initiative (`speck initiative list`). Leave it out for a ticket with none.');
  checkInitiative(id, repo);
  return id;
}

// A ticket's errors and warnings for the ready check, against `all`, the project's initiatives, read from the ticket's
// own checkout when not given. One that has ended only warns, as finishing it must not break the tickets it had.
export function ticketInitiativeLint({ fm, file }, all = null) {
  const id = ticketInitiative(fm);
  if (!id || !(all || file)) return { errors: [], warnings: [] };
  const known = all ?? readInitiatives(repoOf(file)), it = known.find(i => i.id === id);
  if (!it) return { errors: [notListed(id, known)], warnings: [] };
  return { errors: [], warnings: it.status === 'active' ? [] : [`initiative "${id}" ${stateOf(it)}, so it isn't active.`] };
}

// ---------- how far each has got ----------

// The folder the base branch is checked out in, where measures are taken and their readings kept (0789), or null.
export function baseCheckout(repo, cfg) {
  try { return worktreeList(repo).find(w => w.branch === cfg.base_branch)?.path ?? null; } catch { return null; } // not a git checkout
}

// The ids of the done tickets among `own` that shipped in the week `now` is in and in the one before (0792).
export function shippedByWeek(own, now = new Date()) {
  const [last, current] = lastWeeks(2, now), done = own.filter(t => t.fm.status === 'done' && Number.isFinite(Date.parse(t.fm.finished)));
  const of = week => done.filter(t => when(t.fm.finished).week === week).map(t => padId(t.fm.id));
  return { current: of(current), last: of(last) };
}

// `all` as `speck status --json` gives them, with the ids of their tickets among `tickets` in each status. One whose
// frontmatter can't be read is left out: `speck check` names it. `at` is the checkout that has their readings (0789).
// `busy`: the ids of the tickets being built or reviewed, for an owner's owner.when_idle (0796).
// 0810: and its owner's questions waiting for your answer, left out when there are none.
// 0795: and each one's budget, with a round that's due waiting while its budget holds it, or the project's weekly total
// does (0809).
export function initiativesView(all, tickets, at, now = new Date(), busy = []) {
  let cfg = {};
  try { cfg = loadConfig(at); } catch { /* the builder's default */ }
  const total = projectHold(at, cfg, now.getTime());
  return all.filter(i => i.status).map(({ id, title, type, status, goal, done_when, created, measure, settings, owner: o, budget: b }) => {
    const own = tickets.filter(t => ticketInitiative(t.fm) === id), of = s => own.filter(t => t.fm.status === s);
    const budget = budgetView(at, cfg, { id, owner: o, budget: b }, tickets, now.getTime());
    const owner = heldRound(ownerView(at, { id, status, owner: o ?? ownerOf({}) }, of('done').filter(t => Number.isFinite(Date.parse(t.fm.finished))).map(t => ({ id: padId(t.fm.id), finished: t.fm.finished })), now.getTime(), busy), budget, total); // 0793
    const asked = withDirector(at, cfg, runsOf(at), { id, status, owner: o }, waitingQuestions(at, { id, title })); // 0810. 0811: each saying whether it's the director's
    const standing = type === 'standing', weeks = standing && shippedByWeek(own, now);
    return { id, title, type, status, goal, done_when, created, ...measureView(at, id, measure, standing), ...(standing ? { shipped_this_week: weeks.current.length, shipped_last_week: weeks.last.length } : {}), settings, owner, budget, ...(asked.length ? { questions: asked } : {}), tickets: Object.fromEntries(STATUSES.map(s => [s, of(s).map(t => (s === 'done' ? { id: padId(t.fm.id), finished: text(t.fm.finished) || null } : padId(t.fm.id)))])) };
  });
}

// 0795: an owner's round that's due waits while its initiative's budget holds it.
const heldRound = (o, b, total) => (o && (b.held || total) && o.due_now ? { ...o, due_now: false, waiting: [b.held ? `its budget holds it: ${b.why}` : '', total?.text].filter(Boolean).join('. ') } : o);

export const shippedLine = (current, last) => `${current} shipped this week, ${last} last week`;

// 0795: a budget is said once one is set.
export const showBudget = b => !!b && (b.cap_usd !== null || b.hold_above !== null);

function line(i) {
  const standing = i.type === 'standing', counts = STATUSES.filter(s => i.tickets[s].length && !(standing && s === 'done')).map(s => `${i.tickets[s].length} ${s}`);
  if (standing) counts.push(shippedLine(i.shipped_this_week, i.shipped_last_week));
  const reached = i.reached && i.status === 'active' ? `. If the goal is met, mark it done: set status to done in ${FOLDER}/${i.id}.md` : '';
  return `  ${i.id}  ${i.title}${standing ? ' (standing)' : ''}: ${counts.join(', ') || 'no tickets'}${i.measure ? `\n    ${againstTarget(i)}${reached}` : ''}${i.owner ? `\n    ${ownerLine(i.owner)}` : ''}${showBudget(i.budget) ? `\n    ${budgetLine(i.budget)}` : ''}`;
}

// speck status's part on them, printed only when there are active ones. `busy` as initiativesView takes it.
export function printActive(repo, cfg, tickets, busy = []) {
  const active = initiativesView(readInitiatives(repo), tickets, baseCheckout(repo, cfg) ?? repo, new Date(), busy).filter(i => i.status === 'active');
  if (active.length) console.log(`\nINITIATIVES (${active.length} active)\n${active.map(line).join('\n')}`);
}

// ---------- the commands ----------

function newInitiative(repo, args) {
  const words = args.filter(a => a !== '--standing'), standing = words.length < args.length; // 0792
  const title = words.join(' ').replace(/\s+/g, ' ').trim();
  if (!title || args.length - words.length > 1 || words.some(a => a.startsWith('--'))) throw new SpeckError(USAGE);
  const slug = /[a-z0-9]/i.test(title) ? slugify(title).replace(/-+$/, '') : '';
  const id = INITIATIVE_ID.test(slug) ? slug : ['initiative', slug].filter(Boolean).join('-');
  const file = path.join(repo, FOLDER, `${id}.md`);
  let body = fs.readFileSync(path.join(TEMPLATES, standing ? 'initiative-standing.md' : 'initiative.md'), 'utf8');
  for (const [k, v] of [['id', id], ['title', JSON.stringify(title)], ['created', new Date().toISOString().slice(0, 10)]]) body = setField(body, k, v);
  try { fs.mkdirSync(path.dirname(file), { recursive: true }); } catch (e) { throw new SpeckError(`Couldn't make the folder ${FOLDER}/ (${e.code || e.message}), so nothing was made. Check that nothing else has that name and that you can write there, then run this again.`); }
  try { fs.writeFileSync(file, body, { flag: 'wx' }); } catch (e) {
    throw new SpeckError(e.code === 'EEXIST' ? `${FOLDER}/${id}.md already exists, so nothing was made. Give this one another title.`
      : `Couldn't write ${FOLDER}/${id}.md (${e.code || e.message}), so nothing was made. Check that you can write there, then run this again.`);
  }
  console.log(path.relative(process.cwd(), file));
}

// `ticketsOf(repo, cfg)` gives every ticket, as speck status counts them.
export function cmdInitiative([sub, ...rest], ticketsOf) {
  if (sub !== 'new' && !(sub === 'list' && !rest.length)) throw new SpeckError(USAGE);
  const repo = findRepoRoot();
  if (sub === 'new') return newInitiative(repo, rest);
  const all = readInitiatives(repo);
  if (!all.length) return console.log('No initiatives yet. Make one with `speck initiative new "<title>"`.');
  const cfg = loadConfig(repo), view = initiativesView(all, ticketsOf(repo, cfg), baseCheckout(repo, cfg) ?? repo), parts = [];
  for (const s of INITIATIVE_STATUSES) {
    const own = view.filter(i => i.status === s);
    if (own.length) parts.push(`${s.toUpperCase()} (${own.length})\n${own.map(line).join('\n')}`);
  }
  const broken = all.filter(i => i.errors.length);
  if (broken.length) parts.push(broken.map(i => `! ${FOLDER}/${i.id}.md needs fixing: run speck check ${i.id}`).join('\n'));
  console.log(parts.join('\n\n'));
}

// speck check (or lint) <initiative>, or every initiative without one.
export function cmdLintInitiatives([id]) {
  const all = readInitiatives(findRepoRoot()), own = id === undefined ? all : all.filter(i => i.id === id);
  if (!own.length && id !== undefined) throw new SpeckError(`No initiative "${id}" in ${FOLDER}/. Give an initiative's id, a ticket's number, or nothing to check every initiative.`);
  if (!own.length) return console.log('No initiatives to check. To check a ticket, give its number: speck check <id>.');
  for (const i of own) for (const e of i.errors) console.log(`✗ ${FOLDER}/${i.id}.md: ${e}`);
  const bad = own.filter(i => i.errors.length).length;
  if (bad) throw new SpeckError('', 1);
  console.log(`✓ ${own.length === 1 ? `${own[0].id} has` : `All ${own.length} initiatives have`} the right shape.`);
}
