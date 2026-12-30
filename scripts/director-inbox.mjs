// 0832: the ideas inbox as the project's director sorts it: `speck director drop`, which sets a note that something else
// covers to `dropped`, and what's kept of it. A sorting run is given up to ten notes and may drop any of them, each once,
// or make a draft ticket from it (0833, director-ticket.mjs), and do nothing else. The note itself keeps what covers it and why, on a line under its status, so taking that line out
// brings it back word for word (restore.mjs). speck run's side is in director-inbox-run.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { STATUS_LINE, SpeckError, doneIdeasDir, findTicket, ideaStatus, ideasDir, padId, sh } from './core.mjs';
import { directorActs, dropAct, finishAct, readAct } from './director-board.mjs';
import { commitTicketOnly } from './close.mjs';
import { notOnBase } from './owner-ready.mjs';
import { homeFolder, homePathPattern, privateHit, privateSaid, privateWordList } from './private-words.mjs';
import { spaced } from './resume-at.mjs';
import { textKey } from './watch-fix.mjs';

const WEEK_MS = 7 * 864e5;
const USAGE = 'Usage: speck director drop <note> --covered-by=<ticket id or note> --why="<why>". Only the director speck run starts to sort the ideas inbox may run this.';
// The sorting run's name in the director's record, which no ticket or question can have, and what its cost is kept under,
// which no initiative can be called.
export const INBOX = 'inbox', INBOX_COSTS = '_inbox';

const NAME = /^[^/\\\p{Cc}]+\.md$/u; // a note's file name: one line, directly in its folder
export const noteRel = name => `speck/ideas/${name}`;
export const noteKey = (rel, text) => textKey(`${rel}\n${text}`);
// The text of the file `file`, or null when it's missing or isn't a plain file.
export const noteText = file => { try { return fs.lstatSync(file).isFile() ? fs.readFileSync(file, 'utf8') : null; } catch { return null; } };
// The file name of the note `said` names in speck/ideas/ of the checkout `at`, as its path there or its bare name, or null.
export function noteName(at, said) {
  const full = path.resolve(at, said), name = path.dirname(full) === ideasDir(at) ? path.basename(full) : said;
  return NAME.test(name) ? name : null;
}

// The names of the notes in speck/ideas/ that the checkout `at` has just as its last commit does.
export function committedNotes(at) {
  const names = (...args) => { const r = sh('git', args, { cwd: at }); return r.status === 0 ? r.stdout.split('\0').filter(Boolean).map(f => path.posix.basename(f)) : null; };
  const has = names('ls-tree', '-z', '--name-only', 'HEAD', '--', 'speck/ideas/'), changed = names('diff', '-z', '--name-only', '--no-renames', 'HEAD', '--', ':(glob)speck/ideas/*');
  return has && changed ? new Set(has.filter(n => NAME.test(n) && !changed.includes(n))) : new Set();
}

// ---------- the line in the note ----------

const LINE = /^Dropped by the project's director \((\d{4}-\d\d-\d\d) (\d\d:\d\d) UTC\), covered by (ticket \d+|speck\/ideas\/.+?\.md)\. Why: (.*)$/;
const droppedLine = (by, why, now) => `Dropped by the project's director (${now.toISOString().slice(0, 16).replace('T', ' ')} UTC), covered by ${by}. Why: ${why}`;
function droppedText(text, line) {
  const m = text.match(STATUS_LINE), end = m.index + m[0].length;
  return `${text.slice(0, m.index)}${m[1]}${m[2].replace('inbox', 'dropped')}${text.slice(end).startsWith('\r\n') ? '\r\n' : '\n'}${line}${text.slice(end)}`;
}
// What the line in a note the director dropped says, { at, by, why }, with the note's `text` as it was before, or null for any other note.
export function directorDrop(text) {
  const m = text.match(STATUS_LINE);
  if (!m || ideaStatus(text) !== 'dropped') return null;
  const end = m.index + m[0].length, next = text.slice(end).match(/^\r?\n([^\r\n]*)/), said = next?.[1].match(LINE), at = said ? Date.parse(`${said[1]}T${said[2]}:00Z`) : NaN;
  if (!Number.isFinite(at)) return null;
  return { at: new Date(at).toISOString(), by: said[3], why: said[4], text: `${text.slice(0, m.index)}${m[1]}${m[2].replace('dropped', 'inbox')}${text.slice(end + next[0].length)}` };
}

// ---------- speck director drop ----------

// One drop or ticket at a time, so that of two notes covering each other, dropped at the same moment, only one goes. A lock left
// for over a minute, by a command that was stopped, is cleared.
function oneAtATime(runs, fn) {
  const lock = path.join(runs, 'run.director-drop.lock'), end = Date.now() + 30000;
  for (;;) {
    try { fs.mkdirSync(lock); break; } catch (e) { if (e.code !== 'EEXIST') throw new SpeckError(`Couldn't write in speck/.cache/runs (${e.code || e.message}), so nothing changed.`); }
    try { if (Date.now() - fs.statSync(lock).mtimeMs > 60000) { fs.rmdirSync(lock); continue; } } catch { /* gone: try again */ }
    if (Date.now() > end) throw new SpeckError('Another note is still being dealt with, so nothing changed. Try again in a moment.');
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20);
  }
  try { return fn(); } finally { try { fs.rmdirSync(lock); } catch { /* already gone */ } }
}

// The notes a sorting run's record `act` says it dropped, each { note, by, why, at }: none when it has no record, or a damaged one.
export const dropsOf = act => (Array.isArray(act?.drops) && act.drops.every(d => typeof d?.note === 'string' && typeof d.by === 'string') ? act.drops : []);
// 0833: the same for the draft tickets it says it made, each { note, id, why, at }, and the keys of the notes it was refused a
// ticket for only because there was no room for one more.
export const ticketsOf = act => (Array.isArray(act?.tickets) && act.tickets.every(t => typeof t?.note === 'string' && typeof t.id === 'string') ? act.tickets : []);
export const waitsOf = act => (Array.isArray(act?.waits) ? act.waits.filter(k => typeof k === 'string') : []);

export const no = (why, then = '') => new SpeckError(`${why}, so nothing changed.${then ? ` ${then}` : ''}`);
// What `said` names as covering the note in `file`, as the note's line gives it, or a SpeckError when it can't cover it.
function coverOf(at, said, file) {
  if (/^\d{1,9}$/.test(said)) {
    const id = padId(said);
    let t;
    try { t = findTicket(at, id); } catch { throw no(`There's no ticket ${id} here that can be read`); }
    if (t.fm.status === 'cancelled') throw no(`Ticket ${id} was cancelled, so it covers nothing`);
    return `ticket ${id}`;
  }
  const full = path.resolve(at, said), dirs = [ideasDir(at), doneIdeasDir(at)];
  const found = (NAME.test(said) ? dirs.map(d => path.join(d, said)) : dirs.includes(path.dirname(full)) && NAME.test(path.basename(full)) ? [full] : []).find(f => noteText(f) !== null);
  if (!found) throw no(`--covered-by names "${said}", which is neither a ticket's id nor a note in speck/ideas/ or speck/ideas/done/`);
  const a = fs.statSync(found), b = fs.statSync(file);
  if (a.dev === b.dev && a.ino === b.ino) throw no('A note can\'t be covered by itself');
  const rel = path.relative(at, found).split(path.sep).join('/');
  if (ideaStatus(noteText(found)) === 'dropped') throw no(`${rel} was dropped, so it covers nothing`);
  return rel;
}

// 0833: refuses anything but the sorting run, `run` being the record of the one going now as director-answer.mjs checked it (null
// when it isn't). `what` it would do.
export function sortingOnly(run, what, usage) {
  if (!run) throw no(`Only the director speck run starts to sort the ideas inbox may ${what}, and none is running as this one`, usage);
  if (run.id !== INBOX) throw no('This run isn\'t sorting the ideas inbox', usage);
}
// Refuses `texts`, which a committed file would hold, when one has something private in it.
export function nothingPrivate(at, texts, where, then) {
  const { words, error, logins } = privateWordList(at), home = homeFolder(), re = home ? homePathPattern(home) : null;
  if (error) throw no(`~/.config/speck/private-words can't be read (${error})`);
  const hit = texts.map(t => privateHit(t, words, re, logins)).find(Boolean);
  if (hit) throw no(`${where} would hold ${privateSaid(hit)}`, then);
}

// Does `fn` to the note `said` names, one at a time, once it's sure that the run was given it, hasn't dealt with it and may
// still: fn({ name, rel, file, text, key, act, keep }), `act` being what the run has done and keep(next) saving that, which
// throws when it can't.
export function withNote(at, cfg, { said, run, runs }, fn) {
  const name = noteName(at, said), rel = name && noteRel(name), mine = (Array.isArray(run.notes) ? run.notes : []).find(n => n?.path === rel);
  if (!mine) throw no(`${said} wasn't given to this run`);
  return oneAtATime(runs, () => {
    const was = readAct(runs, run.token), act = { drops: dropsOf(was), tickets: ticketsOf(was), waits: waitsOf(was) }, file = path.join(ideasDir(at), name), text = noteText(file);
    if (act.drops.some(d => d.note === rel)) throw no(`This run has already dropped ${rel}`);
    if (act.tickets.some(t => t.note === rel)) throw no(`This run has already made a ticket from ${rel}`);
    if (!directorActs(at, cfg)) throw no('The director isn\'t on with a page that has no problem now');
    const away = notOnBase(at, cfg);
    if (away) throw no(`T${away.slice(1)}`);
    if (text === null) throw no(`${rel} is gone or can't be read`);
    if (ideaStatus(text) !== 'inbox') throw no(`${rel} is "${ideaStatus(text)}" now, no longer in the inbox`);
    if (noteKey(rel, text) !== mine.key) throw no(`${rel} has changed since this run was given it`);
    if (!committedNotes(at).has(name)) throw no(`${rel} isn't committed as it is now`);
    const keep = next => {
      try { if (Object.values(next).some(list => list.length)) finishAct(runs, run.token, next); else dropAct(runs, run.token); }
      catch (e) { throw no(`Couldn't write in speck/.cache/runs (${e.code || e.message})`); }
    };
    return fn({ name, rel, file, text, key: mine.key, act, keep });
  });
}

// Drops a note for the sorting run `run` in the checkout `at`, and returns what it says. Every refusal comes before the first write.
export function dropNote(at, cfg, { args, run, runs, now }) {
  const all = spaced(args, ['--covered-by', '--why']), [said, ...rest] = all.filter(a => !a.startsWith('--')), flags = all.filter(a => a.startsWith('--'));
  const given = name => flags.filter(f => f.startsWith(`--${name}=`)).map(f => f.slice(name.length + 3).replace(/\s+/g, ' ').trim());
  sortingOnly(run, 'drop a note', USAGE);
  const [by, why] = [given('covered-by'), given('why')];
  if (!said || rest.length || by.length !== 1 || why.length !== 1 || !by[0] || !why[0] || flags.length !== 2) throw no('Name one note, what covers it and why, each once', USAGE);
  return withNote(at, cfg, { said, run, runs }, ({ name, rel, file, text, act, keep }) => {
    const cover = coverOf(at, by[0], file), line = droppedLine(cover, why[0], now);
    nothingPrivate(at, [line], 'That line in the note', 'Word the reason without it.');
    // On record first, so the run can't drop it again even once it has been brought back.
    keep({ ...act, drops: [...act.drops, { note: rel, by: cover, why: why[0], at: now.toISOString() }] });
    const failed = saveNote(at, file, text, droppedText(text, line), `speck: director drops ${name}, covered by ${cover}`);
    if (failed) { keep(act); throw no(`Couldn't commit ${rel}: ${failed}`); }
    return `Dropped ${rel}, covered by ${cover}, and committed it. Carry on with the other notes, or stop here.`;
  });
}

// Writes note `file` as `next` and commits it alone. Returns '', or why it couldn't, with the note as it was.
export function saveNote(at, file, was, next, message) {
  let commit;
  try { fs.writeFileSync(file, next); commit = commitTicketOnly(at, file, was, message); }
  catch (e) { try { fs.writeFileSync(file, was); } catch { /* never written */ } return e.code || e.message; }
  return commit.status === 0 ? '' : (commit.stderr || commit.stdout || 'git refused').trim().split('\n').slice(-5).join('\n');
}

// ---------- the board ----------

const quoted = rel => (/^[\w./-]+$/.test(rel) ? rel : `'${rel.replaceAll('\'', '\'\\\'\'')}'`);
export const restoreCommand = rel => `speck restore ${quoted(rel)}`;
// The entries `decided` in `speck status --json` gets for the notes among `ideas`, as it gives them, that the director
// dropped in the seven days before `now`.
export const dropsDecided = (ideas, now = Date.now()) => ideas.flatMap(i => {
  const d = directorDrop(i.body);
  return d && now - Date.parse(d.at) <= WEEK_MS ? [{ id: i.path, note: i.path, title: i.title, option: `Drop it from the inbox, as ${d.by} covers it`, covered_by: d.by.replace(/^ticket /, ''), at: d.at, criteria_changed: false, by: 'director', question: null, why: d.why, other_options: ['Leave it in the inbox'], command: restoreCommand(i.path) }] : [];
});
