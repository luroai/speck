import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0795: an initiative's budget, which holds its new work while it's used up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { good, fm } from './support/panel.mjs';
import { initiative, repoWith } from './support/initiatives.mjs';
import { owned, roundOf } from './support/owner.mjs';
import { readInitiatives } from '../scripts/initiatives.mjs';
import { statusData } from '../scripts/speck.mjs';
import { loadConfig, listTickets } from '../scripts/core.mjs';
import { addRound } from '../scripts/owner.mjs';
import { saveUsage } from '../scripts/agent-usage.mjs';
import { ownerBrief, ownerQueue } from '../scripts/owner-round.mjs';
import { budgetWait } from '../scripts/budget.mjs';
import { spawnSync } from 'node:child_process';
import { runRepo, startRun, stopRun, until } from './support/run.mjs';
import { readForeman } from '../scripts/foreman.mjs';

const USER = { SPECK_OWNER_ROUND: undefined, SPECK_FOREMAN_RUN: undefined, SPECK_BUILD_SESSION: undefined };
const ok = (x, label) => assert.equal(x.status, 0, `${label ?? ''} ${x.stderr}`);
const refused = (x, re, label) => { assert.equal(x.status, 1, `${label ?? ''} ${x.stdout}`); assert.match(x.stderr, re, label); assert.doesNotMatch(x.stderr, /\n\s+at /, label); };
const ago = days => new Date(Date.now() - days * 864e5).toISOString();
const ahead = days => new Date(Date.now() + days * 864e5).toISOString();
const budget = (o = {}) => `\n${Object.entries(o).map(([k, v]) => `  ${k}: ${v}`).join('\n')}`;

// A repo with initiative alpha, from `text`, committed: its owner on Claude when `text` gives one.
function repo(text) {
  const r = repoWith({ 'alpha.md': text });
  r.g('add', '-A'); r.g('commit', '-qm', 'alpha');
  const as = (more, ...a) => r.runWith({ ...USER, ...more }, ...a);
  return { ...r, as, user: (...a) => as({}, ...a), alpha: () => readInitiatives(r.dir).find(i => i.id === 'alpha'), view: () => statusData(r.dir).initiatives.find(i => i.id === 'alpha') };
}
// A round of alpha that cost `cost`, `days` ago.
const spentRound = (r, cost, days) => addRound(r.dir, 'alpha', { started: ago(days), finished: ago(days), agent: 'claude', model: null, cost_usd: cost, tokens: 10, tickets: [], result: 'ok', why: null });
// A build of ticket `id` that cost `cost`, ending `days` ago, as speck run records it.
function spentBuild(r, id, cost, days) {
  const runs = path.join(r.dir, 'speck', '.cache', 'runs');
  fs.mkdirSync(runs, { recursive: true });
  fs.writeFileSync(path.join(runs, `${id}.json`), JSON.stringify({ builder: { tokens: 100, cost_usd: cost }, exited: ago(days) }));
}
// Claude's usage, its weekly window `weekly`% used, read `days` ago.
const usage = (r, weekly, days = 0, agent = 'claude') => assert.ok(saveUsage(r.dir, agent, { read_at: ago(days), windows: { five_hour: { used_percent: 12, resets_at: ahead(0.1), refused: false }, seven_day: { used_percent: weekly, resets_at: ahead(2), refused: false } } }));
// A ticket of alpha, written straight to the tickets folder.
const ticket = (r, id, status, more = {}) => r.write(`${id}-x.md`, fm({ id: `"${id}"`, title: `Ticket ${id}`, status, initiative: 'alpha', ...more }), good, status === 'done' ? 'speck/tickets/done' : 'speck/tickets');

test('0795 AC1: budget.weekly_cost and budget.hold_above are changed with speck initiative set and listed in settings', () => {
  const r = repo(initiative());
  const of = k => r.view().settings.find(s => s.key === k);
  for (const k of ['budget.weekly_cost', 'budget.hold_above']) { assert.ok(of(k), k); assert.equal(of(k).blank, true, k); assert.equal(of(k).value, '', k); }
  assert.deepEqual(r.alpha().budget, { weekly_cost: null, hold_above: null }, 'blank: no cap and no hold');
  ok(r.user('initiative', 'set', 'alpha', 'budget.weekly_cost', '12.50'));
  ok(r.user('initiative', 'set', 'alpha', 'budget.hold_above', '80'));
  assert.deepEqual(r.alpha().budget, { weekly_cost: 12.5, hold_above: 80 });
  assert.deepEqual(r.alpha().errors, []);
  assert.equal(of('budget.weekly_cost').value, 12.5);
  assert.equal(r.g('status', '--porcelain', '--', 'speck/initiatives'), '', 'committed');
  const before = fs.readFileSync(path.join(r.idir, 'alpha.md'), 'utf8');
  for (const [key, value, re] of [['budget.weekly_cost', '-1', /US dollars/], ['budget.weekly_cost', 'lots', /US dollars/], ['budget.hold_above', '101', /0 to 100/], ['budget.hold_above', 'high', /0 to 100/]])
    refused(r.user('initiative', 'set', 'alpha', key, value), re, `${key} ${value}`);
  assert.equal(fs.readFileSync(path.join(r.idir, 'alpha.md'), 'utf8'), before);
  ok(r.user('initiative', 'set', 'alpha', 'budget.weekly_cost', ''));
  assert.equal(r.alpha().budget.weekly_cost, null, 'blank again: no cap');
});

test('0795 AC2: speck owner budget and the brief give each agent\'s usage windows, the cost in seven days against its cap and the average cost of a shipped ticket', () => {
  const r = repo(owned({}, undefined).replace('---\n\n', `budget:${budget({ weekly_cost: 20, hold_above: 90 })}\n---\n\n`));
  assert.deepEqual(r.alpha().budget, { weekly_cost: 20, hold_above: 90 });
  usage(r, 40);
  ticket(r, '0101', 'done', { finished: ago(2) }); spentBuild(r, '0101', 3, 2);
  ticket(r, '0102', 'done', { finished: ago(20) }); spentBuild(r, '0102', 5, 20); // shipped long ago: in the average, not the seven days
  spentRound(r, 1.5, 1); spentRound(r, 9, 10);
  const out = r.user('owner', 'budget', 'alpha');
  ok(out);
  assert.match(out.stdout, /\$4\.50 of its cap, \$20\.00/, 'the seven days: one build and one round');
  assert.match(out.stdout, /Average cost of a shipped ticket: \$4\.00, over 2 shipped/);
  assert.match(out.stdout, /claude \(the owner's agent and the builder\): read under an hour ago/);
  assert.match(out.stdout, /weekly: 40% used, resets \d{4}-\d\d-\d\d \d\d:\d\d UTC/);
  assert.match(out.stdout, /five-hour: 12% used, resets/);
  assert.match(out.stdout, /Not held/);
  const brief = ownerBrief(r.dir, r.alpha(), null);
  for (const re of [/\$4\.50 of its cap/, /weekly: 40% used/, /Average cost of a shipped ticket/, /owner budget/]) assert.match(brief, re);
  // In a round, the round's initiative is the one given.
  const { env, end } = roundOf(r);
  try { assert.match(r.as(env, 'owner', 'budget').stdout, /Budget of initiative "alpha"/); } finally { end(); }
  refused(r.user('owner', 'budget'), /Usage: speck owner budget/);
  refused(r.user('owner', 'budget', 'beta'), /No initiative "beta"/);
});

test('0795 AC3: over its cap, speck owner ready refuses, saying why and when it clears, and its tickets and rounds wait', () => {
  const r = repo(owned({ ready: 'on', every: '1d' }).replace('---\n\n', `budget:${budget({ weekly_cost: 5 })}\n---\n\n`));
  spentRound(r, 6, 2);
  ticket(r, '0201', 'ready'); // set ready by the user, not the owner: held all the same
  r.g('add', '-A'); r.g('commit', '-qm', 'tickets');
  const v = r.view();
  assert.equal(v.budget.held, true);
  assert.match(v.budget.why, /\$6\.00 in the last seven days.*budget\.weekly_cost is \$5\.00/);
  assert.ok(Math.abs(Date.parse(v.budget.clears_at) - (Date.now() + 5 * 864e5)) < 60000, 'clears once the round leaves the seven days');
  const entries = statusData(r.dir).tickets, held = entries.find(t => t.id === '0201'), free = entries.find(t => t.id === '0001');
  assert.equal(held.status, 'ready', 'it stays ready');
  assert.match(held.budget_wait, /initiative "alpha"'s budget holds its new work.*clears at/);
  assert.deepEqual(budgetWait(held), { kind: 'budget', why: held.budget_wait }, 'what speck run records for it');
  assert.equal(free.budget_wait, null, 'a ticket of no initiative is never held');
  assert.equal(budgetWait(free), null);
  assert.equal(v.owner.due_now, false);
  assert.match(v.owner.waiting, /its budget holds it/);
  // speck run starts no round of it.
  const launched = [], queue = cap => {
    fs.writeFileSync(path.join(r.idir, 'alpha.md'), fs.readFileSync(path.join(r.idir, 'alpha.md'), 'utf8').replace(/weekly_cost: .*/, `weekly_cost: ${cap}`));
    ownerQueue({ repo: r.dir, readConfig: () => loadConfig(r.dir), say: () => {}, launch: (_repo, id) => launched.push(id) }).check(entries);
  };
  queue(5);
  assert.deepEqual(launched, [], 'held: no round');
  queue(50);
  assert.deepEqual(launched, ['alpha'], 'not held: its round starts');
  // speck owner ready refuses.
  fs.writeFileSync(path.join(r.idir, 'alpha.md'), fs.readFileSync(path.join(r.idir, 'alpha.md'), 'utf8').replace(/weekly_cost: .*/, 'weekly_cost: 5'));
  r.g('add', '-A'); r.g('commit', '-qm', 'cap');
  const { env, end } = roundOf(r);
  try {
    const made = r.as(env, 'new', 'Next step', '--initiative=alpha');
    ok(made);
    const file = path.join(r.dir, made.stdout.trim()), raw = fs.readFileSync(file, 'utf8');
    fs.writeFileSync(file, `${raw.slice(0, raw.indexOf('\n---', 4) + 4)}\n${good}\n## Notes\n- Made by the owner.\n`);
    const id = path.basename(file).slice(0, 4), before = fs.readFileSync(file, 'utf8');
    refused(r.as(env, 'owner', 'ready', id), /budget holds its new work: its work has cost \$6\.00.*stays a draft and it clears at \d{4}-\d\d-\d\d \d\d:\d\d UTC/);
    assert.equal(fs.readFileSync(file, 'utf8'), before, 'nothing changed');
  } finally { end(); }
});

test('0795 AC3: while its owner\'s agent or the builder is above budget.hold_above, it\'s held until the weekly window resets', () => {
  const r = repo(owned({ agent: 'codex' }).replace('---\n\n', `budget:${budget({ hold_above: 80 })}\n---\n\n`));
  usage(r, 50, 0, 'codex');
  usage(r, 85, 0, 'claude'); // the builder
  ticket(r, '0301', 'ready');
  const v = r.view();
  assert.equal(v.budget.held, true);
  assert.match(v.budget.why, /claude's weekly usage is 85% used, above budget\.hold_above of 80%/);
  assert.equal(v.budget.clears_at.slice(0, 13), ahead(2).slice(0, 13), 'when the window resets');
  assert.match(statusData(r.dir).tickets.find(t => t.id === '0301').budget_wait, /above budget\.hold_above/);
  usage(r, 60, 0, 'claude');
  assert.equal(r.view().budget.held, false, 'below it again');
});

test('0795 AC4: with no reading, or one over a day old, budget.hold_above holds nothing, the cap still applies and speck status says the usage is unknown', () => {
  const r = repo(owned().replace('---\n\n', `budget:${budget({ hold_above: 10, weekly_cost: 5 })}\n---\n\n`));
  let b = r.view().budget;
  assert.equal(b.held, false, 'no reading: nothing held');
  assert.deepEqual(b.usage_unknown, ['claude']);
  assert.match(r.user('status').stdout, /usage unknown for claude/);
  usage(r, 99, 2);
  b = r.view().budget;
  assert.equal(b.held, false, 'a reading two days old holds nothing');
  assert.match(b.usage[0].why, /over a day old/);
  assert.match(r.user('status').stdout, /usage unknown for claude/);
  spentRound(r, 7, 1);
  b = r.view().budget;
  assert.equal(b.held, true, 'the cap still applies');
  assert.match(b.why, /budget\.weekly_cost/);
  assert.doesNotMatch(b.why, /hold_above/);
});

test('0795 AC5: speck status --json gives each initiative its budget, and speck status and speck initiative show say it in a line', () => {
  const r = repo(initiative({ budget: budget({ weekly_cost: 10 }) }));
  spentRound(r, 2.25, 3);
  const b = r.view().budget;
  for (const k of ['cost_usd', 'cap_usd', 'held', 'why', 'clears_at']) assert.ok(Object.hasOwn(b, k), k);
  assert.deepEqual([b.cost_usd, b.cap_usd, b.held, b.why, b.clears_at], [2.25, 10, false, null, null]);
  const line = /Budget: \$2\.25 in the last seven days of \$10\.00 · not held/;
  assert.match(r.user('status').stdout, line);
  assert.match(r.user('initiative', 'show', 'alpha').stdout, line);
  const none = repo(initiative());
  assert.deepEqual([none.view().budget.cap_usd, none.view().budget.held], [null, false], 'one with no budget still has one, uncapped');
});

test('0795 AC5: the budget is documented with an example', () => {
  const brief = fs.readFileSync(path.resolve(import.meta.dirname, '..', 'docs', 'brief.md'), 'utf8');
  for (const name of ['`budget.weekly_cost`', '`budget.hold_above`', '`speck owner budget`', 'weekly_cost: 20', 'hold_above: 80']) assert.ok(brief.includes(name), name);
  const skill = fs.readFileSync(path.resolve(import.meta.dirname, '..', 'skills', 'speck-owner', 'SKILL.md'), 'utf8');
  assert.ok(skill.includes('speck owner budget'));
});

test('0795 AC1 self-check: a budget put in by hand that can\'t be read holds nothing, and speck check names it', () => {
  const r = repo(initiative({ budget: budget({ weekly_cost: '"lots"', hold_above: '"80%"' }) }));
  assert.deepEqual(r.alpha().budget, { weekly_cost: null, hold_above: null });
  assert.equal(r.alpha().errors.length, 2, r.alpha().errors.join(' '));
  const out = r.user('check', 'alpha');
  assert.equal(out.status, 1);
  assert.match(out.stdout, /budget\.weekly_cost must be an amount in US dollars/);
  assert.match(out.stdout, /budget\.hold_above must be a percentage/);
});

// A review round of `cost` saved `days` ago, as speck saves one in its ticket.
const reviewRound = (cost, days) => `\n## Review rounds\n<!-- Written by speck after each review round. Don't edit it by hand. -->\n\n<details><summary>Round 1 · codex · changes_requested</summary>\n\n\`\`\`json\n${JSON.stringify({ meta: { round: 1, reviewer: 'codex', saved_at: ago(days), cost_usd: cost, tokens: { input: 10, cached: 0, write: 0, output: 5 } }, verdict: { verdict: 'changes_requested', summary: 'x', findings: [] } })}\n\`\`\`\n\n</details>\n`;

test('0795 AC3 F1: a review round saved only in its ticket\'s worktree counts, for speck owner ready, speck owner budget and speck run\'s rounds', () => {
  const r = repo(owned({ ready: 'on', every: '1d' }).replace('---\n\n', `budget:${budget({ weekly_cost: 5 })}\n---\n\n`));
  ticket(r, '0401', 'ready');
  r.g('add', '-A'); r.g('commit', '-qm', 'ticket');
  const wt = path.join(path.dirname(r.dir), `${path.basename(r.dir)}-wt-0401`);
  assert.equal(spawnSync('git', ['worktree', 'add', '-q', '-b', 'speck/0401-x', wt], { cwd: r.dir, encoding: 'utf8' }).status, 0);
  const there = path.join(wt, 'speck', 'tickets', '0401-x.md');
  fs.writeFileSync(there, fs.readFileSync(there, 'utf8').replace('status: ready', 'status: reviewing') + reviewRound(6, 1));
  assert.equal(listTickets(r.dir).find(t => t.fm.id === '0401').raw.includes('Review rounds'), false, 'the base checkout hasn\'t got the round');
  const v = r.view();
  assert.equal(v.budget.cost_usd, 6, 'status counts it');
  assert.equal(v.budget.held, true);
  assert.match(r.user('owner', 'budget', 'alpha').stdout, /\$6\.00 of its cap, \$5\.00[\s\S]*Held:/, 'speck owner budget counts it');
  assert.match(ownerBrief(r.dir, r.alpha(), null), /\$6\.00 of its cap/, 'the brief counts it');
  const launched = [];
  ownerQueue({ repo: r.dir, readConfig: () => loadConfig(r.dir), say: () => {}, launch: (_repo, id) => launched.push(id) }).check(statusData(r.dir).tickets);
  assert.deepEqual(launched, [], 'no round');
  const { env, end } = roundOf(r);
  try {
    const made = r.as(env, 'new', 'Next step', '--initiative=alpha');
    ok(made);
    const file = path.join(r.dir, made.stdout.trim()), raw = fs.readFileSync(file, 'utf8');
    fs.writeFileSync(file, `${raw.slice(0, raw.indexOf('\n---', 4) + 4)}\n${good}\n## Notes\n- Made by the owner.\n`);
    refused(r.as(env, 'owner', 'ready', path.basename(file).slice(0, 4)), /\$6\.00/);
  } finally { end(); }
});

test('0795 AC3 F1: speck run builds no ticket of a held initiative, whoever set it ready, and says what it waits for, while it builds the others', async () => {
  const r = runRepo({ tickets: [['0001', { status: 'ready', initiative: 'alpha' }], ['0002', { status: 'ready' }]] });
  fs.mkdirSync(path.join(r.dir, 'speck', 'initiatives'), { recursive: true });
  fs.writeFileSync(path.join(r.dir, 'speck', 'initiatives', 'alpha.md'), initiative({ budget: budget({ weekly_cost: 0 }) }));
  r.g('add', '-A'); r.g('commit', '-qm', 'alpha');
  const run = startRun(r.dir, { FAKE_MS: '0' }), runs = path.join(r.dir, 'speck', '.cache', 'runs');
  let rec = null;
  try {
    assert.ok(await until(() => (rec = readForeman(runs)) && (rec.ready ?? []).some(x => x.id === '0001') && r.calls().length >= 1), `a record: ${run.out()}`);
  } finally { await stopRun(run); }
  assert.deepEqual(r.calls().map(c => c.args[0]), ['0002'], 'only the ticket of no initiative was built');
  const wait = rec.ready.find(x => x.id === '0001');
  assert.equal(wait.kind, 'budget');
  assert.match(wait.why, /initiative "alpha"'s budget holds its new work/);
});
