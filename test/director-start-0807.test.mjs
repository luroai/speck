import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0807: the project's director answers a build's blocked question.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { T, env, fakePage, fullViewOf, gitEnv } from './support/panel.mjs';
import { speck } from './support/cli.mjs';
import { CHECK, checking } from './support/app-check.mjs';
import { ASKED, OTHER, PAGE, REC, THIRD, again, commitPage, directed, set, started } from './support/director.mjs';
import { loadConfig } from '../scripts/speck.mjs';
import { foremanView } from '../scripts/foreman.mjs';
import { foremanAction } from '../scripts/foreman-agent.mjs';
import { OPTION, blockedRepo } from './support/blocked.mjs';
import { foremanFixQueue } from '../scripts/foreman-fix.mjs';

Object.assign(process.env, gitEnv); // the commands commit in this process

// ---------- AC1 ----------

for (const risk of ['low', 'high']) for (const watch of ['off', 'tell', 'fix', 'decide'])
  test(`0807 AC1: a ${risk}-risk ticket's question starts the director once, with watch ${watch}`, () => {
    const d = started({ risk, watch });
    d.a.check();
    d.a.end();
    d.a.check();
    d.a.check();
    assert.equal(d.a.starts.length, 1);
  });

test('0807 AC1: the brief gives the question, its options and facts, the ticket and the committed page', () => {
  const d = directed();
  fs.writeFileSync(path.join(d.r.dir, 'speck', 'director.md'), PAGE.replace('Ship the import tool first', 'Not committed'));
  d.a.check();
  const { brief } = d.a.starts[0];
  for (const s of ['Which layout should the export page have?', REC, OTHER, THIRD, "Changes what you'd notice: yes", 'Clear winner: no', 'Ship the import tool first.', 'Never email a customer.', '## Acceptance criteria',
    'speck.mjs director answer 0001', 'speck.mjs director hand-over 0001', 'skills/speck-director/SKILL.md']) assert.ok(brief.includes(s), s);
  assert.ok(!brief.includes('Not committed'));
});

test('0807 AC1: it runs on the watch agent\'s agent, model and effort, with only what the watch agent may use', () => {
  const d = directed();
  set(d.r, 'watch_agent', 'claude'); set(d.r, 'watch_model', 'opus'); set(d.r, 'watch_effort', 'high');
  d.a.check();
  const { argv } = d.a.starts[0];
  assert.equal(argv[0], 'claude');
  assert.equal(argv[argv.indexOf('--model') + 1], 'opus');
  assert.equal(argv[argv.indexOf('--effort') + 1], 'high');
  assert.deepEqual(argv.slice(argv.indexOf('--allowedTools') + 1), ['Read', 'Grep', 'Glob', 'Bash(node .speck/scripts/speck.mjs:*)', 'Bash(git log:*)', 'Bash(git status:*)', 'Bash(git diff:*)', 'Bash(git show:*)']);
});

test('0807 AC1: one director at a time, and a question asked since gets its own', () => {
  const d = started(), t = d.t();
  const two = [t, { ...t, id: '0002', blocked_question_key: 'other' }];
  d.a.check(two);
  assert.equal(d.a.starts.length, 1, 'while the first runs');
  d.a.end();
  again(d, ASKED.replace('Which layout', 'Which colour'));
  d.a.check();
  assert.equal(d.a.starts.length, 2);
  assert.ok(d.a.starts[1].brief.includes('Which colour'));
});

test('0807 AC1: while it\'s on, watch takes no blocked question\'s recommendation, and the board doesn\'t say it will', () => {
  const d = directed(), took = [];
  const q = foremanFixQueue({ repo: d.r.dir, readConfig: () => loadConfig(d.r.dir), goWith: (_, id) => { took.push(id); return { status: 200, body: {} }; }, say: () => {} });
  q.check(d.board().tickets);
  assert.deepEqual(took, []);
  assert.deepEqual([d.t().foreman_will, d.t().director_will], [false, true]);
  assert.match(speck(d.r.dir, env, 'status').stdout, /→ The director will answer it/);
});

for (const [name, o] of [['off', { director: 'off' }], ['without a page', { page: null }], ['with a problem in its page', { page: PAGE.replace('200', '0') }]])
  test(`0807 AC1: ${name}, no director starts and watch handles the question as before`, () => {
    const d = directed(o), took = [];
    d.a.check();
    assert.equal(d.a.starts.length, 0);
    foremanFixQueue({ repo: d.r.dir, readConfig: () => loadConfig(d.r.dir), goWith: (_, id) => { took.push(id); return { status: 200, body: {} }; }, say: () => {} }).check(d.board().tickets);
    assert.deepEqual(took, ['0001']);
    assert.deepEqual([d.t().foreman_will, d.t().director_will], [true, false]);
  });

test('0807 AC1: a question with a check in the app stays with watch, and a stop by the user isn\'t a question', () => {
  for (const question of [`${ASKED}\nCheck in the app: ${CHECK}`, 'Stopped by you on 2026-12-29.', '']) {
    const d = directed({ question });
    d.a.check();
    assert.equal(d.a.starts.length, 0, question);
    assert.equal(d.t().director_will, false, question);
  }
});

test('0807 AC1: it waits out its agent\'s usage limit, and doesn\'t start while the build is still ending', () => {
  let held = true;
  const d = directed({ o: { heldAgent: () => held } });
  d.a.check();
  assert.equal(d.a.starts.length, 0);
  held = false;
  d.a.running.add('0001');
  d.a.check();
  assert.equal(d.a.starts.length, 0);
  d.a.running.clear();
  d.a.check();
  assert.equal(d.a.starts.length, 1);
});

test('0807 AC1: the panel says the director will answer it, not that it waits for you', async () => {
  const t = T('0001', 'blocked', { blocked_question: 'A or B?', blocked_recommendation: 'A', director_will: true });
  const p = fakePage([], { fetch: async url => ({ ok: true, status: 200, json: async () => (/\/log$/.test(url) ? { text: '', truncated: false } : { run: { on: true }, tickets: [t], ideas: [] }) }) });
  await p.settle();
  const full = (await fullViewOf(p, '0001')).textContent;
  assert.match(full, /The director will answer it/);
  assert.doesNotMatch(full, /Waiting for you|question for you/);
  assert.equal(foremanView({ run: { on: true, pid: 1 }, record: null, tickets: [t], fixing: 'decide' }).word, 'Idle');
});

for (const [action, said] of [['leave', '--saw=It plays a sound'], ['decide', '--saw=The button is there']])
  test(`0807 AC1: with the director on, watch's own check in the app can still ${action}`, () => {
    const { r, a } = checking();
    commitPage(r, PAGE);
    set(r, 'director', 'on');
    a.check();
    assert.equal(a.starts.length, 1);
    a.act(action, '0001', ...(action === 'decide' ? [OPTION] : []), said, '--why=x');
    assert.match(r.ticket(), /^status: building$/m);
    assert.match(r.ticket(), /Went with the recommendation: /);
  });

test('0807 AC1: with the director on, watch\'s look into a stop can\'t take a question the build has asked since', () => {
  const r = blockedRepo({ status: 'building' });
  commitPage(r, PAGE);
  set(r, 'watch', 'decide');
  set(r, 'director', 'on');
  fs.writeFileSync(path.join(r.runs, 'run.foreman-agent.json'), JSON.stringify({ running: { id: '0001', token: 'tok' } }));
  fs.writeFileSync(r.file, r.ticket().replace(/^status: .*$/m, 'status: blocked'));
  r.g('commit', '-qm', 'blocked', r.file);
  assert.throws(() => foremanAction(r.dir, ['decide', '0001', OPTION, '--why=x'], { token: 'tok' }), /director's to answer/);
  assert.match(r.ticket(), /^status: blocked$/m);
});
