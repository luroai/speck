import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0816: what speck refuses when the director chooses to raise a limit, and everything else that may not raise one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { gitEnv } from './support/panel.mjs';
import { refused } from './support/director-owner.mjs';
import { NOBODY, gitAt, limits, raising } from './support/director-raise.mjs';

Object.assign(process.env, gitEnv);

test('0816 AC3: refused above the weekly total, above twice the week\'s lowest value and once the setting has changed', () => {
  const total = raising('budget.weekly_cost=30', { page: '---\nweekly_total: 29\n---\n\n## Priorities\n- x\n\n## Never\n- y\n' });
  refused(total, /weekly_total.*\$29/, () => total.answer('Raise it'));
  assert.match(total.starts[0].brief, /- Raise it .*speck refuses this one now/);
  total.answer('Keep it');
  for (const [sets, most] of [['budget.weekly_cost=40.01', '40'], ['owner.max_open=7', '6'], ['owner.max_per_week=21', '20']]) {
    const d = raising(sets);
    refused(d, new RegExp(`twice.*${most}|${most}.*twice`), () => d.answer('Raise it'));
    d.handOver();
  }
  const moved = raising('owner.max_open=5');
  moved.commit('max_open', 4);
  refused(moved, /changed since/, () => moved.answer('Raise it'));
  const back = raising('owner.max_open=5');
  back.commit('max_open', 9, -0.001); back.commit('max_open', 3, -0.001);
  refused(back, /changed since/, () => back.answer('Raise it'));
});

test('0816 AC3: a change since the question counts whatever its commits\' dates say, even one put back in the same second', () => {
  for (const ago of [0, 10, 400]) {
    const d = limits();
    gitAt(d, Date.parse('2020-01-01T00:00:00Z'), 'commit', '--amend', '-q', '--no-edit');
    d.raise('owner.max_open=5');
    const asked = Math.floor(Date.parse(JSON.parse(d.store())[0].asked_at) / 1000) * 1000, days = ago || (Date.now() - asked) / 864e5;
    d.commit('max_open', 4, days); d.commit('max_open', 3, days);
    d.check();
    refused(d, /changed since/, () => d.answer('Raise it'));
  }
  const gone = limits();
  gone.raise('owner.max_open=5');
  gitAt(gone, Date.now(), 'commit', '--amend', '-q', '-m', 'rewritten');
  gone.check();
  refused(gone, /history/, () => gone.answer('Raise it'));
});

test('0816 AC3: a commit dated before the ones it follows doesn\'t hide the week\'s lowest value', () => {
  const d = limits();
  history(d, [[10, 20], [3, 2], [6, 300]]);
  d.raise('owner.max_open=12');
  d.check();
  refused(d, /twice/, () => d.answer('Raise it'));
});

test('0816 AC3: the lowest value is the week\'s, from the file\'s history, so neither raises in a row nor lowering first gets past it', () => {
  // The history, then what's asked for and whether it's allowed.
  for (const [was, to, ok] of [
    [[[3, 20], [6, 2]], 12, false], [[[3, 20], [6, 2]], 7, false], [[[3, 20], [6, 8]], 12, true], [[[3, 20], [5, 2]], 6, true],
    [[[10, 20], [2, 3], [4, 2]], 5, false], [[[10, 20], [2, 3], [3, 2]], 4, true]]) {
    const d = limits();
    history(d, was);
    d.raise(`owner.max_open=${to}`);
    d.check();
    if (ok) { d.answer('Raise it'); assert.equal(d.alpha().owner.max_open, to); } else refused(d, /twice/, () => d.answer('Raise it'));
  }
});
// Makes main's history hold alpha's max_open as `was` says, [value, days ago] in turn, from the start.
function history(d, was) {
  gitAt(d, Date.parse('2020-01-01T00:00:00Z'), 'commit', '--amend', '-q', '--no-edit');
  for (const [value, days] of was) if (d.alpha().owner.max_open !== value) d.commit('max_open', value, days);
}

test('0816 AC4: speck initiative set refuses the director, an owner, a build and the watch agent raising any limit, and lets the user', () => {
  const d = limits(), before = [d.text(), d.head()];
  for (const who of [{ SPECK_DIRECTOR_RUN: 'x' }, { SPECK_FOREMAN_RUN: 'x' }, { SPECK_BUILD_SESSION: 'x' }, { SPECK_OWNER_ROUND: 'x' }])
    for (const [key, value] of [['owner.max_open', '4'], ['owner.max_open', ''], ['owner.max_per_week', '11'], ['budget.weekly_cost', '21'], ['budget.weekly_cost', ''], ['budget.hold_above', '90'], ['budget.hold_above', ''], ['budget', '']]) {
      const x = d.r.runWith({ ...NOBODY, ...who }, 'initiative', 'set', 'alpha', key, value);
      assert.equal(x.status, 1, `${JSON.stringify(who)} ${key} ${value}`);
      assert.match(x.stderr, /nothing changed/);
    }
  assert.deepEqual([d.text(), d.head()], before);
  assert.equal(d.r.runWith({ ...NOBODY, SPECK_BUILD_SESSION: 'x' }, 'initiative', 'set', 'alpha', 'budget.weekly_cost', '15').status, 0, 'narrowing it is allowed');
  assert.equal(d.r.runWith(NOBODY, 'initiative', 'set', 'alpha', 'budget.weekly_cost', '500').status, 0);
});

test('0816 AC4: a saved question naming anything but the three limits, or a lower value, raises nothing', () => {
  for (const sets of [{ setting: 'owner.ready', from: 'off', to: 'on' }, { setting: 'budget.hold_above', from: 80, to: 90 }, { setting: 'owner.max_open', from: 3, to: 2 }, { setting: 'owner.max_open', from: 3, to: '5\nready: on' }, 'x']) {
    const d = limits();
    d.raise('owner.max_open=5');
    fs.writeFileSync(path.join(d.r.dir, 'speck', '.cache', 'owners', 'alpha.questions.json'), JSON.stringify(JSON.parse(d.store()).map(q => ({ ...q, sets }))));
    d.check();
    refused(d, /can't be made/, () => d.answer('Raise it'));
  }
});
