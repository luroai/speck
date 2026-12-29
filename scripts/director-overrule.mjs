// 0827: the user overruling the answer the project's director gave an initiative's owner: `speck owner answer` on a
// question the director answered. The user's answer replaces it, and what the director's changed is put back, committed
// alone: a raised limit (director-raise.mjs), the initiative marked done (director-close.mjs) or a draft set ready
// (director-ready.mjs). What has moved on since is left as it is, and said.
import fs from 'node:fs';
import path from 'node:path';
import { SpeckError, findTicket, padId, parseTicket, posix, sh, writeField } from './core.mjs';
import { commitTicketOnly, replaceSection } from './close.mjs';
import { SETTINGS, settingValue } from './initiative-settings.mjs';
import { writeSetting } from './initiative-set.mjs';
import { allQuestions, closes } from './owner-questions.mjs';
import { gitSays } from './director-asks.mjs';
import { commitsSince, committed, fileOf } from './director-raise.mjs';
import { notOnBase, overruledLine } from './owner-ready.mjs';

const lastLine = r => (r.stderr || r.stdout || 'git refused').trim().split('\n').at(-1);
const read = file => { try { return fs.readFileSync(file, 'utf8'); } catch { return ''; } };
const frontmatterOf = text => { try { return parseTicket(text.replace(/\r\n/g, '\n')).fm; } catch { return null; } };
const DIRTY = 'has changes nobody has committed';
// Something left as it is: `left` says what and why, and `todo` what the user can do about it.
const leave = (left, todo = '') => ({ left, todo });

// Refuses to put anything back in a checkout that would commit it to the wrong branch.
function checkBase(at, cfg) {
  const not = notOnBase(at, cfg);
  if (not) throw new SpeckError(`${not[0].toUpperCase()}${not.slice(1)}, so what the director's answer changed can't be put back, and nothing changed. Switch to ${cfg.base_branch}, then run this again.`);
}

// A function that puts `file`, committed as `made`, back to `raw`: it returns '' or why it couldn't.
const undoer = (at, file, raw, made, message) => () => {
  try {
    if (fs.readFileSync(file, 'utf8') !== made) return `${posix(path.relative(at, file))} has changed since`;
    fs.writeFileSync(file, raw);
    const c = commitTicketOnly(at, file, made, message);
    return c.status === 0 ? '' : lastLine(c);
  } catch (e) { return e.code || e.message; }
};

// The limit or the status question `q` names, back to what it was.
function settingBack(at, cfg, id, q) {
  const { setting, from, to } = q.sets, rel = fileOf(id), file = path.join(at, rel), shuts = closes(q);
  const todo = `speck initiative set ${id} ${setting} ${from}`, what = shuts ? 'the initiative\'s status' : setting;
  checkBase(at, cfg);
  if (gitSays(at, file)) return leave(`${rel} ${DIRTY}, so ${what} was left as it is`, `Commit or undo those changes, then put it back with ${todo}`);
  const s = SETTINGS.find(x => x.key === setting), now = settingValue(frontmatterOf(read(file)) ?? {}, s);
  if (now === from) return leave(`${what} is ${from} already`);
  if (now !== to) return leave(`${what} is ${now === '' || now === undefined || now === null ? 'blank' : now} now, not the ${to} the director's answer made it, so it was left as it is`, `To change it, run ${todo}`);
  if (shuts) { // done again, after someone made it active, is theirs. The question was asked while it was active.
    const since = commitsSince(at, cfg, id, q), were = since?.map(c => String(frontmatterOf(committed(at, c.hash, id) ?? '')?.status ?? '')).reverse();
    if (!were || were.slice(were.indexOf(to)).some(x => x !== to)) return leave(were ? 'the initiative\'s status has changed again since the director marked it done, so it was left as it is' : `the history of ${rel} can't be read, so the initiative's status was left as it is`, `To make it active, run ${todo}`);
  }
  const by = `the user overruled the project's director (question ${q.number})`;
  const { raw, text } = writeSetting(at, id, s, String(from), { check: () => {}, message: `speck: initiative ${id}: ${setting} back to ${from}, as ${by}` });
  return { put_back: shuts ? 'the initiative to active' : `${setting} to ${from}`, undo: undoer(at, file, raw, text, `speck: initiative ${id}: ${setting} is ${to} again, as the user's answer to question ${q.number} wasn't saved`) };
}

// The ticket question `q` names, back to a draft that only the user can set ready (notItsDraft).
function ticketBack(at, cfg, id, q, now) {
  const { ticket } = q.sets, started = () => !!sh('git', ['branch', '--list', `${cfg.branch_prefix}${ticket}-*`], { cwd: at }).stdout.trim();
  const going = () => leave(`the build of ticket ${ticket} has started, so it was left as it is`, `If it's still being built, speck stop ${ticket} ends its build. Once it has shipped, undoing it takes a new ticket`);
  let t;
  try { t = findTicket(at, ticket); } catch { return started() ? going() : leave(`ticket ${ticket} can't be read, so it was left as it is`); }
  const { status } = t.fm, rel = posix(path.relative(at, t.file));
  if (status === 'done') return leave(`ticket ${ticket} has shipped, so it was left as it is`, 'Undoing it takes a new ticket');
  if (status === 'cancelled') return leave(`ticket ${ticket} is cancelled, so it was left as it is`);
  if (started()) return going();
  if (status !== 'ready' && status !== 'draft') return leave(`ticket ${ticket} is ${status} now, so it was left as it is`, `To drop it, run speck cancel ${ticket} "<why>"`);
  checkBase(at, cfg);
  const todo = `put it back with speck set ${ticket} status draft and commit it`;
  if (gitSays(at, t.file)) return leave(`${rel} ${DIRTY}, so ticket ${ticket} was left as it is`, `Commit or undo those changes, then, if it's still ready, ${todo}`);
  if (status === 'draft') return leave(`ticket ${ticket} is a draft already`);
  let noted;
  try { noted = replaceSection(t.raw, 'Notes', old => `${old}${old && '\n'}${overruledLine(id, q.number, now)}`, rel); } catch { return leave(`${rel} has no "## Notes" to say so in, so ticket ${ticket} was left as it is`, `To ${todo}`); }
  let commit;
  try {
    fs.writeFileSync(t.file, noted);
    writeField({ ...t, raw: noted }, 'status', 'draft');
    commit = commitTicketOnly(at, t.file, t.raw, `speck(${padId(ticket)}): back to draft, as the user overruled the project's director (question ${q.number} of initiative ${id})`);
  } catch (e) { commit = { status: 1, stderr: e.message }; try { fs.writeFileSync(t.file, t.raw); } catch { /* never written */ } }
  if (commit.status !== 0) throw new SpeckError(`Couldn't commit ${rel}, so nothing changed: ${lastLine(commit)}`);
  const undo = undoer(at, t.file, t.raw, read(t.file), `speck(${padId(ticket)}): ready again, as the user's answer to question ${q.number} of initiative ${id} wasn't saved or its build had started`);
  if (started() && !undo()) return going(); // speck run started it meanwhile
  return { put_back: `ticket ${ticket} to a draft`, undo };
}

// What putting back the change the director's answer to `q` made comes to: { put_back, undo }, { left, todo } or {}.
const putBack = (at, cfg, id, q, now) => (q.readied === true ? ticketBack(at, cfg, id, q, now) : q.raised === true || q.closed === true ? settingBack(at, cfg, id, q) : {});

// Whether question `q` is one the user can overrule.
export const canOverrule = q => q?.state === 'answered' && q.answered_by === 'director';

// Saves `answer` as the user's to question `was` of initiative `id`, which the director answered, for update() to call
// with the questions' lock held: { all, out }. `did` is given `undo`, which makes the director's change again if the
// answer can't be saved, and `todo`, what the user can do about what was left.
export function overrule(at, cfg, id, was, answer, now, did) {
  const { undo = null, todo = '', ...came } = putBack(at, cfg, id, was, now.getTime());
  Object.assign(did, { undo, todo });
  const latest = allQuestions(at, id), q = latest.find(x => x.number === was.number); // a commit can outlast the lock, when the project has slow hooks
  if (JSON.stringify(q) !== JSON.stringify(was)) throw new SpeckError(`Question ${was.number} of initiative "${id}" changed meanwhile, so nothing changed. Run this again.`);
  const { answered_by: _by, answer_why: why, given_at: _given, ...rest } = was;
  const changed = { ...rest, answer, answered_at: now.toISOString(), overruled: { answer: was.answer, why, at: was.answered_at, ...came } };
  return { all: latest.map(x => (x === q ? changed : x)), out: changed };
}
