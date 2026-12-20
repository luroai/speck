import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0793: an initiative's owner, an agent speck starts in rounds to read what shipped and write the next tickets as drafts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './support/panel.mjs';
import { initiative, repoWith } from './support/initiatives.mjs';
import { claimAtOnce, owned, round, roundOf } from './support/owner.mjs';
import { readInitiatives } from '../scripts/initiatives.mjs';
import { statusData } from '../scripts/speck.mjs';
import { claimRound, ownerDue, ownerLine, readRounds, releaseRound } from '../scripts/owner.mjs';
import { ownerBrief, ownerQueue, roundEntry, withRound } from '../scripts/owner-round.mjs';

const OWNER_KEYS = ['owner.agent', 'owner.model', 'owner.effort', 'owner.after_ship', 'owner.every'];
const refused = (x, re, label) => { assert.equal(x.status, 1, `${label ?? ''} ${x.stdout}`); assert.match(x.stderr, re, label); assert.doesNotMatch(x.stderr, /\n\s+at /, label); };
const ok = (x, label) => assert.equal(x.status, 0, `${label ?? ''} ${x.stderr}`);
const H = 36e5, D = 864e5, T0 = Date.parse('2026-12-20T12:00:00Z');
const iso = ms => new Date(ms).toISOString();

// A repo with initiative alpha, committed.
function repo(text = initiative()) {
  const r = repoWith({ 'alpha.md': text });
  r.g('add', '-A'); r.g('commit', '-qm', 'alpha');
  return { ...r, alpha: () => readInitiatives(r.dir).find(i => i.id === 'alpha'), text: () => fs.readFileSync(path.join(r.idir, 'alpha.md'), 'utf8') };
}

test('0793 AC1: each owner setting is changed with speck initiative set and listed in settings', () => {
  const r = repo();
  for (const [key, value] of [['owner.agent', 'claude'], ['owner.model', 'opus'], ['owner.effort', 'high'], ['owner.after_ship', 'true'], ['owner.every', '6h'], ['owner.every', '7d'], ['owner.every', '1d']]) ok(r.run('initiative', 'set', 'alpha', key, value), `${key} ${value}`);
  assert.deepEqual(r.alpha().owner, { agent: 'claude', model: 'opus', effort: 'high', after_ship: true, every: '1d', hours: '', days: '', when_idle: false, ready: false, max_open: null, max_per_week: null }); // 0796: and its hours. 0794: its standing approval, off
  assert.deepEqual(r.alpha().errors, []);
  const settings = statusData(r.dir).initiatives.find(i => i.id === 'alpha').settings, of = k => settings.find(s => s.key === k);
  assert.deepEqual(settings.filter(s => s.key.startsWith('owner.')).map(s => s.key).slice(0, OWNER_KEYS.length), OWNER_KEYS); // 0796 and 0794 add more after them
  assert.equal(of('owner.agent').value, 'claude');
  assert.equal(of('owner.agent').type, 'agent');
  assert.equal(of('owner.every').type, 'interval');
  assert.deepEqual(of('owner.effort').choices, ['low', 'medium', 'high', 'xhigh', 'max']);
  for (const k of OWNER_KEYS) assert.equal(of(k).blank, true, k);
  ok(r.run('initiative', 'set', 'alpha', 'owner.agent', ''));
  assert.equal(r.alpha().owner.agent, '', 'blank: no owner');
});

test('0793 AC1: an owner setting that isn\'t allowed is refused, changing nothing', () => {
  const r = repo(), before = r.text();
  for (const [key, value, re] of [['owner.agent', 'nobody', /one of your agents: claude, codex, cursor/], ['owner.agent', 'constructor', /one of your agents/],
    ['owner.every', '5x', /6h, 1d or 7d/], ['owner.every', '0d', /6h, 1d or 7d/], ['owner.every', '1.5h', /6h, 1d or 7d/], ['owner.effort', 'huge', /low, medium, high, xhigh or max/], ['owner.after_ship', 'yes', /true or false/]])
    refused(r.run('initiative', 'set', 'alpha', key, value), re, `${key} ${value}`);
  assert.equal(r.text(), before);
});

test('0793 AC2: a round is due after a ticket ships, on its timer, first as soon as it has an owner, and never while inactive', () => {
  const it = (owner, status = 'active') => ({ id: 'alpha', status, owner: { agent: 'claude', model: '', effort: '', after_ship: false, every: '', ...owner } });
  const last = { started: iso(T0), result: 'ok' }, shipped = [{ id: '0005', finished: iso(T0 + H) }];
  assert.equal(ownerDue(it({ after_ship: true }), [], [], T0).due, true, 'first round');
  assert.equal(ownerDue(it({ after_ship: true }), [last], [], T0 + D).due, false, 'nothing shipped since');
  assert.equal(ownerDue(it({ after_ship: true }), [last], shipped, T0 + 2 * H).due, true, 'shipped since');
  assert.equal(ownerDue(it({ after_ship: true }), [{ ...last, started: iso(T0 + 2 * H) }], shipped, T0 + 3 * H).due, false, 'shipped before it started');
  assert.equal(ownerDue(it({ every: '6h' }), [last], shipped, T0 + 5 * H).due, false, 'timer not yet');
  const d = ownerDue(it({ every: '6h' }), [last], [], T0 + 6 * H);
  assert.equal(d.due, true, 'timer');
  assert.equal(d.at, T0 + 6 * H);
  assert.equal(ownerDue(it({ every: '6h' }, 'done'), [], [], T0).due, false, 'not active');
  assert.equal(ownerDue(it({ agent: '', every: '6h' }), [], [], T0).due, false, 'no owner');
  assert.equal(ownerDue(it({}), [], [], T0).due, false, 'neither set: only when you start one');
  assert.equal(ownerDue(it({ every: '1d' }), [{ ...last, result: 'failed' }], [], T0 + D).due, true, 'a failed round is tried again when next due');
  assert.equal(ownerDue(it({ every: '1d' }), [{ ...last, result: 'timeout' }], [], T0 + H).due, false);
  const limited = { ...last, result: 'limit', retry_at: iso(T0 + 2 * H) };
  const w = ownerDue(it({ every: '1h' }), [limited], shipped, T0 + H);
  assert.equal(w.due, false, 'a usage limit waits for the reset');
  assert.match(w.waiting, /usage limit/);
  assert.equal(ownerDue(it({ every: '7d' }), [limited], [], T0 + 2 * H).due, true, 'and then runs');
});

test('0793 AC2: one round runs at a time in a project', () => {
  const r = repo();
  const a = claimRound(r.dir, { initiative: 'alpha', token: 'a', pid: process.pid, started: iso(T0), tickets: [] });
  assert.ok(a);
  assert.equal(claimRound(r.dir, { initiative: 'beta', token: 'b', pid: process.pid, started: iso(T0), tickets: [] }), null, 'another waits');
  releaseRound(r.dir, 'a');
  assert.ok(claimRound(r.dir, { initiative: 'beta', token: 'b', pid: process.pid, started: iso(T0), tickets: [] }), 'its turn');
  releaseRound(r.dir, 'b');
  claimRound(r.dir, { initiative: 'alpha', token: 'c', pid: 2 ** 22 + 7, started: iso(T0), tickets: [] });
  assert.ok(claimRound(r.dir, { initiative: 'beta', token: 'd', pid: process.pid, started: iso(T0), tickets: [] }), 'one left by a process that has ended is taken over');
  releaseRound(r.dir, 'd');
});

test('0793 AC2: of processes claiming the round at the same moment, only one gets it, a round left by an ended process or not', async () => {
  const r = repo();
  assert.equal(await claimAtOnce(r.dir, 8), 1, 'with none held');
  fs.writeFileSync(path.join(r.dir, 'speck', '.cache', 'owners', 'running.json'), JSON.stringify({ initiative: 'beta', token: 'old', pid: 2 ** 22 + 7, started: iso(T0), tickets: [] }));
  assert.equal(await claimAtOnce(r.dir, 8), 1, 'with one left by a process that has ended');
  // A round given up just as another claimant finds it taken, with a third claiming it at each point after: never two
  // claimants holding it at once.
  const mine = token => ({ initiative: 'alpha', token, pid: process.pid, started: iso(T0), tickets: [] }), file = path.join(r.dir, 'speck', '.cache', 'owners', 'running.json');
  for (const when of ['seen', 'reaping']) {
    fs.rmSync(file, { force: true });
    claimRound(r.dir, mine('first'));
    let third = null;
    const got = claimRound(r.dir, mine('second'), undefined, name => {
      if (name === 'taken' && fs.existsSync(file) && JSON.parse(fs.readFileSync(file, 'utf8')).token === 'first') releaseRound(r.dir, 'first');
      if (name === when && !third) third = claimRound(r.dir, mine('third'));
    });
    third ??= claimRound(r.dir, mine('third'));
    assert.ok(!(got && third), `${when}: the second and the third both hold it`);
    assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).token, got ? 'second' : 'third', when);
  }
  fs.rmSync(file, { force: true });
});

test('0793 AC2: speck run starts a round when one is due, one at a time, and nothing it does throws', () => {
  const r = repo(owned({ after_ship: 'true' }));
  const started = [], said = [], cfg = () => ({ base_branch: 'main' });
  let done = null;
  const q = ownerQueue({ repo: r.dir, readConfig: cfg, say: s => said.push(s), launch: (repoDir, id, log, end) => { started.push(id); done = end; } });
  q.check([]);
  assert.deepEqual(started, ['alpha'], 'its first round is due');
  q.check([]);
  assert.deepEqual(started, ['alpha'], 'not again while it runs');
  done(0);
  const held = ownerQueue({ repo: r.dir, readConfig: cfg, launch: () => started.push('held'), heldAgent: a => a === 'claude' });
  held.check([]);
  assert.ok(!started.includes('held'), 'not while a usage limit holds its agent');
  const broken = ownerQueue({ repo: r.dir, readConfig: cfg, say: s => said.push(s), launch: () => { throw new Error('boom'); } });
  assert.doesNotThrow(() => broken.check([]));
  assert.ok(said.some(s => /couldn't start an initiative's round \(boom\)/.test(s)));
  assert.doesNotThrow(() => ownerQueue({ repo: r.dir, readConfig: () => { throw new Error('no config'); }, say: () => {} }).check([]));
});

test('0793 AC2, AC4: speck initiative round runs the owner, then writes its entry, commits its ticket and records it', () => {
  const r = repo(owned());
  const x = round(r, 'ok');
  ok(x);
  assert.doesNotMatch(fs.readFileSync(path.join(r.dir, 'speck', '.cache', 'owners', 'alpha.log'), 'utf8'), /"subtype":"init"/, 'the stand-in ran, not a real agent');
  const [rec] = readRounds(r.dir, 'alpha');
  assert.equal(rec.result, 'ok');
  assert.equal(rec.agent, 'claude');
  assert.equal(rec.model, 'opus');
  assert.equal(rec.tickets.length, 1);
  for (const k of ['started', 'finished', 'cost_usd']) assert.ok(Object.hasOwn(rec, k), k);
  assert.equal(rec.cost_usd, 0.25);
  const ticket = fs.readdirSync(path.join(r.dir, 'speck', 'tickets')).find(f => f.startsWith(`${rec.tickets[0]}-`));
  assert.ok(ticket, 'its ticket');
  assert.equal(r.g('show', '-s', '--format=%s', 'HEAD'), 'speck: initiative alpha: round');
  const files = r.g('show', '--name-only', '--format=', 'HEAD').split('\n').sort();
  assert.deepEqual(files, ['speck/ideas/2026-12-20-from-the-owner.md', 'speck/initiatives/alpha.md', `speck/tickets/${ticket}`].sort());
  assert.equal(r.g('status', '--porcelain', '--', 'speck'), '', 'nothing of the round is left uncommitted');
  const text = r.text();
  assert.match(text, /## Rounds\n\n### \d{4}-\d\d-\d\d \d\d:\d\d UTC · done\n- Read: the shipped tickets\n- Decided: one more ticket\n- Tickets: \d{4}\n/);
  assert.match(fs.readFileSync(path.join(r.dir, 'speck', 'tickets', ticket), 'utf8'), /^status: draft/m);
  assert.match(fs.readFileSync(path.join(r.dir, 'speck', 'tickets', ticket), 'utf8'), /^initiative: alpha/m);
});

test('0793 AC2: a round that fails or times out is recorded, and one stopped by a usage limit waits for the reset', () => {
  const r = repo(owned({ every: '1d' }));
  const failed = round(r, 'fail');
  assert.equal(failed.status, 1);
  assert.equal(readRounds(r.dir, 'alpha')[0].result, 'failed');
  assert.match(readRounds(r.dir, 'alpha')[0].why, /exit code 3/);
  round(r, 'sleep', { SPECK_OWNER_ROUND_MS: '1500' });
  assert.equal(readRounds(r.dir, 'alpha')[0].result, 'timeout');
  round(r, 'limit');
  const [limited] = readRounds(r.dir, 'alpha');
  assert.equal(limited.result, 'limit');
  assert.equal(limited.retry_at, '2099-01-01T00:00:00.000Z');
  assert.equal(ownerDue(r.alpha(), readRounds(r.dir, 'alpha'), [], Date.now()).due, false);
  assert.equal(readRounds(r.dir, 'alpha').length, 3);
  const entries = r.text().split('\n').filter(l => l.startsWith('### '));
  assert.deepEqual(entries.map(l => l.split(' · ')[1]), ['stopped by the usage limit', 'timed out', 'failed'], 'newest first');
  assert.ok(!fs.existsSync(path.join(r.dir, 'speck', '.cache', 'owners', 'running.json')), 'each gave up its turn');
  fs.rmSync(path.join(r.dir, 'speck', '.cache', 'owners', 'alpha.log'), { force: true });
  fs.mkdirSync(path.join(r.dir, 'speck', '.cache', 'owners', 'alpha.log'));
  const x = round(r, 'ok');
  assert.equal(x.status, 1);
  assert.doesNotMatch(x.stderr, /\n\s+at /, 'no stack trace');
  assert.match(x.stdout, /failed: speck couldn't run it \(EISDIR\)/);
  assert.equal(readRounds(r.dir, 'alpha')[0].result, 'failed');
  assert.ok(!fs.existsSync(path.join(r.dir, 'speck', '.cache', 'owners', 'running.json')), 'and gave up its turn');
});

test('0793 AC4: a ticket the owner cancels in a later round is committed with that round, from where it was and where it went', () => {
  const r = repo(owned());
  ok(round(r, 'ok'));
  const [id] = readRounds(r.dir, 'alpha')[0].tickets, was = r.g('ls-files', 'speck/tickets').split('\n').find(f => path.basename(f).startsWith(`${id}-`));
  ok(round(r, 'cancel', { OWNER_CANCEL: id }));
  assert.equal(r.g('status', '--porcelain', '--', 'speck'), '', 'nothing of the round is left uncommitted');
  const files = r.g('show', '--name-status', '--no-renames', '--format=', 'HEAD');
  assert.match(files, new RegExp(`^D\\s+${was}$`, 'm'));
  assert.match(files, new RegExp(`^A\\s+speck/tickets/done/${id}-`, 'm'));
  assert.match(r.text(), /- Tickets: none, because it only dropped one/);
});

test('0793 AC3: a round runs on speck-owner with the initiative\'s file, readings, tickets by status and what shipped since', () => {
  const r = repo(owned({}, '\n## Goal\nGet there.\n\n## Why\nIt matters.\n\n## Done when\nWe are there.\n\n## How to work towards it\nRead the inbox first.\n'));
  r.shipped('0005', '2026-12-10T10:00:00Z'); r.shipped('0006', '2026-12-19T10:00:00Z');
  fs.writeFileSync(path.join(r.idir, 'alpha.measures.jsonl'), `${JSON.stringify({ at: '2026-12-19T11:00:00Z', value: 42, commit: 'abc', after: '0006' })}\n`);
  const brief = ownerBrief(r.dir, r.alpha(), Date.parse('2026-12-15T00:00:00Z'));
  assert.match(brief, /speck-owner skill \(\.claude\/skills\/speck-owner\/SKILL\.md\)/);
  assert.match(brief, /## How to work towards it\nRead the inbox first\./);
  assert.match(brief, /42 \(2026-12-19, after 0006\)/);
  assert.match(brief, /DONE \(2\)\n {2}0005 {2}Ticket 0005\n {2}0006/);
  assert.match(brief, /Shipped since your last round started \(2026-12-15 00:00 UTC\): 0006 Ticket 0006$/m);
  assert.match(brief, /initiative note alpha --read=/);
  assert.match(ownerBrief(r.dir, r.alpha(), null, 'codex'), /\.agents\/skills\/speck-owner\/SKILL\.md/);
  const skill = fs.readFileSync(path.join(ROOT, 'skills', 'speck-owner', 'SKILL.md'), 'utf8');
  assert.match(skill, /^name: speck-owner$/m);
  assert.match(skill, /^user-invocable: false$/m);
  for (const base of ['.claude/skills', '.agents/skills']) assert.ok(fs.existsSync(path.join(ROOT, base, 'speck-owner', 'SKILL.md')), base);
});

test('0793 AC3: from within a round speck refuses setting a ticket ready, shipping, cancelling another\'s ticket and initiative set', () => {
  const r = repo(owned());
  const { env, end } = roundOf(r);
  try {
    refused(r.runWith(env, 'set', '1', 'status', 'ready'), /owner can't change a ticket's status/);
    refused(r.runWith(env, 'ship', '1'), /owner can't ship/);
    refused(r.runWith(env, 'cancel', '1', 'not needed'), /cancel only the tickets it created/);
    refused(r.runWith(env, 'initiative', 'set', 'alpha', 'owner.agent', ''), /owner can't change an initiative's settings/);
    refused(r.runWith(env, 'set', '1', 'priority', '1'), /change only the draft tickets it created/);
    refused(r.runWith(env, 'new', 'No initiative'), /--initiative=alpha/);
    const made = r.runWith(env, 'new', 'Next step', '--initiative=alpha');
    ok(made);
    const file = path.join(r.dir, made.stdout.trim()), id = path.basename(file).slice(0, 4);
    assert.match(fs.readFileSync(file, 'utf8'), /Made by the owner of initiative "alpha"/);
    ok(r.runWith(env, 'set', id, 'risk', 'high'), 'its own draft');
    refused(r.runWith(env, 'set', id, 'status', 'ready'), /owner can't change a ticket's status/);
    ok(r.runWith(env, 'cancel', id, 'not needed after all'), 'its own ticket');
    assert.equal(readInitiatives(r.dir).find(i => i.id === 'alpha').owner.agent, 'claude');
    refused(r.runWith({ SPECK_OWNER_ROUND: 'forged' }, 'new', 'Forged', '--initiative=alpha'), /initiative "\?"/, 'a token that isn\'t the round\'s');
  } finally { end(); }
});

test('0793 AC3: while an initiative has an owner, only its rounds link a ticket to it', () => {
  const r = repo(owned());
  refused(r.run('new', 'Mine', '--initiative=alpha'), /has an owner, claude, and only its rounds link tickets to it.*idea note.*owner\.agent ""/s);
  refused(r.run('set', '1', 'initiative', 'alpha'), /only its rounds link tickets to it/);
  assert.equal(r.linkOf(r.file), '', 'nothing changed');
  ok(r.run('initiative', 'set', 'alpha', 'owner.agent', ''));
  ok(r.run('set', '1', 'initiative', 'alpha'), 'with no owner, anyone links');
  ok(r.run('initiative', 'set', 'alpha', 'owner.agent', 'claude'));
  assert.equal(r.linkOf(r.file), 'alpha', 'a ticket linked before stays linked');
  ok(r.run('check', '1'));
  ok(r.run('set', '1', 'initiative', ''), 'unlinking is still yours');
});

test('0793 AC4: each round\'s entry goes first in ## Rounds, which is added when there\'s none', () => {
  const one = roundEntry({ started: '2026-12-20T10:00:00Z', result: 'ok', note: { read: 'a', decided: 'b' }, tickets: ['0801', '0802'] });
  assert.equal(one, '### 2026-12-20 10:00 UTC · done\n- Read: a\n- Decided: b\n- Tickets: 0801, 0802');
  const none = roundEntry({ started: '2026-12-21T10:00:00Z', result: 'ok', note: { read: 'a', decided: 'wait', none: 'its tickets are still building' }, tickets: [] });
  assert.match(none, /- Tickets: none, because its tickets are still building$/);
  assert.match(roundEntry({ started: '2026-12-21T10:00:00Z', result: 'failed', why: 'it ended with exit code 3', tickets: [] }), /· failed\n- Why: it ended with exit code 3\n- Read: it left no note/);
  const first = withRound(initiative(), one), both = withRound(first, none);
  assert.match(first, /We are there\.\n\n## Rounds\n\n### 2026-12-20/);
  assert.ok(both.indexOf('2026-12-21') < both.indexOf('2026-12-20'), 'newest first');
  assert.match(both, /## Rounds\n\n### 2026-12-21[^]*\n\n### 2026-12-20/);
  assert.match(withRound(`${initiative()}\n## Rounds\n<!-- speck adds one per round -->\n`, one), /<!-- speck adds one per round -->\n### 2026-12-20/);
});

test('0793 AC5: speck status --json gives each initiative its owner, and speck status and initiative show say it in a line', () => {
  const r = repo(owned({ after_ship: 'true', every: '1d' }));
  assert.equal(statusData(repo().dir).initiatives[0].owner, null, 'none without an owner');
  const before = statusData(r.dir).initiatives[0].owner;
  assert.equal(before.agent, 'claude');
  assert.equal(before.running, false);
  assert.equal(before.last, null);
  assert.equal(before.due_now, true);
  ok(round(r, 'ok'));
  const o = statusData(r.dir).initiatives[0].owner;
  for (const k of ['agent', 'model', 'effort', 'after_ship', 'every', 'running', 'last', 'next_due', 'waiting']) assert.ok(Object.hasOwn(o, k), k);
  assert.equal(o.last.result, 'ok');
  assert.equal(o.last.tickets.length, 1);
  assert.equal(Date.parse(o.next_due), Date.parse(o.last.started) + D);
  assert.equal(o.waiting, null);
  const line = ownerLine(o);
  assert.match(line, /^Owner: claude \(opus\) · last round \d{4}-\d\d-\d\d \d\d:\d\d UTC: ok, tickets \d{4} · next round .* UTC or after its next ticket ships$/);
  assert.ok(r.run('status').stdout.includes(line), 'speck status');
  assert.ok(r.run('initiative', 'show', 'alpha').stdout.includes(line), 'speck initiative show');
  const { end } = roundOf(r, 'beta');
  try {
    r.shipped('0009', new Date(Date.now() + 1000).toISOString());
    const w = statusData(r.dir).initiatives[0].owner;
    assert.match(w.waiting, /round of initiative "beta" is running/);
  } finally { end(); }
});

test('0793 AC5: the owner is documented with an example', () => {
  const brief = fs.readFileSync(path.join(ROOT, 'docs', 'brief.md'), 'utf8');
  for (const name of [...OWNER_KEYS.map(k => `\`${k}\``), '`speck initiative round <id>`', '`speck-owner`', '`## How to work towards it`', '`## Rounds`', '`speck initiative note <id>', 'speck/.cache/owners/<id>.rounds.json']) assert.ok(brief.includes(name), name);
  assert.match(brief, /```yaml\nowner:\n {2}agent: claude/);
  assert.match(fs.readFileSync(path.join(ROOT, 'scripts', 'speck.mjs'), 'utf8'), /speck initiative round <id>/);
});
