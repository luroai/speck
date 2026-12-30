import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0828: speck's questions about stuck work carry their options, and each goes to the project's director first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { env, fakePage, fullViewOf, gitEnv } from './support/panel.mjs';
import { speck } from './support/cli.mjs';
import { PAGE } from './support/director.mjs';
import { FACTS, OTHER, Q, REC, STOP, THIRD, started, stuck } from './support/director-stuck.mjs';
import { QUESTION, asking } from './support/director-owner.mjs';
import { takeAskFacts } from '../scripts/watch-ask.mjs';
import { projectSummary } from '../scripts/panel-summary.mjs';

Object.assign(process.env, gitEnv); // the commands commit in this process
const status = d => speck(d.r.dir, env, 'status').stdout;
const pageOf = async d => {
  const board = { ...d.board(), run: { on: true }, foreman: d.view() };
  const p = fakePage([], { fetch: async url => ({ ok: true, status: 200, json: async () => (/\/log$/.test(url) ? { text: '', truncated: false } : JSON.parse(JSON.stringify(board))) }) });
  await p.settle();
  return p;
};

// ---------- AC1 ----------

test('0828 AC1: a question keeps its options, and the Notes, speck status and the panel show them with it', async () => {
  const d = stuck({ director: 'off', facts: [...FACTS, '--needs-person'] });
  assert.match(d.r.ticket(), new RegExp(`asked you: Should it keep the old test\\?\\. Recommended: ${REC}\\. Other options: ${OTHER}; ${THIRD}\\. It needs a person\\. Why: The ticket doesn't say$`, 'm'));
  const said = status(d), full = (await fullViewOf(await pageOf(d), '0001')).textContent;
  for (const text of [Q, `Recommended: ${REC}`, `Other options: ${OTHER}; ${THIRD}`, 'It needs a person']) { assert.ok(said.includes(text), text); assert.ok(full.includes(text), text); }
});

test('0828 AC1: one asked without them is taken and waits for you as before, director or not', async () => {
  for (const director of ['on', 'off']) {
    const d = stuck({ director, facts: [] });
    d.check();
    assert.equal(d.starts.length, 0);
    assert.equal(d.view().word, 'Needs you 1');
    assert.match(d.r.ticket(), /asked you: Should it keep the old test\?\. Why: The ticket doesn't say$/m);
    assert.doesNotMatch(status(d), /Recommended:|director will/);
    assert.doesNotMatch((await fullViewOf(await pageOf(d), '0001')).textContent, /Recommended:/);
  }
});

test('0828 AC1: the flags take = or a space, leave out the recommended option repeated, and refuse a slip', () => {
  const facts = (...a) => takeAskFacts(a);
  assert.deepEqual(facts('ask', '0001', 'Which?', '--recommended', 'A', '--options', 'B; a.; ; C', '--why=x'), { left: ['ask', '0001', 'Which?', '--why=x'], facts: { recommended: 'A', options: ['B', 'C'], needs_person: false } });
  assert.equal(facts('ask', '0001', 'Which?').facts, null);
  assert.deepEqual(facts('--needs-person=yes').facts, { recommended: null, options: [], needs_person: true });
  assert.equal(facts('--needs-person=no').facts.needs_person, false);
  for (const bad of [['--recommended'], ['--recommended='], ['--options', '--why=x'], ['--options=B', '--options=C']]) assert.throws(() => facts(...bad), /nothing was changed/);
  const d = stuck({ ask: false });
  assert.throws(() => d.asks(Q, ['--options=B', '--options=C']), /Give --options once, so nothing was changed/);
  assert.doesNotMatch(d.r.ticket(), /asked you/);
});

test('0828 AC1: the watch agent\'s brief and skill have it give them', () => {
  const skill = fs.readFileSync(new URL('../skills/speck-watch/SKILL.md', import.meta.url), 'utf8');
  for (const flag of ['--recommended', '--options', '--needs-person', '`Ship it again`']) assert.ok(skill.includes(flag), flag);
});

test('0828 AC1: a ticket whose build ended before it started shows its question the same way', async () => {
  const d = stuck({ status: 'ready' }), text = async () => (await fullViewOf(await pageOf(d), '0001')).textContent;
  for (const s of [Q, `Recommended: ${REC}`, 'The director will answer it']) assert.ok((await text()).includes(s), s);
  d.check().end();
  const yours = await text();
  for (const s of [`speck asks you: ${Q}`, `Other options: ${OTHER}; ${THIRD}`, 'waits for you: its run ended', 'Dismiss']) assert.ok(yours.includes(s), s);
});

// ---------- AC2 ----------

test('0828 AC2: each question with options gets one run, whose brief has what the director needs', () => {
  const d = started(), { brief } = d.starts[0];
  for (const s of [Q, REC, OTHER, THIRD, STOP, 'The ticket doesn\'t say', 'keeps the old test', '## Acceptance criteria', 'Ship the import tool first.', 'director answer 0001', 'director hand-over 0001', 'skills/speck-director/SKILL.md']) assert.ok(brief.includes(s), s);
  d.check().end().check();
  assert.equal(d.starts.length, 1);
});

test('0828 AC2: it doesn\'t count under Needs you until the run ends without an answer, and then says why', async () => {
  const d = stuck(), needs = () => projectSummary({ board: d.board(), foreman: d.view(), run: { on: true } }).needs.map(n => n.why);
  for (const step of [() => {}, () => d.check()]) {
    step();
    assert.doesNotMatch(d.view().word, /Needs you/);
    assert.deepEqual(needs(), []);
    assert.match(status(d), /The director will answer speck's question about 0001: Should it keep/);
    assert.match((await fullViewOf(await pageOf(d), '0001')).textContent, /The director will answer it/);
  }
  d.end();
  assert.equal(d.view().word, 'Needs you 1');
  assert.deepEqual(needs(), ['manager']);
  assert.match(status(d), /asks you about 0001: [^]*The director didn't answer it, so it waits for you: its run ended without an answer/);
  assert.match((await fullViewOf(await pageOf(d), '0001')).textContent, /didn't answer it, so it waits for you[^]*Dismiss/);
});

test('0828 AC2: handed over, it waits for you with the reason, and you can answer or dismiss it', () => {
  for (const action of ['answer', 'dismiss']) {
    const d = started();
    d.handOver();
    assert.equal(d.view().word, 'Needs you 1', 'before the run has ended too');
    d.end();
    assert.match(status(d), /The director left it to you: Only you know who still uses it/);
    assert.match(d.r.ticket(), /^- The director left speck's question to you \(.* UTC\): Only you know who still uses it$/m);
    d.w.q.stuck({ id: '0001', what: STOP, log: '' }); // its own note isn't new work to look into
    d.reply(action);
    assert.equal(d.agent().asks.length, 0);
    d.w.q.stuck({ id: '0001', what: STOP, log: '' });
    d.w.q.check(d.board().tickets);
    assert.equal(d.w.starts.length, 1);
    assert.equal(d.w.resumed.length, action === 'answer' ? 1 : 0);
  }
});

test('0828 AC2: a run that can\'t start or passes the time limit leaves it with you, saying so', () => {
  const cannot = stuck({ o: { cantStart: () => 'no key here' } });
  cannot.check();
  assert.match(cannot.agent().asks[0].director_left.why, /no key here/);
  const late = started();
  late.at += 31 * 60000;
  late.check();
  assert.equal(late.stopped.length, 1);
  assert.match(late.agent().asks[0].director_left.why, /time limit of 30 minutes/);
});

test('0828 AC2: with the director off or its page wrong, or about a blocked ticket, no run starts', () => {
  for (const o of [{ director: 'off' }, { page: PAGE.replace('200', '0') }]) {
    const d = stuck(o);
    d.check();
    assert.equal(d.starts.length, 0);
    assert.equal(d.view().word, 'Needs you 1');
  }
  const d = stuck({ status: 'blocked' });
  assert.equal(d.agent().asks.length, 1);
  assert.equal(d.agent().director_asks, undefined);
});

test('0828 AC2: a blocked build\'s question goes first, and one whose build is running waits for that', () => {
  const d = stuck(), { tickets } = d.board();
  d.check([...tickets, { ...tickets[0], id: '0002', status: 'blocked', director_will: true, blocked_question_key: 'k' }]);
  assert.ok(!d.starts.some(s => s.brief?.includes(Q)));
  const busy = stuck();
  busy.running.add('0001');
  busy.check();
  assert.equal(busy.starts.length, 0);
  busy.running.clear();
  busy.check();
  assert.equal(busy.starts.length, 1);
});

test('0828 AC2: it goes before an owner\'s question', () => {
  const d = asking(), t = d.board().tickets.find(x => x.status !== 'done');
  fs.writeFileSync(path.join(d.runs, 'run.foreman-did.jsonl'), `${JSON.stringify({ run: 'x', id: t.id, action: 'ask', text: Q, why: 'w', at: new Date().toISOString(), status: t.status, recommended: REC, options: [OTHER] })}\n`);
  d.check();
  assert.ok(d.starts[0].brief.includes(Q));
  d.end().check();
  assert.equal(d.starts.length, 2);
  assert.ok(d.starts[1].brief.includes(QUESTION));
});

test('0828 AC2: a saved question with no time it can read waits for you, and holds up nothing behind it', () => {
  const d = asking(), t = d.board().tickets.find(x => x.status !== 'done');
  fs.writeFileSync(path.join(d.runs, 'run.foreman-did.jsonl'), `${JSON.stringify({ run: 'x', id: t.id, action: 'ask', text: Q, why: 'w', at: 'soon', status: t.status, recommended: REC, options: [OTHER] })}\n`);
  d.check();
  assert.equal(d.starts.length, 1);
  assert.ok(d.starts[0].brief.includes(QUESTION));
});
