import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0784: work streams: the setting, a ticket's stream in the commands, and the board and panel split by stream, on a
// stand-in DOM.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { T, ROOT, fm, panelRepo, fakePage } from './support/panel.mjs';
import { ago, boardOf, boardView, cards, columns, everyStatus, part } from './support/board-view.mjs';
import { STREAM_COLOURS, streamsOf, streamLint } from '../scripts/streams.mjs';
import { parseConfig, parseTicket } from '../scripts/core.mjs';
import { statusData } from '../scripts/speck.mjs';

const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const YAML = 'streams:\n  tests:\n    name: Test runs\n    colour: purple\n  product:\n    name: Product\n';
const STREAMS = streamsOf(parseConfig(YAML));
const has = (n, cls) => (n.className || '').split(' ').includes(cls);

function streamRepo(yaml = YAML) {
  const r = panelRepo(), config = path.join(r.dir, 'speck', 'config.yml');
  fs.appendFileSync(config, `\n${yaml}`);
  const fieldOf = file => parseTicket(fs.readFileSync(file, 'utf8')).fm.stream;
  return { ...r, config, fieldOf };
}
const tickets = r => fs.readdirSync(path.join(r.dir, 'speck', 'tickets')).filter(f => f.endsWith('.md'));

test('0784 AC1: streams are read in the order listed, with the id for a missing name and no colour for an unknown one', () => {
  assert.deepEqual(STREAMS, [{ id: 'tests', name: 'Test runs', colour: 'purple' }, { id: 'product', name: 'Product', colour: '' }]);
  assert.deepEqual(streamsOf(parseConfig('streams:\n  a:\n  b:\n    colour: mauve\n  constructor:\n    name: Odd\n  2:\n    name: No\n  __proto__:\n    name: No\n')),
    [{ id: 'a', name: 'a', colour: '' }, { id: 'b', name: 'b', colour: '' }, { id: 'constructor', name: 'Odd', colour: '' }]);
  for (const none of ['', 'streams:', 'streams: {}', 'streams: []', 'streams: product']) assert.deepEqual(streamsOf(parseConfig(none)), [], none);
});

test('0784 AC1: each colour is one of the panel\'s own, in both looks', () => {
  const css = read('templates/panel-base.css');
  for (const c of STREAM_COLOURS) {
    const name = css.match(new RegExp(`\\.stream-${c} \\{ --stream: var\\((--[a-z-]+)\\)`))?.[1];
    assert.ok(name, c);
    assert.ok(css.split(`${name}: #`).length >= 3, `${name} in both looks`);
  }
});

test('0784 AC1: speck set gives a ticket a listed stream, clears it, and refuses any other without changing the ticket', () => {
  const r = streamRepo();
  const ok = r.run('set', '0001', 'stream', 'product');
  assert.equal(ok.status, 0, ok.stderr);
  assert.equal(r.fieldOf(r.file), 'product');
  const before = fs.readFileSync(r.file, 'utf8');
  for (const id of ['nope', 'constructor', '__proto__', 'Product']) {
    const no = r.run('set', '0001', 'stream', id);
    assert.equal(no.status, 1, id);
    assert.match(no.stderr, /isn't one of this project's streams.*tests, product/);
    assert.doesNotMatch(no.stderr, /\n\s+at /);
    assert.equal(fs.readFileSync(r.file, 'utf8'), before);
  }
  assert.equal(r.run('set', '0001', 'stream', '').status, 0);
  assert.equal(r.fieldOf(r.file), '');
  const none = panelRepo().run('set', '0001', 'stream', 'product');
  assert.equal(none.status, 1);
  assert.match(none.stderr, /lists none/);
});

test('0784 AC1: the ready check refuses a stream the project doesn\'t list, and warns about one with no name or an unknown colour', () => {
  const cfg = parseConfig('streams:\n  a:\n    colour: mauve\n  b:\n    name: B\n');
  assert.equal(streamLint({ stream: 'gone' }, cfg).errors.length, 1);
  assert.deepEqual([streamLint({ stream: 'a' }, cfg).errors.length, streamLint({ stream: 'a' }, cfg).warnings.length], [0, 2]);
  for (const t of [{ stream: 'b' }, { stream: '' }, {}]) assert.deepEqual(streamLint(t, cfg), { errors: [], warnings: [] });
  const r = streamRepo();
  r.write('0002-x.md', fm({ id: '"0002"', stream: 'gone' }));
  const check = r.run('check', '0002');
  assert.equal(check.status, 1);
  assert.match(check.stdout, /✗ stream "gone"/);
});

test('0784 AC3: speck new puts a ticket in a stream, and makes none for a stream that isn\'t listed, is blank or is given twice', () => {
  const r = streamRepo();
  const made = r.run('new', 'Nightly run', '--stream=tests');
  assert.equal(made.status, 0, made.stderr);
  const file = path.resolve(r.dir, made.stdout.trim());
  assert.equal(r.fieldOf(file), 'tests');
  assert.equal(parseTicket(fs.readFileSync(file, 'utf8')).fm.title, 'Nightly run');
  const plain = r.run('new', 'No stream');
  assert.equal(r.fieldOf(path.resolve(r.dir, plain.stdout.trim())), '');
  const n = tickets(r).length;
  for (const bad of [['--stream=nope'], ['--stream='], ['--stream'], ['--stream=tests', '--stream=product']]) {
    const no = r.run('new', 'Refused', ...bad);
    assert.equal(no.status, 1, bad.join(' '));
    assert.match(no.stderr, /stream/);
  }
  assert.equal(tickets(r).length, n);
});

test('0784 AC3: speck status and its JSON show each ticket\'s stream, and say nothing of streams where there are none', () => {
  const r = streamRepo();
  r.write('0002-x.md', fm({ id: '"0002"', title: 'Nightly', stream: 'tests' }));
  const plain = r.run('status').stdout;
  assert.match(plain, /0002 .*Nightly {2}\[tests\]/);
  assert.doesNotMatch(plain, /0001 .*\[/);
  const out = statusData(r.dir);
  assert.deepEqual(out.streams, STREAMS);
  assert.deepEqual(Object.fromEntries(out.tickets.map(t => [t.id, t.stream])), { '0001': null, '0002': 'tests' });
  assert.equal('streams' in statusData(panelRepo().dir), false);
});

test('0784 AC3: the ticket skill puts a ticket in a stream with the command\'s own flag', () => {
  assert.match(read('skills/speck-ticket/SKILL.md'), /--stream=<id>/);
});

// ---------- the board ----------

const inStreams = list => list.map((t, i) => ({ ...t, stream: ['tests', 'product', null, 'removed'][i % 4] }));
const streamNodes = p => p.all(p.byId('board')).filter(n => has(n, 'stream'));
const shown = p => streamNodes(p).map(n => n.attrs['aria-label']);
const cellsOf = (p, n) => p.all(n).filter(x => has(x, 'cell'));

test('0784 AC2, AC4: the board has a row for each stream in order, then Other, each with every status column and its own counts', async () => {
  const list = inStreams(everyStatus(4));
  const p = boardView([boardOf(list, { streams: STREAMS })]);
  await p.settle();
  assert.deepEqual(shown(p), ['Test runs, 3', 'Product, 2', 'Other, 4'], 'a stream no longer listed is under Other');
  assert.deepEqual(p.all(p.byId('board')).filter(n => has(n, 'stream-col')).map(n => n.textContent), ['Draft', 'Ready', 'Building', 'Reviewing', 'Blocked', 'Approved']);
  const ids = streamNodes(p).map(row => cellsOf(p, row).map(c => cards(p, c).map(x => part(p, x, 'card-id').textContent)));
  assert.deepEqual(ids, [
    [['0100'], ['0200'], [], [], [], ['0600']],
    [['0101'], [], ['0300'], [], [], []],
    [['0102', '0103'], [], [], ['0400'], ['0500'], []]]);
  assert.deepEqual(streamNodes(p).map(row => cellsOf(p, row).map(c => part(p, c, 'cell-n').textContent).join('')), ['110001', '101000', '200110']);
  assert.ok(part(p, streamNodes(p)[0], 'stream-purple') && !p.all(streamNodes(p)[1]).some(n => /stream-(?!head|col)/.test(n.className || '')));
});

test('0784 AC2: rows stay with nothing in them, a shipping ticket is under Approved, and a stream called Other is its own', async () => {
  const streams = [...STREAMS, { id: 'other', name: 'Other', colour: '' }];
  const p = boardView([boardOf([T('0001', 'done', { stream: 'other', started: ago(9), ship: { running: true, started: ago(1) } }), T('0002', 'done', { stream: 'tests', finished: ago(1) })], { streams })]);
  await p.settle();
  assert.deepEqual(shown(p), ['Test runs, 0', 'Product, 0', 'Other, 1', 'Other, 0']);
  assert.equal(cards(p, cellsOf(p, streamNodes(p)[2])[5]).length, 1);
  assert.ok(has(streamNodes(p)[0], 'empty'));
});

test('0784 AC2: the board follows streams as they change, and has no rows with none set', async () => {
  const list = inStreams(everyStatus());
  const p = boardView([boardOf(list), boardOf(list, { streams: STREAMS }), boardOf(list, { streams: STREAMS.slice(1) }), boardOf(list)]);
  await p.settle();
  const next = async () => { p.timers.shift()(); await p.settle(); };
  assert.equal(columns(p).length, 6);
  assert.deepEqual(shown(p), []);
  await next();
  assert.deepEqual([columns(p).length, shown(p).length], [0, 3]);
  await next();
  assert.deepEqual(shown(p), ['Product, 2', 'Other, 6']);
  await next();
  assert.deepEqual([columns(p).length, shown(p).length, p.byId('board').className], [6, 0, '']);
});

test('0784 AC2: the panel\'s Build lane has a table of each stream\'s count in each status, and none with no streams', async () => {
  const list = inStreams(everyStatus(4));
  const p = fakePage([boardOf(list, { streams: STREAMS })]);
  await p.settle();
  const tableIn = page => page.byId('queue').children.filter(n => has(n, 'streams'));
  const rows = p.all(tableIn(p)[0]).filter(n => n.tagName === 'tr').map(r => r.children.map(c => c.textContent));
  assert.equal(p.byId('queue').children[0], tableIn(p)[0], 'first in the list');
  assert.deepEqual(rows, [['Stream', 'Draft', 'Ready', 'Building', 'Reviewing', 'Blocked', 'Approved'],
    ['Test runs', '1', '1', '0', '0', '0', '1'], ['Product', '1', '0', '1', '0', '0', '0'], ['Other', '2', '0', '0', '1', '1', '0']]);
  const q = fakePage([boardOf(list)]);
  await q.settle();
  assert.equal(tableIn(q).length, 0);
  // With nothing building, the lane still says so, under the table.
  const idle = fakePage([boardOf([T('0001', 'draft')], { streams: STREAMS })]);
  await idle.settle();
  assert.equal(tableIn(idle).length, 1);
  assert.match(idle.byId('queue').children[1].textContent, /Nothing building/);
});

// ---------- the docs ----------

test('0784 AC5: the brief\'s example, and the one in the settings file speck makes, are three streams speck reads', () => {
  const want = [['product', 'Product', 'blue'], ['data', 'Data runs', 'green'], ['tests', 'Test runs', 'purple']];
  const shape = text => streamsOf(parseConfig(text)).map(s => [s.id, s.name, s.colour]);
  assert.deepEqual(shape(read('docs/brief.md').match(/```yaml\n(streams:[\s\S]*?)```/)[1]), want);
  const config = read('templates/config.yml');
  assert.deepEqual(shape(config), [], 'none until you add some');
  assert.deepEqual(shape(config.replace(/^# (streams:| {2,})/gm, '$1')), want, 'and the example works once its marks are taken off');
});
