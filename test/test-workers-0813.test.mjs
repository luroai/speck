// On a machine sharing 5 to 9 test workers, at least 2 are kept back for small runs, as many as a small run of two or
// more files needs to start.
import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { workerRequest, grantFor, fits } from '../scripts/test-workers.mjs';

const SMALL_MACHINES = [5, 6, 7, 8, 9];
// The three kinds of run that aren't small.
const BIG_RUNS = { suite: {}, ship: { priority: 'ship' }, full: { lane: 'full' } };
let n = 0;
const entry = (budget, ask, granted = 0) => ({ id: `e${String(++n).padStart(6, '0')}`, ...workerRequest(budget, ask), seq: n, granted });
const held = entries => entries.reduce((sum, e) => sum + e.granted, 0);

// Every set of shares suites, ships and full suites can come to hold between them, as they start and end in any order.
function reachable(budget) {
  const seen = new Map([['', []]]), queue = [[]];
  const add = entries => {
    const key = entries.map(e => `${e.kind}${e.rank}:${e.granted}`).sort().join(' ');
    if (!seen.has(key)) { seen.set(key, entries); queue.push(entries); }
  };
  while (queue.length) {
    const going = queue.shift();
    for (const e of going) add(going.filter(o => o !== e));
    for (const ask of Object.values(BIG_RUNS)) {
      const me = entry(budget, ask);
      me.granted = grantFor(me, [...going, me], budget);
      if (me.granted > 0 && fits(me, going, budget)) add([...going, me]);
    }
  }
  return [...seen.values()];
}

test('0813 AC1: suites, ships and full suites always leave at least 2 workers with a budget of 5 to 9', () => {
  for (const budget of SMALL_MACHINES) {
    const states = reachable(budget);
    assert.ok(states.some(s => s.length > 1), `budget ${budget}: some runs go two at once`);
    for (const s of states) assert.ok(budget - held(s) >= 2, `budget ${budget}: ${JSON.stringify(s.map(e => [e.kind, e.granted]))}`);
    // Runs that take a share at the same moment are held to it too.
    for (const ask of Object.values(BIG_RUNS)) assert.equal(fits(entry(budget, ask, budget - 1), [], budget), false, `budget ${budget}`);
  }
});

test('0813 AC2: with a budget of 7, a small run starts with 2 workers beside whole suites, and while another waits', () => {
  const budget = 7;
  const full = reachable(budget).filter(s => held(s) === 5);
  assert.ok(full.some(s => s.length === 1) && full.some(s => s.length === 2), 'one suite, or two runs, hold all they may');
  for (const going of full) for (const files of [2, 18, 40]) {
    const alone = entry(budget, { files });
    assert.equal(grantFor(alone, [...going, alone], budget), 2, `${files} files`);
    assert.equal(fits({ ...alone, granted: 2 }, going, budget), true);
    for (const ask of Object.values(BIG_RUNS)) {
      const waiting = entry(budget, ask), small = entry(budget, { files });
      assert.equal(grantFor(waiting, [...going, waiting, small], budget), 0, 'the other run waits its turn');
      assert.equal(grantFor(small, [...going, waiting, small], budget), 2, `${files} files, with another run waiting`);
    }
  }
});

test('0813 AC3: with a budget of 5 to 9, each kind of big run starts alone, and a ship starts beside the full suite', () => {
  for (const budget of SMALL_MACHINES) {
    for (const [name, ask] of Object.entries(BIG_RUNS)) {
      const me = entry(budget, ask);
      const granted = grantFor(me, [me], budget);
      assert.ok(granted >= 1, `budget ${budget}: ${name}`);
      assert.equal(fits({ ...me, granted }, [], budget), true, `budget ${budget}: ${name}`);
    }
    const full = entry(budget, BIG_RUNS.full);
    full.granted = grantFor(full, [full], budget);
    const ship = entry(budget, BIG_RUNS.ship);
    const granted = grantFor(ship, [full, ship], budget);
    assert.ok(granted >= 1, `budget ${budget}: a ship beside the full suite`);
    assert.equal(fits({ ...ship, granted }, [full], budget), true, `budget ${budget}`);
  }
});

test('0813 AC4: with a budget under 5, or of 10 or more, every kind of run gets what it did before', () => {
  const others = [1, 2, 3, 4, ...Array.from({ length: 55 }, (_, i) => i + 10)];
  for (const budget of others) {
    // As it was: a fifth of the budget, rounded down, kept back.
    const reserve = Math.floor(budget / 5), big = budget - reserve, half = Math.max(Math.floor(big / 2), 1);
    const alone = ask => { const me = entry(budget, ask); return grantFor(me, [me], budget); };
    assert.equal(alone(BIG_RUNS.suite), big, `budget ${budget}`);
    assert.equal(alone(BIG_RUNS.ship), big, `budget ${budget}`);
    assert.equal(alone(BIG_RUNS.full), half, `budget ${budget}`);
    assert.equal(alone({ files: 1 }), 1, `budget ${budget}`);
    assert.equal(alone({ files: 40 }), Math.min(40, budget, Math.max(2, Math.ceil(budget * 0.4))), `budget ${budget}`);
    const suite = entry(budget, BIG_RUNS.suite, big), small = entry(budget, { files: 40 });
    const beside = Math.min(small.max, reserve);
    assert.equal(grantFor(small, [suite, small], budget), beside >= small.min ? beside : 0, `budget ${budget}: beside a suite`);
  }
});
