// The machine's test workers: a test command with {workers} in it gets a share of one budget every project on this
// machine draws on, so runs going at once never start more test processes than the machine has cores for.
import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { workerRequest, grantFor, takeWorkers, workerBudget, workersDir, usesWorkers, BACKGROUND_PATIENCE_MS, WORKERS_DIR_ENV } from '../scripts/test-workers.mjs';
import { inTurn, runTestsInTurn, testWorkers, WORKERS_NOTE } from '../scripts/turns.mjs';
import { workersGiven } from './support/suite.mjs';

// When this file itself runs in a run that has a share, as speck's own suite does, it starts without that run's marks.
delete process.env.SPECK_TEST_WORKERS; delete process.env[WORKERS_DIR_ENV];

const tmp = name => fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `speck-workers-${name}-`)));
// Budget 15, as a 16-core machine has: 3 kept back for small runs, 12 for the big ones.
const B = 15;
let n = 0;
const entry = (want, extra = {}) => ({ id: `e${String(++n).padStart(4, '0')}`, ...want, seq: n, granted: 0, ...extra });
const small = (files, extra) => entry(workerRequest(B, { files }), extra);
const big = (extra, priority = '') => entry(workerRequest(B, { priority }), extra);
const background = extra => entry(workerRequest(B, { lane: 'full' }), extra);

test('a run asks for workers by its kind: a few files, a suite, a ship, the full suite on the base branch', () => {
  assert.deepEqual(workerRequest(B, { files: 1 }), { kind: 'small', rank: 1, min: 1, max: 1 });
  assert.deepEqual(workerRequest(B, { files: 18 }), { kind: 'small', rank: 1, min: 2, max: 6 });
  assert.deepEqual(workerRequest(B, { files: 40 }), { kind: 'small', rank: 1, min: 2, max: 6 });
  assert.deepEqual(workerRequest(B, { files: 41 }), { kind: 'big', rank: 1, min: 6, max: 12 });
  assert.deepEqual(workerRequest(B), { kind: 'big', rank: 1, min: 6, max: 12 });
  assert.deepEqual(workerRequest(B, { priority: 'ship' }), { kind: 'big', rank: 0, min: 6, max: 12 });
  assert.deepEqual(workerRequest(B, { lane: 'full' }), { kind: 'background', rank: 2, min: 6, max: 6 });
  // The smallest machines still give every kind of run something to run with.
  for (const budget of [1, 2, 3]) for (const o of [{ files: 1 }, { files: 5 }, {}, { priority: 'ship' }, { lane: 'full' }]) {
    const want = workerRequest(budget, o);
    assert.ok(want.min >= 1 && want.min <= want.max && want.max <= budget, `${budget} ${JSON.stringify(o)} ${JSON.stringify(want)}`);
  }
  assert.equal(usesWorkers('node --test --test-concurrency={workers} {files}'), true);
  assert.equal(usesWorkers('npm test'), false);
  assert.deepEqual(testWorkers('npm test', { files: 3 }), null);
  assert.deepEqual(testWorkers('x {workers}', { files: 3 }), { files: 3, priority: '' });
});

test('a big run takes the big share, and small runs beside it only what is kept back for them', () => {
  const suite = big();
  assert.equal(grantFor(suite, [suite], B), 12);
  suite.granted = 12;
  const a = small(18), b = small(18);
  assert.equal(grantFor(a, [suite, a, b], B), 3);
  a.granted = 3;
  assert.equal(grantFor(b, [suite, a, b], B), 0, 'nothing is free, so the second small run waits');
  // Never more than the budget, whatever is going.
  assert.ok(suite.granted + a.granted <= B);
});

test('a big run waits for small runs to end rather than start with less, and holds new small runs to the reserve', () => {
  const a = small(18, { granted: 6 }), b = small(18, { granted: 6 });
  const suite = big();
  assert.equal(grantFor(suite, [a, b, suite], B), 0, '3 are free, and it needs 12');
  const c = small(18);
  assert.equal(grantFor(c, [a, b, suite, c], B), 0, 'small runs already hold more than the reserve');
  assert.equal(grantFor(suite, [b, suite, c], B), 0, '9 free: still not its share');
  assert.equal(grantFor(suite, [suite, c], B), 12);
  assert.equal(grantFor(c, [suite, c], B), 3, 'with none going, a small run starts on the reserve beside the waiting suite');
  // With no big run waiting, small runs take what's free.
  const d = small(18), e = small(18), f = small(18);
  assert.equal(grantFor(d, [d, e, f], B), 6);
  d.granted = 6;
  assert.equal(grantFor(e, [d, e, f], B), 6);
  e.granted = 6;
  assert.equal(grantFor(f, [d, e, f], B), 3);
});

test('big runs go one at a time, a ship\'s first, then in the order they came', () => {
  const going = big({ granted: 12 });
  const build = big(), ship = big({}, 'ship'), later = big();
  const all = [going, build, ship, later];
  for (const e of [build, ship, later]) assert.equal(grantFor(e, all, B), 0);
  const waiting = [build, ship, later];
  assert.equal(grantFor(ship, waiting, B), 12);
  assert.equal(grantFor(build, waiting, B), 0);
  assert.equal(grantFor(build, [build, later], B), 12);
  assert.equal(grantFor(later, [build, later], B), 0);
});

test('the full suite on the base branch takes half the big share, after the big runs waiting, and leaves room for one beside it', () => {
  const full = background();
  assert.equal(grantFor(full, [full], B), 6);
  const ship = big({}, 'ship');
  assert.equal(grantFor(full, [full, ship], B), 0, 'a waiting ship goes first, though it came later');
  full.granted = 6;
  assert.equal(grantFor(ship, [full, ship], B), 6, 'a ship that comes while it runs gets the other half');
  ship.granted = 6;
  const s = small(18);
  assert.equal(grantFor(s, [full, ship, s], B), 3);
  // Once it has waited long enough, it goes ahead of big runs that came after it, but still after a ship.
  const old = background({ seq: 1000 }), build = big({ seq: 2000 }), urgent = big({ seq: 3000 }, 'ship');
  assert.equal(grantFor(old, [old, build], B, 2000 + 1), 0);
  assert.equal(grantFor(old, [old, build], B, 1000 + BACKGROUND_PATIENCE_MS), 6);
  assert.equal(grantFor(build, [old, build], B, 1000 + BACKGROUND_PATIENCE_MS), 0);
  assert.equal(grantFor(old, [old, build, urgent], B, 1000 + BACKGROUND_PATIENCE_MS), 0);
});

const who = dir => ({ pid: process.pid, cwd: dir, run: 'r', runs: dir });
const put = (dir, e) => fs.writeFileSync(path.join(dir, `w.${e.id}.json`), JSON.stringify(e));
const shares = dir => fs.readdirSync(dir).filter(f => f.startsWith('w.'));
const uuid = i => `00000000-0000-0000-0000-${String(i).padStart(12, '0')}`;

test('takeWorkers keeps a run\'s share in the folder while it runs, and frees the share of a run that died', () => {
  const dir = tmp('take');
  const said = [];
  const o = { held: text => JSON.parse(text).gone !== true, say: m => said.push(m), budget: B, dir };
  const suite = takeWorkers(workerRequest(B), who(dir), o);
  assert.equal(suite.workers, 12);
  assert.equal(shares(dir).length, 1);
  const files = takeWorkers(workerRequest(B, { files: 18 }), who(dir), o);
  assert.equal(files.workers, 3);
  suite.release(); files.release();
  assert.deepEqual(shares(dir), []);
  assert.deepEqual(said, [], 'a run that needn\'t wait says nothing');
  // A share left by a run whose tests have ended too is cleared by the next run to come.
  put(dir, { id: uuid(1), ...who(dir), ...workerRequest(B), seq: 1, granted: 12, gone: true });
  // And so is a waiting run's, when its process has died.
  put(dir, { id: uuid(2), ...who(dir), pid: 2 ** 22 + 12345, ...workerRequest(B, { priority: 'ship' }), seq: 2, granted: 0 });
  const next = takeWorkers(workerRequest(B), who(dir), o);
  assert.equal(next.workers, 12);
  assert.equal(shares(dir).length, 1);
  next.release();
});

test('a run that gives up waiting says what it waited for, and gets its place back when it comes again soon', () => {
  const dir = tmp('giveup');
  let t = 1000;
  const said = [];
  const o = { held: () => true, say: m => said.push(m), budget: B, dir, now: () => t };
  const holder = { id: uuid(1), ...who('/somewhere/else'), ...workerRequest(B), seq: 1, granted: 12 };
  put(dir, holder);
  const giveUp = { at: 1000, error: () => new Error('gave up'), key: 'repo\nspeck test' };
  assert.throws(() => takeWorkers(workerRequest(B), who(dir), { ...o, giveUp }), /gave up/);
  assert.equal(said.length, 1);
  assert.match(said[0], /^Waiting for test workers on this machine: this run needs 6 to 12 of its 15, and 12 workers in \/somewhere\/else is in use\./);
  assert.equal(shares(dir).length, 1, 'only the holder is left');
  // Another build's run joins the line after it gave up, and then the holder ends.
  put(dir, { id: uuid(2), ...who(dir), ...workerRequest(B), seq: 5000, granted: 0 });
  fs.rmSync(path.join(dir, `w.${holder.id}.json`));
  t = 60 * 1000;
  const back = takeWorkers(workerRequest(B), who(dir), { ...o, giveUp: { ...giveUp, at: t } });
  assert.equal(back.workers, 12, 'it came first, so it goes first');
  back.release();
  // A run of another command has no place kept: it goes after the one waiting.
  assert.throws(() => takeWorkers(workerRequest(B), who(dir), { ...o, giveUp: { ...giveUp, at: t, key: 'repo\nspeck test --files a' } }), /gave up/);
});

// Your settings for every project, in this file's own folder (tmp.mjs), with 10 workers: 2 kept back, 8 for big runs.
fs.mkdirSync(process.env.SPECK_HOME_SETTINGS_DIR, { recursive: true });
fs.writeFileSync(path.join(process.env.SPECK_HOME_SETTINGS_DIR, 'config.yml'), 'machine_test_workers: 10\n');
const ran = (repo, cmd, opts, inside = false) => {
  const out = path.join(repo, 'out.txt');
  const r = inside ? inTurn(repo, {}, () => runTestsInTurn(repo, {}, cmd, undefined, out, undefined, opts)) : runTestsInTurn(repo, {}, cmd, undefined, out, undefined, opts);
  assert.equal(r.ended, '0');
  return fs.readFileSync(out, 'utf8').trim();
};

test('a test command with {workers} runs with its share, by machine_test_workers, and frees it when it ends', () => {
  const repo = tmp('repo');
  assert.equal(workerBudget(), 10);
  const lines = [];
  const log = console.log;
  console.log = m => lines.push(m);
  try {
    assert.equal(ran(repo, 'echo got {workers} $SPECK_TEST_WORKERS and {workers}'), 'got 8 8 and 8');
    assert.equal(ran(repo, 'echo got {workers}', { priority: 'ship' }), 'got 8');
    assert.equal(ran(repo, 'echo got {workers}', { files: 3 }), 'got 3');
    assert.equal(ran(repo, 'echo got {workers}', { files: 30 }), 'got 4');
    // While it runs, its share is in the folder, as a run in this repo.
    assert.equal(ran(repo, `cat ${JSON.stringify(workersDir())}/w.*.json; echo " got {workers}"`).replace(/^.*"granted":(\d+).*$/, '$1'), '8');
  } finally { console.log = log; }
  assert.deepEqual(lines.slice(0, 3), [`${WORKERS_NOTE}8 of this machine's 10.`, `${WORKERS_NOTE}8 of this machine's 10.`, `${WORKERS_NOTE}3 of this machine's 10.`]);
  assert.deepEqual(shares(workersDir()), []);
  assert.equal(process.env.SPECK_TEST_WORKERS, undefined);
  assert.equal(process.env[WORKERS_DIR_ENV], undefined);
});

test('a command without {workers} takes no share and runs as it always has', () => {
  const repo = tmp('plain');
  fs.rmSync(workersDir(), { recursive: true, force: true });
  assert.equal(ran(repo, 'echo plain ${SPECK_TEST_WORKERS:-none}'), 'plain none');
  assert.equal(fs.existsSync(workersDir()), false);
});

test('a run started inside another takes no share of its own', () => {
  const repo = tmp('nested');
  fs.rmSync(workersDir(), { recursive: true, force: true });
  // In a turn this process holds without a share: a second try at failing tests after a suite with no {workers}.
  assert.equal(ran(repo, 'echo got {workers}', {}, true), 'got 2');
  // By the tests of a run that has a share, here or in another project.
  process.env[WORKERS_DIR_ENV] = workersDir();
  try { assert.equal(ran(repo, 'echo got {workers}'), 'got 2'); } finally { delete process.env[WORKERS_DIR_ENV]; }
  assert.equal(fs.existsSync(workersDir()), false, 'neither wrote a share');
  // The second try at a suite's failing tests runs with the suite's share.
  const out = path.join(repo, 'retry.txt');
  inTurn(repo, {}, (files, workers) => { assert.equal(workers, 8); runTestsInTurn(repo, {}, 'echo retry {workers}', undefined, out); }, { workers: testWorkers('suite {workers}') });
  assert.equal(fs.readFileSync(out, 'utf8').trim(), 'retry 8');
});

test('the suite runner takes --workers=<n>', () => {
  assert.equal(workersGiven(['--quick']), undefined);
  assert.equal(workersGiven(['--quick', '--workers=6']), 6);
  for (const bad of ['--workers=', '--workers=0', '--workers={workers}', '--workers=1.5']) assert.throws(() => workersGiven([bad]), /isn't a number of test files to run at once/);
});
