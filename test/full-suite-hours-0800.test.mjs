// 0800: full_suite_hours keeps the full suite's runs (commands.test_full) to set hours, one result a span.
import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { gIn, env } from './support/ship.mjs';
import { speck } from './support/cli.mjs';
import { ROOT } from './support/panel.mjs';
import { fullSuiteQueue, fullDir, runFull, RETRY_MS } from '../scripts/full-suite.mjs';
import { spanStart } from '../scripts/owner-hours.mjs';
import { recordedAt } from '../scripts/results.mjs';
import { loadConfig } from '../scripts/core.mjs';

// Local times on 21 December 2026 and the days after it.
const at = (day, h, m = 0) => new Date(2026, 11, day, h, m).getTime();

// A committed repo on main whose full suite is `cmd`, kept to `hours` (undefined: the setting is missing).
function repo(hours, cmd = 'true') {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'speck-0800-')));
  gIn(dir, 'init', '-q', '-b', 'main');
  fs.mkdirSync(path.join(dir, 'speck'));
  fs.writeFileSync(path.join(dir, 'speck', 'config.yml'), `base_branch: main\n${hours === undefined ? '' : `full_suite_hours: "${hours}"\n`}commands:\n  test: "true"\n  test_full: "${cmd}"\n`);
  fs.writeFileSync(path.join(dir, 'app.txt'), 'one\n');
  gIn(dir, 'add', '-A'); gIn(dir, 'commit', '-qm', 'base');
  const head = () => gIn(dir, 'rev-parse', 'HEAD').stdout.trim();
  const commit = (text, file = 'app.txt') => { fs.writeFileSync(path.join(dir, file), text); gIn(dir, 'add', file); gIn(dir, 'commit', '-qm', text); return head(); };
  return { dir, cmd, head, commit, config: path.join(dir, 'speck', 'config.yml') };
}

// speck run's queue at a clock the test sets, whose launches are counted. With `result`, each one runs the suite at once.
function queue(r, clock, { result = false } = {}) {
  const launches = [], said = [];
  const q = fullSuiteQueue({ repo: r.dir, readConfig: () => loadConfig(r.dir), say: l => said.push(l), now: () => clock.t, launch: (dir, commit, log, done) => {
    launches.push(commit);
    if (result) quiet(() => done(runFull(dir, commit, clock.t))); else done(null);
    return null;
  } });
  return { check: () => q.check(), launches, said };
}
const quiet = fn => { const log = console.log; console.log = () => {}; try { return fn(); } finally { console.log = log; } };
const until = async (fn, what, ms = 15000) => {
  const end = Date.now() + ms;
  while (!fn()) { if (Date.now() > end) assert.fail(`timed out waiting for ${what}`); await new Promise(res => setTimeout(res, 25)); }
};

test('0800 AC1: a full run starts only within full_suite_hours, which may cross midnight', () => {
  for (const [hours, times] of [['01:00-06:00', [[21, 0, 59, 0], [21, 1, 0, 1], [21, 5, 59, 1], [21, 6, 0, 0], [21, 14, 0, 0]]],
    ['22:00-06:00', [[21, 21, 59, 0], [21, 22, 0, 1], [22, 3, 0, 1], [22, 6, 0, 0]]]]) {
    const r = repo(hours);
    for (const [day, h, m, starts] of times) {
      const { check, launches } = queue(r, { t: at(day, h, m) });
      check();
      assert.equal(launches.length, starts, `${hours} at ${h}:${m}`);
    }
  }
});

test('0800 AC1: a run going when the hours end carries on to its end', async () => {
  const go = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'go-')), 'go');
  const r = repo('01:00-06:00', `while [ ! -f ${go} ]; do sleep 0.05; done`), clock = { t: at(21, 5, 59) }, running = path.join(fullDir(r.dir), 'running.json');
  const q = fullSuiteQueue({ repo: r.dir, readConfig: () => loadConfig(r.dir), say: () => {}, now: () => clock.t });
  try {
    q.check();
    const { pid } = JSON.parse(fs.readFileSync(running, 'utf8'));
    clock.t = at(21, 6, 30);
    q.check();
    process.kill(pid, 0); // throws if it was stopped
  } finally { fs.writeFileSync(go, ''); }
  await until(() => recordedAt(r.dir, r.cmd, r.head()), 'its result');
  await until(() => !fs.existsSync(running), 'the run to end');
  assert.equal(recordedAt(r.dir, r.cmd, r.head()).status, 0);
});

for (const [what, cmd, status] of [['passed', 'true', 0], ['failed', 'exit 3', 3]]) test(`0800 AC2: once a run has ${what}, no other starts in the same hours, even on a newer commit or after a restart`, () => {
  const r = repo('22:00-06:00', cmd), clock = { t: at(21, 22, 5) }, first = queue(r, clock, { result: true });
  first.check();
  assert.equal(first.launches.length, 1);
  assert.equal(recordedAt(r.dir, r.cmd, r.head()).status, status);
  const next = r.commit('two\n'), again = queue(r, clock, { result: true });
  for (const t of [at(21, 23), at(22, 0, 30), at(22, 5, 59), at(22, 12)]) { clock.t = t; first.check(); again.check(); }
  assert.deepEqual([first.launches.length, again.launches.length], [1, 0]);
  clock.t = at(22, 22);
  again.check();
  assert.deepEqual(again.launches, [next], 'the next night runs the newest commit');
});

test('0800 AC2: a run counts for the hours it started in, however late it ends', () => {
  const r = repo('06:00-05:00'), clock = { t: at(22, 4, 50) };
  quiet(() => runFull(r.dir, r.head(), clock.t)); // recorded now, long after its start
  r.commit('two\n');
  const q = queue(r, clock);
  q.check();
  assert.equal(q.launches.length, 0);
  clock.t = at(22, 6);
  q.check();
  assert.equal(q.launches.length, 1, 'a new span allows its own');
});

test('0800 AC2: a run that seems to have started in the future, as the clock was put back, holds no run back', () => {
  const r = repo('01:00-06:00'), q = queue(r, { t: at(21, 2) });
  quiet(() => runFull(r.dir, r.head(), at(28, 2)));
  r.commit('two\n'); q.check();
  assert.equal(q.launches.length, 1);
});

test('0800 AC2: a run that ended without a result is tried again within the hours, and not after them', () => {
  const r = repo('01:00-06:00'), clock = { t: at(21, 2) }, q = queue(r, clock);
  q.check();
  clock.t += RETRY_MS - 1; q.check();
  assert.equal(q.launches.length, 1);
  clock.t += 1; q.check();
  assert.equal(q.launches.length, 2);
  assert.match(q.said.join('\n'), /ended without a result.*tries it again in 10 minutes, or sooner on a newer commit, within full_suite_hours \(01:00-06:00\)/);
  clock.t = at(21, 6, 5); q.check();
  assert.equal(q.launches.length, 2);
});

test('0800 AC3: no run starts in the hours when the newest commit has a result, or only speck\'s notes have changed', () => {
  const r = repo('01:00-06:00'), clock = { t: at(21, 2) }, q = queue(r, clock, { result: true });
  q.check();
  clock.t = at(22, 2); q.check();
  r.commit('a note\n', path.join('speck', 'note.md'));
  clock.t = at(23, 2); q.check();
  assert.equal(q.launches.length, 1);
  r.commit('two\n'); q.check();
  assert.equal(q.launches.length, 2);
});

test('0800 AC4: with full_suite_hours blank or missing, a run starts at any time, one for each newer commit', () => {
  for (const hours of [undefined, '']) {
    const r = repo(hours), clock = { t: at(21, 14) }, q = queue(r, clock, { result: true });
    q.check(); r.commit('two\n'); q.check();
    assert.equal(q.launches.length, 2, String(hours));
    assert.doesNotMatch(q.said.join('\n'), /full_suite_hours/);
  }
});

test('0800 AC4: hours put in by hand that can\'t be read limit nothing, and the log says so once', () => {
  const r = repo('1am-6am'), q = queue(r, { t: at(21, 14) });
  q.check(); q.check();
  assert.equal(q.launches.length, 1);
  assert.equal(q.said.filter(l => /full_suite_hours.*"1am-6am".*01:00-06:00/.test(l)).length, 1, q.said.join('\n'));
});

test('0800 AC4: speck config set takes a span of hours or blank, and refuses anything else with an example', () => {
  const r = repo(), before = fs.readFileSync(r.config, 'utf8');
  for (const bad of ['1am-6am', '01:00', '25:00-06:00', '01:00-01:00', '01:00-06:00,12:00-13:00', 'constructor', 'true']) {
    const x = speck(r.dir, env, 'config', 'set', 'full_suite_hours', bad);
    assert.equal(x.status, 1, bad);
    assert.match(x.stderr, /full_suite_hours must be .*01:00-06:00/, bad);
    assert.equal(fs.readFileSync(r.config, 'utf8'), before, bad);
  }
  for (const good of ['01:00-06:00', '22:00-06:00', '']) {
    const x = speck(r.dir, env, 'config', 'set', 'full_suite_hours', good);
    assert.equal(x.status, 0, x.stderr);
    assert.equal(loadConfig(r.dir).full_suite_hours, good);
  }
});

test('0800 AC4: speck config show explains full_suite_hours, with its value', () => {
  const row = r => { const x = speck(r.dir, env, 'config', 'show', '--json'); assert.equal(x.status, 0, x.stderr); return JSON.parse(x.stdout).groups.find(g => g.title === 'Shipping').settings.find(s => s.key === 'full_suite_hours'); };
  const set = row(repo('01:00-06:00')), unset = row(repo());
  assert.deepEqual([set.value, set.is_default, unset.value, unset.is_default], ['01:00-06:00', false, '', true]);
  assert.match(set.explain, /commands\.test_full/);
});

test('0800 AC2: the start of the span a time falls in, the day before for the small hours of one that crosses midnight', () => {
  assert.equal(spanStart('22:00-06:00', at(22, 3)), at(21, 22));
  assert.equal(spanStart('22:00-06:00', at(21, 23)), at(21, 22));
  assert.equal(spanStart('01:00-06:00', at(21, 1)), at(21, 1));
});

test('0800 AC5: the brief names full_suite_hours', () => {
  assert.match(fs.readFileSync(path.join(ROOT, 'docs', 'brief.md'), 'utf8'), /`full_suite_hours`/);
});
