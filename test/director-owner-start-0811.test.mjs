import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0811: the project's director answers the questions initiatives' owners ask.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { gitEnv } from './support/panel.mjs';
import { owned } from './support/owner.mjs';
import { PAGE } from './support/director.mjs';
import { QUESTION, asking, begun } from './support/director-owner.mjs';
import { addRound } from '../scripts/owner.mjs';
import { questionsOf } from '../scripts/owner-questions.mjs';

Object.assign(process.env, gitEnv);
const H = 36e5;


// ---------- AC1 ----------

test('0811 AC1: a waiting question starts the director once, and one asked since gets its own run', () => {
  const d = begun();
  d.check(); d.end(); d.check(); d.check();
  assert.equal(d.starts.length, 1);
  d.ask('Which colour?');
  d.check();
  assert.equal(d.starts.length, 2);
  assert.ok(d.starts[1].brief.includes('Which colour?'));
  d.restart();
  d.end(); d.check(); d.check();
  assert.equal(d.starts.length, 2, 'nor again from another speck run');
});

test('0811 AC1: none starts with the director off or its page wrong, or when the initiative isn\'t active or has no owner', () => {
  const paused = asking();
  paused.r.put('alpha.md', owned().replace('status: active', 'status: dropped'));
  const unowned = asking();
  unowned.r.put('alpha.md', owned().replace('agent: claude', 'agent: ""'));
  for (const d of [asking({ director: 'off' }), asking({ page: null }), asking({ page: PAGE.replace('200', '0') }), paused, unowned]) {
    d.check();
    assert.equal(d.starts.length, 0);
    assert.ok(d.questions().every(q => !('director_will' in q)));
  }
});

test('0811 AC1: one runs at a time, and a blocked build\'s question goes first, even while its build is still ending', () => {
  const d = asking(), blocked = { ...d.board().tickets[0], id: '0009', status: 'blocked', director_will: true, blocked_question_key: 'k', blocked_resumable: false };
  d.running.add('0009');
  d.check([blocked]);
  assert.equal(d.starts.length, 0, 'the build\'s comes first');
  d.running.clear();
  d.check([blocked]);
  assert.ok(d.said.some(m => m.startsWith('0009: ')), d.said.join('\n'));
  assert.equal(d.starts.length, 0);
  d.check([blocked]);
  assert.equal(d.starts.length, 1, 'then the owner\'s');
  d.ask('Which colour?');
  d.check([{ ...blocked, id: '0010' }]);
  assert.equal(d.starts.length, 1, 'while one runs');
});

test('0811 AC1: the brief gives the question, the initiative\'s file, budget and limits, and the committed page', () => {
  const d = asking({ files: { 'alpha.md': owned({ max_open: 2, max_per_week: 7 }).replace('\n---\n', '\nbudget:\n  weekly_cost: 40\n---\n') } });
  fs.writeFileSync(path.join(d.r.dir, 'speck', 'director.md'), PAGE.replace('Ship the import tool first', 'Not committed'));
  d.check();
  const { brief } = d.starts[0];
  for (const s of [QUESTION, 'CSV', 'PDF', 'Excel', 'Most people asked for it', 'We are there.', '$40.00', 'owner.max_open is 2', 'owner.max_per_week is 7', '$200', 'Ship the import tool first.', 'Never email a customer.',
    'speck.mjs director answer alpha#1', 'speck.mjs director hand-over alpha#1', 'skills/speck-director/SKILL.md']) assert.ok(brief.includes(s), s);
  assert.ok(!brief.includes('Not committed'));
});

test('0811 AC1: a question that needs a person gets no run and stays with the user', () => {
  const d = asking({ ask: false });
  d.ask('Pay for the font?', 'alpha', '--needs-person');
  d.check();
  assert.equal(d.starts.length, 0);
  assert.equal(questionsOf(d.board().initiatives).length, 1);
});

test('0811 AC1: none starts while the weekly total holds new work, or its agent\'s usage limit does', () => {
  const d = asking(), old = { agent: 'claude', result: 'ok', tickets: [] };
  addRound(d.r.dir, 'alpha', { ...old, started: new Date(Date.now() - H).toISOString(), finished: new Date(Date.now() - H).toISOString(), cost_usd: 500 });
  d.check();
  assert.equal(d.starts.length, 0);
  let held = true;
  const l = asking({ o: { heldAgent: () => held } });
  l.check();
  assert.equal(l.starts.length, 0);
  held = false;
  l.check();
  assert.equal(l.starts.length, 1);
});
