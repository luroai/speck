import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0809: while the director is on, speck starts no new work once the project has cost its weekly total.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { good, fm } from './support/panel.mjs';
import { initiative, repoWith } from './support/initiatives.mjs';
import { owned, roundOf } from './support/owner.mjs';
import { runRepo, startRun, stopRun, until } from './support/run.mjs';
import { loadConfig } from '../scripts/core.mjs';
import { statusData } from '../scripts/speck.mjs';
import { addRound } from '../scripts/owner.mjs';
import { ownerBrief, ownerQueue } from '../scripts/owner-round.mjs';
import { readInitiatives } from '../scripts/initiatives.mjs';
import { readForeman } from '../scripts/foreman.mjs';
import { projectHold, projectWeek, totalWatch } from '../scripts/weekly-total.mjs';

const USER = { SPECK_OWNER_ROUND: undefined, SPECK_FOREMAN_RUN: undefined, SPECK_BUILD_SESSION: undefined };
const ago = days => new Date(Date.now() - days * 864e5).toISOString();
const page = (total, more = '\n## Priorities\n- Ship it.\n\n## Never\n- Email anyone.\n') => `---\nweekly_total: ${total}\n---\n${more}`;
const ok = x => { assert.equal(x.status, 0, x.stderr); return x.stdout; };
const refused = (x, re) => { assert.equal(x.status, 1, x.stdout); assert.match(x.stderr, re); assert.doesNotMatch(x.stderr, /\n\s+at /); };
// A review round saved in a ticket, `days` ago.
const reviewRound = (cost, days, meta = {}) => `\n## Review rounds\n\n<details><summary>Round 1 · codex · changes_requested</summary>\n\n\`\`\`json\n${JSON.stringify({ meta: { round: 1, reviewer: 'codex', saved_at: ago(days), cost_usd: cost, tokens: { input: 10, cached: 0, write: 0, output: 5 }, ...meta }, verdict: { verdict: 'changes_requested', summary: 'x', findings: [] } })}\n\`\`\`\n\n</details>\n`;

// Turns the director on in `dir` with `text` as its page, committed.
function direct(r, text, setting = 'on') {
  const config = path.join(r.dir, 'speck', 'config.yml');
  fs.writeFileSync(config, `${fs.readFileSync(config, 'utf8').replace(/^director:.*$/m, '')}\ndirector: ${setting}\n`);
  if (text !== null) fs.writeFileSync(path.join(r.dir, 'speck', 'director.md'), text);
  r.g('add', '-A'); r.g('commit', '-qm', 'director');
}
function repo(files = {}) {
  const r = repoWith(files), runs = path.join(r.dir, 'speck', '.cache', 'runs');
  r.g('add', '-A'); r.g('commit', '-qm', 'files');
  fs.mkdirSync(runs, { recursive: true });
  const as = (more, ...a) => r.runWith({ ...USER, ...more }, ...a);
  return {
    ...r, runs, as, user: (...a) => as({}, ...a),
    ticket: (id, status, more = {}, body = good) => r.write(`${id}-x.md`, fm({ id: `"${id}"`, title: `Ticket ${id}`, status, ...more }), body, status === 'done' ? 'speck/tickets/done' : 'speck/tickets'),
    build: (id, cost, days, more = {}) => fs.writeFileSync(path.join(runs, `${id}.json`), JSON.stringify({ builder: { tokens: 100, cost_usd: cost }, exited: ago(days), ...more })),
    line: (name, o) => fs.appendFileSync(path.join(runs, name), `${JSON.stringify(o)}\n`),
    round: (id, cost, days, more = {}) => addRound(r.dir, id, { started: ago(days), finished: ago(days), agent: 'claude', model: null, cost_usd: cost, tokens: 10, tickets: [], result: 'ok', why: null, ...more }),
    hold: () => projectHold(r.dir, loadConfig(r.dir)), week: () => projectWeek(r.dir, loadConfig(r.dir)),
    wait: id => statusData(r.dir).tickets.find(t => t.id === id).budget_wait,
  };
}

test('0809 AC1: the cost is every ticket\'s builds, rounds and other runs and every owner round of the last seven days, each once', () => {
  const r = repo({ 'alpha.md': owned(), 'beta.md': initiative({ id: '"beta"', status: 'dropped' }) });
  r.ticket('0101', 'done', { initiative: 'alpha' }, good + reviewRound(2, 1)); r.build('0101', 1, 1, { earlier_builds: [{ ended: ago(2), tokens: 5, cost_usd: 0.5 }, { ended: ago(9), tokens: 5, cost_usd: 400 }] });
  r.ticket('0102', 'cancelled'); r.build('0102', 4, 6.9);
  r.ticket('0103', 'done'); r.build('0103', 800, 7.1);
  r.line('run.watch-spend.jsonl', { id: '0102', run: 'w1', ended: ago(1), tokens: 5, cost_usd: 8 });
  r.line('run.watch-spend.jsonl', { id: '0102', run: 'w1', ended: ago(1), tokens: 5, cost_usd: 8 });
  r.line('run.delegated-spend.jsonl', { id: '0102', thread: 't1', ended: ago(2), tokens: 5, cost_usd: 3 });
  r.line('run.delegated-spend.jsonl', { id: '0102', thread: 't1', ended: ago(1), tokens: 50, cost_usd: 16 });
  r.round('alpha', 32, 1); r.round('alpha', 1600, 8); r.round('beta', 64, 1);
  r.round('gone', 128, 1); // its file was removed, its round still cost
  assert.deepEqual([r.week().cost_usd, r.week().unknown], [255.5, false]);
});

test('0809 AC1: rounds saved only in a ticket\'s worktree count, and one in both copies counts once, from any checkout', () => {
  const r = repo();
  r.ticket('0201', 'ready', {}, good + reviewRound(5, 1));
  r.g('add', '-A'); r.g('commit', '-qm', 'ticket');
  const wt = `${r.dir}-wt-0201`;
  assert.equal(spawnSync('git', ['worktree', 'add', '-q', '-b', 'speck/0201-x', wt], { cwd: r.dir }).status, 0);
  assert.equal(r.week().cost_usd, 5, 'the same round in both');
  const there = path.join(wt, 'speck', 'tickets', '0201-x.md');
  fs.writeFileSync(there, fs.readFileSync(there, 'utf8').replace('status: ready', 'status: reviewing').replace('</details>\n', `</details>\n${reviewRound(6, 0.5, { round: 2 }).split('## Review rounds\n')[1]}`));
  assert.equal(r.week().cost_usd, 11);
  r.ticket('0202', 'draft'); r.build('0202', 7, 1); // made since that worktree was
  assert.match(ok(r.runIn(wt, 'director')), /\$18\.00 in the last seven days/);
});

test('0809 AC1: speck director prints the cost beside the weekly total, on or off', () => {
  const r = repo();
  r.ticket('0101', 'done'); r.build('0101', 4.5, 1);
  assert.match(ok(r.user('director')), /Weekly total: \(none\)\nCost so far: \$4\.50 in the last seven days\n/);
  direct(r, page(20), 'off');
  assert.match(ok(r.user('director')), /Weekly total: \$20 for the whole project in any seven days\nCost so far: \$4\.50 in the last seven days\n/);
  direct(r, page(4));
  assert.match(ok(r.user('director')), /Cost so far: \$4\.50[^\n]*\n[^\n]*holds all new work[^\n]*\$4\.50[^\n]*\$4\b/);
});

test('0809 AC2: at the total, not just past it, the hold is on, and it lifts by itself once enough cost is over seven days old', () => {
  const r = repo();
  r.ticket('0101', 'done'); r.build('0101', 6, 5); r.ticket('0102', 'done'); r.build('0102', 4, 2);
  direct(r, page(10.01));
  assert.equal(r.hold(), null);
  direct(r, page(10));
  const h = r.hold();
  assert.equal(h.cost_usd, 10);
  assert.ok(Math.abs(Date.parse(h.clears_at) - (Date.now() + 2 * 864e5)) < 60000, h.clears_at);
  assert.equal(projectHold(r.dir, loadConfig(r.dir), Date.parse(h.clears_at)), null, 'at that time it lifts');
  assert.ok(projectHold(r.dir, loadConfig(r.dir), Date.parse(h.clears_at) - 1000));
});

test('0809 AC2: speck run starts no owner\'s round while it holds', () => {
  const r = repo({ 'alpha.md': owned({ every: '1d' }) });
  r.ticket('0101', 'done'); r.build('0101', 6, 1);
  const launched = [], check = () => ownerQueue({ repo: r.dir, readConfig: () => loadConfig(r.dir), say: () => {}, launch: (_r, id) => launched.push(id) }).check(statusData(r.dir).tickets);
  direct(r, page(5));
  check();
  assert.deepEqual(launched, []);
  const owner = statusData(r.dir).initiatives.find(i => i.id === 'alpha').owner;
  assert.equal(owner.due_now, false);
  assert.match(owner.waiting, /weekly total holds all new work.*\$6\.00.*\$5\b/);
  direct(r, page(50));
  check();
  assert.deepEqual(launched, ['alpha']);
});

test('0809 AC2, AC3, AC4: speck owner ready refuses, changing nothing, with the project\'s reason and the initiative\'s own when both hold', () => {
  for (const both of [false, true]) {
    const r = repo({ 'alpha.md': owned({ ready: 'on' }).replace('---\n\n', `budget:\n  weekly_cost: ${both ? 2 : 100}\n---\n\n`) });
    r.round('alpha', 6, 1);
    direct(r, page(5));
    const { env, end } = roundOf(r);
    try {
      const file = path.join(r.dir, ok(r.as(env, 'new', 'Next step', '--initiative=alpha')).trim()), raw = fs.readFileSync(file, 'utf8');
      fs.writeFileSync(file, `${raw.slice(0, raw.indexOf('\n---', 4) + 4)}\n${good}\n## Notes\n- Made by the owner.\n`);
      const id = path.basename(file).slice(0, 4), before = fs.readFileSync(file, 'utf8'), head = r.g('rev-parse', 'HEAD');
      const x = r.as(env, 'owner', 'ready', id);
      refused(x, /weekly total holds all new work: the whole project has cost \$6\.00 .*weekly_total in speck\/director\.md is \$5, so work can start again at \d{4}-\d\d-\d\d \d\d:\d\d UTC/);
      assert.match(x.stderr, /stays a draft.*Nothing changed/);
      assert.equal(/budget\.weekly_cost is \$2\.00/.test(x.stderr), both);
      assert.equal(fs.readFileSync(file, 'utf8'), before);
      assert.equal(r.g('rev-parse', 'HEAD'), head);
      assert.match(r.as(env, 'owner', 'budget').stdout, /weekly total holds all new work/);
      assert.match(ownerBrief(r.dir, readInitiatives(r.dir)[0], null), /weekly total holds all new work/);
      direct(r, page(50));
      if (!both) ok(r.as(env, 'owner', 'ready', id));
    } finally { end(); }
  }
});

test('0809 AC2, AC3: speck run builds no ready ticket whatever its priority, says why once, and starts it when the hold lifts', async () => {
  const r = runRepo({ tickets: [['0001', { status: 'ready' }], ['0002', { status: 'ready', priority: 0, type: 'fix' }], ['0003', { status: 'done' }]], max: 2 });
  const runs = path.join(r.dir, 'speck', '.cache', 'runs');
  fs.mkdirSync(runs, { recursive: true });
  fs.writeFileSync(path.join(runs, '0003.json'), JSON.stringify({ builder: { tokens: 5, cost_usd: 6 }, exited: ago(1) }));
  direct(r, page(5));
  const run = startRun(r.dir, { FAKE_MS: '0' });
  try {
    let rec = null;
    assert.ok(await until(() => (rec = readForeman(runs))?.ready?.length === 2), run.out());
    for (const w of rec.ready) { assert.equal(w.kind, 'budget'); assert.match(w.why, /weekly total holds all new work/); }
    assert.deepEqual(r.calls(), []);
    assert.match(run.out(), /starts no new work.*\$6\.00.*\$5, so work can start again at/);
    direct(r, page(50));
    assert.ok(await until(() => r.calls().length === 2), run.out());
    assert.equal(run.out().match(/starts no new work/g).length, 1, 'said once');
    assert.match(run.out(), /no longer held/);
  } finally { await stopRun(run); }
});

test('0809 AC2: a build under way when it holds is still resumed, and an approved ticket has no wait', async () => {
  const r = runRepo({ tickets: [['0001', { status: 'building' }], ['0002', { status: 'approved' }], ['0003', { status: 'done' }]], command: `"${process.execPath}" -e "" -- --session-id {session} "/speck-build {id}"` });
  const runs = path.join(r.dir, 'speck', '.cache', 'runs'), gone = spawnSync(process.execPath, ['-e', '']).pid;
  fs.mkdirSync(runs, { recursive: true });
  fs.writeFileSync(path.join(runs, '0003.json'), JSON.stringify({ builder: { tokens: 5, cost_usd: 6 }, exited: ago(1) }));
  fs.writeFileSync(path.join(runs, '0001.json'), JSON.stringify({ id: '0001', session: 's-0809', cwd: r.dir, started: ago(0.1), pid: gone, command: ['claude', '0001'] }));
  direct(r, page(5));
  for (const t of statusData(r.dir).tickets) assert.equal(t.budget_wait, null, t.id);
  const run = startRun(r.dir);
  try { assert.ok(await until(() => /0001 build .*resuming it once/.test(run.out())), run.out()); assert.match(run.out(), /starts no new work/); } finally { await stopRun(run); }
});

test('0809 AC3: a ready ticket\'s wait and speck status give the cost, the total and when work starts again', () => {
  const r = repo(), says = /weekly total holds all new work: the whole project has cost \$6\.00 in the last seven days, and weekly_total in speck\/director\.md is \$5, so work can start again at \d{4}-\d\d-\d\d \d\d:\d\d UTC/;
  r.ticket('0101', 'done'); r.build('0101', 6, 1); r.ticket('0102', 'ready');
  direct(r, page(5));
  assert.match(r.wait('0102'), says);
  assert.equal(r.wait('0101'), null);
  assert.match(ok(r.user('status')).split('\n').find(l => /holds all new work/.test(l)), says);
  const said = [], watch = totalWatch({ repo: r.dir, readConfig: () => loadConfig(r.dir), say: l => said.push(l) });
  watch.check(); watch.check();
  assert.equal(said.length, 1);
  assert.match(said[0], says);
  assert.doesNotThrow(() => totalWatch({ repo: r.dir, readConfig: () => { throw new Error('no'); }, say: () => {} }).check());
});

test('0809 AC4: the director off, or no total above 0 on the committed page, holds nothing, and any other problem with the page doesn\'t lift it', () => {
  const r = repo();
  r.ticket('0101', 'done'); r.build('0101', 6, 1); r.ticket('0102', 'ready');
  direct(r, null);
  assert.equal(r.wait('0102'), null, 'no page');
  for (const total of ['""', '0', '-5', 'lots']) { direct(r, page(total)); assert.equal(r.wait('0102'), null, total); }
  fs.writeFileSync(path.join(r.dir, 'speck', 'director.md'), page(1));
  assert.equal(r.wait('0102'), null, 'not committed');
  direct(r, page(5), 'off');
  assert.equal(r.wait('0102'), null, 'off');
  assert.doesNotMatch(ok(r.user('status')), /holds all new work/);
  direct(r, page(5, ''));
  assert.match(r.wait('0102'), /weekly total/, 'both sections missing');
  assert.match(ok(r.user('status')), /does nothing beyond holding the project to its weekly total until[^\n]*has no ## Never/);
  fs.writeFileSync(path.join(r.dir, 'speck', 'director.md'), page(500));
  assert.match(r.wait('0102'), /weekly total/, 'a higher total nobody committed');
});

test('0809 AC4: when an initiative\'s budget and the total both hold a ticket, both reasons are given', () => {
  const r = repo({ 'alpha.md': initiative({ budget: '\n  weekly_cost: 2' }) });
  r.ticket('0101', 'done', { initiative: 'alpha' }); r.build('0101', 6, 1); r.ticket('0102', 'ready', { initiative: 'alpha' }); r.ticket('0103', 'ready');
  direct(r, page(5));
  assert.match(r.wait('0102'), /initiative "alpha"'s budget holds its new work.*weekly total holds all new work/);
  assert.doesNotMatch(r.wait('0103'), /alpha/);
  direct(r, page(50));
  assert.match(r.wait('0102'), /initiative "alpha"'s budget/);
  assert.doesNotMatch(r.wait('0102'), /weekly total/);
});

test('0809 AC5: with a cost speck doesn\'t know, speck director says at least the known part, and only that counts', () => {
  const unknown = {
    'a build with tokens only': r => r.build('0102', null, 1),
    'a build with no tokens reported': r => r.build('0102', null, 1, { builder: { tokens: 0, cost_usd: null } }),
    'a build with nothing in its spend': r => r.build('0102', null, 1, { builder: { tokens: null, cost_usd: null } }),
    'an earlier build with no tokens reported': r => r.build('0102', 0, 1, { earlier_builds: [{ ended: ago(2), tokens: 0, cost_usd: null }] }),
    'a build that left no usage': r => fs.writeFileSync(path.join(r.runs, '0102.json'), JSON.stringify({ exited: ago(1), exit_code: 1 })),
    'a review round with no usage': r => r.ticket('0102', 'done', {}, good + reviewRound(null, 1, { tokens: null })),
    'a watch run': r => r.line('run.watch-spend.jsonl', { id: '0102', run: 'w1', ended: ago(1), tokens: 5, cost_usd: null }),
    'an owner\'s round': r => r.round('alpha', null, 1, { tokens: null, result: 'timeout' }),
  };
  for (const [what, spend] of Object.entries(unknown)) {
    const r = repo();
    r.ticket('0101', 'done'); r.build('0101', 4, 1); r.ticket('0102', 'done');
    spend(r);
    direct(r, page(5));
    assert.match(ok(r.user('director')), /Cost so far: at least \$4\.00 in the last seven days/, what);
    assert.equal(r.hold(), null, what);
    direct(r, page(4));
    assert.match(r.hold().text, /at least \$4\.00/, what);
  }
  const back = repo();
  back.ticket('0101', 'done');
  fs.writeFileSync(path.join(back.runs, '0101.json'), JSON.stringify({ session: 's1', exited: ago(1) }));
  back.line('run.backfill-builds.jsonl', { id: '0101', session: 's1', ended: ago(1), tokens: 5, cost_usd: 3, models: [] });
  assert.match(ok(back.user('director')), /Cost so far: \$3\.00 in/, 'one speck spend --backfill found is known');
  const old = repo();
  old.ticket('0101', 'done'); old.build('0101', null, 8); old.round('alpha', null, 8);
  assert.match(ok(old.user('director')), /Cost so far: \$0\.00 in/, 'an unknown cost over seven days old says nothing');
});
