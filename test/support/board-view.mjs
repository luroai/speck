// 0783: shared helpers for the full-screen board's tests: its page on fakePage's DOM, and a stand-in panel in this
// process that serves the real page and its files with a board the test gives and changes.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fakePage, ROOT, T } from './panel.mjs';
import { panelFile } from '../../scripts/panel-files.mjs';

export const ago = minutes => new Date(Date.now() - minutes * 60000).toISOString();
export const boardOf = (tickets, o = {}) => ({ tickets, ideas: [], run: { on: true, pid: 1 }, foreman: { word: 'Idle', tone: 'idle', name: 'speck' }, ...o });

// The page (templates/board.html) with its scripts run on fakePage's DOM, its requests answered with `responses` in turn.
// Its tickets' times are the last board's status_since, as /api/status-times gives them.
export const timesOf = board => Object.fromEntries(board.tickets.map(t => [t.id, { status: t.status, since: t.status_since ?? null }]));
export function boardView(responses, globals = {}) {
  let last = boardOf([]);
  const fetch = async url => {
    if (url === '/api/status-times') return { ok: true, status: 200, json: async () => timesOf(last) };
    const next = responses.shift();
    if (next instanceof Error) throw next;
    last = next;
    return { ok: true, status: 200, json: async () => next };
  };
  return fakePage([], { fetch, ...globals }, { page: 'board.html' });
}
export const columns = p => p.byId('board').children.filter(n => /\bcol\b/.test(n.className));
export const column = (p, name) => columns(p).find(c => c.attrs['aria-label'].startsWith(`${name},`));
export const cards = (p, n) => p.all(n).filter(x => (x.className || '').split(' ').includes('card'));
export const part = (p, n, cls) => p.all(n).find(x => (x.className || '').split(' ').includes(cls));

// Tickets in every status, `many` of them drafts, some with words that don't wrap easily.
export const everyStatus = (many = 3) => [
  ...Array.from({ length: many }, (_, i) => T(String(100 + i).padStart(4, '0'), 'draft', { title: `Draft ${i} with a title long enough to wrap onto a second line of its card`, status_since: ago(3000) })),
  T('0200', 'ready', { title: 'Queued_with_a_very_long_unbroken_identifier_that_must_not_push_the_page_sideways', status_since: ago(90) }),
  T('0300', 'building', { title: 'Build it', started: ago(12), status_since: ago(12), build_running: true }),
  T('0400', 'reviewing', { title: 'Review it', started: ago(40), status_since: ago(5), build_running: true, review_running: 1 }),
  T('0500', 'blocked', { title: 'Ask about it', started: ago(80), status_since: ago(30), blocked_question: 'Which?' }),
  T('0600', 'approved', { title: 'Ship it', started: ago(200), approved: ago(60), status_since: ago(60), auto_ship: false }),
];

// Serves the page at /board with its files, /api/state with the board as it is now and /api/events, which tells each
// open page when set() gives another. `drop()` ends every open stream.
export async function standIn(t, first) {
  let board = first, version = 1;
  const streams = new Set();
  const server = http.createServer((req, res) => {
    const where = req.url.split('?')[0];
    if (where === '/board') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(fs.readFileSync(path.join(ROOT, 'templates', 'board.html'), 'utf8').replaceAll('{{repo}}', 'demo').replace('{{panel}}', '')); }
    if (where === '/api/state') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify(board)); }
    if (where === '/api/status-times') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify(timesOf(board))); }
    if (where === '/api/events') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream' });
      res.write(`retry: 100\ndata: ${version}\n\n`);
      streams.add(res);
      return res.on('close', () => streams.delete(res));
    }
    if (panelFile(where, res)) return;
    res.writeHead(404); res.end();
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  t.after(() => { server.closeAllConnections(); server.close(); });
  return { url: `http://127.0.0.1:${server.address().port}/board`,
    set(next) { board = next; version++; for (const s of streams) s.write(`data: ${version}\n\n`); },
    drop() { for (const s of streams) s.end(); streams.clear(); } };
}
