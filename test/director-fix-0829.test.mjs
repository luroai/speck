import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0829: the project's director sets a complete fix ticket speck's watch agent wrote ready, or leaves it a draft.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, gitEnv } from './support/panel.mjs';
import { board, openList, rows } from './support/decided.mjs';
import { PAGE } from './support/director.mjs';
import { QUESTION, RESULT } from './support/director-owner.mjs';
import { CRITERIA, GIVEN, OUTCOME, PROBLEM, REASON, TITLE, deciding, fixing } from './support/director-fix.mjs';
import { lintTicket } from '../scripts/lint.mjs';
import { loadConfig } from '../scripts/core.mjs';
import { foremanBrief, readActions } from '../scripts/foreman-agent.mjs';
import { takeFixFacts } from '../scripts/watch-fix.mjs';
import { syncAgentsSection } from '../scripts/install.mjs';
import { directorRow } from '../scripts/director.mjs';
import { projectWeek } from '../scripts/weekly-total.mjs';

Object.assign(process.env, gitEnv); // the commands commit in this process
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const files = d => fs.readdirSync(path.join(d.r.dir, 'speck', 'tickets')).sort();
const LINE = /^- Set ready by the project's director, .*\(\d{4}-\d\d-\d\d \d\d:\d\d UTC\)\. Why: It slows every build/m;

// ---------- AC1 ----------

test('0829 AC1: speck watch fix writes the outcome and criteria in a draft that passes the ready check, committed', () => {
  for (const long of [false, true]) {
    const d = fixing({ draft: false }), said = d.watch(['fix', '0001', TITLE, ...GIVEN, `--why=${PROBLEM}`], { long }), t = d.ticketOf(said.match(/fix ticket (\d+)/)[1]);
    assert.equal(t.fm.status, 'draft'); assert.equal(t.fm.type, 'fix');
    assert.ok(t.raw.includes(`## Problem\n${PROBLEM}\n`)); assert.ok(t.raw.includes(`## Outcome\n${OUTCOME}\n`));
    assert.ok(t.raw.includes(`## Acceptance criteria\n1. ${CRITERIA[0]}\n2. ${CRITERIA[1]}\n`));
    assert.deepEqual(lintTicket(t, loadConfig(d.r.dir)).errors, []);
    assert.equal(d.r.g('status', '--porcelain', '--', t.file), '');
    assert.match(said, /director/);
  }
});

test('0829 AC1: one that would fail the ready check, or a slip in the flags, is refused saying why, and no ticket is made', () => {
  const d = fixing({ draft: false }), before = [files(d), d.head()];
  for (const [given, why] of [[[`--outcome=${OUTCOME}`, ...Array(6).fill('--criterion=It ends.')], /ready check[^]*6 acceptance criteria/], [['--outcome=## Notes', '--criterion=It ends.'], /ready check[^]*"outcome" section is empty/],
    [['--outcome=x'], /--criterion/], [['--criterion=x'], /--outcome/], [['--outcome=x', '--outcome=y', '--criterion=z'], /--outcome once/], [['--outcome=x', '--criterion='], /--criterion needs/], [['--outcome', '--criterion=z'], /--outcome needs/]]) {
    assert.throws(() => d.drafts(given), e => { assert.equal(e.name, 'SpeckError'); assert.match(e.message, why); return true; }, String(given));
    assert.deepEqual([files(d), d.head(), d.r.g('status', '--porcelain', '--', 'speck/tickets'), readActions(d.runs).length], [...before, '', 0], String(given));
  }
  for (const action of ['resume', 'reship', 'ask']) assert.throws(() => d.watch([action, '0001', 'Do it', ...GIVEN, '--why=x']), /only with speck watch fix/, action);
  assert.equal(readActions(d.runs).length, 0);
});

test('0829 AC1: the flags take = or a space, and a criterion keeps no number of its own', () => {
  assert.deepEqual(takeFixFacts(['fix', '0001', 'T', '--outcome', 'O', '--criterion', '1. A', '--criterion=2) B', '--why=x']), { left: ['fix', '0001', 'T', '--why=x'], facts: { outcome: 'O', criteria: ['A', 'B'] } });
  assert.equal(takeFixFacts(['fix', '0001', 'T']).facts, null);
});

test('0829 AC1: without them it makes the draft it makes today, which stays yours', () => {
  const d = fixing({ given: [] }), t = d.ticketOf(d.id);
  assert.equal(t.fm.status, 'draft');
  assert.ok(t.raw.includes(`## Problem\n${PROBLEM}\n`)); assert.match(t.raw, /## Outcome\n<!--/);
  d.check();
  assert.equal(d.starts.length, 0);
  assert.doesNotMatch(d.status(), /director will/i);
});

test('0829 AC1: the briefs, the usage line and the speck-watch skill give the flags', () => {
  const d = fixing({ draft: false }), o = { id: '0001', what: 'x', log: 'l', tail: '' };
  let usage = '';
  try { d.watch(['nonsense']); } catch (e) { usage = e.message; }
  for (const [where, text] of Object.entries({ brief: foremanBrief(o), long: foremanBrief({ ...o, long: true }), usage, skill: read('skills/speck-watch/SKILL.md') })) for (const flag of ['--outcome', '--criterion']) assert.ok(text.includes(flag), `${where}: ${flag}`);
});

// ---------- AC2 ----------

test('0829 AC2: the draft gets one run, whose brief gives it, the ticket looked into, the page and its priority', () => {
  const d = deciding(), { brief } = d.starts[0];
  for (const s of [TITLE, PROBLEM, OUTCOME, ...CRITERIA, 'Export bookings', 'Ship the import tool first.', `director ready ${d.id}`, `director hand-over ${d.id}`, 'priority 0', 'skills/speck-director/SKILL.md']) assert.ok(brief.includes(s), s);
  assert.match(d.said.at(-1), new RegExp(`^${d.id}: The director is deciding whether to set it ready`));
  assert.match(d.status(), /The director will decide whether to set it ready/);
  d.end().check().check();
  assert.equal(d.starts.length, 1);
});

test('0829 AC2: ready sets it ready on the base branch, noted with the reason and committed alone', () => {
  const d = deciding(), head = d.head();
  fs.writeFileSync(path.join(d.r.dir, 'other.txt'), 'x'); d.r.g('add', 'other.txt');
  assert.match(d.ready(), new RegExp(`Set ticket ${d.id} ready`));
  const t = d.ticketOf(d.id), rel = path.relative(d.r.dir, t.file);
  assert.equal(t.fm.status, 'ready'); assert.match(t.raw, /📋 ready/);
  assert.match(d.r.g('show', `main:${rel}`), LINE);
  assert.equal(d.r.g('rev-parse', 'HEAD~1'), head);
  assert.equal(d.r.g('show', '--name-only', '--format=', 'HEAD'), rel);
  assert.throws(() => d.over(), /already dealt with/);
  d.end().check();
  assert.ok(d.said.some(m => m.startsWith(`${d.id}: The director set it ready: ${REASON}`)), d.said.join('\n'));
});

test('0829 AC2: both work as commands in the run, and are refused outside it', () => {
  for (const [action, status] of [['ready', 'ready'], ['hand-over', 'draft']]) {
    const d = deciding(), run = token => d.r.runWith({ SPECK_DIRECTOR_RUN: token }, 'director', action, d.id, '--why', REASON);
    const no = run(undefined);
    assert.equal(no.status, 1); assert.match(no.stderr, /nothing changed/);
    const yes = run(d.starts[0].token);
    assert.equal(yes.status, 0, yes.stderr);
    assert.equal(d.ticketOf(d.id).fm.status, status);
  }
});

test('0829 AC2: hand-over leaves it a draft, and speck status shows the reason with it, before and after the run ends', () => {
  const d = deciding(), before = [d.ticketOf(d.id).raw, d.head()], said = new RegExp(`${d.id} fix .*\\n +→ The director left setting it ready to you: Only you know if that test matters`);
  d.over();
  assert.match(d.status(), said);
  d.end().check();
  assert.match(d.status(), said);
  assert.deepEqual([d.ticketOf(d.id).raw, d.head()], before);
  d.edit(d.id, s => s.replace('ten minutes', 'nine minutes'));
  assert.match(d.status(), said, 'still, while you shape it');
  d.r.run('set', d.id, 'status', 'ready');
  assert.doesNotMatch(d.status(), /Only you know/);
  assert.equal(d.starts.length, 1);
});

test('0829 AC2: it goes after an owner\'s question', () => {
  const d = fixing();
  d.ask();
  d.check();
  assert.ok(d.starts[0].brief.includes(QUESTION));
  d.end().check();
  assert.ok(d.starts[1].brief.includes(TITLE));
});

test('0829 AC2: a blocked build\'s question goes first', () => {
  const d = fixing(), { tickets } = d.board();
  d.check([...tickets, { ...tickets[0], id: '0050', status: 'blocked', director_will: true, blocked_question_key: 'k' }]);
  assert.ok(!d.starts.some(s => s.brief?.includes(TITLE)));
});

test('0829 AC2: what its run cost goes on the fix ticket and counts towards the weekly total', () => {
  const d = deciding();
  d.ready();
  d.end(RESULT(1.5)).check();
  assert.equal(d.board().tickets.find(t => t.id === d.id).watch_cost_usd, 1.5);
  assert.equal(projectWeek(d.r.dir, loadConfig(d.r.dir)).cost_usd, 1.5);
});

// ---------- AC4 ----------

test('0829 AC4: it\'s in decided once, as the director\'s with its reason, and the panel lists it', async () => {
  const d = deciding();
  assert.equal(d.board().decided, undefined);
  d.ready();
  const { decided } = d.board();
  assert.equal(decided.length, 1);
  assert.deepEqual([decided[0].id, decided[0].by, decided[0].why, decided[0].title], [d.id, 'director', REASON, TITLE]);
  const p = board([], decided);
  await openList(p);
  assert.equal(rows(p).length, 1);
  for (const s of ['Decided by the director', REASON, decided[0].option]) assert.ok(rows(p)[0].textContent.includes(s), s);
});

test('0829 AC4: a run that ends without either, can\'t start or passes the time limit leaves the draft with you', () => {
  const none = deciding();
  none.end().check();
  assert.match(none.status(), /The director didn't decide whether to set it ready, so it waits for you: its run ended/);
  const cannot = fixing({ o: { cantStart: () => 'no key here' } });
  cannot.check();
  assert.match(cannot.status(), /waits for you: it couldn't start: no key here/);
  const late = deciding();
  late.at += 31 * 60000;
  late.check();
  assert.equal(late.stopped.length, 1);
  assert.match(late.status(), /time limit of 30 minutes/);
  for (const d of [none, cannot, late]) { assert.equal(d.ticketOf(d.id).fm.status, 'draft'); assert.equal(d.board().decided, undefined); }
});

test('0829 AC4: with the director off or its page wrong, no run starts and the draft waits as today', () => {
  for (const o of [{ director: 'off' }, { page: PAGE.replace('200', '0') }]) {
    const d = fixing(o);
    d.check();
    assert.equal(d.starts.length, 0);
    assert.doesNotMatch(d.status(), /→ The director/);
  }
});

test('0829 AC4: one you put back to a draft is yours, and isn\'t given to it again', () => {
  const d = deciding(), { raw } = d.ticketOf(d.id);
  d.ready();
  d.end().check();
  d.edit(d.id, () => raw); // even word for word as the watch agent wrote it
  d.check();
  assert.equal(d.starts.length, 1);
  assert.doesNotMatch(d.status(), /→ The director/);
});

// ---------- AC5 ----------

test('0829 AC5: every place that gives the rule on who sets a ticket ready names this exception', () => {
  const rule = { ...Object.fromEntries(['AGENTS.md', 'docs/brief.md', 'skills/speck-ticket/SKILL.md', 'skills/speck-setup/SKILL.md', 'skills/speck-director/SKILL.md'].map(f => [f, read(f)])), 'what speck init writes': syncAgentsSection('').text };
  for (const [file, text] of Object.entries(rule)) assert.ok(text.includes('`speck director ready`') || text.includes('`speck director ready <id>'), file);
  assert.match(read('docs/brief.md'), /^\| `speck director ready <id> --why="<why>"` \|/m);
  assert.ok(read('docs/brief.md').includes('--criterion'));
  assert.match(directorRow({}).explain, /fix ticket/);
  assert.match(read('templates/config.yml').match(/^director:.*$/m)[0], /fix ticket/);
  assert.match(read('skills/speck-director/SKILL.md').match(/^description: .*$/m)[0], /fix ticket/);
});
