import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0789: an initiative's measure: taking a reading, when speck run takes one, and where the latest is shown.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { T, ROOT } from './support/panel.mjs';
import { boardOf, boardView } from './support/board-view.mjs';
import { initiative, measure, repoWith } from './support/initiatives.mjs';
import { BRANCH, shipRepo } from './support/ship.mjs';
import { initiativeShape } from '../scripts/initiatives.mjs';
import { numberIn, reachedBy } from '../scripts/measures.mjs';
import { launchMeasure, lastEightWeeks, measureQueue } from '../scripts/initiative-measure.mjs';
import { loadConfig, parseTicket } from '../scripts/core.mjs';
import { statusData } from '../scripts/speck.mjs';

const FIN = '2026-12-02T10:00:00.000Z', LATER = '2026-12-03T10:00:00.000Z';
const measured = (m = {}, o = {}) => initiative({ measure: measure(m), ...o });
const file = r => path.join(r.idir, 'alpha.measures.jsonl');
const readings = r => (fs.existsSync(file(r)) ? fs.readFileSync(file(r), 'utf8').trim().split('\n').map(l => JSON.parse(l)) : []);
const reading = (value, o = {}) => `${JSON.stringify({ at: FIN, value, commit: 'c'.repeat(40), after: null, ...o })}\n`;
const take = r => r.run('initiative', 'measure', 'alpha');
const refused = (r, re, label) => { assert.equal(r.status, 1, label); assert.match(r.stderr, re, label); assert.doesNotMatch(r.stderr, /\n\s+at /, label); };
const until = async (fn, what, ms = 15000) => {
  const end = Date.now() + ms;
  while (!fn()) { if (Date.now() > end) assert.fail(`timed out waiting for ${what}`); await new Promise(res => setTimeout(res, 25)); }
};

// ---------- the measure and a reading ----------

test('0789 AC1: a measure needs a command, a numeric target and a direction, and its unit is optional', () => {
  for (const m of [{}, { unit: 'ms' }, { target: '0.95' }, { target: '"-2"', direction: 'down' }]) assert.deepEqual(initiativeShape('alpha', measured(m)), [], JSON.stringify(m));
  for (const [m, re] of [[{ command: null }, /command/], [{ command: '[a, b]' }, /command/], [{ target: null }, /target/], [{ target: 'fast' }, /target/], [{ target: '""' }, /target/],
    [{ direction: null }, /direction/], [{ direction: 'sideways' }, /up or down/], [{ unit: '[a]' }, /unit/]]) {
    const errors = initiativeShape('alpha', measured(m));
    assert.equal(errors.length, 1, `${errors}`);
    assert.match(errors[0], re);
  }
  assert.match(initiativeShape('alpha', initiative({ measure: '42' }))[0], /measure/);
});

test('0789 AC1: the number is the last line printed, bare or as JSON with a numeric value, and nothing else counts', () => {
  for (const [out, n] of [['42', 42], ['building…\n 0.5 \n\n', 0.5], ['-3e2\r\n', -300], ['{"value": 7, "of": 9}', 7], ['1\n2', 2], ['0', 0]]) assert.equal(numberIn(out), n, out);
  for (const out of ['', '\n', '42 ms', '42\ndone', '{"value": "7"}', '{"n": 7}', '[7]', 'null', 'NaN', 'Infinity', '1e999', '{"value": 1e999}', '0x10', '1,000', '{"value": 7']) assert.equal(numberIn(out), null, out);
});

test('0789 AC1: speck initiative measure runs the command in the base branch\'s checkout and appends the reading, after the ticket that shipped last', () => {
  const r = repoWith({ 'alpha.md': measured({ command: 'git branch --show-current && cat number.txt', unit: 'ms' }) });
  fs.writeFileSync(path.join(r.dir, 'number.txt'), '41.5\n');
  const before = Date.now(), first = take(r);
  assert.equal(first.status, 0, first.stderr);
  assert.match(first.stdout, /alpha: 41\.5 ms, target at least 50 ms/);
  r.shipped('0003', LATER); r.shipped('0004', FIN); r.shipped('0005', '2026-12-09T10:00:00.000Z', { initiative: 'beta' });
  fs.writeFileSync(path.join(r.dir, 'number.txt'), '{"value": 60}');
  assert.match(take(r).stdout, /reached/);
  const got = readings(r), commit = r.g('rev-parse', 'HEAD');
  assert.deepEqual(got.map(({ at, ...x }) => x), [{ value: 41.5, commit, after: null }, { value: 60, commit, after: '0003' }]);
  for (const x of got) { assert.ok(Date.parse(x.at) >= before && Date.parse(x.at) <= Date.now()); assert.deepEqual(Object.keys(x), ['at', 'value', 'commit', 'after']); }
  // From a worktree on another branch, it still runs and records in the checkout that has the base branch.
  r.g('add', '-A'); r.g('commit', '-qm', 'more');
  const other = path.join(path.dirname(r.dir), `${path.basename(r.dir)}-other`);
  r.g('worktree', 'add', '-q', '-b', 'other', other);
  fs.writeFileSync(path.join(r.dir, 'number.txt'), '7');
  assert.equal(r.runIn(other, 'initiative', 'measure', 'alpha').status, 0);
  assert.equal(readings(r).at(-1).value, 7);
});

test('0789 AC1: output with no number, a failing command and one that runs too long append nothing, and are kept as a failed reading', () => {
  const r = repoWith({ 'alpha.md': measured() });
  const fails = (m, re, env) => {
    r.put('alpha.md', measured(m));
    refused(env ? r.runWith(env, 'initiative', 'measure', 'alpha') : take(r), re, JSON.stringify(m));
    assert.deepEqual(readings(r), []);
    assert.match(r.run('initiative', 'show', 'alpha').stdout, /Last try failed on .*: /);
  };
  fails({ command: 'echo all good' }, /no number.*all good/s);
  fails({ command: 'true' }, /printed nothing/);
  fails({ command: 'echo 5; echo broken >&2; exit 3' }, /exit code 3.*broken/s);
  fails({ command: 'git switch -q -c away && echo 5' }, /switched away from main/);
  r.g('switch', '-q', 'main');
  const pid = path.join(r.dir, 'pid');
  fails({ command: `"sleep 60 & echo $! > ${pid}; echo 5; wait"` }, /time limit/, { SPECK_MEASURE_MS: '1500' });
  assert.throws(() => process.kill(Number(fs.readFileSync(pid, 'utf8')), 0), { code: 'ESRCH' }, 'everything it started is ended');
  fs.writeFileSync(path.join(r.dir, 'number.txt'), '5');
  r.put('alpha.md', measured());
  assert.equal(take(r).status, 0);
  assert.doesNotMatch(r.run('initiative', 'show', 'alpha').stdout, /Last try failed/, 'a reading since clears it');
});

test('0789 AC1: an unknown initiative, one with no measure or a broken one, and a base branch that isn\'t checked out are refused', () => {
  const r = repoWith({ 'alpha.md': initiative(), 'beta.md': measured({ direction: 'left' }, { id: 'beta' }), 'gamma.md': measured({}, { id: 'gamma' }) });
  for (const [args, re] of [[['measure', 'alpha'], /no measure/], [['measure', 'beta'], /speck check beta/], [['measure', 'constructor'], /No initiative "constructor"/], [['measure'], /Usage/], [['measure', 'alpha', 'x'], /Usage/], [['show'], /Usage/], [['show', 'nope'], /No initiative "nope"/]])
    refused(r.run('initiative', ...args), re, args.join(' '));
  r.g('switch', '-q', '-c', 'elsewhere');
  refused(r.run('initiative', 'measure', 'gamma'), /main isn't checked out/);
});

test('0789 AC1: with worktrees off, readings not yet committed don\'t stop a build starting or a ticket shipping', () => {
  const r = repoWith({ 'alpha.md': measured() });
  fs.writeFileSync(path.join(r.dir, 'number.txt'), '5');
  r.g('add', '-A'); r.g('commit', '-qm', 'initiative');
  assert.equal(take(r).status, 0);
  assert.match(r.g('status', '--porcelain', '-uall'), /alpha\.measures\.jsonl/);
  const started = r.run('start', '1');
  assert.equal(started.status, 0, started.stderr);
  for (const tracked of [false, true]) {
    const q = shipRepo({ worktree: false }), name = 'speck/initiatives/alpha.measures.jsonl', at = path.join(q.dir, name);
    if (tracked) { // committed before the ticket's branch was made, and added to since
      q.g('checkout', '-q', 'main');
      fs.mkdirSync(path.dirname(at), { recursive: true });
      fs.writeFileSync(at, reading(1));
      q.g('add', name); q.g('commit', '-qm', 'readings');
      q.g('checkout', '-q', BRANCH); q.g('cherry-pick', 'main');
    }
    fs.mkdirSync(path.dirname(at), { recursive: true });
    const now = reading(1) + reading(2);
    fs.writeFileSync(at, now);
    fs.writeFileSync(path.join(q.dir, 'stray.txt'), 'x');
    assert.match(q.run('ship', '1').stderr, /uncommitted or untracked/, 'any other file still stops it');
    fs.rmSync(path.join(q.dir, 'stray.txt'));
    const done = q.run('ship', '1');
    assert.equal(done.status, 0, done.stderr);
    assert.equal(fs.readFileSync(at, 'utf8'), now);
    assert.equal(q.g('branch', '--show-current'), 'main');
  }
});

test('0789 AC2: a reading taken in the base branch\'s checkout while a ticket is in its own worktree doesn\'t stop its ship, and is kept', () => {
  const q = shipRepo(), at = path.join(q.dir, 'speck', 'initiatives', 'alpha.measures.jsonl');
  fs.mkdirSync(path.dirname(at), { recursive: true });
  fs.writeFileSync(at, reading(1));
  q.g('add', 'speck/initiatives'); q.g('commit', '-qm', 'readings');
  fs.appendFileSync(at, reading(2));
  const done = q.run('ship', '1');
  assert.equal(done.status, 0, done.stderr);
  assert.equal(fs.readFileSync(at, 'utf8'), reading(1) + reading(2));
});

// ---------- speck run ----------

// measureQueue with its launches kept, not started: end() ends the one going.
function counted(r, o = {}) {
  const launches = [], said = [];
  let now = Date.parse('2026-12-10T10:00:00.000Z'), done = null;
  const make = () => measureQueue({ repo: r.dir, readConfig: () => loadConfig(r.dir), say: l => said.push(l), now: () => now, launch: (repo, id, log, cb) => { launches.push(id); done = cb; }, ...o });
  let q = make();
  return { launches, said, check: () => q.check(statusData(r.dir).tickets), checkAs: tickets => q.check(tickets), end: (code = 0) => { const d = done; done = null; d?.(code); }, pass: ms => { now += ms; }, restart: () => { q = make(); } };
}
const HOUR = 36e5;

test('0789 AC2: speck run takes a measure after each ticket of the initiative ships, and otherwise once a day', () => {
  const r = repoWith({ 'alpha.md': measured(), 'beta.md': initiative({ id: 'beta' }), 'gamma.md': measured({}, { id: 'gamma', status: 'done' }), 'bad.md': measured({ target: 'x' }, { id: 'bad' }) });
  const q = counted(r);
  q.check();
  assert.deepEqual(q.launches, ['alpha'], 'only an active one with a whole measure');
  q.check();
  assert.equal(q.launches.length, 1, 'one at a time');
  q.end();
  for (let h = 0; h < 23; h++) { q.pass(HOUR); q.check(); }
  assert.equal(q.launches.length, 1, 'not again the same day');
  q.restart(); q.check();
  assert.equal(q.launches.length, 1, 'nor after speck run restarts');
  r.shipped('0003', FIN); q.check();
  assert.equal(q.launches.length, 2, 'a ticket shipped');
  r.shipped('0004', LATER); q.check(); // ships while that measure is still going
  q.end(); q.check();
  assert.equal(q.launches.length, 3, 'and the next');
  q.end(); q.check();
  r.shipped('0005', '2026-12-04T10:00:00.000Z', { initiative: 'beta' }); q.check();
  assert.equal(q.launches.length, 3, 'a ticket of another initiative');
  r.shipped('0006', '2026-12-05T10:00:00.000Z');
  const board = statusData(r.dir).tickets;
  q.checkAs(board.map(t => (t.id === '0006' ? { ...t, ship: { running: true } } : t)));
  assert.equal(q.launches.length, 3, 'its ship hasn\'t ended');
  q.checkAs(board.map(t => (t.id === '0006' ? { ...t, worktree: '/left/behind' } : t)));
  assert.equal(q.launches.length, 4, 'a worktree left behind holds nothing up');
  q.end();
  q.pass(24 * HOUR); q.check();
  assert.equal(q.launches.length, 5, 'a day on');
});

test('0789 AC2: each of several tickets that ship while a measure is going, or between checks, gets a measure of its own', () => {
  const r = repoWith({ 'alpha.md': measured() }), q = counted(r);
  r.shipped('0002', FIN);
  q.check();
  assert.equal(q.launches.length, 1, 'the first covers the tickets before it');
  r.shipped('0003', LATER); r.shipped('0004', '2026-12-04T10:00:00.000Z'); r.shipped('0005', '2026-12-05T10:00:00.000Z');
  q.check();
  assert.equal(q.launches.length, 1, 'still going');
  for (const n of [2, 3]) { q.end(); q.check(); assert.equal(q.launches.length, n); }
  q.end(); q.restart(); q.check();
  assert.equal(q.launches.length, 4, 'the third, after speck run restarts');
  q.end(); q.check();
  assert.equal(q.launches.length, 4, 'and no more');
  // Two that ship after a reading taken by hand, before speck run's first look.
  const h = repoWith({ 'alpha.md': measured(), 'alpha.measures.jsonl': reading(5, { at: LATER }) }), k = counted(h);
  h.shipped('0002', FIN); h.shipped('0003', '2026-12-04T10:00:00.000Z'); h.shipped('0004', '2026-12-05T10:00:00.000Z');
  for (const n of [1, 2, 2]) { k.check(); assert.equal(k.launches.length, n); k.end(); }
});

test('0789 AC2: a measure that fails is said in the log and tried again only a day later or after the next ship', () => {
  const r = repoWith({ 'alpha.md': measured() }), q = counted(r);
  r.shipped('0003', FIN);
  q.check(); q.end(1); q.check();
  assert.equal(q.launches.length, 1);
  assert.match(q.said.join('\n'), /alpha/);
  r.shipped('0004', LATER); q.check();
  assert.equal(q.launches.length, 2);
  const broken = counted(r, { launch: () => { throw new Error('no room'); } });
  broken.pass(48 * HOUR);
  assert.doesNotThrow(broken.check);
  assert.match(broken.said.join('\n'), /no room/);
  const config = counted(r, { readConfig: () => { throw new Error('bad config'); } });
  assert.doesNotThrow(config.check);
});

test('0789 AC2: it runs as a process of its own, whose failure is logged with why, and the next ship gets a reading', async () => {
  const r = repoWith({ 'alpha.md': measured({ command: 'echo nothing to see' }) }), said = [];
  r.shipped('0003', FIN);
  const q = measureQueue({ repo: r.dir, readConfig: () => loadConfig(r.dir), say: l => said.push(l), launch: launchMeasure });
  q.check(statusData(r.dir).tickets);
  await until(() => said.length, 'the failed measure');
  assert.match(said[0], /alpha.*no number/s);
  assert.deepEqual(readings(r), []);
  r.shipped('0004', LATER);
  r.put('alpha.md', measured({ command: 'echo 5' }));
  q.check(statusData(r.dir).tickets);
  await until(() => said.length > 1, 'the next measure');
  assert.match(said[1], /^Measured alpha: 5, target/);
  assert.deepEqual(readings(r).map(x => [x.value, x.after]), [[5, '0004']]);
  assert.match(fs.readFileSync(path.join(ROOT, 'scripts', 'run.mjs'), 'utf8'), /measures\.check\(tickets\)/);
});

// ---------- speck status ----------

test('0789 AC3: speck status --json gives the measure, its last 50 readings, the latest and whether it reached the target', () => {
  const r = repoWith({ 'alpha.md': measured({ unit: '"%"' }), 'beta.md': initiative({ id: 'beta' }) });
  const at = () => statusData(r.dir).initiatives.find(i => i.id === 'alpha');
  assert.deepEqual([at().measure, at().measures, at().latest, at().reached], [{ command: 'cat number.txt', target: 50, direction: 'up', unit: '%' }, [], null, false]);
  r.put('alpha.measures.jsonl', `${Array.from({ length: 60 }, (_, i) => reading(i)).join('')}not json\n{"at":"x","value":1}\n{"at":"${FIN}","value":"9"}\nnull\n`);
  const i = at();
  assert.equal(i.measures.length, 50);
  assert.deepEqual([i.measures[0].value, i.latest.value, i.reached], [10, 59, true], 'lines that aren\'t readings are left out');
  assert.deepEqual(i.latest, { at: FIN, value: 59, commit: 'c'.repeat(40), after: null });
  for (const [direction, value, yes] of [['up', 50, true], ['up', 49.9, false], ['down', 50, true], ['down', 50.1, false], ['down', 1, true]]) assert.equal(reachedBy({ target: 50, direction }, { value }), yes, `${direction} ${value}`);
  const { measure: m, measures, latest, reached } = statusData(r.dir).initiatives.find(x => x.id === 'beta');
  assert.deepEqual([m, measures, latest, reached], [null, [], null, false]);
});

test('0789 AC3: speck status says when a measure has reached its target, and leaves the initiative active', () => {
  const r = repoWith({ 'alpha.md': measured({ unit: 'ms', direction: 'down' }), 'alpha.measures.jsonl': reading(80) });
  assert.match(r.run('status').stdout, /alpha {2}Alpha goal: no tickets\n {4}80 ms, target at most 50 ms\n/);
  r.put('alpha.measures.jsonl', reading(80) + reading(50));
  const text = fs.readFileSync(path.join(r.idir, 'alpha.md'), 'utf8');
  assert.match(r.run('status').stdout, /50 ms, target at most 50 ms: reached\. .*mark it done.*speck\/initiatives\/alpha\.md/);
  assert.equal(fs.readFileSync(path.join(r.idir, 'alpha.md'), 'utf8'), text);
});

// ---------- speck initiative show ----------

test('0789 AC4: speck initiative show prints the goal, the readings and the tickets, with each of the last eight weeks\' ships and cost', () => {
  const r = repoWith({ 'alpha.md': measured() });
  const now = new Date(), iso = new Date(now.getTime() - 1000).toISOString();
  r.run('set', '1', 'initiative', 'alpha');
  r.shipped('0003', iso); r.shipped('0004', '2020-01-01T10:00:00.000Z'); r.shipped('0005', iso, { initiative: 'beta' });
  const runs = path.join(r.dir, 'speck', '.cache', 'runs');
  fs.mkdirSync(runs, { recursive: true });
  fs.writeFileSync(path.join(runs, '0003.json'), JSON.stringify({ id: '0003', exited: iso, exit_code: 0, builder: { tokens: 1000, cost_usd: 1.25 } }));
  r.put('alpha.measures.jsonl', Array.from({ length: 55 }, (_, i) => reading(i, { after: i ? '0003' : null })).join(''));
  const { status, stdout, stderr } = r.run('initiative', 'show', 'alpha');
  assert.equal(status, 0, stderr);
  assert.match(stdout, /^alpha {2}Alpha goal \(active\)\n/);
  assert.match(stdout, /Get there\./);
  assert.match(stdout, /Latest: 54, target at least 50: reached/);
  const rows = stdout.split('READINGS')[1].split('\n\n')[0].trim().split('\n').slice(1);
  assert.equal(rows.length, 55, 'every reading');
  assert.match(rows[0], /^ {2}2026-12-02 \d\d:\d\d {3}0 {2}before any/);
  assert.match(rows[1], / 1 {2}after 0003$/);
  assert.match(stdout, /READY \(1\)\n {2}0001 {2}.*\n/);
  assert.match(stdout, /DONE \(2\)\n {2}0003[\s\S]* {2}0004/);
  assert.doesNotMatch(stdout, /0005/);
  const weeks = stdout.split('LAST EIGHT WEEKS')[1].trim().split('\n').filter(l => /^\s*\d{4}-\d\d-\d\d/.test(l));
  assert.equal(weeks.length, 8);
  assert.match(weeks.at(-1), /1 shipped {2}\$1\.25$/);
  assert.match(weeks[0], /0 shipped {2}-$/);
  assert.match(repoWith({ 'alpha.md': initiative() }).run('initiative', 'show', 'alpha').stdout, /No measure/);
});

test('0789 AC4: the weeks are eight Mondays in a row, through a change of clocks and of year', () => {
  for (const now of [new Date(2027, 0, 3, 12), new Date(2027, 3, 5, 0, 30), new Date(2026, 10, 2, 23)]) {
    const weeks = lastEightWeeks(now);
    assert.equal(new Set(weeks).size, 8);
    weeks.forEach((w, i) => { assert.equal(new Date(`${w}T12:00:00Z`).getUTCDay(), 1, w); if (i) assert.equal(Date.parse(w) - Date.parse(weeks[i - 1]), 7 * 864e5); });
    assert.ok(new Date(`${weeks[7]}T00:00:00`) <= now);
  }
});

// ---------- the board and the docs ----------

test('0789 AC5: the board shows each active initiative\'s latest reading against its target beside its ticket count', async () => {
  const tickets = { done: [{ id: '0009', finished: FIN }], ready: ['0001'] }, m = { command: 'x', target: 50, direction: 'up', unit: '%' };
  const rows = [
    { id: 'a', title: 'A', status: 'active', tickets, measure: m, latest: { value: 41.2345678 }, reached: false },
    { id: 'b', title: 'B', status: 'active', tickets, measure: { ...m, unit: 'ms', direction: 'down' }, latest: { value: 12 }, reached: true },
    { id: 'c', title: 'C', status: 'active', tickets, measure: { ...m, unit: '' }, latest: null, reached: false },
    { id: 'd', title: 'D', status: 'active', tickets, measure: null, latest: null, reached: false }];
  const p = boardView([boardOf([T('0001', 'ready', { initiative: 'a' })], { initiatives: rows })]);
  await p.settle();
  assert.deepEqual(p.byId('board-initiatives').children.slice(1).map(b => b.children.map(c => c.textContent)), [
    ['A', '1 of 2 done', '41.23%, target 50%'], ['B', '1 of 2 done', '12 ms, target 50 ms: reached'], ['C', '1 of 2 done', 'No reading yet, target 50'], ['D', '1 of 2 done', '']]);
});

test('0789 AC5: the brief\'s example measure is a one-line script that gives a reading', () => {
  const example = /```markdown\n(---\nid: [\s\S]*?)```/.exec(fs.readFileSync(path.join(ROOT, 'docs', 'brief.md'), 'utf8'))[1], { id, measure: m } = parseTicket(example).fm;
  assert.deepEqual(initiativeShape(id, example), []);
  const r = repoWith({ [`${id}.md`]: example });
  fs.writeFileSync(path.join(r.dir, 'stats.json'), '{"seconds": [40, 50, 70, 90]}');
  const out = r.run('initiative', 'measure', id);
  assert.equal(out.status, 0, out.stderr);
  assert.match(out.stdout, /reached/);
  assert.equal(typeof m.command, 'string');
});
