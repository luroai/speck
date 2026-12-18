import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0783: the full-screen board at /board, on a stand-in DOM, and how long each ticket has been in its status, from git.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { T, env, fm, good, panelRepo, startPanel, freePort, request, stop, fakePage, round } from './support/panel.mjs';
import { ago, boardOf, boardView, columns, column, cards, part, everyStatus } from './support/board-view.mjs';
import { statusTimes } from '../scripts/status-since.mjs';

const COLUMNS = ['Draft', 'Ready', 'Building', 'Reviewing', 'Blocked', 'Approved'];
const names = p => columns(p).map(c => c.attrs['aria-label'].split(',')[0]);

test('0783 AC1: Settings has a link that opens the full-screen board beside the page it is on', async () => {
  const p = fakePage([boardOf([T('0001', 'ready')])]);
  await p.settle();
  p.press(p.byId('settings-open'));
  await p.settle();
  const link = p.all(p.byId('settings')).find(n => n.id === 'board-open');
  assert.ok(link, 'the link');
  assert.equal(link.tagName, 'a');
  assert.equal(link.href, 'board', 'relative, so it also works under speck serve\'s /project/');
});

test('0783 AC1, AC4: a real panel serves the board at /board, at its own address and at its --url, read-only and with each ticket\'s time in its status', async t => {
  const r = panelRepo();
  const panel = await startPanel(r.dir, ['--port', String(await freePort()), '--url', 'https://board.example.test']);
  const { port } = panel;
  t.after(() => stop(panel));
  for (const host of [`127.0.0.1:${port}`, 'board.example.test']) {
    const page = await request(port, { pathName: '/board', host });
    assert.equal(page.status, 200, host);
    assert.match(page.body, /<div id="board"/);
    assert.doesNotMatch(page.body, /\{\{|data-token|settings/i, 'nothing left to fill in, no key to write with, and no settings');
    for (const [, file] of page.body.matchAll(/(?:href|src)="([^"]+\.(?:css|js))"/g)) {
      assert.doesNotMatch(file, /^\//, 'loaded from beside the page');
      assert.equal((await request(port, { pathName: `/${file}`, host })).status, 200, file);
    }
    const state = JSON.parse((await request(port, { pathName: '/api/state', host })).body);
    const times = JSON.parse((await request(port, { pathName: '/api/status-times', host })).body), [first] = state.tickets;
    assert.equal(times[first.id].status, first.status);
    assert.ok(Number.isFinite(Date.parse(times[first.id].since)), 'its time in its status');
  }
  assert.equal((await request(port, { pathName: '/board', host: 'other.example.test' })).status, 403);
});

test('0783 AC2: a column for each status in play, in order, and the ones with no tickets collapsed', async () => {
  const p = boardView([boardOf([...everyStatus(), T('0700', 'done', { finished: ago(5) }), T('0800', 'cancelled')])]);
  await p.settle();
  assert.deepEqual(names(p), COLUMNS);
  assert.ok(columns(p).every(c => !/\bempty\b/.test(c.className)));
  assert.equal(cards(p, p.byId('board')).length, 8, 'every ticket in play, and no finished one');
  const q = boardView([boardOf([T('0001', 'building', { started: ago(1) })])]);
  await q.settle();
  assert.deepEqual(columns(q).filter(c => !/\bempty\b/.test(c.className)).map(c => c.attrs['aria-label']), ['Building, 1']);
});

test('0783 AC2: with nothing in play, the board says so', async () => {
  const p = boardView([boardOf([T('0700', 'done', { finished: ago(5) })])]);
  await p.settle();
  assert.match(p.byId('board').textContent, /Nothing in play/);
});

test('0783 AC3: a card shows its id, title, status, time in that status and whether it needs you', async () => {
  const p = boardView([boardOf(everyStatus())]);
  await p.settle();
  const said = name => { const c = cards(p, column(p, name))[0]; return { id: part(p, c, 'card-id').textContent, title: part(p, c, 'card-title').textContent, status: part(p, c, 'card-status').textContent, time: part(p, c, 'card-time').textContent, needs: !!part(p, c, 'card-needs') }; };
  assert.deepEqual(said('Building'), { id: '0300', title: 'Build it', status: 'Building', time: '12 min', needs: false });
  assert.deepEqual(said('Reviewing'), { id: '0400', title: 'Review it', status: 'Reviewing', time: '5 min', needs: false });
  assert.deepEqual(said('Blocked'), { id: '0500', title: 'Ask about it', status: 'Blocked', time: '30 min', needs: true });
  assert.deepEqual(said('Approved'), { id: '0600', title: 'Ship it', status: 'Approved', time: '1 h', needs: true });
  assert.equal(said('Ready').time, '1 h 30 min');
  assert.equal(said('Draft').time, '2 d 2 h');
  assert.equal(part(p, cards(p, column(p, 'Blocked'))[0], 'card-needs').textContent, 'Needs you');
});

test('0783 AC3: a blocked ticket speck will answer doesn\'t need you, one being shipped says so, those that need you come first, and a missing time is a dash', async () => {
  const p = boardView([boardOf([
    T('0001', 'blocked', { foreman_will: true, status_since: 'nonsense' }), T('0002', 'blocked', { status_since: ago(1) }),
    T('0003', 'done', { started: ago(50), approved: ago(20), ship: { running: true, started: ago(2) } }),
  ])]);
  await p.settle();
  const [first, second] = cards(p, column(p, 'Blocked'));
  assert.equal(part(p, first, 'card-id').textContent, '0002');
  assert.ok(part(p, first, 'card-needs') && !part(p, second, 'card-needs'));
  assert.equal(part(p, second, 'card-time').textContent, '–');
  const shipping = cards(p, column(p, 'Approved'))[0];
  assert.equal(part(p, shipping, 'card-status').textContent, 'Shipping');
  assert.equal(part(p, shipping, 'card-time').textContent, '2 min');
});

test('0783 AC4: the board follows each change announced, and keeps the last one while it can\'t be read', async () => {
  const p = boardView([boardOf([T('0001', 'ready')]), boardOf([T('0001', 'building', { started: ago(1) })]), new Error('gone')]);
  await p.settle();
  assert.equal(column(p, 'Ready').attrs['aria-label'], 'Ready, 1');
  p.timers.shift()(); await p.settle();
  assert.equal(column(p, 'Building').attrs['aria-label'], 'Building, 1');
  p.timers.shift()(); await p.settle();
  await p.elapse(10000);
  assert.equal(p.byId('board-notice').hidden, false);
  assert.match(p.byId('board-notice').textContent, /last/i);
  assert.equal(column(p, 'Building').attrs['aria-label'], 'Building, 1');
});

test('0783 AC4: an untouched page reloads when the panel\'s own code has changed', async () => {
  let reloads = 0;
  const p = boardView([boardOf([], { page: 'a' }), boardOf([], { page: 'a' }), boardOf([], { page: 'b' })], { location: { reload: () => { reloads++; } } });
  await p.settle();
  p.timers.shift()(); await p.settle();
  assert.equal(reloads, 0);
  p.timers.shift()(); await p.settle();
  assert.equal(reloads, 1);
});

test('0783 AC4: it keeps the screen awake where the browser can, asks again once the lock is lost, and works without one', async () => {
  const locks = [];
  const navigator = { wakeLock: { request: async kind => { const l = { kind, released: false }; locks.push(l); return l; } } };
  const p = boardView([boardOf([])], { navigator });
  await p.settle();
  assert.deepEqual(locks.map(l => l.kind), ['screen']);
  p.document.visibilityState = 'visible';
  locks[0].released = true;
  p.document.listeners.visibilitychange();
  await p.settle();
  assert.equal(locks.length, 2);
  const refused = boardView([boardOf([T('0001', 'ready')])], { navigator: { wakeLock: { request: async () => { throw new Error('NotAllowedError'); } } } });
  await refused.settle();
  assert.equal(column(refused, 'Ready').attrs['aria-label'], 'Ready, 1');
});

test('0783 AC4: a stream that has died without an error is started again, and the board says it has lost touch', async () => {
  let now = Date.now(), opened = 0;
  class Clock extends Date { static now() { return now; } }
  class EventSource { constructor() { opened++; this.on = {}; EventSource.last = this; } addEventListener(type, fn) { this.on[type] = fn; } close() {} }
  const p = boardView([boardOf([T('0001', 'ready')])], { Date: Clock, EventSource });
  EventSource.last.on.message({ data: '1' });
  await p.settle();
  const tick = () => { for (const { fn } of p.intervals.values()) fn(); };
  now += 20000; tick();
  assert.equal(opened, 1, 'not yet');
  now += 20000; tick();
  assert.equal(opened, 2);
  assert.equal(p.byId('board-notice').hidden, false);
  assert.equal(column(p, 'Ready').attrs['aria-label'], 'Ready, 1', 'the last board stays');
});

// ---------- how long in a status ----------

// A repo whose ticket 0001's commits are at the times given, so each status change has a known time.
function timedRepo() {
  const r = panelRepo();
  const at = (when, ...a) => { const g = spawnSync('git', a, { cwd: r.dir, encoding: 'utf8', env: { ...env, GIT_AUTHOR_DATE: when, GIT_COMMITTER_DATE: when } }); assert.equal(g.status, 0, g.stderr); };
  const put = (status, more = {}, body = good) => r.write('0002-timed.md', fm({ id: '"0002"', status, ...more }), body);
  const commit = when => { at(when, 'add', '--', 'speck/tickets/0002-timed.md'); at(when, 'commit', '-q', '-m', 'x'); };
  const since = (status, more = {}) => statusTimes(r.dir, [T('0002', status, { path: 'speck/tickets/0002-timed.md', ...more })])['0002'].since;
  return { r, put, commit, since };
}

test('0783 AC3: a ticket\'s time in its status runs from the commit that changed it, not from later edits', () => {
  const { put, commit, since } = timedRepo();
  put('draft'); commit('2026-12-01T10:00:00Z');
  assert.equal(since('draft'), '2026-12-01T10:00:00.000Z');
  put('ready'); commit('2026-12-02T10:00:00Z');
  put('ready', {}, `${good}\n## Notes\n- more\n`); commit('2026-12-03T10:00:00Z');
  put('ready   # a comment on its line', {}, good); commit('2026-12-04T10:00:00Z');
  assert.equal(since('ready'), '2026-12-02T10:00:00.000Z');
});

test('0783 AC3: a blocked or approved ticket\'s time runs from the one speck recorded, and a reviewing one\'s from its first round since it was building', () => {
  const { r, put, commit, since } = timedRepo();
  put('building'); commit('2026-12-01T10:00:00Z');
  assert.equal(since('blocked', { blocked_at: '2026-12-01T11:00:00.000Z' }), '2026-12-01T11:00:00.000Z');
  assert.equal(since('approved', { approved: '2026-12-01T12:00:00.000Z' }), '2026-12-01T12:00:00.000Z');
  const saved = (n, at) => `<details><summary>Round ${n}</summary>\n\n\`\`\`json\n${JSON.stringify({ meta: { round: n, saved_at: at }, verdict: { verdict: 'changes' } })}\n\`\`\`\n\n</details>\n`;
  put('reviewing', {}, `${good}\n## Review rounds\n\n${saved(1, '2026-11-30T09:00:00.000Z')}\n${saved(2, '2026-12-01T10:20:00.000Z')}\n${saved(3, '2026-12-01T10:40:00.000Z')}`);
  assert.equal(since('reviewing'), '2026-12-01T10:20:00.000Z', 'before its status is committed');
  commit('2026-12-01T10:30:00Z');
  assert.equal(since('reviewing'), '2026-12-01T10:20:00.000Z', 'and after');
  assert.ok(fs.existsSync(path.join(r.dir, 'speck')));
});

test('0783 AC3: a status not committed yet runs from its file\'s change and stays put as the file is edited, and a repo git can\'t read leaves the board as it is', () => {
  const { r, put, commit, since } = timedRepo();
  put('ready'); commit('2026-12-01T10:00:00Z');
  put('building');
  const file = path.join(r.dir, 'speck', 'tickets', '0002-timed.md');
  fs.utimesSync(file, new Date('2026-12-01T11:00:00Z'), new Date('2026-12-01T11:00:00Z'));
  assert.equal(since('building'), '2026-12-01T11:00:00.000Z');
  fs.utimesSync(file, new Date('2026-12-01T12:00:00Z'), new Date('2026-12-01T12:00:00Z'));
  assert.equal(since('building'), '2026-12-01T11:00:00.000Z');
  const out = statusTimes(path.join(r.dir, 'nowhere'), [T('0009', 'ready'), T('0010', 'done', { rounds: [round(1, 1)] })]);
  assert.deepEqual(out, { '0009': { status: 'ready', since: null } }, 'and none for a finished one');
});
