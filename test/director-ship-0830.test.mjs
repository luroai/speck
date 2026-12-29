import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0830: the second agent and the project's director are asked about a ticket whose criteria changed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runIn } from './support/ship.mjs';
import { env, gitEnv } from './support/panel.mjs';
import { speck } from './support/cli.mjs';
import { NEW, OLD, SECOND_WHY, changed, full, waits, useQueue } from './support/director-ship.mjs';
import { statusData } from '../scripts/speck.mjs';
import { shipQueue } from '../scripts/ship-queue.mjs';
import { makeOf, secondAgent } from '../scripts/agent-make.mjs';

Object.assign(process.env, gitEnv); // the commands commit in this process
useQueue(shipQueue);

// ---------- AC1 ----------

test('0830 AC1: it gets one run of a second agent of another make, which argues against shipping it', () => {
  const d = changed({ settings: { reviewer_model: 'gpt-x', reviewer_effort: 'high' } });
  d.check().check();
  assert.equal(d.starts.length, 1, d.said.join('\n'));
  const { argv, brief } = d.starts[0];
  assert.equal(argv[0], 'codex');
  assert.equal(argv[argv.indexOf('-m') + 1], 'gpt-x');
  assert.ok(argv.includes('model_reasoning_effort="high"'));
  for (const s of [OLD, NEW, 'argue against shipping', 'ask less of', 'no longer check', '## Problem', '"verdict": "approve"', 'Never email a customer.', 'speck.mjs director let-ship 0001 --why=', 'speck.mjs director hand-over 0001 --why=', '.agents/skills/speck-director/SKILL.md'])
    assert.ok(brief.includes(s), s);
  assert.equal(d.t().director_ship.will, true);
  assert.match(speck(d.r.dir, env, 'status').stdout, /the director and a second agent will decide whether it ships/);
});

for (const [name, settings, agent] of [
  ['the reviewer when it is another make', { reviewer: 'codex' }, 'codex'], ['Codex when the reviewer is Claude too', { reviewer: 'claude' }, 'codex'],
  ['Claude when the director is on Codex', { watch_agent: 'codex', reviewer: 'codex' }, 'claude'], ['Codex when the reviewer is Claude through Cursor', { reviewer: 'cursor', reviewer_model: 'claude-opus' }, 'codex']])
  test(`0830 AC1: the second agent is ${name}`, () => {
    const d = changed({ settings, ready: ['claude', 'codex', 'cursor'] }).check();
    assert.equal(d.starts[0].argv[0], agent);
    assert.ok(!d.starts[0].argv.includes('claude-opus'), 'the reviewer\'s model is only for the reviewer\'s agent');
  });

test('0830 AC1: the same company\'s models through another tool are not another make', () => {
  const providers = [{ name: 'deepseek', label: 'DeepSeek', address: 'https://api.deepseek.com/anthropic', defaultModel: 'deepseek-v4' }, { name: 'hub', label: 'Hub', address: 'https://hub.example.com', defaultModel: 'vendor/claude-sonnet' }];
  assert.deepEqual([['claude'], ['codex'], ['cursor', 'claude-opus'], ['cursor', 'gpt-5'], ['cursor', 'auto'], ['cursor'], ['deepseek'], ['hub'], ['nobody']].map(([a, m]) => makeOf(a, m, providers)),
    ['anthropic', 'openai', 'anthropic', 'openai', null, null, 'deepseek', 'anthropic', null]);
  assert.match(secondAgent({ watch_agent: 'cursor', reviewer: 'codex' }, { providers, ready: ['claude', 'codex'] }).why, /can't tell which make/);
  assert.equal(secondAgent({ watch_agent: 'claude', reviewer: 'hub' }, { providers, ready: ['hub', 'claude'] }).agent, undefined);
  assert.equal(secondAgent({ watch_agent: 'claude', reviewer: 'deepseek' }, { providers, ready: ['deepseek', 'codex'] }).agent, 'deepseek');
});

test('0830 AC1: a model whose maker can\'t be told, whatever its provider is called, is never taken for another make', () => {
  const gateway = (name, defaultModel = 'production') => ({ name, label: name, address: 'https://gateway.example.com/anthropic', defaultModel }), providers = [gateway('primary-gateway'), gateway('review-gateway'), gateway('mixed', 'deepseek-r1-distill-llama')];
  assert.deepEqual(providers.map(p => makeOf(p.name, '', providers)), [null, null, null]);
  const ready = ['primary-gateway', 'review-gateway', 'mixed', 'claude', 'codex'];
  assert.match(secondAgent({ watch_agent: 'primary-gateway', reviewer: 'review-gateway' }, { providers, ready }).why, /can't tell which make/);
  assert.equal(secondAgent({ watch_agent: 'claude', reviewer: 'review-gateway' }, { providers, ready }).agent, 'codex');
  assert.match(secondAgent({ watch_agent: 'claude', reviewer: 'review-gateway' }, { providers, ready: ['review-gateway', 'claude'] }).why, /no agent of another make/);
});

test('0830 AC1: none starts for a ticket something else holds, that a decision covers or whose build is running, nor before a question', () => {
  const off = changed({ settings: { auto_ship: 'false' } }).check();
  assert.equal(off.starts.length, 0);
  const high = changed({ reword: s => s.replace(OLD, NEW).replace(/^risk: low/m, 'risk: high') }).check();
  assert.equal(high.starts.length, 0);
  const decided = changed({ settings: { watch: 'decide' }, reword: s => s.replace('- A note.', '- Went with the recommendation: Excel (chosen by speck, as watch is decide, 2026-12-28 10:00 UTC).') });
  decided.edit(s => s.replace(OLD, NEW));
  assert.equal(decided.check().starts.length, 0);
  assert.deepEqual([decided.t().auto_ship, decided.t().director_ship], [true, null]);
  assert.equal(changed({ reword: null }).check().starts.length, 0);
  const d = changed(), t = d.t();
  d.running.add('0001'); d.check(); d.running.clear();
  d.check([{ ...t, build_running: true }]);
  d.check([t, { id: '0009', director_will: true, blocked_question_key: 'k', build_running: true }]);
  assert.equal(d.starts.length, 0, 'a question waits for its build to end, and comes first');
  d.held.add('codex');
  d.check();
  assert.equal(d.starts.length, 0, 'it waits out a usage limit');
  d.held.clear();
  assert.equal(d.check().starts.length, 1);
});

// ---------- AC2 ----------

test('0830 AC2: when both let it ship, the ship queue ships it, and not before', () => {
  const d = changed().check();
  waits(d);
  d.letShip();
  waits(d);
  d.end();
  assert.equal(d.starts.length, 2);
  const { argv, brief } = d.starts[1];
  assert.equal(argv[0], 'claude');
  for (const s of [OLD, NEW, SECOND_WHY, 'You are the project\'s director', '"verdict": "approve"', 'Never email a customer.', 'director let-ship 0001', 'director hand-over 0001']) assert.ok(brief.includes(s), s);
  waits(d);
  d.letShip();
  d.end();
  assert.deepEqual([d.t().auto_ship, d.t().auto_ship_why, d.t().criteria_let], [true, '', true]);
  assert.deepEqual(d.queued(), ['0001']);
  assert.equal(d.check().starts.length, 2, 'and nobody is asked again');
  const out = runIn(d.r.dir, 'ship', '1', '--auto');
  assert.equal(out.status, 0, out.stdout + out.stderr);
  const [entry] = statusData(d.r.dir).decided;
  assert.deepEqual([entry.id, entry.let_ship], ['0001', true], 'still listed once shipped');
});

for (const who of ['second', 'director']) {
  const reach = () => { const d = changed().check(); if (who === 'director') { d.letShip(); d.end(); } return d; };
  test(`0830 AC2: when the ${who} hands it over, it waits for you with the reason, and nobody else is asked`, async () => {
    const d = reach(), n = d.starts.length;
    d.handOver();
    d.end().check();
    assert.equal(d.starts.length, n);
    waits(d);
    assert.match(speck(d.r.dir, env, 'status').stdout, new RegExp(`The ${who}[^\\n]*left shipping it to you: The new one no longer checks the CSV`));
    assert.match(await full(d.t()), /left that to you: The new one no longer checks the CSV/);
  });
  test(`0830 AC2: when the ${who}'s run ends without a command or can't start, it waits for you, saying why`, async () => {
    const d = reach(), n = d.starts.length;
    d.end().check();
    assert.equal(d.starts.length, n);
    waits(d);
    assert.match(speck(d.r.dir, env, 'status').stdout, /didn't say whether it ships, so it waits for you: its run ended without an answer/);
    assert.match(await full(d.t()), /its run ended without an answer/);
  });
}

test('0830 AC2: what each run costs counts towards the ticket, and what the second left running is ended before the director\'s', () => {
  const d = changed({ settings: { watch_agent: 'codex' } }).check(), token = d.starts[0].token;
  assert.equal(d.starts[0].argv[0], 'claude');
  d.letShip();
  d.end(`${JSON.stringify({ type: 'result', subtype: 'success', session_id: 's', total_cost_usd: 0.5, usage: { input_tokens: 10, output_tokens: 5 } })}\n`);
  assert.equal(d.t().watch_cost_usd, 0.5);
  assert.deepEqual(d.stopped, [token]);
});

test('0830 AC2: with no other make set up, or a run that can\'t start or runs too long, it waits for you with the reason', () => {
  const none = changed({ ready: ['claude'] }).check();
  assert.equal(none.starts.length, 0);
  assert.match(none.t().director_ship.left.why, /no agent of another make/);
  waits(none);
  const bad = changed({ o: { start: () => ({ error: 'no such file' }) } }).check();
  assert.match(bad.t().director_ship.left.why, /couldn't start: no such file/);
  const long = changed().check();
  long.at += 31 * 60000;
  long.check();
  assert.equal(long.stopped.length, 1);
  assert.match(long.t().director_ship.left.why, /time limit of 30 minutes/);
});
