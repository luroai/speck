// 0830: whether an approved ticket whose acceptance criteria changed may ship by itself because the project's director and
// a second agent, of another make, both let it. This is the record of their answers, kept with speck run's in the main
// checkout and written only by the two commands (director-ship-act.mjs), as a build writes its own ticket's Notes. An
// answer is about the text of the criteria, before and now, and no commit, so merging the base branch in keeps it and any
// other text is asked about afresh. The runs are in director-ship-run.mjs.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { padId, worktreeList } from './core.mjs';
import { directorActs, readDirectorState } from './director-board.mjs';

const FILE = 'run.director-ships.json'; // not <id>.json, so nothing takes it for a build's record
export const STAGES = Object.freeze(['second', 'director']);
const hash = v => crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex').slice(0, 32);
// What the criteria in `change` (criteriaChange's) are known by, and the new ones alone.
export const criteriaKey = change => hash([change.before, change.now]);
export const nowKey = text => hash(text);

// A run's name in the director's record: never a ticket's id, as one ticket can have a question and later this.
export const shipName = (id, stage) => `${id}:${stage}`;
export function shipOf(name) {
  const m = String(name ?? '').match(/^(\d{4,}):(second|director)$/);
  return m ? { id: m[1], stage: m[2] } : null;
}
export const shipWho = (stage, called = '') => (stage === 'second' ? `second agent${called ? ` (${called})` : ''}` : 'director');

// ---------- the answers ----------

const object = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const answerOf = v => (object(v) && ['let-ship', 'hand-over'].includes(v.answer) && typeof v.why === 'string' && Number.isFinite(Date.parse(v.at)) ? v : null);
// { <id>: { key, now, second, director } }: each ticket's latest, each answer { answer, why, at, agent, called, make } or null.
export function readShips(runs) {
  let all = null;
  try { all = object(JSON.parse(fs.readFileSync(path.join(runs, FILE), 'utf8'))); } catch { /* none yet, or unreadable: nobody let anything ship */ }
  return new Map(Object.entries(all ?? {}).flatMap(([id, r]) => (object(r) && typeof r.key === 'string' ? [[id, { key: r.key, now: r.now, second: answerOf(r.second), director: answerOf(r.director) }]] : [])));
}
// Keeps `answer` of `stage` about ticket `id`'s criteria `change`. The second agent's starts a new record.
export function saveShip(runs, id, change, stage, answer) {
  const all = readShips(runs), key = criteriaKey(change), was = all.get(id);
  all.set(id, { key, now: nowKey(change.now), second: null, director: null, ...(stage === 'director' && was?.key === key ? { second: was.second } : {}), [stage]: answer });
  const file = path.join(runs, FILE), tmp = `${file}.${process.pid}.tmp`;
  try { fs.writeFileSync(tmp, `${JSON.stringify(Object.fromEntries(all), null, 2)}\n`); fs.renameSync(tmp, file); } finally { fs.rmSync(tmp, { force: true }); }
}
// The answers about just these criteria, or null.
export const answersOn = (all, id, change) => { const r = all.get(id); return r && r.key === criteriaKey(change) ? r : null; };
const bothLet = r => r?.second?.answer === 'let-ship' && r.director?.answer === 'let-ship';

// The main checkout's runs folder, for reading.
export function mainRuns(repo) {
  let main = repo;
  try { main = worktreeList(repo)[0]?.path || repo; } catch { /* not a git checkout: this one */ }
  return path.join(main, 'speck', '.cache', 'runs');
}
// Both answers, when the two let ticket `id` ship with the criteria `change` gives and the director acts now, or null.
export function letShip(repo, cfg, id, change, runs = mainRuns(repo)) {
  if (!change) return null;
  const r = answersOn(readShips(runs), padId(id), change);
  return bothLet(r) && directorActs(repo, cfg) ? r : null;
}

// ---------- the board ----------

// What the board gives for a ticket: a function of its id, its status, its criteria's `change` (or null), `held` (no
// recorded decision covers it) and only(), whether that's all that holds it. criteria_let is whether both let it ship and
// that counts now. director_ship is null, or { key, stage: whose answer is next, will: they're to decide or are deciding,
// left: why it's yours after all, { why, at, handed, by, called }, let: both answers }.
export function shipBoard(repo, cfg, runs, acts) {
  const all = readShips(runs), s = acts ? readDirectorState(runs) : null;
  return (id, status, change, held, only) => {
    const r = change && held ? answersOn(all, id, change) : null, let_ = bothLet(r) ? { second: r.second, director: r.director } : null;
    if (!change || !held || !(acts || let_)) return { criteria_let: false, director_ship: null };
    const key = criteriaKey(change), base = { key, stage: null, will: false, left: null, let: let_ };
    if (!acts || let_) return { criteria_let: acts, director_ship: base };
    const no = STAGES.find(x => r?.[x]?.answer === 'hand-over');
    if (no) return { criteria_let: false, director_ship: { ...base, left: { why: r[no].why, at: r[no].at, handed: true, by: no, called: r[no].called ?? '' } } };
    const stage = r?.second ? 'director' : 'second', name = shipName(id, stage), going = s.running?.id === name && s.running.key === key, gone = s.left[name];
    const left = !going && gone?.key === key ? { why: gone.why, at: gone.at ?? null, handed: false, by: stage, called: '' } : null;
    return { criteria_let: false, director_ship: { ...base, stage, left, will: status === 'approved' && !left && (going || s.tried[name] !== key) && only() } };
  };
}

// The line `speck status` puts under an approved ticket from its director_ship, or none.
export function shipLines(d) {
  if (d?.will) return ['        → Its criteria changed, so the director and a second agent will decide whether it ships'];
  return d?.left ? [`        → ${leftSaid(d.left)}`] : [];
}
export const leftSaid = left => `The ${shipWho(left.by, left.called)} ${left.handed ? 'left shipping it to you' : 'didn\'t say whether it ships, so it waits for you'}: ${left.why}`;

// The entries `decided` in `speck status --json` gets for tickets both let ship in the seven days before `now`, from board
// entries. nowOf(e) gives a done ticket's criteria, as one whose criteria changed again was never let ship with them.
export function shipsDecided(entries, runs, nowOf, now = Date.now()) {
  const all = readShips(runs);
  return entries.flatMap(e => {
    const r = all.get(String(e.id));
    if (!bothLet(r) || now - Date.parse(r.director.at) > 7 * 864e5 || !(e.status === 'done' ? nowKey(nowOf(e)) === r.now : e.director_ship?.let)) return [];
    return [{ id: e.id, title: e.title, option: 'Let it ship with its changed criteria', at: r.director.at, criteria_changed: true, by: 'director', question: null, why: r.director.why, other_options: ['Leave it with you'],
      let_ship: true, second: { agent: r.second.agent, called: r.second.called, why: r.second.why, at: r.second.at } }];
  });
}
