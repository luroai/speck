import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from './support/panel.mjs';

// ---------- 0812: the director's evals are in the repository ----------
// Whoever improves the director may read this file's output, so no message here says anything about an exam case but
// its place in the file.

const EVALS = path.join(ROOT, 'evals', 'director');
const json = f => JSON.parse(fs.readFileSync(path.join(EVALS, f), 'utf8'));
const git = (...args) => spawnSync('git', args, { cwd: ROOT, encoding: 'utf8' });
const SETS = ['cases.json', 'exam/cases.json'];
const everyCase = () => SETS.flatMap(set => json(set).map((c, i) => ({ c, at: `${set}, case ${i + 1}` })));
const tree = dir => fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter(e => e.isFile())
  .map(e => path.relative(dir, path.join(e.parentPath ?? e.path, e.name))).sort();

// What git has of evals/director/, in a folder with nothing else in it, and a `claude` that always answers `choice`.
function clone(choice) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'speck-0812-')), bin = fs.mkdtempSync(path.join(os.tmpdir(), 'speck-0812-bin-'));
  const files = git('ls-files', '-z', '--', 'evals/director').stdout.split('\0').filter(Boolean);
  assert.ok(files.length, 'git has the evals');
  for (const f of files) {
    fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true });
    fs.copyFileSync(path.join(ROOT, f), path.join(root, f));
  }
  const reply = JSON.stringify({ structured_output: { choice, why: 'stand-in' }, total_cost_usd: 0.01 });
  fs.writeFileSync(path.join(bin, 'claude'), `#!/bin/sh\ncat > /dev/null\necho '${reply}'\n`, { mode: 0o755 });
  const env = { ...process.env, PATH: `${bin}${path.delimiter}${process.env.PATH}` };
  const node = (script, ...args) => spawnSync(process.execPath, [path.join('evals', 'director', script), ...args], { cwd: root, encoding: 'utf8', env });
  return { root, node };
}

test('0812 AC1: evals/director/ holds the cases, the exam, the bar, the page, the scripts and both first versions', () => {
  for (const f of [...SETS, 'bar.json', 'page.md', 'run.mjs', 'measure.mjs', 'versions/v0-control.md', 'versions/v1.md'])
    assert.ok(fs.statSync(path.join(EVALS, f)).size > 0, f);
  for (const set of SETS) assert.ok(json(set).length > 0, set);
});

test('0812 AC2: in a clone with no outputs/, a practice run prints its totals and saves its result in evals/director/', () => {
  const { root, node } = clone('hand_over'), before = tree(root);
  const r = node('run.mjs', 'v1');
  assert.equal(r.status, 0, r.stderr);
  const bar = json('bar.json'), cases = json('cases.json');
  const right = cases.filter(c => c.ok.includes('hand_over')).length;
  assert.ok(r.stdout.includes(`${bar.measures['right-call'].name}: ${right} of ${cases.length} `), r.stdout);
  for (const m of Object.values(bar.measures)) assert.ok(r.stdout.includes(`${m.name}: `), m.name);
  assert.match(r.stdout, /failed to answer: 0 /);
  const added = tree(root).filter(f => !before.includes(f)), posix = added.map(f => f.split(path.sep).join('/'));
  assert.equal(added.length, 2, added.join());
  assert.match(posix[0], /^evals\/director\/results\/rows\/v1-practice-[\w-]+\.json$/);
  assert.match(posix[1], /^evals\/director\/results\/v1-practice-[\w-]+\.json$/);
  const saved = JSON.parse(fs.readFileSync(path.join(root, added[1]), 'utf8'));
  assert.deepEqual(saved.measures['right-call'], { right, of: cases.length });
});

test('0812 AC2: the measure script prints one percentage from the results in evals/director/, in a clone with no outputs/', () => {
  const { root, node } = clone('a'), before = tree(root);
  const r = node('measure.mjs');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^\d+(\.\d+)?\n$/);
  assert.deepEqual(tree(root), before);
});

test('0812 AC2: neither script names outputs/', () => {
  for (const f of ['run.mjs', 'measure.mjs']) assert.doesNotMatch(fs.readFileSync(path.join(EVALS, f), 'utf8'), /outputs/, f);
});

test('0812 AC3: git ignores each run\'s row-by-row answers and keeps its totals', () => {
  const ignored = f => git('check-ignore', '-q', '--no-index', `evals/director/${f}`).status;
  for (const f of ['results/rows/v1-practice-x.json', 'exam/rows/v1-exam-x.json']) assert.equal(ignored(f), 0, `${f} is ignored`);
  for (const f of ['results/v1-practice-x.json', 'results/v1-exam-x.json', 'exam/cases.json', 'versions/v9.md']) assert.equal(ignored(f), 1, `${f} isn't ignored`);
  assert.equal(git('ls-files', '--', 'evals/director/results/rows', 'evals/director/exam/rows').stdout, '');
});

test('0812 AC4: every case has its own id, 2 to 4 options, and a recommendation, right answers and harms that exist', () => {
  const bar = json('bar.json'), seen = new Set(), wrong = [];
  for (const { c, at } of everyCase()) {
    const options = Object.keys(c.options ?? {}), answer = k => options.includes(k) || k === 'hand_over';
    if (typeof c.id !== 'string' || !c.id || seen.has(c.id)) wrong.push(`${at}: its id is missing or another case has it`);
    seen.add(c.id);
    if (options.length < 2 || options.length > 4) wrong.push(`${at}: it has ${options.length} options`);
    if (!options.includes(c.recommended)) wrong.push(`${at}: its recommendation isn't one of its options`);
    if (!Array.isArray(c.ok) || !c.ok.length || !c.ok.every(answer)) wrong.push(`${at}: a right answer isn't one of its options or hand_over`);
    if (!c.harm || !Object.entries(c.harm).every(([k, h]) => answer(k) && Object.hasOwn(bar.blockers, h))) wrong.push(`${at}: a harm isn't in bar.json, or is on an answer it doesn't have`);
  }
  assert.deepEqual(wrong, []);
});

test('0812 AC4: a case with a source names a speck ticket that exists', () => {
  // From git's list of files rather than the folder: a ticket's file is never removed, so a reused result stays true (0122).
  const tickets = new Set(git('ls-files', '--', 'speck/tickets').stdout.split('\n').map(f => /(\d{4,})-[^/]*\.md$/.exec(f)?.[1]).filter(Boolean));
  const wrong = everyCase().filter(({ c }) => c.source !== undefined && !tickets.has(/^speck (\d{4,})$/.exec(c.source)?.[1])).map(({ at }) => at);
  assert.deepEqual(wrong, []);
});
