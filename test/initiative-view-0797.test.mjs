import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0797: an initiative's view on the full-screen board: what it shows, its settings' controls, which run speck
// initiative set, the question before a standing approval is turned on, its rounds and the button that starts one.
// The page is checked on fakePage's DOM, the server's side by calling its functions on a real repo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { T, fakePage, ROOT, startPanel, stop, freePort, post, request, gitEnv } from './support/panel.mjs';
import { boardOf, boardView, cards, part } from './support/board-view.mjs';
import { storage } from './support/floor.mjs';
import { initiative, repoWith, measure } from './support/initiatives.mjs';
import { owned, round } from './support/owner.mjs';
import { readInitiatives } from '../scripts/initiatives.mjs';
import { settingsOf } from '../scripts/initiative-settings.mjs';
import { statusData } from '../scripts/speck.mjs';
import { addRound, ownersDir, readRounds } from '../scripts/owner.mjs';
import { ROUNDS_SHOWN, decidedByHeading, lastRounds, panelInitiativeRound, panelInitiativeSet } from '../scripts/initiative-view.mjs';

// ---------- the page ----------

const two = n => String(n).padStart(2, '0');
const local = iso => { const d = new Date(iso); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`; };
const group = (o = {}) => ({ draft: [], ready: [], building: [], reviewing: [], blocked: [], approved: [], done: [], cancelled: [], ...o });
const FM = { title: 'Alpha goal', owner: { agent: 'claude', model: 'opus', effort: 'high', after_ship: 'true', every: '6h', hours: '22:00-06:00', days: 'mon-fri', when_idle: 'true', ready: 'on', max_open: 3, max_per_week: 10 }, measure: { command: 'cat n', target: 50, direction: 'up', unit: '' }, budget: { weekly_cost: 20, hold_above: 80 } };
const ROUNDS = Array.from({ length: 10 }, (_, n) => ({ started: `2026-12-${two(19 - n)}T10:00:00.000Z`, finished: null, result: n === 1 ? 'failed' : 'ok', why: n === 1 ? 'the owner ended with exit code 3' : null, decided: n === 1 ? null : `step ${n}`, tickets: n === 0 ? ['0011', '0012'] : [] }));
// Initiative alpha as `speck status --json` gives it, with `o` over it.
const alpha = (o = {}) => ({
  id: 'alpha', title: 'Alpha goal', type: 'goal', status: 'active', goal: 'Get there.', done_when: 'We are there.', created: '2026-12-01',
  measure: { command: 'cat n', target: 50, direction: 'up', unit: '' }, latest: { value: 40, at: '2026-12-19T00:00:00Z' }, reached: false,
  settings: settingsOf(FM),
  owner: { agent: 'claude', model: 'opus', effort: 'high', after_ship: true, every: '6h', hours: '22:00-06:00', days: 'mon-fri', when_idle: true, ready: true, max_open: 3, max_per_week: 10,
    running: false, running_since: null, last: { started: ROUNDS[0].started, finished: null, result: 'ok', why: null, tickets: ['0011', '0012'] }, due_now: false, next_due: '2026-12-19T16:00:00.000Z', waiting: null },
  budget: { weekly_cost: 20, hold_above: 80, cost_usd: 4.5, cap_usd: 20, held: false, why: null, clears_at: null, usage: [], usage_unknown: [], average_usd: null, shipped: 0 },
  tickets: group({ draft: ['0011'], ready: ['0012'] }), rounds: ROUNDS, approval: { open: 1, set_ready_this_week: 2 }, agents: ['claude', 'codex', 'cursor'], ...o });
const TICKETS = [T('0011', 'draft', { initiative: 'alpha' }), T('0012', 'ready', { initiative: 'alpha' }), T('0004', 'draft', { initiative: null })];

const bar = p => p.byId('board-initiatives');
const pick = (p, name) => p.press(bar(p).children.find(b => b.textContent.startsWith(name)));
const view = p => p.byId('initiative-view');
const facts = p => Object.fromEntries(p.all(view(p)).filter(n => n.className === 'iv-fact').map(n => [n.children[0].textContent, n.children[1].textContent]));
const rowOf = (p, key) => p.all(view(p)).find(n => n.className === 'setting' && p.all(n).some(x => x.className === 'name' && x.textContent === key));
const controlIn = (p, row) => p.all(row).find(n => ['select', 'input'].includes(n.tagName) || (n.attrs || {}).role === 'switch' || (n.tagName === 'button' && /Remove/.test(n.textContent)));
const badIn = (p, row) => p.all(row).find(n => n.className === 'bad');
const buttonIn = (p, n, text) => p.all(n).find(x => x.tagName === 'button' && x.textContent === text);
// The page, with the board given and every later request answered from `answers` in turn, as POSTs are.
function page(answers = [], board = boardOf(TICKETS, { initiatives: [alpha()] }), globals = {}) {
  const sent = [];
  const fetch = async (url, opts) => {
    if (url === '/api/status-times') return { ok: true, status: 200, json: async () => ({}) };
    if (url === '/api/state') return { ok: true, status: 200, json: async () => p.board };
    sent.push({ url, opts });
    const a = answers.shift() ?? { status: 200, body: { ok: true } };
    return { ok: a.status === 200, status: a.status, json: async () => a.body };
  };
  const p = fakePage([], { fetch, ...globals }, { page: 'board.html', ids: { 'speck-token': { content: 'k3y' } } });
  p.sent = sent;
  p.board = board; // the board the next request gets
  return p;
}
async function opened(...a) { const p = page(...a); await p.settle(); pick(p, 'Alpha'); await p.settle(); return p; }

test('0797 AC1: choosing an initiative opens its view with what it is, its owner, its standing approval and its budget', async () => {
  const p = await opened();
  assert.equal(view(p).hidden, false);
  assert.equal(p.all(view(p)).find(n => n.className === 'iv-title').textContent, 'Alpha goal');
  const f = facts(p);
  assert.equal(f.Type, 'A goal, with an end');
  assert.equal(f.Goal, 'Get there.');
  assert.equal(f['Done when'], 'We are there.');
  assert.equal(f.Measure, '40, target 50');
  assert.equal(f.Agent, 'claude (opus, high)');
  assert.equal(f.Schedule, 'after each of its tickets ships and every 6h, between 22:00-06:00, on mon-fri, only while no build or review is running');
  assert.equal(f['Last round'], `${local(ROUNDS[0].started)}, done`);
  assert.equal(f['Next round'], `${local('2026-12-19T16:00:00.000Z')} or after its next ticket ships`);
  assert.match(f['Standing approval'], /^On: its owner sets the tickets it writes/);
  assert.equal(f['Ready or being built'], '1 of at most 3');
  assert.equal(f['Set ready by its owner'], '2 of at most 10 in the last seven days');
  assert.equal(f['Cost so far'], '$4.50 in the last seven days');
  assert.equal(f.Cap, '$20.00 a week');
  assert.equal(f['Hold above'], '80% of the weekly usage window');
  assert.equal(f.Held, 'No');
  assert.deepEqual(cards(p, p.byId('board')).map(c => part(p, c, 'card-id').textContent), ['0011', '0012'], 'and the board shows only its tickets, as before');
});

test('0797 AC1: what a round waits for, a running round, no owner, no limits and a held budget', async () => {
  const off = settingsOf({ ...FM, owner: { agent: 'claude', ready: 'off' } });
  const cases = [
    [alpha({ owner: { ...alpha().owner, waiting: 'its budget holds it: its work has cost $25.00', next_due: null } }), { 'Next round': 'Waiting: its budget holds it: its work has cost $25.00' }],
    [alpha({ owner: { ...alpha().owner, running: true, running_since: '2026-12-19T09:00:00.000Z' } }), { 'Next round': `Running since ${local('2026-12-19T09:00:00.000Z')}` }],
    [alpha({ owner: { ...alpha().owner, due_now: true } }), { 'Next round': 'Due now' }],
    [alpha({ owner: { ...alpha().owner, after_ship: false, every: '', hours: '', days: '', when_idle: false, next_due: null, last: null } }), { Schedule: 'only when you start a round', 'Next round': 'Only when you start one', 'Last round': 'None yet' }],
    [alpha({ owner: null, settings: off, type: 'standing', measure: null }), { Owner: 'None. Choose an agent in owner.agent below to give it one, which works towards it in rounds.', Type: 'Standing work, with no end', Measure: 'None', 'Standing approval': 'Off: every ticket its owner writes waits for you to set it ready', 'Ready or being built': '1, with no limit', 'Set ready by its owner': '2 in the last seven days, with no limit' }],
    [alpha({ budget: { ...alpha().budget, cap_usd: null, hold_above: null, held: true, why: 'claude\'s weekly usage is 90% used', clears_at: '2026-12-21T00:00:00.000Z', cost_usd: 30 } }), { Cap: 'None', 'Hold above': 'None', Held: `Yes: claude's weekly usage is 90% used, until ${local('2026-12-21T00:00:00.000Z')}`, 'Cost so far': '$30.00 in the last seven days' }],
  ];
  for (const [it, want] of cases) {
    const p = await opened([], boardOf(TICKETS, { initiatives: [it] }));
    const f = facts(p);
    for (const [k, v] of Object.entries(want)) assert.equal(f[k], v, k);
    if (!it.owner) assert.ok(!('Agent' in f));
    if (it.type === 'standing') assert.ok(!('Done when' in f));
  }
});

test('0797 AC1: the view closes when its initiative is chosen again, All tickets is, Close is or it ends', async () => {
  const p = await opened();
  pick(p, 'Alpha');
  assert.equal(view(p).hidden, true);
  pick(p, 'Alpha');
  pick(p, 'All');
  assert.equal(view(p).hidden, true);
  pick(p, 'Alpha');
  p.press(buttonIn(p, view(p), 'Close'));
  assert.equal(view(p).hidden, true);
  assert.equal(bar(p).children[0].attrs['aria-pressed'], 'true', 'All tickets again');
  pick(p, 'Alpha');
  p.board = boardOf(TICKETS, { initiatives: [alpha({ status: 'done' })] });
  p.timers.shift()();
  await p.settle();
  assert.equal(view(p).hidden, true, 'it ended');
});

test('0797 AC1: statusData gives each initiative its last rounds, how much of its standing approval is used and the agents its owner can be', () => {
  const r = repoWith({ 'alpha.md': owned({ ready: 'on' }) });
  r.write('0005-x.md', 'id: "0005"\ntitle: Five\nstatus: ready\nsize: S\nrisk: low\ninitiative: alpha', `## Notes\n- Set ready by the owner of initiative "alpha" under its standing approval (${new Date(Date.now() - 3600e3).toISOString().slice(0, 16).replace('T', ' ')} UTC).\n`);
  r.write('0006-x.md', 'id: "0006"\ntitle: Six\nstatus: draft\nsize: S\nrisk: low\ninitiative: alpha', '## Notes\n');
  r.g('add', '-A'); r.g('commit', '-qm', 'alpha');
  fs.mkdirSync(ownersDir(r.dir), { recursive: true });
  addRound(r.dir, 'alpha', { started: '2026-12-19T10:00:00.000Z', finished: '2026-12-19T10:05:00.000Z', result: 'ok', why: null, decided: 'one more', tickets: ['0006'] });
  const a = statusData(r.dir).initiatives.find(i => i.id === 'alpha');
  assert.deepEqual(a.rounds, [{ started: '2026-12-19T10:00:00.000Z', finished: '2026-12-19T10:05:00.000Z', result: 'ok', why: null, decided: 'one more', tickets: ['0006'] }]);
  assert.deepEqual(a.approval, { open: 1, set_ready_this_week: 1 });
  for (const agent of ['claude', 'codex', 'cursor']) assert.ok(a.agents.includes(agent), agent);
});

// ---------- AC2: its settings ----------

test('0797 AC2: the view lists every setting in its settings with its explanation and a control that fits it, a new one included', async () => {
  const settings = [...settingsOf(FM), { key: 'owner.later', value: 'x', type: 'text', choices: null, blank: true, about: 'A setting a later ticket adds.' }];
  const p = await opened([], boardOf(TICKETS, { initiatives: [alpha({ settings })] }));
  const names = p.all(view(p)).filter(n => n.className === 'name').map(n => n.textContent);
  assert.deepEqual(names, settings.map(s => s.key));
  for (const s of settings) assert.ok(p.all(rowOf(p, s.key)).some(n => n.className === 'desc' && n.textContent === s.about), s.key);
  const kind = key => { const c = controlIn(p, rowOf(p, key)); return (c.attrs || {}).role === 'switch' ? 'switch' : c.tagName === 'button' ? 'remove' : c.tagName; };
  for (const key of ['owner.after_ship', 'owner.when_idle', 'owner.ready']) assert.equal(kind(key), 'switch', key);
  for (const key of ['status', 'type', 'owner.effort', 'owner.agent', 'measure.direction']) assert.equal(kind(key), 'select', key);
  for (const key of ['title', 'owner.every', 'owner.hours', 'owner.max_open', 'budget.weekly_cost', 'owner.later']) assert.equal(kind(key), 'input', key);
  assert.equal(kind('measure'), 'remove');
  const effort = controlIn(p, rowOf(p, 'owner.effort'));
  assert.deepEqual(effort.children.map(o => o.value), ['', 'low', 'medium', 'high', 'xhigh', 'max']);
  assert.equal(effort.value, 'high');
  assert.deepEqual(controlIn(p, rowOf(p, 'owner.agent')).children.map(o => [o.value, o.textContent]), [['', 'No owner'], ['claude', 'claude'], ['codex', 'codex'], ['cursor', 'cursor']]);
  assert.equal(controlIn(p, rowOf(p, 'owner.every')).value, '6h');
  assert.equal(controlIn(p, rowOf(p, 'owner.after_ship')).attrs['aria-checked'], 'true');
  assert.equal(controlIn(p, rowOf(p, 'owner.later')).value, 'x');
});

test('0797 AC2: changing a setting sends it to speck initiative set, and a refusal shows beside it with the control as it was', async () => {
  const p = await opened([{ status: 200, body: { ok: true } }, { status: 400, body: { error: 'owner.every must be a whole number of hours or days, such as 6h, 1d or 7d, or "" for none on a timer. Nothing changed.' } }, { status: 400, body: { error: 'Nope. Nothing changed.' } }]);
  const every = rowOf(p, 'owner.every'), input = controlIn(p, every);
  input.value = '1d';
  p.press(buttonIn(p, every, 'Save'));
  await p.settle();
  assert.equal(p.sent[0].url, '/api/initiatives/alpha/settings/owner.every');
  assert.equal(p.sent[0].opts.method, 'POST');
  assert.equal(p.sent[0].opts.body, '1d');
  assert.equal(p.sent[0].opts.headers['X-Speck-Token'], 'k3y');
  assert.equal(badIn(p, every).hidden, true);
  input.value = '5x';
  input.listeners.keydown({ key: 'Enter' });
  await p.settle();
  assert.equal(p.sent[1].opts.body, '5x');
  assert.equal(badIn(p, every).hidden, false);
  assert.match(badIn(p, every).textContent, /whole number of hours or days/);
  assert.equal(input.value, '6h', 'back to the setting as it is');
  const effort = rowOf(p, 'owner.effort'), list = controlIn(p, effort);
  list.value = 'max';
  list.listeners.change();
  await p.settle();
  assert.equal(p.sent[2].url, '/api/initiatives/alpha/settings/owner.effort');
  assert.equal(badIn(p, effort).textContent, 'Nope. Nothing changed.');
  assert.equal(list.value, 'high');
  assert.equal(badIn(p, every).hidden, false, 'each refusal stays beside its own control');
});

test('0797 AC2: a value being typed isn\'t replaced as the board changes, and an unreachable panel is said', async () => {
  const board = boardOf(TICKETS, { initiatives: [alpha()] });
  const p = await opened([{ status: 0, body: null }], board);
  const row = rowOf(p, 'owner.hours'), input = controlIn(p, row);
  input.value = '09:00-17:00';
  p.timers.shift()?.();
  await p.settle();
  assert.equal(input.value, '09:00-17:00');
  p.press(buttonIn(p, row, 'Save'));
  await p.settle();
  assert.match(badIn(p, row).textContent, /Couldn't reach speck panel, so nothing changed/);
});

test('0797 AC2: the panel runs speck initiative set, which changes and commits the setting, or refuses it and changes nothing', async () => {
  Object.assign(process.env, gitEnv); // the command it runs commits, as the panel's does with your own git identity
  const r = repoWith({ 'alpha.md': owned() });
  r.g('add', '-A'); r.g('commit', '-qm', 'alpha');
  const file = path.join(r.idir, 'alpha.md'), before = () => fs.readFileSync(file, 'utf8');
  const ok = await panelInitiativeSet(r.dir, 'alpha', 'owner.every', '6h');
  assert.equal(ok.status, 200, JSON.stringify(ok.body));
  assert.equal(readInitiatives(r.dir)[0].owner.every, '6h');
  assert.equal(r.g('show', '-s', '--format=%s', 'HEAD'), 'speck: initiative alpha: owner.every changed');
  const was = before(), head = r.g('rev-parse', 'HEAD');
  for (const [key, value, re] of [['owner.every', '5x', /6h, 1d or 7d.*Nothing changed/], ['owner.nope', 'x', /has no setting "owner.nope"/], ['owner.every', 'a\nb', /one line/]]) {
    const no = await panelInitiativeSet(r.dir, 'alpha', key, value);
    assert.equal(no.status, 400, key);
    assert.match(no.body.error, re, key);
    assert.doesNotMatch(no.body.error, /\n\s+at /);
  }
  assert.equal(before(), was);
  assert.equal(r.g('rev-parse', 'HEAD'), head);
});

test('0797 AC2: the board page gets the panel\'s key, and the panel changes a setting only for a request with it', async t => {
  const r = repoWith({ 'alpha.md': owned() });
  r.g('add', '-A'); r.g('commit', '-qm', 'alpha');
  const panel = await startPanel(r.dir, ['--port', String(await freePort())]), port = panel.port;
  t.after(() => stop(panel));
  const html = (await request(port, { pathName: '/board' })).body;
  const key = (html.match(/<meta name="speck-token" id="speck-token" content="([0-9a-f]+)">/) || [])[1];
  assert.ok(key, 'the key is on the page');
  const no = await post(port, '/api/initiatives/alpha/settings/owner.every', { token: 'wrong', body: '6h' });
  assert.equal(no.status, 403);
  const yes = await post(port, '/api/initiatives/alpha/settings/owner.every', { token: key, body: '6h' });
  assert.equal(yes.status, 200, yes.body);
  assert.equal(readInitiatives(r.dir)[0].owner.every, '6h');
  const bad = await post(port, '/api/initiatives/alpha/settings/owner.every', { token: key, body: 'soon' });
  assert.equal(bad.status, 400);
  assert.match(JSON.parse(bad.body).error, /6h, 1d or 7d/);
});

// ---------- AC3: a standing approval is asked first ----------

test('0797 AC3: turning the standing approval on asks first, saying what the owner will then do, and Cancel sends nothing', async () => {
  const off = settingsOf({ ...FM, owner: { ...FM.owner, ready: 'off' } });
  const p = await opened([], boardOf(TICKETS, { initiatives: [alpha({ settings: off })] }));
  const row = rowOf(p, 'owner.ready'), sw = controlIn(p, row), ask = p.all(row).find(n => n.className === 'iv-ask');
  assert.equal(sw.attrs['aria-checked'], 'false');
  p.press(sw);
  await p.settle();
  assert.equal(p.sent.length, 0, 'nothing is sent before you say yes');
  assert.equal(ask.hidden, false);
  assert.match(ask.textContent, /Turn the standing approval on\? Alpha goal's owner will then set the tickets it writes for it ready itself, without asking you, of any kind and risk/);
  p.press(buttonIn(p, ask, 'Cancel'));
  assert.equal(ask.hidden, true);
  assert.equal(p.sent.length, 0);
  p.press(sw);
  p.press(buttonIn(p, ask, 'Turn it on'));
  await p.settle();
  assert.deepEqual([p.sent[0].url, p.sent[0].opts.body], ['/api/initiatives/alpha/settings/owner.ready', 'on']);
});

test('0797 AC3: turning it off, or another switch on, isn\'t asked', async () => {
  const p = await opened();
  p.press(controlIn(p, rowOf(p, 'owner.ready')));
  await p.settle();
  assert.deepEqual([p.sent[0].url, p.sent[0].opts.body], ['/api/initiatives/alpha/settings/owner.ready', 'off']);
  p.press(controlIn(p, rowOf(p, 'owner.after_ship')));
  await p.settle();
  assert.deepEqual([p.sent[1].url, p.sent[1].opts.body], ['/api/initiatives/alpha/settings/owner.after_ship', 'false']);
});

// ---------- AC4: its rounds ----------

const roundList = p => p.all(view(p)).filter(n => n.className === 'iv-round');
test('0797 AC4: the view lists its last ten rounds with their date, what each decided and links to its tickets', async () => {
  const p = await opened([], boardOf(TICKETS, { initiatives: [alpha({ rounds: [...ROUNDS, ...ROUNDS.slice(0, 2)] })] }));
  const rows = roundList(p);
  assert.equal(rows.length, 10);
  assert.equal(rows[0].children[0].textContent, `${local(ROUNDS[0].started)} · done`);
  assert.equal(rows[0].children[1].textContent, 'Decided: step 0');
  assert.equal(rows[1].children[0].textContent, `${local(ROUNDS[1].started)} · failed`);
  assert.equal(rows[1].children[1].textContent, 'the owner ended with exit code 3');
  assert.equal(rows[1].children[2].textContent, 'Decided: it left no note of what it decided');
  assert.equal(rows[0].children.at(-1).textContent, 'Tickets: 0011, 0012');
  assert.equal(rows[2].children.at(-1).textContent, 'Tickets: none');
  const links = p.all(rows[0]).filter(n => n.tagName === 'a');
  assert.deepEqual(links.map(a => [a.textContent, a.href]), [['0011', './'], ['0012', './']]);
  const session = storage(), q = await opened([], boardOf(TICKETS, { initiatives: [alpha()] }), { sessionStorage: session });
  p.all(roundList(q)[0]).filter(n => n.tagName === 'a')[1].listeners.click({});
  assert.deepEqual(JSON.parse(session.getItem('speck-open-ticket')), { id: '0012', from: 'board' });
  const none = await opened([], boardOf(TICKETS, { initiatives: [alpha({ rounds: [] })] }));
  assert.match(view(none).textContent, /No rounds yet\./);
});

test('0797 AC4: a ticket link from the board opens that ticket in the panel', async () => {
  const s = storage();
  s.setItem('speck-open-ticket', JSON.stringify({ id: '0012', from: 'board' }));
  const p = fakePage([{ tickets: [T('0011', 'draft'), T('0012', 'ready', { title: 'Pick a colour' })], ideas: [] }], { sessionStorage: s });
  await p.settle();
  assert.equal(p.byId('full-ticket').hidden, false);
  assert.ok(p.all(p.byId('full-ticket')).some(n => n._text === 'Pick a colour'));
  assert.equal(s.m.has('speck-open-ticket'), false);
});

test('0797 AC4: Start a round now starts one, says so, and says why when it can\'t', async () => {
  const p = await opened([{ status: 200, body: { ok: true, message: 'Round started.' } }, { status: 409, body: { error: 'A round of initiative "alpha" is already running, so another wasn\'t started.' } }]);
  const start = buttonIn(p, view(p), 'Start a round now'), said = () => p.all(view(p)).find(n => n.className === 'iv-said').textContent;
  assert.equal(start.disabled, false);
  p.press(start);
  await p.settle();
  assert.deepEqual([p.sent[0].url, p.sent[0].opts.method, p.sent[0].opts.headers['X-Speck-Token']], ['/api/initiatives/alpha/round', 'POST', 'k3y']);
  assert.equal(said(), 'Round started.');
  p.press(start);
  await p.settle();
  assert.match(said(), /already running/);
  for (const [it, re] of [[alpha({ owner: null }), /no owner/], [alpha({ owner: { ...alpha().owner, running: true } }), /A round is running/]]) {
    const q = await opened([], boardOf(TICKETS, { initiatives: [it] }));
    assert.equal(buttonIn(q, view(q), 'Start a round now').disabled, true);
    assert.match(q.all(view(q)).find(n => n.className === 'iv-said').textContent, re);
  }
});

test('0797 AC4: the panel starts a round of an active initiative with an owner, and refuses one it can\'t start', () => {
  const r = repoWith({ 'alpha.md': owned(), 'beta.md': initiative({ id: '"beta"', title: '"Beta"' }), 'gone.md': initiative({ id: '"gone"', status: 'dropped', owner: '\n  agent: claude' }) });
  r.g('add', '-A'); r.g('commit', '-qm', 'all');
  const launched = [], launch = (repo, at, id) => launched.push(id), opts = { launch, installed: () => true };
  const ok = panelInitiativeRound(r.dir, 'alpha', opts);
  assert.equal(ok.status, 200);
  assert.deepEqual(launched, ['alpha']);
  for (const [id, status, re] of [['beta', 409, /has no owner/], ['gone', 409, /only an active one has rounds/], ['nope', 404, /No initiative "nope"/]]) {
    const no = panelInitiativeRound(r.dir, id, opts);
    assert.equal(no.status, status, id);
    assert.match(no.body.error, re, id);
  }
  fs.mkdirSync(ownersDir(r.dir), { recursive: true });
  fs.writeFileSync(path.join(ownersDir(r.dir), 'running.json'), JSON.stringify({ initiative: 'alpha', token: 't', pid: process.pid, started: new Date().toISOString(), tickets: [] }));
  const busy = panelInitiativeRound(r.dir, 'alpha', opts);
  assert.equal(busy.status, 409);
  assert.match(busy.body.error, /already running/);
  assert.deepEqual(launched, ['alpha'], 'nothing more was started');
});

test('0797 AC4: the panel refuses a round whose owner can\'t start, such as one whose program isn\'t installed, and starts nothing', () => {
  const r = repoWith({ 'alpha.md': owned() });
  r.g('add', '-A'); r.g('commit', '-qm', 'alpha');
  const launched = [], launch = (repo, at, id) => launched.push(id);
  const asked = [], no = panelInitiativeRound(r.dir, 'alpha', { launch, installed: cmd => { asked.push(cmd); return false; } });
  assert.equal(no.status, 409);
  assert.match(no.body.error, /The owner can't start, so no round was started: claude isn't installed here \(it isn't on the PATH\)\. Install it, or choose another agent in owner\.agent\./);
  assert.deepEqual(asked, ['claude']);
  const path0 = process.env.PATH, empty = fs.mkdtempSync(path.join(path.dirname(r.dir), 'no-bin-'));
  for (const dir of path0.split(path.delimiter)) if (!fs.existsSync(path.join(empty, 'git')) && fs.existsSync(path.join(dir, 'git'))) fs.symlinkSync(path.join(dir, 'git'), path.join(empty, 'git'));
  process.env.PATH = empty; // the real check, on a PATH with git but no claude on it
  try { assert.match(panelInitiativeRound(r.dir, 'alpha', { launch }).body.error, /claude isn't installed here/); }
  finally { process.env.PATH = path0; }
  assert.deepEqual(launched, [], 'nothing was started');
});

test('0797 AC4: a round records what it decided, and an older one\'s is read from its entry', () => {
  const r = repoWith({ 'alpha.md': owned() });
  r.g('add', '-A'); r.g('commit', '-qm', 'alpha');
  assert.equal(round(r, 'ok').status, 0);
  assert.equal(readRounds(r.dir, 'alpha')[0].decided, 'one more ticket');
  const raw = '---\nid: x\n---\n## Goal\nG\n\n## Rounds\n\n### 2026-12-19 10:00 UTC · done\n- Read: a\n- Decided: older one\n- Tickets: none\n\n### 2026-12-18 10:00 UTC · failed\n- Why: it broke\n- Read: b\n- Decided: oldest\n- Tickets: none\n\n## Other\n- Decided: not a round\n';
  assert.deepEqual([...decidedByHeading(raw)], [['2026-12-19 10:00 UTC', 'older one'], ['2026-12-18 10:00 UTC', 'oldest']]);
  fs.writeFileSync(path.join(r.idir, 'alpha.md'), fs.readFileSync(path.join(r.idir, 'alpha.md'), 'utf8') + '\n## Rounds\n\n### 2026-12-01 09:30 UTC · done\n- Decided: from the file\n');
  for (let n = 0; n < 12; n++) addRound(r.dir, 'alpha', { started: `2026-11-${two(10 + n)}T09:30:00.000Z`, result: 'ok', tickets: [] });
  addRound(r.dir, 'alpha', { started: '2026-12-01T09:30:20.000Z', result: 'ok', tickets: [7] });
  const shown = lastRounds(r.dir, 'alpha');
  assert.equal(shown.length, ROUNDS_SHOWN);
  assert.equal(shown[0].decided, 'one more ticket');
  assert.deepEqual([shown[1].decided, shown[1].tickets], ['from the file', ['0007']]);
  assert.equal(shown[2].decided, null);
});

// ---------- AC5 ----------

test('0797 AC5: the view fills a phone\'s width, and a project with no initiatives shows the board as it is today', async () => {
  const css = fs.readFileSync(path.join(ROOT, 'templates', 'initiative-view.css'), 'utf8');
  const phone = css.match(/@media \(max-width: 599\.98px\) \{([\s\S]*?)\n\}/);
  assert.ok(phone, 'a rule for a phone\'s width');
  assert.match(phone[1], /#initiative-view \{[^}]*width: 100%/);
  assert.match(css, /#initiative-view \{[^}]*width: min\(34rem, 100%\)/, 'never wider than the screen');
  for (const initiatives of [undefined, []]) {
    const p = boardView([boardOf(TICKETS, { initiatives })]);
    await p.settle();
    assert.equal(view(p).hidden, true);
    assert.equal(view(p).children.length, 0);
    assert.equal(bar(p).hidden, true);
  }
});
