import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0811: the project's director answers the questions initiatives' owners ask.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, gitEnv } from './support/panel.mjs';
import { owned } from './support/owner.mjs';
import { set } from './support/director.mjs';
import { QUESTION, RESULT, WHY, answeredBefore, asking, begun, beta, refused } from './support/director-owner.mjs';
import { loadConfig } from '../scripts/speck.mjs';
import { readInitiatives } from '../scripts/initiatives.mjs';
import { readDirectorRuns } from '../scripts/owner.mjs';
import { questionsOf } from '../scripts/owner-questions.mjs';
import { budgetTickets, budgetView } from '../scripts/budget.mjs';
import { projectWeek } from '../scripts/weekly-total.mjs';
import { directorAct } from '../scripts/director-answer.mjs';

Object.assign(process.env, gitEnv);
const alpha = d => readInitiatives(d.r.dir).find(i => i.id === 'alpha');


// ---------- AC3 ----------

test('0811 AC3: refused from anything but the run started for that question, and a second time in one run', () => {
  const d = begun();
  d.ask('Which colour?');
  for (const token of [null, '', 'made-up']) for (const args of [['answer', 'alpha#1', 'CSV', '--why=x'], ['hand-over', 'alpha#1', '--why=x']]) refused(d, /Only the director/, () => directorAct(d.r.dir, args, { token }));
  for (const ref of ['alpha#2', 'beta#1', '0001', 'alpha']) refused(d, /This run is for/, () => d.answer('CSV', ref));
  refused(d, /--why/, () => d.act(['answer', 'alpha#1', 'CSV']));
  refused(d, /--why/, () => d.act(['hand-over', 'alpha#1']));
  refused(d, /only the question/, () => d.act(['hand-over', 'alpha#1', 'CSV', '--why=x']));
  d.answer();
  refused(d, /already/, () => d.answer());
  refused(d, /already/, () => d.handOver());
  const token = d.starts[0].token;
  d.end().check();
  refused(d, /Only the director|This run is for/, () => d.answer('CSV', 'alpha#1', { token }));
});

test('0811 AC3: an option the question doesn\'t have is refused, and one refusal leaves the run its one go', () => {
  const d = begun();
  for (const o of ['Word', 'CS', 'CSV; PDF', 'constructor']) refused(d, /isn't one of the options/, () => d.answer(o));
  refused(d, /which option/, () => d.act(['answer', 'alpha#1', '--why=x']));
  d.answer('Excel');
});

test('0811 AC3: a question answered or withdrawn since is refused, and the user\'s answer stands', () => {
  const d = begun();
  d.user(1);
  refused(d, /has been answered/, () => d.answer());
  refused(d, /has been answered/, () => d.handOver());
  d.end().check();
  assert.equal(JSON.parse(d.store())[0].answer, 'Ask me in March');
  assert.ok(!d.said.some(m => /waits for you/.test(m)), d.said.join('\n'));
  const w = begun();
  w.withdraw(1);
  refused(w, /has been withdrawn/, () => w.answer());
});

test('0811 AC3: a sixth answer to one initiative in seven days is refused, and its questions wait for the user meanwhile', () => {
  const five = begun();
  answeredBefore(five, 5);
  refused(five, /already answered 5/, () => five.answer());
  five.handOver();
  const four = begun();
  answeredBefore(four, 4); answeredBefore(four, 3, 7.1);
  four.answer();
  four.end().check();
  four.ask('Which colour?');
  four.check();
  assert.equal(four.starts.length, 1, 'no run once five are given');
  const [q] = four.questions();
  assert.match(q.director_left.why, /already answered 5/);
  assert.equal(questionsOf(four.board().initiatives).length, 1);
  const other = asking({ files: { 'alpha.md': owned(), 'beta.md': beta() }, ask: false });
  answeredBefore(other, 5);
  other.ask(QUESTION, 'beta');
  other.check();
  assert.equal(other.starts.length, 1, 'another initiative has its own five');
});

test('0811 AC3: refused once the director is off, its page is wrong or the initiative isn\'t active', () => {
  const off = begun();
  set(off.r, 'director', 'off');
  refused(off, /isn't on/, () => off.answer());
  const over = begun();
  over.r.put('alpha.md', owned().replace('status: active', 'status: dropped'));
  refused(over, /isn't active/, () => over.answer());
});

test('0811 AC3: an answer changes no setting, limit, ticket or initiative', () => {
  const d = begun(), files = () => ['config.yml', 'director.md', 'initiatives/alpha.md'].map(f => fs.readFileSync(path.join(d.r.dir, 'speck', f), 'utf8')), before = [files(), d.r.g('status', '--porcelain'), d.r.g('rev-parse', 'HEAD')];
  d.answer();
  assert.deepEqual([files(), d.r.g('status', '--porcelain'), d.r.g('rev-parse', 'HEAD')], before);
});

// ---------- AC5 ----------

test('0811 AC5: each answer is in decided, by the director, with its initiative, question, reason and other options', () => {
  const d = begun();
  assert.equal(d.board().decided, undefined);
  d.answer('PDF');
  const [got, ...rest] = JSON.parse(d.r.run('status', '--json').stdout).decided;
  assert.equal(rest.length, 0);
  assert.deepEqual({ ...got, at: '' }, { id: 'alpha#1', title: 'Alpha goal', option: 'PDF', at: '', criteria_changed: false, by: 'director', initiative: 'alpha', number: 1, question: QUESTION, why: WHY, other_options: ['CSV', 'Excel'], command: 'speck owner answer alpha 1 "<your answer>"' }); // 0827: command
  d.ask('Which colour?');
  d.user(2, 'CSV');
  assert.equal(d.board().decided.length, 1, 'the user\'s own answer isn\'t one');
  answeredBefore(d, 1, 8);
  assert.equal(d.board().decided.length, 1, 'the last seven days\'');
});

test('0811 AC5: what a run cost counts once towards the initiative\'s budget and the weekly total', () => {
  const d = begun(), cfg = loadConfig(d.r.dir), cost = () => [budgetView(d.r.dir, cfg, alpha(d), budgetTickets(d.r.dir, cfg)).cost_usd, projectWeek(d.r.dir, cfg).cost_usd];
  d.answer();
  d.end(RESULT(0.25)).check().check();
  d.restart();
  d.check();
  assert.deepEqual(cost(), [0.25, 0.25]);
  assert.equal(readDirectorRuns(d.r.dir, 'alpha').length, 1);
  assert.equal(projectWeek(d.r.dir, cfg).unknown, false);
  d.ask('Which colour?');
  d.check().end().check();
  assert.deepEqual(cost(), [0.25, 0.25]);
  assert.equal(projectWeek(d.r.dir, cfg).unknown, true, 'a run that reported no cost is one speck doesn\'t know');
});

test('0811 AC5: the brief, the skill and the help name both commands for an owner\'s question', () => {
  const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8'), d = asking({ ask: false });
  for (const [text, words] of [[read('docs', 'brief.md'), ['speck director answer <initiative>#<number>', 'speck director hand-over <initiative>#<number>']], [read('skills', 'speck-director', 'SKILL.md'), ['speck director answer <initiative>#<number>', 'speck director hand-over <initiative>#<number>']], [d.r.run('help').stdout, ['<initiative>#<number>']]])
    for (const w of words) assert.ok(text.includes(w), w);
});
