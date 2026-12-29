import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0807: the project's director answers a build's blocked question.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, env, gitEnv } from './support/panel.mjs';
import { speck } from './support/cli.mjs';
import { ASKED, NOW, REC, SIZE, THIRD, again, answered, commitPage, directed, refuses, set, started } from './support/director.mjs';
import { loadConfig } from '../scripts/speck.mjs';
import { directorAct, raisesSizeLimit } from '../scripts/director-answer.mjs';
import { readDirectorState } from '../scripts/director-board.mjs';
import { directorQueue } from '../scripts/director-run.mjs';
import { foremanAction } from '../scripts/foreman-agent.mjs';
import { foremanReply } from '../scripts/foreman-answer.mjs';
import { notTheUser } from '../scripts/owner-ready.mjs';
import { questionFacts } from '../scripts/question-facts.mjs';

Object.assign(process.env, gitEnv); // the commands commit in this process

// ---------- AC4 ----------

test('0807 AC4: refused from anything but its own run, whatever else is running', () => {
  const d = started();
  const as = token => () => directorAct(d.r.dir, ['answer', '0001', REC, '--why=x'], { token, now: NOW });
  for (const token of [undefined, '', 'made-up']) refuses(d, /Only the director/, as(token));
  refuses(d, /Only the director/, () => directorAct(d.r.dir, ['hand-over', '0001', '--why=x'], { token: '' }));
  const token = d.a.starts[0].token;
  d.a.end();
  d.a.check();
  refuses(d, /Only the director/, as(token)); // its run is over
  for (const more of [{}, { SPECK_FOREMAN_RUN: 'x' }, { SPECK_BUILD_SESSION: 'x' }]) {
    const x = speck(d.r.dir, { ...env, SPECK_DIRECTOR_RUN: undefined, ...more }, 'director', 'answer', '0001', REC, '--why=x');
    assert.equal(x.status, 1);
    assert.match(x.stderr, /Only the director/);
  }
});

test('0807 AC4: refused on another ticket, and a second time in one run', () => {
  const d = started();
  refuses(d, /0001, not 0002/, () => d.a.answer(REC, '0002'));
  d.a.handOver();
  refuses(d, /already/, () => d.a.answer());
  refuses(d, /already/, () => d.a.handOver());
});

test('0807 AC4: refused once the question has changed or the ticket has moved on', () => {
  const d = started();
  again(d, ASKED.replace('Which layout', 'Which colour'));
  refuses(d, /changed since/, () => d.a.answer());
  refuses(d, /changed since/, () => d.a.handOver());
  const moved = started();
  fs.writeFileSync(moved.r.file, moved.r.ticket().replace(/^status: .*$/m, 'status: building'));
  moved.r.g('commit', '-qam', 'by hand');
  refuses(moved, /no longer blocked/, () => moved.a.answer());
});

test('0807 AC4: raising the size limit is refused, however it\'s put', () => {
  const d = started({ question: SIZE });
  refuses(d, /size limit/, () => d.a.answer('Raise the limit to 9000'));
  refuses(d, /size limit/, () => d.a.answer('Carry on as it is'));
  const plain = started({ question: 'It is past limits.max_changed_lines.\n\nRecommended: Raise it to 9000\nOther options: Drop the PDF export' });
  refuses(plain, /size limit/, () => plain.a.answer('Raise it to 9000'));
  plain.a.answer('Drop the PDF export');
  const facts = q => questionFacts(q.split('\n'));
  for (const option of ['Raise the timeout', 'Raise the retry limit', 'Allow 2 more review rounds', 'Use the larger font']) assert.ok(!raisesSizeLimit(facts('Which?'), option), option);
  for (const option of ['Split off the PDF export', 'Split it: this ticket keeps the CSV export, a second ticket takes the PDF']) assert.ok(!raisesSizeLimit(facts(SIZE), option), option);
});

test('0807 AC4: an option that names the size limit, or a split that also raises it, is refused', () => {
  const plain = ['Set the size limit to 9000', 'Double the line limit', 'Set max_changed_lines to 9000', 'Allow a higher line limit', 'Remove the cap on changed lines', 'Let it have 9,000 lines'];
  const d = started({ question: `What next?\n\nRecommended: Drop the PDF export\nOther options: ${plain.join('; ')}` });
  for (const option of plain) refuses(d, /size limit/, () => d.a.answer(option));
  d.a.answer('Drop the PDF export');
  const mixed = ['Split the work and bump max_changed_lines to 9000', 'Split the work and double the limit', 'Split it and set the cap to 9000', 'Split off the PDF export and carry on over it', 'Split later, and allow this one'];
  const g = started({ question: `Over the limit. What next?\n\nRecommended: Split off the PDF export\nOther options: ${mixed.join('; ')}\nSize guard: yes` });
  for (const option of mixed) refuses(g, /size limit/, () => g.a.answer(option));
  g.a.answer('Split off the PDF export');
  const named = ['Double it', 'Set it to 9000', 'Carry on as it is'];
  const n = started({ question: `The change is over the size limit. What next?\n\nRecommended: Drop the PDF export\nOther options: ${named.join('; ')}` });
  for (const option of named) refuses(n, /size limit/, () => n.a.answer(option));
});

test('0807 AC4: a fourth answer on one ticket is refused, and a third isn\'t', () => {
  const three = started({ edit: s => s.replace('- A note.', `- A note.\n${answered(3)}`) });
  refuses(three, /already answered 3/, () => three.a.answer());
  assert.match(three.a.handOver(), /Stop here/);
  started({ edit: s => s.replace('- A note.', `- A note.\n${answered(2)}`) }).a.answer();
});

test('0807 AC4: any answer to a question that needs a person is refused, and handing it over isn\'t', () => {
  for (const line of ['Needs a person: yes', 'Needs a person: Yes', 'Needs a person: yes, to pay for it', 'Needs a person: yes\nNeeds a person: no']) {
    const d = started({ question: `${ASKED}\n${line}` });
    assert.equal(d.t().blocked_needs_person, true, line);
    refuses(d, /needs a person/, () => d.a.answer(THIRD));
    d.a.handOver();
  }
  assert.equal(started({ question: `${ASKED}\nNeeds a person: no` }).t().blocked_needs_person, false);
  const skill = fs.readFileSync(path.join(ROOT, 'skills', 'speck-build', 'SKILL.md'), 'utf8');
  assert.ok(skill.includes('`Needs a person: yes`'));
});

test('0807 AC4: refused once the director is off or its page has a problem, or its build can\'t be resumed', () => {
  const off = started();
  set(off.r, 'director', 'off');
  refuses(off, /isn't on/, () => off.a.answer());
  const page = started();
  commitPage(page.r, null);
  refuses(page, /isn't on|page/, () => page.a.answer());
  const lost = started();
  fs.writeFileSync(lost.r.record, JSON.stringify({ id: '0001' }));
  refuses(lost, /can't be resumed/, () => lost.a.answer());
});

test('0807 AC4: a run that ends with neither command, or can\'t start, leaves the question with the user and says so', () => {
  const silent = started();
  silent.a.end();
  silent.a.check();
  const cant = directed({ o: { cantStart: () => 'claude isn\'t installed' } }), err = directed({ o: { start: () => ({ error: 'spawn E2BIG' }) } }), lost = directed({ record: null });
  for (const d of [cant, err, lost]) d.a.check();
  for (const [d, why] of [[silent, /ended without/], [cant, /isn't installed/], [err, /E2BIG/], [lost, /resume/]]) {
    assert.equal(d.t().director_will, false);
    assert.match(d.t().director_left.why, why);
    assert.ok(d.a.said.some(m => /0001: .*waits for you/.test(m)), d.a.said.join('\n'));
    assert.match(speck(d.r.dir, env, 'status').stdout, /→ The director didn't answer it, so it waits for you: /);
    const said = d.a.said.length;
    d.a.check();
    assert.equal(d.a.said.length, said, 'said once');
  }
  assert.match(silent.r.ticket(), /^status: blocked$/m);
});

test('0807 AC4: a run an earlier speck run started is seen to its end by the next', () => {
  const d = started(), live = new Set(d.a.starts.map(x => x.pid)), said = [];
  const next = directorQueue({ repo: d.r.dir, runs: () => d.r.runs, readConfig: () => loadConfig(d.r.dir), say: m => said.push(m), providers: [], cantStart: () => '', alive: pid => live.has(pid), withToken: () => [], start: () => assert.fail('a second run') });
  next.check(d.board().tickets);
  assert.ok(readDirectorState(d.r.runs).running, 'still running');
  d.a.handOver();
  live.clear();
  next.check(d.board().tickets);
  assert.equal(readDirectorState(d.r.runs).running, null);
  assert.ok(said.some(m => /0001: The director left its question to you: Only the user can pay for it/.test(m)), said.join('\n'));
  assert.equal(d.t().director_left.handed, true);
});

test('0807 AC4: the director isn\'t the user: it can\'t turn itself on or answer for them', () => {
  assert.match(notTheUser({ SPECK_DIRECTOR_RUN: 'x' }), /director/);
  const d = started();
  assert.throws(() => foremanReply(d.r.dir, 'answer', '0001', 'yes', { env: { SPECK_DIRECTOR_RUN: 'x' } }), /only you can/);
  assert.throws(() => foremanAction(d.r.dir, ['ask', '0001', 'x', '--why=x'], { token: d.a.starts[0].token }), /Only the agent/);
});

test('0807 AC4: an answer that can\'t be committed changes nothing, and the run may still act', () => {
  const d = started(), hook = path.join(d.r.dir, '.git', 'hooks', 'pre-commit');
  fs.mkdirSync(path.dirname(hook), { recursive: true });
  fs.writeFileSync(hook, '#!/bin/sh\necho refused by a hook >&2\nexit 1\n', { mode: 0o755 });
  refuses(d, /refused by a hook/, () => d.a.answer());
  refuses(d, /refused by a hook/, () => d.a.handOver());
  fs.rmSync(hook);
  d.a.answer();
  assert.match(d.r.ticket(), /^status: building$/m);
});
