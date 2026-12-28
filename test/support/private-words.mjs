// The owner's private words, for 0082's check that no tracked file names them.
// They live on the owner's machine, outside the repo, so no tracked file holds them.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { projectName, wordsInProject } from '../../scripts/private-words.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export const privateWordsFile = (home = os.homedir()) => path.join(home, '.config', 'speck', 'private-words');

// The words that apply to speck's own repo (0782), as written: one per line, with blank lines and lines starting with #
// skipped. A missing file lists no words.
export function readPrivateWords(home = os.homedir()) {
  let text;
  try { text = fs.readFileSync(privateWordsFile(home), 'utf8'); }
  catch (e) {
    if (e.code === 'ENOENT' || e.code === 'ENOTDIR') return [];
    throw new Error(`Can't read ${privateWordsFile(home)} (${e.code}). Make it a readable file, or remove it to skip the check.`);
  }
  return wordsInProject(text, projectName(ROOT));
}

// Tracked files outside speck/ that contain any of the words (case-insensitive, literal). Files under speck/ are
// skipped: a test result is reused while nothing outside speck/ changes (0112), and tickets are checked for the
// words by speck lint (0121). scripts/prices.json is skipped too (0628): it holds model names copied from LiteLLM's
// public price list, which a private word can happen to match.
export function filesNaming(words, cwd) {
  const r = spawnSync('git', ['grep', '-l', '-i', '-F', ...words.flatMap(w => ['-e', w]), '--', '.', ':!speck/', ':!scripts/prices.json'],
    { cwd, encoding: 'utf8' });
  if (r.status > 1 || r.error) throw new Error(`git grep failed: ${r.stderr || r.error?.message}`);
  return r.stdout.split('\n').filter(Boolean);
}
