// 0830: an approved ticket whose build changed its criteria, with the project's director on, and speck run's queue for the
// director with a stand-in for the agents it starts.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { gIn } from './ship.mjs';
import { read, TICKET } from './merge-rounds.mjs';
import { changesRepo } from './changes.mjs';
import { PAGE, set } from './director.mjs';
import { fakePage, fullViewOf } from './panel.mjs';
import { loadConfig, statusData } from '../../scripts/speck.mjs';
import { directorQueue } from '../../scripts/director-run.mjs';
import { directorAct } from '../../scripts/director-answer.mjs';

export const OLD = '1. Export button downloads a CSV.', NEW = '1. Export button downloads an Excel file.';
export const HELD = /acceptance criteria changed since it was set ready/;
export const SECOND_WHY = 'Excel opens in every tool the old file did', DIRECTOR_WHY = 'The page asks for exports people can open';

// speck run's ship queue, given by each test file: one this module loaded would bring every test that uses it into the
// related tests of a change to the queue (0696).
let shipQueue = null;
export const useQueue = q => { shipQueue = q; };

export function changed({ director = 'on', settings = {}, reword = s => s.replace(OLD, NEW), ready = ['claude', 'codex'], providers = [], o = {} } = {}) {
  const r = changesRepo();
  r.g('reset', '-q', '--hard', 'HEAD~2'); // main without the commit that makes the ticket's merge conflict, nor the auto_ship one
  const inBranch = (...a) => { const x = gIn(r.wt, ...a); assert.equal(x.status, 0, x.stdout + x.stderr); return x.stdout; };
  for (const [k, v] of Object.entries({ auto_ship: 'true', watch: 'fix', reviewer: 'codex', ...settings })) set(r, k, v);
  r.g('commit', '-qam', 'settings');
  // The branch has the settings too, as one that started after they were set does. Turning the director on is main's own.
  fs.copyFileSync(path.join(r.dir, 'speck', 'config.yml'), path.join(r.wt, 'speck', 'config.yml'));
  inBranch('commit', '-qam', 'speck: settings');
  set(r, 'director', director);
  fs.writeFileSync(path.join(r.dir, 'speck', 'director.md'), PAGE);
  r.g('add', '-A', '--', 'speck'); r.g('commit', '-qm', 'director');
  const d = { r, starts: [], said: [], stopped: [], live: new Set(), running: new Set(), at: Date.now(), held: new Set() };
  d.edit = fn => { const was = read(r.wt, TICKET), now = fn(was); assert.notEqual(now, was); fs.writeFileSync(path.join(r.wt, TICKET), now); inBranch('commit', '-qam', 'edit the ticket'); };
  d.edit(s => s.replace(/^## Review log$/m, '## Notes\n- A note.\n\n## Review log'));
  if (reword) d.edit(reword);
  const q = directorQueue({ repo: r.dir, runs: () => r.runs, readConfig: () => loadConfig(r.dir), running: d.running, say: m => d.said.push(m), providers, cantStart: () => '', alive: pid => d.live.has(pid), withToken: () => [],
    readyAgents: () => ready, heldAgent: a => d.held.has(a), now: () => d.at, stop: run => { d.stopped.push(run.token); d.live.clear(); },
    start: (argv, cwd, log, env) => { const pid = 96000 + d.starts.length; fs.writeFileSync(log, ''); d.starts.push({ argv, pid, token: env.SPECK_DIRECTOR_RUN, brief: argv.find(w => w.includes('acceptance criteria')) }); d.live.add(pid); return { pid, exited: () => !d.live.has(pid) }; }, ...o });
  d.t = () => statusData(r.dir).tickets.find(t => t.id === '0001');
  d.check = (tickets = statusData(r.dir).tickets) => { q.check(tickets); return d; };
  d.act = (args, { token = d.starts.at(-1)?.token, now = new Date() } = {}) => directorAct(r.dir, args, { token, now });
  d.letShip = (why = d.starts.length % 2 ? SECOND_WHY : DIRECTOR_WHY) => d.act(['let-ship', '0001', `--why=${why}`]);
  d.handOver = (why = 'The new one no longer checks the CSV') => d.act(['hand-over', '0001', `--why=${why}`]);
  d.end = (log = '') => { if (log) fs.writeFileSync(path.join(r.runs, 'run.director.log'), log); d.live.clear(); return d.check(); }; // sees the run through, and starts the next one due
  d.both = () => { d.check(); d.letShip(); d.end(); d.letShip(); d.end(); return d; };
  d.queued = () => { const ids = []; shipQueue(r.dir, loadConfig(r.dir), { say: () => {}, launch: (_, id) => ids.push(id) }).check(statusData(r.dir).tickets); return ids; };
  d.ticket = () => read(r.wt, TICKET);
  d.inBranch = inBranch;
  return d;
}
export function waits(d, why = HELD) {
  assert.equal(d.t().auto_ship, false);
  assert.match(d.t().auto_ship_why, why);
  assert.deepEqual(d.queued(), []);
}
// Runs `act`, which must refuse saying `said`, and checks it changed nothing.
export function refused(d, said, act) {
  const all = () => [d.r.head(), d.ticket(), ...fs.readdirSync(d.r.runs).filter(f => f.startsWith('run.')).sort().map(f => [f, read(d.r.runs, f)])], before = all();
  assert.throws(act, e => { assert.match(e.message, said); assert.equal(e.name, 'SpeckError'); return true; });
  assert.deepEqual(all(), before, 'nothing changed');
}

// The panel's page with these tickets, and the text of ticket `t`'s full view.
export const page = async tickets => {
  const p = fakePage([], { fetch: async url => ({ ok: true, status: 200, json: async () => (/\/log$/.test(url) ? { text: '', truncated: false } : JSON.parse(JSON.stringify({ tickets, ideas: [], run: { on: true } }))) }) });
  await p.settle();
  return p;
};
export async function full(t) { return (await fullViewOf(await page([t]), t.id)).textContent; }
