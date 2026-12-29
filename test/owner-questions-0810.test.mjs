import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0810: an initiative's owner asks the user a question in its round, it counts under Needs you until it's answered, and
// the owner's next round starts with the answer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, T, boardPage } from './support/panel.mjs';
import { initiative, repoWith } from './support/initiatives.mjs';
import { owned, round, roundOf } from './support/owner.mjs';
import { statusData } from '../scripts/speck.mjs';
import { readInitiatives } from '../scripts/initiatives.mjs';
import { addRound, ownerDue, ownersDir, readRounds } from '../scripts/owner.mjs';
import { ownerBrief, ownerQueue } from '../scripts/owner-round.mjs';
import { foremanLines, foremanView } from '../scripts/foreman.mjs';
import { boardWatcher } from '../scripts/board-feed.mjs';
import { projectSummary, speckMood } from '../scripts/panel-summary.mjs';

const H = 36e5, T0 = Date.parse('2026-12-20T12:00:00Z'), iso = ms => new Date(ms).toISOString();
const ok = (x, label) => { assert.equal(x.status, 0, `${label ?? ''} ${x.stderr}`); return x; };
const ASK = ['owner', 'ask', 'Which export format first?', '--recommended=CSV', '--options=PDF; Excel', '--why=Most people asked for it'];
const ask = (q = 'Which export format first?') => ['owner', 'ask', q, ...ASK.slice(3)];
const NOTE = ['initiative', 'note', 'alpha', '--read=the tickets', '--decided=asked you', '--none=waiting for an answer'];

function repo(text = owned(), more = {}) {
  const r = repoWith({ 'alpha.md': text, ...more });
  r.g('add', '-A'); r.g('commit', '-qm', 'initiatives');
  const store = () => { try { return fs.readFileSync(path.join(ownersDir(r.dir), 'alpha.questions.json'), 'utf8'); } catch { return ''; } };
  const inRound = (fn, id = 'alpha') => { const { env, end } = roundOf(r, id); try { return fn((...a) => r.runWith(env, ...a)); } finally { end(); } };
  return { ...r, store, inRound, asked: (...qs) => inRound(run => { for (const q of qs.length ? qs : [undefined]) ok(run(...ask(q))); }),
    does: (cmds, more = {}) => round(r, 'does', { OWNER_DOES: JSON.stringify(cmds), ...more }),
    waiting: (id = 'alpha') => statusData(r.dir).initiatives.find(i => i.id === id).questions ?? [],
    alpha: () => readInitiatives(r.dir).find(i => i.id === 'alpha'), text: () => fs.readFileSync(path.join(r.idir, 'alpha.md'), 'utf8') };
}
const refuses = (r, x, re, before, label = '') => { assert.equal(x.status, 1, `${label} ${x.stdout}`); assert.match(x.stderr, re, label); assert.doesNotMatch(x.stderr, /\n\s+at /, label); assert.equal(r.store(), before, `${label}: nothing changed`); };

// ---------- AC1: asking and withdrawing ----------

test('0810 AC1: a round asks a question with its options, recommendation and reason, and each gets a number of its own', () => {
  const r = repo();
  r.inRound(run => {
    assert.match(ok(run(...ASK)).stdout, /question 1\b/i);
    ok(run('owner', 'ask', 'Pay for the font?', '--recommended', 'No', '--options', 'Yes', '--why', 'A free one will do', '--needs-person'));
  });
  const [a, b] = r.waiting();
  assert.deepEqual({ ...a, asked_at: 0 }, { initiative: 'alpha', initiative_title: 'Alpha goal', number: 1, question: 'Which export format first?', recommendation: 'CSV', other_options: ['PDF', 'Excel'], why: 'Most people asked for it', needs_person: false, asked_at: 0, command: 'speck owner answer alpha 1 "<your answer>"' });
  assert.ok(Number.isFinite(Date.parse(a.asked_at)));
  assert.equal(b.number, 2);
  assert.equal(b.needs_person, true);
  assert.deepEqual(b.other_options, ['Yes']);
});

test('0810 AC1: a number is never used again, whether its question was withdrawn or answered', () => {
  const r = repo();
  r.asked('One?', 'Two?');
  r.inRound(run => ok(run('owner', 'withdraw', '2')));
  r.asked('Three?');
  ok(r.run('owner', 'answer', 'alpha', '3', 'CSV'));
  ok(r.run('owner', 'answer', 'alpha', '1', 'CSV'));
  r.asked('Four?');
  assert.deepEqual(r.waiting().map(q => [q.number, q.question]), [[4, 'Four?']]);
});

test('0810 AC1: asking is refused, saving nothing, outside a round, with a part missing, or with three waiting', () => {
  const r = repo();
  refuses(r, r.run(...ASK), /only in an owner's round/, '', 'no round');
  refuses(r, r.runWith({ SPECK_OWNER_ROUND: 'gone' }, ...ASK), /isn't the round running now/, '', 'a round that has ended');
  const without = name => ASK.filter(a => !a.startsWith(name));
  r.inRound(run => {
    for (const [args, re] of [[without('--recommended'), /--recommended/], [without('--why'), /--why/], [without('--options'), /at least one other option/], [without('Which'), /Usage: speck owner ask/],
      [[...without('--options'), '--options=none'], /at least one other option/], [[...without('--options'), '--options= ; csv. '], /at least one other option/], [[...without('--why'), '--why= '], /--why/], [[...ASK, '--recomended=x'], /--recomended/], [[...without('--why'), '--why'], /--why/]])
      refuses(r, run(...args), re, '', args.join(' '));
    for (const q of ['One?', 'Two?', 'Three?']) ok(run(...ask(q)));
    refuses(r, run(...ask('Four?')), /three .*wait/i, r.store(), 'a fourth');
    ok(run('owner', 'withdraw', '1'));
    ok(run(...ask('Four?')), 'once one is taken back');
  });
});

test('0810 AC1: a round takes back only a waiting question of its own initiative', () => {
  const r = repo(owned(), { 'beta.md': initiative({ id: '"beta"', title: '"Beta goal"' }) });
  r.asked('One?', 'Two?');
  ok(r.run('owner', 'answer', 'alpha', '2', 'CSV'));
  const before = r.store();
  refuses(r, r.run('owner', 'withdraw', '1'), /only in an owner's round/, before);
  r.inRound(run => refuses(r, run('owner', 'withdraw', '1'), /no question 1/i, before, 'beta\'s round'), 'beta');
  r.inRound(run => {
    for (const [n, re] of [['2', /answered/], ['9', /no question 9/i], ['x', /Usage/], ['', /Usage/]]) refuses(r, run('owner', 'withdraw', n), re, before, n);
    ok(run('owner', 'withdraw', '1'));
    refuses(r, run('owner', 'withdraw', '1'), /withdrawn/, r.store(), 'twice');
  });
  assert.deepEqual(r.waiting(), []);
});

test('0810 AC1: a record that can\'t be read is never written over, so no number is used twice', () => {
  const r = repo();
  r.asked('One?');
  fs.writeFileSync(path.join(ownersDir(r.dir), 'alpha.questions.json'), '[{"numb');
  const before = r.store();
  r.inRound(run => refuses(r, run(...ASK), /alpha\.questions\.json can't be read/, before));
  refuses(r, r.run('owner', 'answer', 'alpha', '1', 'CSV'), /can't be read/, before);
  assert.equal(r.run('status').status, 0, 'and status still works');
  fs.writeFileSync(path.join(ownersDir(r.dir), 'alpha.questions.json'), '[{"number":1,"state":"waiting"}]');
  assert.equal(r.run('status').status, 0, 'nor does one with parts missing stop it');
});

// ---------- AC2: Needs you ----------

const Q = (o = {}) => ({ initiative: 'alpha', initiative_title: 'Alpha goal', number: 1, question: 'Which export format first?', recommendation: 'CSV', other_options: ['PDF', 'Excel'], why: 'Most people asked for it', needs_person: false, asked_at: iso(T0), command: 'speck owner answer alpha 1 "<your answer>"', ...o });
const NONE = { running: null, waiting: [], did: [], asks: [] };
const view = (questions, { on = true, tickets = [], fixing = 'tell' } = {}) => foremanView({ run: on ? { on, pid: 7 } : { on }, record: { lock: 7, building: [], ready: [] }, tickets, agent: NONE, fixing, now: T0, base: 'main', questions });
const FACTS = ['Which export format first?', 'Alpha goal', 'CSV', 'PDF', 'Excel', 'Most people asked for it', 'speck owner answer alpha 1 "<your answer>"'];

test('0810 AC2: each waiting question counts in the status word and the bridge\'s summary, whether or not speck run is on', () => {
  const tickets = [T('0002', 'blocked', { blocked_question: 'Which?' })], two = [Q(), Q({ number: 2 })];
  assert.equal(view(two, { tickets }).word, 'Needs you 3');
  assert.equal(view(two, { tickets, fixing: 'off' }).word, 'Needs you 2');
  assert.equal(view(two, { on: false }).word, 'Needs you 2');
  assert.equal(view([]).word, 'Idle');
  const run = { on: true, pid: 7 }, foreman = view(two, { tickets }), s = projectSummary({ board: { tickets }, foreman, run, now: T0 });
  assert.equal(s.needs_you, 3);
  assert.deepEqual(s.needs.map(n => n.why), ['owner_question', 'owner_question', 'question']);
  assert.equal(s.needs[0].title, 'Which export format first?');
  for (const f of FACTS.slice(1)) assert.ok(s.needs[0].detail.includes(f), f);
  assert.equal(speckMood({ board: { tickets: [] }, foreman: view(two), run, now: T0 }), 'asking');
});

test('0810 AC2: speck status shows it with its initiative, options, recommendation, reason and command, and so does --json', () => {
  const r = repo();
  r.asked();
  const out = ok(r.run('status')).stdout;
  assert.match(out.split('\n')[0], /^SPECK: Needs you 1/);
  for (const f of [...FACTS, 'alpha']) assert.ok(out.includes(f), f);
  assert.doesNotMatch(foremanLines(view([Q()])).join('\n'), /needs a person/i);
  assert.match(foremanLines(view([Q({ needs_person: true })])).join('\n'), /needs a person/i);
  assert.deepEqual(JSON.parse(ok(r.run('status', '--json')).stdout).initiatives[0].questions, r.waiting());
  for (const f of fs.readdirSync(path.join(r.dir, 'speck', 'tickets')).filter(f => f.endsWith('.md'))) fs.rmSync(path.join(r.dir, 'speck', 'tickets', f));
  assert.match(r.run('status').stdout, /^SPECK: Needs you 1[^]*Which export format first\?[^]*No tickets yet/, 'with no tickets too');
});

test('0810 AC2: a question of an initiative that isn\'t active doesn\'t count', () => {
  const r = repo();
  r.asked();
  ok(r.run('initiative', 'set', 'alpha', 'status', 'dropped'));
  const out = r.run('status').stdout;
  assert.match(out.split('\n')[0], /^SPECK: Off/);
  assert.doesNotMatch(out, /Which export format/);
});

test('0810 AC2: the panel lists each under Build\'s Needs you with the same facts, and drops it once answered', async () => {
  const boardOf = qs => ({ run: { on: true }, ideas: [], tickets: [T('0701', 'ready')], foreman: view(qs) });
  const p = boardPage([boardOf([Q(), Q({ number: 2, question: 'Pay for the font?', needs_person: true })]), boardOf([])], { getSelection: () => ({ isCollapsed: true, rangeCount: 0 }) });
  await p.settle();
  const rows = () => p.byId('queue').children.filter(n => /\bowner-question-row\b/.test(n.className || ''));
  assert.equal(rows().length, 2);
  assert.equal(p.byId('queue').children[0].textContent, 'Needs you 2');
  for (const f of FACTS) assert.ok(rows()[0].textContent.includes(f), f);
  assert.match(rows()[1].textContent, /Pay for the font\?[^]*needs a person/i);
  p.timers.shift()();
  await p.settle();
  assert.equal(rows().length, 0);
});

test('0810 AC2: the bridge and the floor have a name for it', () => {
  for (const f of ['panel-header.js', 'floor.js']) assert.match(fs.readFileSync(path.join(ROOT, 'templates', f), 'utf8'), /\['owner_question', 'Owner\\'s question'\]/, f);
});

test('0810 AC2: an open panel hears of a question asked or answered, but not of a round\'s log growing', async () => {
  const r = repo(), dir = ownersDir(r.dir), runs = path.join(r.dir, 'speck', '.cache', 'runs');
  let heard = 0;
  const w = boardWatcher(r.dir, runs, () => { heard++; }), wait = ms => new Promise(res => setTimeout(res, ms));
  try {
    fs.writeFileSync(path.join(dir, 'alpha.log'), 'working');
    await wait(150);
    assert.equal(heard, 0, 'the log');
    r.asked();
    for (const until = Date.now() + 5000; !heard && Date.now() < until;) await wait(20);
    assert.ok(heard > 0, 'the question');
  } finally { w.close(); }
});

// ---------- AC3: answering ----------

test('0810 AC3: an answer, one of the options or your own words, is saved and the question stops waiting', () => {
  const r = repo();
  r.asked('One?', 'Two?');
  ok(r.run('owner', 'answer', 'alpha', '1', 'pdf'));
  ok(r.run('owner', 'answer', 'alpha', '2', 'Neither,\n ask me in March'));
  assert.deepEqual(r.waiting(), []);
  assert.deepEqual(JSON.parse(r.store()).map(q => [q.state, q.answer]), [['answered', 'PDF'], ['answered', 'Neither, ask me in March']]);
});

test('0810 AC3: an answer is refused, changing nothing, from an agent\'s run and for a question that isn\'t waiting', () => {
  const r = repo();
  r.asked('One?', 'Two?', 'Three?');
  r.inRound(run => ok(run('owner', 'withdraw', '3')));
  ok(r.run('owner', 'answer', 'alpha', '2', 'CSV'));
  const before = r.store(), answer = (n = '1', id = 'alpha', a = 'CSV') => ['owner', 'answer', id, n, a];
  r.inRound(run => refuses(r, run(...answer()), /Only you can answer/, before, 'round'));
  for (const k of ['SPECK_OWNER_ROUND', 'SPECK_DIRECTOR_RUN', 'SPECK_FOREMAN_RUN', 'SPECK_BUILD_SESSION']) refuses(r, r.runWith({ [k]: 'x' }, ...answer()), /Only you can answer/, before, k);
  for (const [args, re] of [[answer('2'), /answered/], [answer('3'), /withdrawn/], [answer('7'), /no question 7/i], [answer('1', 'nope'), /No initiative "nope"/], [answer('1', '../alpha'), /No initiative/], [answer('1', 'alpha', ' '), /Usage/], [['owner', 'answer', 'alpha'], /Usage/], [answer('one'), /Usage/]]) refuses(r, r.run(...args), re, before, args.join(' '));
});

// ---------- AC4: the next round ----------

test('0810 AC4: an answer makes the next round due, still held by its hours, a usage limit and its status', () => {
  const it = (owner = {}, status = 'active') => ({ id: 'alpha', status, owner: { agent: 'claude', model: '', effort: '', after_ship: false, every: '7d', ...owner } });
  const last = { started: iso(T0), result: 'ok' }, due = (i, rounds, answers, now = T0 + 2 * H, busy = []) => ownerDue(i, rounds, [], now, busy, answers);
  assert.equal(due(it(), [last], []).due, false);
  assert.equal(due(it(), [last], [T0 + H]).due, true, 'answered since');
  assert.equal(due(it({ every: '' }), [last], [T0 + H]).due, true, 'with no timer too');
  assert.equal(due(it(), [{ ...last, started: iso(T0 + H), result: 'failed' }], [T0]).due, false, 'a round that failed with it is tried again when next due, not at once');
  assert.equal(due(it({}, 'paused'), [last], [T0 + H]).due, false);
  assert.equal(due(it({ agent: '' }), [last], [T0 + H]).due, false);
  assert.match(due(it({ when_idle: true }), [last], [T0 + H], T0 + 2 * H, ['0005']).waiting, /when_idle/);
  const limited = { ...last, result: 'limit', retry_at: iso(T0 + 3 * H) };
  assert.match(due(it({ every: '' }), [limited], [T0 - H]).waiting, /usage limit/);
  assert.equal(due(it({ every: '' }), [limited], [T0 - H], T0 + 3 * H).due, true, 'once the limit has reset');
});

test('0810 AC4: speck run starts the round an answer makes due, but not while its budget holds it', () => {
  const start = (text, held) => {
    const r = repo(text), started = [];
    addRound(r.dir, 'alpha', { started: iso(Date.now() - H), finished: iso(Date.now() - H), result: 'ok', tickets: [], cost_usd: 5 });
    const check = () => ownerQueue({ repo: r.dir, readConfig: () => ({ base_branch: 'main' }), say: () => {}, launch: (d, id) => started.push(id) }).check([]);
    r.asked();
    check();
    assert.deepEqual(started, [], 'not for a question');
    ok(r.run('owner', 'answer', 'alpha', '1', 'CSV'));
    assert.equal(statusData(r.dir).initiatives[0].owner.due_now, !held);
    check();
    return started;
  };
  assert.deepEqual(start(owned(), false), ['alpha']);
  assert.deepEqual(start(owned().replace('\n---\n', '\nbudget:\n  weekly_cost: 1\n---\n'), true), []);
});

test('0810 AC4: the brief gives every waiting question and new answer, and a finished round is given an answer once', () => {
  const r = repo();
  ok(r.does([ask('One?'), ask('Two?'), ask('Three?'), ['owner', 'withdraw', '3'], NOTE]));
  assert.match(r.text(), /- Asked \(1\): One\?.*CSV[^]*- Asked \(2\): Two\?[^]*- Withdrew \(3\): Three\?/);
  ok(r.run('owner', 'answer', 'alpha', '1', 'Ask me in March'));
  const brief = () => ownerBrief(r.dir, r.alpha(), null);
  assert.match(brief(), /Question 1: One\?[^]*Ask me in March/);
  assert.match(brief(), /Question 2: Two\?[^]*CSV[^]*PDF/);
  assert.doesNotMatch(brief(), /Question 3/);

  const entry = () => r.text().split('### ')[1];
  assert.equal(r.does([], { OWNER_EXIT: '3' }).status, 1);
  assert.match(entry(), /failed[^]*- Given your answer to \(1\): One\? Answer: Ask me in March/, 'the entry of a round that failed says what it was given');
  assert.equal(round(r, 'limit').status, 1);
  assert.equal(round(r, 'sleep', { SPECK_OWNER_ROUND_MS: '300' }).status, 1);
  assert.deepEqual(readRounds(r.dir, 'alpha').map(x => x.result), ['timeout', 'limit', 'failed', 'ok']);
  assert.match(brief(), /Question 1: One\?[^]*The user answered: Ask me in March/, 'left for the next one');

  ok(r.does([NOTE]));
  assert.match(entry(), /done[^]*- Given your answer to \(1\)/);
  assert.doesNotMatch(brief(), /Question 1/);
  assert.match(brief(), /Question 2: Two\?/, 'the waiting one stays');
  ok(r.does([NOTE]));
  assert.doesNotMatch(entry(), /Given|Asked|Withdrew/);
  assert.equal(r.g('status', '--porcelain', '--', 'speck'), '', 'every entry is committed');
});

test('0810 AC4: an answer given while a round runs waits for the next one', () => {
  const r = repo();
  r.asked('One?');
  ok(r.does([['user', 'owner', 'answer', 'alpha', '1', 'Ask me in March'], NOTE]));
  assert.doesNotMatch(r.text(), /Given your answer/, 'its brief was written before the answer');
  assert.equal(statusData(r.dir).initiatives[0].owner.due_now, true);
  assert.match(ownerBrief(r.dir, r.alpha(), null), /Question 1: One\?[^]*Ask me in March/);
});

// ---------- AC5: the skill, the brief and the docs ----------

test('0810 AC5: the skill and the brief name the commands, and the docs and help do too', () => {
  const r = repo(), skill = fs.readFileSync(path.join(ROOT, 'skills', 'speck-owner', 'SKILL.md'), 'utf8'), docs = fs.readFileSync(path.join(ROOT, 'docs', 'brief.md'), 'utf8');
  const brief = ownerBrief(r.dir, r.alpha(), null), help = r.run('help').stdout;
  for (const c of ['speck owner ask', 'speck owner withdraw', 'speck owner answer']) { assert.ok(docs.includes(c), c); assert.ok(help.includes(c), c); assert.ok(brief.includes(c.replace('speck ', '')), c); }
  for (const c of ['speck owner ask', 'speck owner withdraw', '--needs-person']) assert.ok(skill.includes(c), c);
});
