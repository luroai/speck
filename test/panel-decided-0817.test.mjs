import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { T } from './support/panel.mjs';
import { D, board, buttons, rows, openList } from './support/decided.mjs';

// ---------- 0817: Decided for you says who made each decision ----------

const of = (p, root, cls) => p.all(root).filter(n => (n.className || '').split(' ').includes(cls));
const text = (p, root, cls) => of(p, root, cls).map(n => n.textContent);
const facts = (p, row) => of(p, row, 'decided-fact').map(n => n.children.map(c => c.textContent));
const opened = async (tickets, decided) => { const p = board(tickets, decided); await openList(p); return p; };
const refresh = async p => { await p.timers.shift()(); await p.settle(); };
const DIRECTOR = (id, o = {}) => D(id, { by: 'director', why: 'It is cheaper.', ...o });
const ASKED = (o = {}) => DIRECTOR('exports#2', { title: 'Better exports', initiative: 'exports', number: 2, ...o });
const OWNER = (id, o = {}) => D(id, { by: 'owner', initiative: 'exports', option: 'Set it ready under initiative "exports"\'s standing approval', question: null, other_options: [], ...o });
const OWN_INTRO = 'I went with my recommendation. You can change any you\'d have called differently.';
const intro = p => text(p, p.byId('decided'), 'decided-bubble')[0];
const line = p => text(p, p.byId('decided-open'), 'decided-say')[0];

test('0817 AC1: each row says who made the call', async () => {
  const p = await opened([], [D('0001'), DIRECTOR('0002'), OWNER('0003'), D('0004', { by: null })]);
  assert.deepEqual(rows(p).map(r => text(p, r, 'decided-who')[0]), ['Decided by speck', 'Decided by the director', 'Decided by the owner of initiative "exports"', 'Decided by speck']);
});

test('0817 AC1: speck\'s own goes by the name you gave it', async () => {
  const p = board([], [D('0001'), DIRECTOR('0002')], {}, { foreman: { name: 'Virgil', state: 'off' } });
  await openList(p);
  assert.deepEqual(rows(p).map(r => text(p, r, 'decided-who')[0]), ['Decided by Virgil', 'Decided by the director']);
});

test('0817 AC1: a `by` the panel doesn\'t know is never shown as speck\'s', async () => {
  for (const by of ['auditor', 'speck', 'constructor', '__proto__', ' ', 7, {}, false]) {
    const p = await opened([], [D('0001', { by, criteria_changed: true })]);
    const [row] = rows(p);
    assert.match(text(p, row, 'decided-who')[0], /^Decided by someone this panel doesn't know/, String(by));
    assert.match(text(p, row, 'decided-says')[0], /^Someone this panel doesn't know/);
    assert.doesNotMatch(`${line(p)} ${intro(p)}`, /\b(I|my|mine)\b/);
  }
  const p = await opened([], [D('0001', { by: 'auditor' })]);
  assert.match(text(p, rows(p)[0], 'decided-who')[0], /"auditor"/);
});

test('0817 AC1: an owner\'s row names no option it went with, and copes with no initiative', async () => {
  const p = await opened([], [OWNER('0001'), OWNER('0002', { initiative: undefined })]);
  assert.deepEqual(facts(p, rows(p)[0]), [['Decision', 'Set it ready under initiative "exports"\'s standing approval']]);
  assert.equal(text(p, rows(p)[1], 'decided-who')[0], 'Decided by the owner of an initiative');
});

test('0817 AC2: a director\'s row shows its reason as plain text, and a row with none has no Why', async () => {
  const p = await opened([], [DIRECTOR('0001', { why: '<b>Cheaper</b>', other_options: ['B'] }), ...['', '  ', null, undefined, 3].map(why => DIRECTOR('0002', { why })), D('0003')]);
  assert.deepEqual(facts(p, rows(p)[0]), [['Went with', 'Option of 0001'], ['Not chosen', 'B'], ['Why', '<b>Cheaper</b>']]);
  for (const row of rows(p).slice(1)) assert.deepEqual(facts(p, row).map(f => f[0]), ['Went with']);
});

test('0817 AC2: a director\'s answer to an owner\'s question names the initiative, with no Change button', async () => {
  const p = await opened([T('0001', 'approved')], [ASKED({ sets: { setting: 'owner.max_open', from: 3, to: 4, made: true } }), DIRECTOR('0001')]);
  const [asked] = rows(p);
  assert.equal(text(p, asked, 'decided-who')[0], 'Decided by the director, answering the owner of initiative "exports"');
  assert.deepEqual(facts(p, asked).slice(1), [['Why', 'It is cheaper.'], ['Raised', 'owner.max_open from 3 to 4']]);
  assert.equal(buttons(p, 'Change').length, 1);
  assert.ok(!p.all(asked).includes(buttons(p, 'Change')[0]), 'only the ticket\'s row has it');
});

test('0817 AC3: the words stay as they are when every call is speck\'s own', async () => {
  const p = await opened([], [D('0001'), D('0002')]);
  assert.equal(line(p), 'I made 2 calls for you this week');
  assert.equal(intro(p), OWN_INTRO);
});

test('0817 AC3: otherwise they claim only speck\'s own, and offer a change only where there\'s a Change button', async () => {
  const mixed = await opened([T('0001', 'approved')], [D('0001'), DIRECTOR('0002')]);
  assert.equal(line(mixed), '2 calls made for you this week');
  assert.equal(intro(mixed), 'Each call says who made it. On mine, I went with my recommendation. You can change any that has a Change button.');
  const none = await opened([], [ASKED()]);
  assert.equal(line(none), '1 call made for you this week');
  assert.equal(intro(none), 'Each call says who made it.');
});

test('0817 AC3: both are redrawn when who made the calls changes but their number doesn\'t', async () => {
  const decided = [D('0001')], p = await opened([], decided);
  decided[0] = DIRECTOR('0001');
  await refresh(p);
  assert.equal(line(p), '1 call made for you this week');
  assert.equal(intro(p), 'Each call says who made it.');
  assert.equal(text(p, rows(p)[0], 'decided-who')[0], 'Decided by the director');
  const drawn = [p.byId('decided-open').children[0], rows(p)[0]];
  await refresh(p);
  assert.deepEqual([p.byId('decided-open').children[0] === drawn[0], rows(p)[0] === drawn[1]], [true, true], 'and left alone when nothing changes');
});

test('0817 AC4: a changed criterion is said to be speck\'s only on its own call', async () => {
  const says = async (d, t) => { const p = await opened([T('0001', 'approved', t)], [{ ...d, criteria_changed: true }]); return text(p, rows(p)[0], 'decided-says')[0]; };
  const changes = { criteria_changes: [{ n: 2, change: 'changed', before: 'Was.', now: 'Now.' }] }, waits = ', so this one waits for you at Ship.';
  assert.equal(await says(D('0001'), changes), `I changed criterion 2${waits}`);
  assert.equal(await says(DIRECTOR('0001'), changes), `The director changed criterion 2${waits}`);
  assert.equal(await says(OWNER('0001'), changes), `The owner of initiative "exports" changed criterion 2${waits}`);
  assert.equal(await says(DIRECTOR('0001'), { ...changes, criteria_decided: true, auto_ship: true }), 'The director changed criterion 2 after a recorded decision, so this one still ships by itself.');
  assert.equal(await says(DIRECTOR('0001'), { ...changes, criteria_decided: null }), 'The director changed criterion 2.');
});

test('0817 AC4: speck\'s sheepish face is only beside its own change', async () => {
  const p = await opened([], [D('0001', { criteria_changed: true }), DIRECTOR('0002', { criteria_changed: true })]);
  assert.deepEqual(rows(p).map(r => p.all(r).filter(n => n.attrs?.['data-mood']).length), [1, 0]);
});

test('0817 AC5: Change opens the pack of anyone\'s approved ticket, and the days keep the order given', async () => {
  const now = new Date().toISOString();
  const p = await opened([T('0002', 'approved')], [DIRECTOR('0001', { at: now }), OWNER('0002', { at: now }), D('0003')]);
  const [listed] = of(p, p.byId('decided'), 'decided-list');
  assert.deepEqual(listed.children.map(c => (/decided-day/.test(c.className) ? c.textContent : text(p, c, 'id')[0])), ['Today', '0001', '0002', 'Earlier', '0003']);
  p.press(buttons(p, 'Change')[0]);
  await p.settle();
  assert.equal(p.byId('decided').hidden, true);
  assert.ok(p.answers.includes('/api/tickets/0002/pack'));
});
