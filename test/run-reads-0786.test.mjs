// 0786: the 0721 board check tests pass whatever the date, and still fail when a second check repeats its work.
import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILE = path.join('test', 'run-reads-0721.test.mjs');
const YEAR = 365 * 864e5;

// Loaded before the test file: moves the process's clock `ms` ahead.
const clock = ms => `data:text/javascript,${encodeURIComponent(`
const Real = Date;
globalThis.Date = class extends Real {
  constructor(...a) { if (a.length) super(...a); else super(Real.now() + ${ms}); }
  static now() { return Real.now() + ${ms}; }
};`)}`;

// Runs the 0721 tests under `root`, as their own process, and returns its exit code and output.
function run0721(root, ...args) {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT; // or it would report to this run rather than print its results
  const r = spawnSync(process.execPath, [...args, '--test-reporter=tap', path.join(root, FILE)], { cwd: root, env, encoding: 'utf8', timeout: 120_000 });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
}

// A copy of the code and tests with `from` in closed-board.mjs replaced by `to`.
function copyWith(from, to) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'speck-0786-'));
  for (const d of ['scripts', 'skills', 'templates', path.join('test', 'support')]) fs.cpSync(path.join(ROOT, d), path.join(root, d), { recursive: true });
  for (const f of ['package.json', FILE]) fs.copyFileSync(path.join(ROOT, f), path.join(root, f));
  const board = path.join(root, 'scripts', 'closed-board.mjs'), text = fs.readFileSync(board, 'utf8');
  assert.ok(text.includes(from), `closed-board.mjs has ${from}`);
  fs.writeFileSync(board, text.replace(from, () => to));
  return root;
}

test('0786 AC1, AC3: every 0721 test passes with the clock set a year ahead', () => {
  const r = run0721(ROOT, '--import', clock(YEAR));
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /^ok \d+ - 0721 AC1: /m);
  assert.doesNotMatch(r.out, /^not ok /m);
});

test('0786 AC2: 0721 AC1 fails when a second board check starts git for a done ticket again', () => {
  const r = run0721(copyWith('if (shipped.has(key)) return shipped.get(key);', ''), '--test-name-pattern=0721 AC1');
  assert.notEqual(r.code, 0);
  assert.match(r.out, /and no git for the done ticket/, r.out);
});

test('0786 AC2: 0721 AC1 fails when a second board check reads a done ticket\'s build log again', () => {
  const r = run0721(copyWith('if (had?.key === key) return had.value;', ''), '--test-name-pattern=0721 AC1');
  assert.notEqual(r.code, 0);
  assert.match(r.out, /nothing changed, so no done or cancelled log is read again/, r.out);
});
