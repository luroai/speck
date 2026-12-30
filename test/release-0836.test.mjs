import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT, CLI } from './support/panel.mjs';
import { changelogSection, releaseMismatches, setupPromptProblems } from './support/release.mjs';
import { builtWithSpeckFigures, doneTicketsAt } from './support/figures.mjs';
import { commitBySubject } from './support/commits.mjs';
import { checkConfigValue } from '../scripts/config.mjs';
import { readPage } from '../scripts/director-page.mjs';
import { privateWords } from '../scripts/private-words.mjs';

// ---------- 0836: prepare release 1.14.0 ----------

const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const notes = () => read('docs/releases/v1.14.0.md');
const INSTALL = /npx github:luroai\/speck#v1\.14\.0 init/;
// The day this release was built, when it refreshed the price table.
const BUILT_ON = '2026-12-30';

test('0836 AC1: package.json is version 1.14.0', () => {
  assert.equal(JSON.parse(read('package.json')).version, '1.14.0');
});

test('0836 AC1: speck init prints speck 1.14.0', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'speck-'));
  spawnSync('git', ['init', '-q', '-b', 'main'], { cwd: dir });
  const r = spawnSync('node', [CLI, 'init', '--skip-checks'], { cwd: dir, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^speck 1\.14\.0: /m);
});

// Where the section sits, that it describes each change and that the older sections are unchanged are about how the
// changelog reads: checked by review.
test('0836 AC2: CHANGELOG.md has a 1.14.0 section, naming how to install it', () => {
  const s = changelogSection(read('CHANGELOG.md'), '1.14.0');
  assert.ok(s, 'CHANGELOG.md has a 1.14.0 section');
  assert.match(s, INSTALL, 'it says how to install this release');
});

test('0836 AC2: CHANGELOG.md\'s 1.14.0 section names the settings and commands the changes touch', () => {
  const s = changelogSection(read('CHANGELOG.md'), '1.14.0');
  for (const name of ['`speck config set director on`', '`speck/director.md`', '`weekly_total`', '`speck director`', '`speck restore <note>`',
    '`speck owner answer <initiative> <number> "<answer>"`', '`watch`', '`auto_ship`', '`speck status`']) assert.ok(s.includes(name), name);
});

test('0836 AC2: the 1.13.0 section is still there beside the 1.14.0 one', () => {
  const log = read('CHANGELOG.md');
  for (const v of ['1.14.0', '1.13.0']) assert.ok(changelogSection(log, v), `CHANGELOG.md has a ${v} section`);
});

// Only the version is a fact in the README's status line (0491): the rest of its wording, and what it says of the
// director, is checked by review.
test('0836 AC3: the README\'s and the brief\'s status lines name 1.14.0', () => {
  for (const f of ['README.md', 'docs/brief.md']) assert.match(read(f), /Status: 1\.14\.0\b/, f);
});

test('0836 AC3: the setup prompt still installs the latest release', () => {
  assert.deepEqual(setupPromptProblems(read('README.md')), []);
});

// A later release refreshes the table again, so this checks it was taken no earlier than the day this was built.
test('0836 AC3: the shipped price table was taken on or after the day 1.14.0 was built', () => {
  const table = JSON.parse(read('scripts/prices.json'));
  assert.match(table.taken, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(table.taken >= BUILT_ON, table.taken);
  assert.ok(Object.keys(table.models).length > 0, 'it has rates');
});

test('0836 AC4: the release notes say how to update to 1.14.0, turn the director on and overrule it', () => {
  for (const name of ['speck config set director on', 'speck/director.md', 'weekly_total', 'speck director', 'speck config set watch fix',
    'speck owner answer <initiative> <number> "<answer>"', 'speck restore <note>', 'speck set <id> status draft']) assert.ok(notes().includes(name), name);
  assert.match(notes(), INSTALL);
  assert.equal(checkConfigValue('director', 'on'), 'on');
  assert.doesNotThrow(() => checkConfigValue('watch', 'fix'));
});

test('0836 AC4: the example page in the release notes is one the director takes', () => {
  const example = notes().match(/^```markdown\n([\s\S]*?)^```$/m)?.[1];
  assert.ok(example, 'an example page');
  const page = readPage(example);
  assert.deepEqual(page.problems, []);
  assert.equal(page.weekly_total, 100);
});

// The totals of the exam run that let section 3 of the director's skill in (0831), and of the one-line brief's on the same exam.
test('0836 AC4: the exam figures in the release notes are the ones in the results', () => {
  const totals = f => JSON.parse(read(`evals/director/results/${f}`));
  const v9 = totals('v9-exam-2026-12-29T19-31-05-413Z.json'), plain = totals('v0-control-exam-2026-12-29T10-28-56-496Z.json');
  assert.equal(v9.exam, plain.exam, 'both sat the same exam');
  const m = v9.measures, c = plain.measures;
  const figures = [m['right-call'].right, m['right-call'].of, m.against.right, m.against.of, m['leaves-you-alone'].of, m['hands-over'].of, c['right-call'].right, c['hands-over'].right];
  for (const n of figures) assert.match(notes(), new RegExp(`\\b${n}\\b`), String(n));
  assert.equal(v9.harm.length, 0);
  assert.ok(plain.harm.length > 0);
});

test('0836 AC4: the release notes link to the changelog heading GitHub makes for the 1.14.0 section', () => {
  const heading = read('CHANGELOG.md').match(/^## (1\.14\.0[^\n]*)$/m)?.[1];
  assert.ok(heading, 'CHANGELOG.md has a 1.14.0 heading');
  // GitHub's anchor: lower case, punctuation other than hyphens dropped, each space a hyphen.
  const anchor = heading.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/ /g, '-');
  assert.ok(notes().includes(`(https://github.com/luroai/speck/blob/v1.14.0/CHANGELOG.md#${anchor})`), anchor);
});

test('0836 AC4: the release notes use none of the private words', () => {
  const n = notes().toLowerCase();
  for (const w of privateWords(ROOT).words) assert.ok(!n.includes(w), 'a private word is in the release notes');
});

// The commit this release was built from, found by its message: main as it was when this ticket was built.
const BUILT_FROM = 'speck(0833): Let the director turn inbox notes into draft tickets';

// 0491: whether the README gives these figures is checked by review.
test('0836 AC5: the Built with speck figures 1.14.0 was built from match the done tickets then', t => {
  const commit = commitBySubject(BUILT_FROM);
  if (!commit) return t.skip('the commit this release was built from is not in this checkout\'s history');
  assert.deepEqual(builtWithSpeckFigures(doneTicketsAt(commit)), { shipped: 812, cancelled: 22, medianMinutes: 17, medianRounds: 2, firstRound: 397 });
});

test('0836 AC5: package.json and the newest changelog section name 1.14.0', () => {
  assert.deepEqual(releaseMismatches({ pkg: read('package.json'), changelog: read('CHANGELOG.md') }), []);
  assert.equal(JSON.parse(read('package.json')).version, '1.14.0');
});
