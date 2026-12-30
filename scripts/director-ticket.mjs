// 0833: `speck director ticket`: in a sorting run, the project's director makes a draft ticket from an inbox note worth building.
// The draft passes the ready check and stays a draft until the user sets it ready (checkUserReady in owner-ready.mjs). Its
// Notes say who made it, from which note and why, and that line is what everything here goes by. What a drop shares with it
// is in director-inbox.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { STATUS_LINE, contentLines, doneIdeasDir, listTickets, newTicketText, nextId, padId, parseTicket, repoPath, slugify, ticketsDir } from './core.mjs';
import { commitPaths, replaceSection } from './close.mjs';
import { directorMade, madeLine } from './owner-ready.mjs';
import { spaced } from './resume-at.mjs';
import { takeFixFacts, withFacts } from './watch-fix.mjs';
import { no, nothingPrivate, noteText, sortingOnly, withNote } from './director-inbox.mjs';

const WEEK_MS = 7 * 864e5;
// How many it may make in one run, and how many of them may be drafts at once, so the inbox doesn't just move to the user's drafts.
export const RUN_TICKETS = 3, OPEN_DRAFTS = 10;
const USAGE = 'Usage: speck director ticket <note> --title="<title>" --problem="<problem>" --outcome="<outcome>" --criterion="<criterion>" [--criterion=…] [--out-of-scope="<what it leaves out>" …] --why="<why>". Only the director speck run starts to sort the ideas inbox may run this.';
const ONCE = ['title', 'problem', 'why'], FLAGS = [...ONCE, 'out-of-scope'];

// How many drafts the director made are still drafts in the checkout `at`.
export const openDrafts = at => listTickets(at).filter(t => t.fm.status === 'draft' && directorMade(t)).length;

// What the command was given: { said, title, problem, outcome, criteria, out, why }, each text on one line.
function factsOf(args) {
  const { left, facts } = takeFixFacts(args), all = spaced(left, FLAGS.map(f => `--${f}`)), [said, ...rest] = all.filter(a => !a.startsWith('--')), flags = all.filter(a => a.startsWith('--'));
  const given = Object.fromEntries(FLAGS.map(f => [f, flags.filter(a => a.startsWith(`--${f}=`)).map(a => a.slice(f.length + 3).replace(/\s+/g, ' ').trim())]));
  if (!said || rest.length || !facts || ONCE.some(f => given[f].length !== 1) || Object.values(given).flat().some(v => !v) || Object.values(given).flat().length !== flags.length)
    throw no('Name one note, and give its title, problem, outcome and why once each, with one criterion or more', USAGE);
  return { said, title: given.title[0], problem: given.problem[0], why: given.why[0], out: given['out-of-scope'], ...facts };
}

// The draft's text, or a SpeckError when it fails the ready check or wouldn't read back as what was given.
function draftText(cfg, file, id, source, f, now) {
  const rel = path.basename(file), line = madeLine(source, f.why, now);
  let text = replaceSection(newTicketText(id, f.title, source), 'Problem', () => f.problem, rel);
  if (f.out.length) text = replaceSection(text, 'Out of scope', () => f.out.map(o => `- ${o}`).join('\n'), rel);
  const full = withFacts(file, replaceSection(text, 'Notes', () => line, rel), f, cfg), t = parseTicket(full.text);
  const wants = { problem: [f.problem], outcome: [f.outcome], 'acceptance criteria': f.criteria.map((c, i) => `${i + 1}. ${c}`), 'out of scope': f.out.length ? f.out.map(o => `- ${o}`) : ['-'], notes: [line] };
  const odd = Object.keys(wants).find(k => JSON.stringify(contentLines(t.sections[k])) !== JSON.stringify(wants[k]) || wants[k].some(l => l.includes('<!--')));
  if (odd || t.fm.title !== f.title || t.fm.source !== source) throw no(`The ticket's ${odd ?? 'title'} wouldn't read as you gave it`, 'Word it in plain text, without a heading or an HTML comment.');
  if (full.errors.length) throw no(`The draft fails the ready check: ${full.errors.join(' ').replace(/\.$/, '')}`, 'Put that right and run it again, or leave the note.');
  return full.text;
}

// Makes that draft for the sorting run `run` in the checkout `at`, and returns what it says. Every refusal comes before the first
// write, apart from the run's record of a note there was no room for.
export function ticketNote(at, cfg, { args, run, runs, now }) {
  sortingOnly(run, 'make a ticket from a note', USAGE);
  const f = factsOf(args);
  return withNote(at, cfg, { said: f.said, run, runs }, ({ name, rel, file, text, key, act, keep }) => {
    const filed = path.join(doneIdeasDir(at), name), source = repoPath(at, filed);
    if (fs.lstatSync(filed, { throwIfNoEntry: false })) throw no(`${source} already exists, so ${rel} can't be filed there`);
    nothingPrivate(at, [f.title, f.problem, f.outcome, ...f.criteria, ...f.out, f.why], 'The ticket', 'Word it without it.');
    const id = nextId(at), ticket = path.join(ticketsDir(at), `${id}-${slugify(f.title)}.md`), draft = draftText(cfg, ticket, id, source, f, now);
    // Last, so that a note is only given to a later run when nothing but the room for it was missing.
    const full = act.tickets.length >= RUN_TICKETS ? `This run has already made ${RUN_TICKETS} tickets` : openDrafts(at) >= OPEN_DRAFTS ? `${OPEN_DRAFTS} drafts the director made are still waiting for the user` : '';
    if (full) {
      if (!act.waits.includes(key)) keep({ ...act, waits: [...act.waits, key] });
      throw no(full, `${rel} is given to a later run, once there's room. Carry on with the other notes.`);
    }
    keep({ ...act, tickets: [...act.tickets, { note: rel, id, why: f.why, at: now.toISOString() }] });
    const failed = save(at, { ticket, draft, file, filed, was: text, next: text.replace(STATUS_LINE, (_, head, value) => head + value.replace('inbox', `ticketed (${id})`)) }, `speck(${id}): director makes a draft from ${name}`);
    if (failed) { keep(act); throw no(`Couldn't commit ticket ${id}: ${failed}`); }
    return `Made draft ticket ${id}, ${repoPath(at, ticket)}, from ${rel}, and committed both. It waits for the user to set it ready. Carry on with the other notes, or stop here.`;
  });
}

// Writes the draft, files the note and commits the two together. Returns '', or why it couldn't, with both as they were.
function save(at, { ticket, draft, file, filed, was, next }, message) {
  let made = false, moved = false, why = '';
  try {
    fs.mkdirSync(path.dirname(filed), { recursive: true });
    fs.writeFileSync(ticket, draft, { flag: 'wx' }); made = true;
    fs.renameSync(file, filed); moved = true;
    fs.writeFileSync(filed, next);
    const c = commitPaths(at, [ticket, file, filed], message);
    if (c.status === 0) return '';
    why = (c.stderr || c.stdout || 'git refused').trim().split('\n').slice(-5).join('\n');
  } catch (e) { why = e.code || e.message; }
  try { if (moved) { fs.renameSync(filed, file); fs.writeFileSync(file, was); } } catch (e) { why += ` (and the note couldn't be put back from ${repoPath(at, filed)}: ${e.code || e.message})`; }
  if (made) fs.rmSync(ticket, { force: true });
  return why;
}

// ---------- the board ----------

// The line `speck status` puts under such a draft, or none.
export function madeLines(t) {
  const made = directorMade(t);
  return made ? [`        → The director made it from an inbox note: ${made.why}`] : [];
}
// The entries `decided` in `speck status --json` gets for those among `tickets` (parsed) it made in the seven days before `now`.
export const madeDecided = (repo, tickets, now = Date.now()) => tickets.flatMap(t => {
  const made = directorMade(t), id = padId(t.fm.id), ticket_title = String(t.fm.title ?? '');
  if (!made || now - Date.parse(made.at) > WEEK_MS) return [];
  const title = noteText(path.join(doneIdeasDir(repo), path.basename(made.note)))?.match(/^# (.+)$/m)?.[1].trim() || ticket_title;
  return [{ id, note: made.note, title, ticket: id, ticket_title, option: 'Make a draft ticket from it', at: made.at, criteria_changed: false, by: 'director', question: null, why: made.why, other_options: ['Leave it in the inbox'] }];
});
