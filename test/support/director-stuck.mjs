// 0828: a repo whose ticket 0001 stopped and speck's agent asked a question about it, with the project's director on, and
// speck run's queues for the agent and the director with stand-ins for what they start.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { blockedRepo } from './blocked.mjs';
import { agents } from './foreman-asked.mjs';
import { PAGE, commitPage, set } from './director.mjs';
import { loadConfig, statusData } from '../../scripts/speck.mjs';
import { directorQueue } from '../../scripts/director-run.mjs';
import { directorAct } from '../../scripts/director-answer.mjs';
import { agentView, foremanAction } from '../../scripts/foreman-agent.mjs';
import { foremanReply } from '../../scripts/foreman-answer.mjs';
import { withDirectorAsks } from '../../scripts/director-stuck.mjs';
import { foremanView } from '../../scripts/foreman.mjs';

export const Q = 'Should it keep the old test?', REC = 'Keep the test and fix the code', OTHER = 'Leave the export as it is', THIRD = 'Write the export again';
export const FACTS = [`--recommended=${REC}`, `--options=${OTHER}; ${THIRD}`], STOP = 'its build ended with the ticket still building';
export const WHY = 'The page puts the import tool first', NOW = new Date(Date.now() - 60000), WHEN = `${NOW.toISOString().slice(0, 16).replace('T', ' ')} UTC`;

// `r` and `watcher` stand for another repo and its agent's run (approved tickets). `ask: false` leaves the question to the test.
export function stuck({ status = 'building', facts = FACTS, question = Q, director = 'on', page = PAGE, notes = '', ask = true, r = blockedRepo({ status }), o = {} } = {}) {
  if (page !== null && !fs.existsSync(path.join(r.dir, 'speck', 'director.md'))) commitPage(r, page);
  if (notes) { fs.writeFileSync(r.file, r.ticket().replace('- A note.', `- A note.\n${notes}`)); r.g('commit', '-qm', 'notes', r.file); }
  set(r, 'director', director);
  const w = agents(r), d = { r, w, starts: [], said: [], live: new Set(), running: new Set(), at: Date.now(), stopped: [] };
  const q = directorQueue({ repo: r.dir, runs: () => r.runs, readConfig: () => loadConfig(r.dir), running: d.running, say: m => d.said.push(m), providers: [], cantStart: () => '', alive: pid => d.live.has(pid), withToken: () => [], now: () => d.at,
    stop: run => { d.stopped.push(run.token); d.live.clear(); },
    start: (argv, cwd, log, env) => { const pid = 97000 + d.starts.length; fs.writeFileSync(log, ''); d.starts.push({ pid, token: env.SPECK_DIRECTOR_RUN, brief: argv[argv.indexOf('-p') + 1] }); d.live.add(pid); return { pid, exited: () => !d.live.has(pid) }; }, ...o });
  d.board = () => statusData(r.dir);
  d.check = (tickets = d.board().tickets) => { q.check(tickets); return d; };
  d.end = () => { d.live.clear(); return d.check(); };
  d.asks = (text, given, why = 'The ticket doesn\'t say') => {
    const log = path.join(r.runs, '0001.log');
    fs.writeFileSync(log, 'not ok 3 - keeps the old test\n');
    w.q.stuck({ id: '0001', what: STOP, log });
    w.q.check(d.board().tickets);
    const run = w.starts.at(-1);
    assert.ok(run, w.said.join('\n'));
    foremanAction(r.dir, ['ask', '0001', text, ...given, `--why=${why}`], { token: run.token, now: new Date(d.at - 120000) });
    w.end(run);
    w.q.check(d.board().tickets);
  };
  if (ask) d.asks(question, facts);
  d.act = (args, { token = d.starts.at(-1)?.token, now = NOW } = {}) => directorAct(r.dir, args, { token, now });
  d.answer = (option = REC, why = WHY) => d.act(['answer', '0001', option, `--why=${why}`]);
  d.handOver = (why = 'Only you know who still uses it') => d.act(['hand-over', '0001', `--why=${why}`]);
  d.reply = (action = 'answer', text = 'Do it my way') => foremanReply(r.dir, action, '0001', text, { env: {}, now: NOW });
  d.agent = () => { const { tickets } = d.board(); return withDirectorAsks(r.dir, loadConfig(r.dir), r.runs, agentView(r.runs, tickets), tickets); };
  d.view = () => foremanView({ run: { on: true, pid: 1 }, record: null, tickets: d.board().tickets, fixing: 'fix', agent: d.agent(), director: true });
  return d;
}
export const started = o => { const d = stuck(o); d.check(); assert.equal(d.starts.length, 1, d.said.join('\n')); return d; };
// Runs `act`, which must refuse saying `said`, and checks it changed nothing.
export function refuses(d, said, act) {
  const all = () => [d.r.head(), d.r.ticket(), ...fs.readdirSync(d.r.runs).filter(f => !f.endsWith('.log')).sort().map(f => [f, fs.readFileSync(path.join(d.r.runs, f), 'utf8')])], before = all();
  assert.throws(act, e => { assert.match(e.message, said); assert.equal(e.name, 'SpeckError'); return true; });
  assert.deepEqual(all(), before, 'nothing changed');
}
