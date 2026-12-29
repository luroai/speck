import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0820: what speck refuses when the director chooses to close an initiative, and everyone else who may not close one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { gitEnv } from './support/panel.mjs';
import { refused } from './support/director-owner.mjs';
import { NOBODY } from './support/director-raise.mjs';
import { MEASURE, closing, goal } from './support/director-close.mjs';
import { runRound } from '../scripts/owner-round.mjs';
import { ownersDir } from '../scripts/owner.mjs';

Object.assign(process.env, gitEnv);

test('0820 AC3: refused while one of its tickets is ready, building, reviewing, blocked or approved', () => {
  const d = closing();
  for (const status of ['ready', 'building', 'reviewing', 'blocked', 'approved']) {
    d.ticket('0005', status);
    refused(d, new RegExp(`0005.*${status}`), () => d.close());
  }
  for (const status of ['draft', 'cancelled', 'done']) d.ticket('0005', status);
  d.ticket('0006', 'ready', { initiative: '""' });
  d.close();
  assert.equal(d.alpha().status, 'done');
});

test('0820 AC3: a ticket being built in its own worktree counts, whatever the base branch\'s copy says', () => {
  const d = goal(), tree = `${d.r.dir}-0005`;
  d.ticket('0005', 'draft');
  d.r.g('add', '-A'); d.r.g('commit', '-qm', 'ticket');
  d.r.g('worktree', 'add', '-q', '-b', 'speck/0005-x', tree);
  const there = path.join(tree, 'speck', 'tickets', '0005-x.md');
  fs.writeFileSync(there, fs.readFileSync(there, 'utf8').replace(/^status: .*$/m, 'status: building'));
  d.askClose(); d.check();
  refused(d, /0005.*building/, () => d.close());
  assert.match(d.starts[0].brief, /- Mark it done .*speck refuses this one now: .*0005/);
  d.close('Keep going');
});

test('0820 AC3: refused while its measure can\'t be used, has no reading or its latest is short of the target', () => {
  const broken = closing({ lines: 'measure:\n  command: cat number.txt\n  direction: up' });
  refused(broken, /measure.*can't be used/, () => broken.close());
  const d = closing({ lines: MEASURE });
  refused(d, /no reading/, () => d.close());
  d.reading(60); d.reading(49);
  refused(d, /49.*target/, () => d.close());
  d.reading(50);
  d.close();
  assert.equal(d.alpha().status, 'done');
});

test('0820 AC3: refused once its status, type, measure or Done when has changed since the question, even if put back', () => {
  for (const [name, change] of [['status', s => s.replace('status: active', 'status: dropped')], ['type', s => s.replace('title:', 'type: standing\ntitle:')], ['measure', s => s.replace('target: 50', 'target: 5')], ['Done when', s => s.replace('We are there.', 'We are nearly there.')]]) {
    const back = closing({ lines: MEASURE }), was = back.text();
    back.reading(60);
    back.edit(change); back.edit(() => was);
    refused(back, new RegExp(`${name}.*changed since`), () => back.close());
    if (name === 'status') continue; // one that isn't active has no question for the director
    const d = closing({ lines: MEASURE });
    d.reading(60);
    d.edit(change);
    refused(d, new RegExp(`${name}.*changed since`), () => d.close());
    d.handOver();
  }
  const d = closing();
  d.edit(s => `${s}\n## Rounds\n\n### 2026-12-20 10:00 UTC · done\n- Read: x\n`);
  d.close();
  assert.equal(d.alpha().status, 'done', 'a round\'s entry is no such change');
});

test('0820 AC3: a saved question that names any other change of status closes nothing', () => {
  for (const sets of [{ setting: 'status', from: 'active', to: 'dropped' }, { setting: 'status', from: 'dropped', to: 'done' }, { setting: 'status', from: 'active', to: 'done\nid: x' }]) {
    const d = goal();
    d.askClose();
    fs.writeFileSync(path.join(ownersDir(d.r.dir), 'alpha.questions.json'), JSON.stringify(JSON.parse(d.store()).map(q => ({ ...q, sets }))));
    d.check();
    refused(d, /can't be made/, () => d.close());
  }
});

test('0820 AC2: a round that waited for another to finish doesn\'t start once the initiative is closed', () => {
  const d = goal(), dir = ownersDir(d.r.dir), running = path.join(dir, 'running.json');
  fs.writeFileSync(running, JSON.stringify({ initiative: 'beta', token: 'other', pid: process.pid, started: new Date().toISOString(), tickets: [] }));
  const said = [];
  assert.throws(() => runRound(d.r.dir, 'alpha', { providers: [], say: m => {
    said.push(m);
    if (!/^Waiting for the round/.test(m)) return;
    d.edit(s => s.replace('status: active', 'status: done'));
    fs.rmSync(running);
  } }), /alpha.*done.*none was started/);
  assert.ok(!said.some(m => /started on/.test(m)));
  assert.equal(fs.existsSync(running), false, 'the next round isn\'t held up');
});

test('0820 AC4: speck initiative set refuses done and dropped from the director, a build, the watch agent and a round, and lets the user', () => {
  const d = goal(), before = [d.text(), d.head()];
  for (const who of ['SPECK_DIRECTOR_RUN', 'SPECK_FOREMAN_RUN', 'SPECK_BUILD_SESSION', 'SPECK_OWNER_ROUND']) for (const status of ['done', 'dropped']) {
    const x = d.r.runWith({ ...NOBODY, [who]: 'x' }, 'initiative', 'set', 'alpha', 'status', status);
    assert.equal(x.status, 1, `${who} ${status}`);
    assert.match(x.stderr, /nothing changed/);
  }
  assert.deepEqual([d.text(), d.head()], before);
  for (const status of ['done', 'dropped', 'active']) {
    assert.equal(d.r.runWith(NOBODY, 'initiative', 'set', 'alpha', 'status', status).status, 0, status);
    assert.equal(d.alpha().status, status);
  }
});
