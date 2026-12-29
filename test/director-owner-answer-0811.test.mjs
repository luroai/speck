import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0811: the project's director answers the questions initiatives' owners ask.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { T, boardPage, gitEnv } from './support/panel.mjs';
import { owned, round } from './support/owner.mjs';
import { QUESTION, WHY, asking, begun, refused } from './support/director-owner.mjs';
import { readInitiatives } from '../scripts/initiatives.mjs';
import { addRound, ownerDue, readRounds } from '../scripts/owner.mjs';
import { newAnswers, questionsOf } from '../scripts/owner-questions.mjs';
import { ownerBrief } from '../scripts/owner-round.mjs';
import { ASK_LIMIT_MS, stopRun } from '../scripts/director-run.mjs';
import { foremanView } from '../scripts/foreman.mjs';
import { projectSummary } from '../scripts/panel-summary.mjs';

Object.assign(process.env, gitEnv);
const alpha = d => readInitiatives(d.r.dir).find(i => i.id === 'alpha');
const H = 36e5;


// ---------- AC2 ----------

test('0811 AC2: an option it takes, recommended or not, is saved as the director\'s, and makes the next round due', () => {
  for (const option of ['CSV', 'pdf']) {
    const d = asking({ files: { 'alpha.md': owned() } });
    addRound(d.r.dir, 'alpha', { started: new Date(Date.now() - H).toISOString(), result: 'ok', tickets: [] });
    d.check();
    const due = () => ownerDue(alpha(d), readRounds(d.r.dir, 'alpha'), [], Date.now(), [], newAnswers(d.r.dir, 'alpha')).due;
    assert.equal(due(), false);
    assert.match(d.answer(option), /Stop here/);
    const [q] = JSON.parse(d.store());
    assert.deepEqual([q.state, q.answer, q.answered_by, q.answer_why], ['answered', option === 'CSV' ? 'CSV' : 'PDF', 'director', WHY]);
    assert.equal(due(), true);
    d.end().check();
    assert.ok(d.said.some(m => m.includes('Question 1 of initiative "alpha"') && m.includes(WHY)), d.said.join('\n'));
  }
});

test('0811 AC2: the round\'s brief and entry say the director gave it, never the user, and the brief gives the reason', () => {
  const d = begun();
  d.answer('PDF');
  d.end().check();
  d.ask('Which colour?');
  d.user(2, 'Blue');
  const brief = ownerBrief(d.r.dir, alpha(d), null);
  assert.match(brief, new RegExp(`Question 1: .*The director answered: PDF.*${WHY}`));
  assert.match(brief, /Question 2: .*The user answered: Blue/);
  assert.doesNotMatch(brief, /Question 1: .*user answered/);
  const x = round(d.r, 'does', { OWNER_DOES: JSON.stringify([['initiative', 'note', 'alpha', '--read=x', '--decided=y', '--none=z']]) });
  assert.equal(x.status, 0, x.stderr);
  const text = fs.readFileSync(path.join(d.r.idir, 'alpha.md'), 'utf8');
  assert.match(text, /- Given the director's answer to \(1\): .* Answer: PDF/);
  assert.match(text, /- Given your answer to \(2\): .* Answer: Blue/);
  assert.doesNotMatch(text, /your answer to \(1\)/);
});

test('0811 AC2: a question handed over waits for the user, with the reason beside it, before and after the run ends', () => {
  const d = begun();
  assert.match(d.handOver(), /Stop here/);
  const shown = () => {
    const [q] = d.questions();
    assert.deepEqual([q.director_will, q.director_left.why, q.director_left.handed], [undefined, 'Only the user can say', true]);
    assert.match(d.r.run('status').stdout, /^SPECK: Needs you 1[^]*Which export format first\?[^]*The director left it to you: Only the user can say/m);
  };
  shown();
  d.end().check();
  shown();
  d.check();
  assert.equal(d.starts.length, 1);
});

test('0811 AC2: a run that ends with neither, can\'t start or runs past its time limit leaves it with the user and says so', () => {
  const silent = begun();
  silent.end().check();
  const cant = asking({ o: { cantStart: () => 'claude isn\'t installed' } }).check(), err = asking({ o: { start: () => ({ error: 'spawn E2BIG' }) } }).check(), late = begun();
  late.at += ASK_LIMIT_MS - 60000;
  late.check();
  assert.equal(late.stopped.length, 0);
  late.at += 120000;
  late.check();
  assert.deepEqual(late.stopped, [late.starts[0].token]);
  for (const [d, why] of [[silent, /ended without/], [cant, /isn't installed/], [err, /E2BIG/], [late, /time limit of 30 minutes/]]) {
    const [q] = d.questions();
    assert.match(q.director_left.why, why);
    assert.equal(questionsOf(d.board().initiatives).length, 1);
    assert.ok(d.said.some(m => /Question 1 of initiative "alpha": .*waits for you/.test(m)), d.said.join('\n'));
    assert.match(d.r.run('status').stdout, /The director didn't answer it, so it waits for you: /);
    const said = d.said.length;
    d.check();
    assert.equal(d.said.length, said, 'said once');
  }
  refused(late, /Only the director/, () => late.answer());
});

test('0811 AC2: stopping a run ends only the processes it started', async () => {
  const token = `t-${process.pid}`, start = env => spawn(process.execPath, ['-e', 'setTimeout(() => {}, 60000)'], { env: { ...process.env, ...env }, stdio: 'ignore' });
  const mine = start({ SPECK_DIRECTOR_RUN: token }), other = start({ SPECK_DIRECTOR_RUN: 'another' });
  try {
    await Promise.all([mine, other].map(c => new Promise(r => c.once('spawn', r))));
    const gone = new Promise(r => mine.once('exit', (_, signal) => r(signal)));
    stopRun({ token, pid: other.pid }); // a process id that has since gone to another program
    assert.equal(await gone, 'SIGKILL');
    assert.equal(other.exitCode ?? other.signalCode, null);
  } finally { mine.kill('SIGKILL'); other.kill('SIGKILL'); }
});

// ---------- AC4 ----------

test('0811 AC4: a question the director is to answer, or is answering, isn\'t counted, and the user can still answer it', () => {
  const d = asking(), counted = () => {
    const board = d.board(), run = { on: true, pid: 1 }, questions = questionsOf(board.initiatives), foreman = foremanView({ run, record: null, tickets: [], questions });
    assert.equal(projectSummary({ board: { ...board, tickets: [] }, foreman, run }).needs_you, questions.length);
    return questions.length;
  };
  assert.equal(counted(), 0, 'to answer');
  d.check();
  assert.equal(counted(), 0, 'answering');
  assert.equal(d.questions()[0].director_will, true);
  const out = d.r.run('status').stdout;
  assert.doesNotMatch(out, /Needs you/);
  assert.match(out, /The director will answer question 1 of initiative "alpha"[^\n]*Which export format first\?/);
  d.user(1, 'CSV');
  assert.equal('answered_by' in JSON.parse(d.store())[0], false);
  const left = begun();
  left.end().check();
  const board = left.board();
  assert.equal(questionsOf(board.initiatives).length, 1, 'left with the user');
});

test('0811 AC4: the panel shows why a question was left with the user', async () => {
  const q = { initiative: 'alpha', initiative_title: 'Alpha goal', number: 1, question: QUESTION, recommendation: 'CSV', other_options: ['PDF'], why: 'x', needs_person: false, command: 'speck owner answer alpha 1 "<your answer>"' };
  const boardOf = qs => ({ run: { on: true }, ideas: [], tickets: [T('0701', 'ready')], foreman: foremanView({ run: { on: true, pid: 1 }, record: null, tickets: [], questions: qs }) });
  const p = boardPage([boardOf([q]), boardOf([{ ...q, director_left: { why: 'Only you can say', at: null, handed: true } }])], { getSelection: () => ({ isCollapsed: true, rangeCount: 0 }) });
  await p.settle();
  const row = () => p.byId('queue').children.find(n => /\bowner-question-row\b/.test(n.className || '')).textContent;
  assert.doesNotMatch(row(), /director/);
  p.timers.shift()();
  await p.settle();
  assert.match(row(), /The director left it to you: Only you can say/);
});
