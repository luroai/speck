// 0832: speck restore <note>: brings back an inbox note the project's director dropped (director-inbox.mjs), its text and
// status as they were before, committed alone. It's the user's: no agent speck starts may use it. The restored text is
// kept too, so no later sorting run is given it.
import fs from 'node:fs';
import path from 'node:path';
import { SpeckError, findRepoRoot, ideasDir, loadConfig, worktreeList } from './core.mjs';
import { baseCheckout } from './initiatives.mjs';
import { notOnBase, notTheUser } from './owner-ready.mjs';
import { committedNotes, directorDrop, noteKey, noteName, noteRel, noteText, saveNote } from './director-inbox.mjs';

const FILE = 'run.director-restored.json'; // not <id>.json, so nothing takes it for a build's record
// The keys (noteKey) of the notes brought back, as they were then.
export function restoredKeys(runs) {
  try { const v = JSON.parse(fs.readFileSync(path.join(runs, FILE), 'utf8')); return Array.isArray(v) ? v.filter(k => typeof k === 'string') : []; } catch { return []; }
}
function keepKey(runs, key) {
  const file = path.join(runs, FILE), tmp = `${file}.${process.pid}.tmp`;
  fs.mkdirSync(runs, { recursive: true });
  try { fs.writeFileSync(tmp, `${JSON.stringify([...new Set([...restoredKeys(runs), key])])}\n`); fs.renameSync(tmp, file); } finally { fs.rmSync(tmp, { force: true }); }
}

export function restoreNote(repo, args, env = process.env) {
  if (args.length !== 1 || args[0].startsWith('--')) throw new SpeckError('Usage: speck restore <note>, a note in speck/ideas/ that the project\'s director dropped.');
  const who = notTheUser(env) ?? (env.SPECK_REVIEW_RUN ? 'a reviewer' : null);
  if (who) throw new SpeckError(`Only you can bring back a note the director dropped, and this is ${who}, so nothing changed.`);
  const cfg = loadConfig(repo), at = baseCheckout(repo, cfg) ?? repo, away = notOnBase(at, cfg);
  if (away) throw new SpeckError(`T${away.slice(1)}, so nothing changed. Switch to ${cfg.base_branch} and run this again.`);
  const name = noteName(at, args[0]), rel = name && noteRel(name), file = name && path.join(ideasDir(at), name), text = name && noteText(file);
  if (!text) throw new SpeckError(`There's no note ${args[0]} in speck/ideas/, so nothing changed.`);
  const was = directorDrop(text);
  if (!was) throw new SpeckError(`${rel} isn't a note the project's director dropped, so nothing changed.`);
  if (!committedNotes(at).has(name)) throw new SpeckError(`${rel} has changes nobody has committed, so nothing changed. Commit or undo them, then run this again.`);
  let main = at;
  try { main = worktreeList(at)[0]?.path || at; } catch { /* not a git checkout: this one */ }
  try { keepKey(path.join(main, 'speck', '.cache', 'runs'), noteKey(rel, was.text)); } catch (e) { throw new SpeckError(`Couldn't write in speck/.cache/runs (${e.code || e.message}), so nothing changed.`); }
  const failed = saveNote(at, file, text, was.text, `speck: bring back ${name}`);
  if (failed) throw new SpeckError(`Couldn't commit ${rel}, so it's still dropped:\n${failed}`);
  return `Brought back ${rel}, and committed it. It's in the inbox as it was, and the director won't be given it again unless its text changes.`;
}
export function cmdRestore(args) { console.log(restoreNote(findRepoRoot(), args)); }
