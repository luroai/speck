// 0782: words under a `[<project>]` line in ~/.config/speck/private-words apply only in the project of that name.
import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { wordsInProject, privateWordList } from '../scripts/private-words.mjs';
import { stagedPrivateLines, messagePrivateLines } from '../scripts/commit-check.mjs';
import { ticketRounds } from '../scripts/core.mjs';
import { saveLogin } from '../scripts/logins.mjs';
import { commitFile, fakeHome, hookedRepo, write } from './support/commit-check.mjs';
import { shipRepo, env, gIn, BRANCH } from './support/ship.mjs';
import { ROOT, approveVerdict, commandRepo, startRepo } from './support/speck.mjs';
import { speck } from './support/cli.mjs';
import { readPrivateWords } from './support/private-words.mjs';

// A word for every project, one for the project in `dir` and one for another project.
const listFor = dir => `Everyword\n\n[${path.basename(dir)}]\nHereword\n\n[other-project]\nElseword\n`;

// Runs `use` with the home folder set to one whose private-words file holds `list`.
function withHome(list, use) {
  const { home } = fakeHome(list), old = { HOME: process.env.HOME, USERPROFILE: process.env.USERPROFILE };
  Object.assign(process.env, { HOME: home, USERPROFILE: home });
  try { return use(home); }
  finally { for (const [k, v] of Object.entries(old)) if (v === undefined) delete process.env[k]; else process.env[k] = v; }
}

test('0782 AC1: words under a [<project>] line apply only in that project, until the next such line', () => {
  const text = 'every\n# [app]\n[app]\nmine\n\n  [ Other One ]  \r\ntheirs\r\n[app]\nmine too\n';
  assert.deepEqual(wordsInProject(text, 'app'), ['every', 'mine', 'mine too']);
  assert.deepEqual(wordsInProject(text, 'APP'), ['every', 'mine', 'mine too'], 'the name is matched in any case');
  assert.deepEqual(wordsInProject(text, 'other one'), ['every', 'theirs']);
  assert.deepEqual(wordsInProject(text, 'app2'), ['every']);
  assert.deepEqual(wordsInProject(text, ''), ['every'], 'no project known: only the words for every project');
});

test('0782 AC1: a list with no [<project>] line applies in every project, as before', () => {
  for (const name of ['app', 'constructor', ''])
    assert.deepEqual(wordsInProject('# mine\n\nAlpha\n a [b] c \n[half\n', name), ['Alpha', 'a [b] c', '[half']);
});

test('0782 AC1: an empty [] line names no project, so the words after it apply in every project', () => {
  assert.deepEqual(wordsInProject('[app]\nmine\n[ ]\nevery\n', 'other'), ['every']);
});

test('0782 AC1: the project is the main checkout\'s folder name, in a ticket\'s worktree too', () => {
  const r = shipRepo();
  assert.notEqual(path.basename(r.wt), path.basename(r.dir));
  withHome(listFor(r.dir), () => {
    for (const at of [r.dir, r.wt]) assert.deepEqual(privateWordList(at).words, ['everyword', 'hereword'], at);
    assert.deepEqual(privateWordList().words, ['everyword'], 'outside any project');
  });
  withHome(`[${path.basename(r.wt)}]\nnever\n`, () => assert.deepEqual(privateWordList(r.wt).words, []));
});

test('0782 AC1: speck\'s own check of its files reads the words that apply to speck', () => {
  const name = path.basename(path.dirname(gIn(ROOT, 'rev-parse', '--path-format=absolute', '--git-common-dir').stdout.trim()));
  assert.deepEqual(readPrivateWords(fakeHome(`Every\n[${name}]\nMine\n[not-${name}]\nTheirs\n`).home), ['Every', 'Mine']);
});

test('0782 AC2: the ready check ignores a word scoped to another project, and refuses one scoped to this one', () => {
  const r = startRepo({ ready: false });
  const file = path.join(r.dir, 'speck', 'tickets', '0001-export-bookings.md'), before = fs.readFileSync(file, 'utf8');
  const e = { ...env, ...withHome(listFor(r.dir), home => ({ HOME: home, USERPROFILE: home })) };
  const check = line => { fs.writeFileSync(file, `${before}\n## Notes\n- ${line}\n`); return speck(r.dir, e, 'check', '1').stdout; };
  assert.doesNotMatch(check('Ask elseword.'), /private word/);
  assert.match(check('Ask hereword.'), /✗ Line \d+ contains one of your private words/);
  assert.match(check('Ask everyword.'), /✗ Line \d+ contains one of your private words/);
});

test('0782 AC2: the commit check and the commit message check ignore a word scoped to another project', () => {
  const r = shipRepo();
  write(r.wt, 'notes.md', 'elseword\nhereword\neveryword\n');
  gIn(r.wt, 'add', 'notes.md');
  withHome(listFor(r.dir), home => {
    assert.deepEqual(stagedPrivateLines(r.wt), [{ file: 'notes.md', line: 2, what: 'word' }, { file: 'notes.md', line: 3, what: 'word' }]);
    const msg = path.join(home, 'msg');
    fs.writeFileSync(msg, 'Elseword\nHereword\n');
    assert.deepEqual(messagePrivateLines(msg, r.wt), [{ line: 2, what: 'word' }]);
  });
});

test('0782 AC2: the installed hooks know the project by its main checkout\'s name, in a worktree too', () => {
  const r = hookedRepo('# filled in below\n'), wt = `${r.dir}-side`;
  fs.writeFileSync(path.join(r.home, '.config', 'speck', 'private-words'), listFor(r.dir));
  assert.equal(r.g('worktree', 'add', '-q', '-b', 'side', wt).status, 0);
  for (const at of [r.dir, wt]) {
    const ok = commitFile(r, 'a.md', 'elseword\n', at, 'about elseword');
    assert.equal(ok.status, 0, ok.stderr);
    assert.match(commitFile(r, 'b.md', 'hereword\n', at).stderr, /b\.md line 1: one of your private words/);
    r.g('-C', at, 'rm', '-qf', 'b.md');
  }
});

test('0782 AC2: speck ship refuses a word scoped to this project, and ships one scoped to another', () => {
  const r = shipRepo();
  const note = text => { write(r.wt, 'speck/ideas/n.md', `${text}\n`); gIn(r.wt, 'add', 'speck/ideas/n.md'); gIn(r.wt, 'commit', '-q', '--no-verify', '-m', 'note'); };
  const e = { ...env, ...withHome(listFor(r.dir), home => ({ HOME: home, USERPROFILE: home })) };
  note('hereword');
  const refused = speck(r.dir, e, 'ship', '1');
  assert.equal(refused.status, 17, refused.stdout + refused.stderr);
  assert.match(refused.stderr, /speck\/ideas\/n\.md line 1/);
  note('elseword');
  const shipped = speck(r.dir, e, 'ship', '1');
  assert.equal(shipped.status, 0, `${BRANCH}: ${shipped.stdout}${shipped.stderr}`);
});

test('0782 AC2: a saved review round keeps a word scoped to another project, and redacts one scoped to this one', () => {
  const r = commandRepo();
  const { home } = fakeHome(listFor(r.dir));
  const v = { ...approveVerdict, summary: 'Elseword, Hereword, Everyword.' };
  const out = r.runEnv({ HOME: home, USERPROFILE: home, FAKE_VERDICT: JSON.stringify(v) }, 'review', '1');
  assert.equal(out.status, 0, out.stdout + out.stderr);
  assert.equal(ticketRounds(fs.readFileSync(r.ticketFile, 'utf8')).rounds.at(-1).verdict.summary, 'Elseword, [private], [private].');
});

test('0782 AC3: a saved test login\'s password counts in its own project, whatever the list says', () => {
  const r = shipRepo(), other = shipRepo();
  saveLogin(r.dir, 'admin', 'ann', 'Pw-0782-Kx9q');
  for (const list of [null, '[other-project]\nPw-0782-Kx9q\n', `[${path.basename(r.dir)}]\nunrelated\n`]) withHome(list, () => {
    assert.deepEqual(privateWordList(r.wt).logins, ['pw-0782-kx9q']);
    assert.deepEqual(privateWordList(other.dir).logins, []);
    write(r.wt, 'login.md', 'pw-0782-kx9q\n');
    gIn(r.wt, 'add', 'login.md');
    assert.deepEqual(stagedPrivateLines(r.wt), [{ file: 'login.md', line: 1, what: 'login' }]);
  });
});

test('0782 AC4: the brief\'s section on private words gives the [<project>] line', () => {
  const section = fs.readFileSync(path.join(ROOT, 'docs', 'brief.md'), 'utf8').split('\n').find(l => l.includes('`~/.config/speck/private-words`') && l.includes('`speck check`'));
  assert.ok(section?.includes('`[<project>]`'));
});
