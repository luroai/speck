// 0811: a repo whose initiative alpha has an owner that can ask questions, with the project's director on and its page
// committed on main, and speck run's queue for the director with a stand-in for the agent it starts.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { initiative, repoWith } from './initiatives.mjs';
import { owned, roundOf } from './owner.mjs';
import { PAGE, set } from './director.mjs';
import { loadConfig, runsOf, statusData } from '../../scripts/speck.mjs';
import { directorQueue } from '../../scripts/director-run.mjs';
import { directorAct } from '../../scripts/director-answer.mjs';
import { readDirectorState } from '../../scripts/director-board.mjs';
import { ownersDir } from '../../scripts/owner.mjs';

export const QUESTION = 'Which export format first?', WHY = 'The page puts the import tool first';
export const beta = () => initiative({ id: '"beta"', title: '"Beta goal"', owner: '\n  agent: claude' });
export const RESULT = cost => `${JSON.stringify({ type: 'result', subtype: 'success', session_id: 's', total_cost_usd: cost, usage: { input_tokens: 10, output_tokens: 5 } })}\n`;
const ok = x => { assert.equal(x.status, 0, x.stderr); return x; };

export function asking({ files = { 'alpha.md': owned() }, page = PAGE, director = 'on', ask = true, o = {} } = {}) {
  const r = repoWith(files), runs = runsOf(r.dir);
  fs.mkdirSync(runs, { recursive: true });
  set(r, 'director', director);
  if (page !== null) fs.writeFileSync(path.join(r.dir, 'speck', 'director.md'), page);
  r.g('add', '-A'); r.g('commit', '-qm', 'set up');
  const inRound = (fn, id = 'alpha') => { const { env, end } = roundOf(r, id); try { return fn((...a) => ok(r.runWith(env, ...a))); } finally { end(); } };
  const d = { r, runs, inRound, starts: [], said: [], stopped: [], live: new Set(), running: new Set(), at: Date.now(),
    ask: (q = QUESTION, id = 'alpha', ...more) => inRound(run => run('owner', 'ask', q, '--recommended=CSV', '--options=PDF; Excel', '--why=Most people asked for it', ...more), id),
    withdraw: n => inRound(run => run('owner', 'withdraw', String(n))),
    user: (n, a = 'Ask me in March') => ok(r.runWith({ SPECK_DIRECTOR_RUN: undefined, SPECK_FOREMAN_RUN: undefined, SPECK_BUILD_SESSION: undefined, SPECK_OWNER_ROUND: undefined }, 'owner', 'answer', 'alpha', String(n), a)),
    board: () => statusData(r.dir), questions: (id = 'alpha') => statusData(r.dir).initiatives.find(i => i.id === id).questions ?? [],
    store: (id = 'alpha') => { try { return fs.readFileSync(path.join(ownersDir(r.dir), `${id}.questions.json`), 'utf8'); } catch { return ''; } },
    state: () => readDirectorState(runs) };
  const queue = (more = {}) => directorQueue({ repo: r.dir, runs: () => runs, readConfig: () => loadConfig(r.dir), running: d.running, say: m => d.said.push(m), providers: [], cantStart: () => '', alive: pid => d.live.has(pid), withToken: () => [],
    now: () => d.at, stop: run => { d.stopped.push(run.token); d.live.clear(); },
    start: (argv, cwd, log, env) => { const pid = 95000 + d.starts.length; fs.writeFileSync(log, ''); d.starts.push({ argv, log, pid, token: env.SPECK_DIRECTOR_RUN, brief: argv[argv.indexOf('-p') + 1] }); d.live.add(pid); return { pid, exited: () => !d.live.has(pid) }; }, ...o, ...more });
  let q = queue();
  d.restart = more => { q = queue(more); }; // another speck run
  d.check = (tickets = d.board().tickets) => { q.check(tickets); return d; };
  d.end = (log = '') => { if (log) fs.writeFileSync(d.starts.at(-1).log, log); d.live.clear(); return d; };
  d.act = (args, { token = d.starts.at(-1)?.token, now = new Date() } = {}) => directorAct(r.dir, args, { token, now });
  d.answer = (option = 'CSV', ref = 'alpha#1', more = {}) => d.act(['answer', ref, option, `--why=${WHY}`], more);
  d.handOver = (why = 'Only the user can say', ref = 'alpha#1') => d.act(['hand-over', ref, `--why=${why}`]);
  if (ask) d.ask();
  return d;
}
export const begun = o => { const d = asking(o); d.check(); assert.equal(d.starts.length, 1, d.said.join('\n')); return d; };

// Everything a refused command must leave as it was.
const all = d => [d.store(), d.r.g('rev-parse', 'HEAD'), d.r.g('status', '--porcelain'), JSON.stringify(d.state()), fs.readdirSync(d.runs).sort().join()];
export function refused(d, said, act) {
  const before = all(d);
  assert.throws(act, e => { assert.match(e.message, said); assert.equal(e.name, 'SpeckError'); return true; });
  assert.deepEqual(all(d), before, 'nothing changed');
}
// Saves `n` questions of alpha's the director has answered, `days` ago.
export function answeredBefore(d, n, days = 1) {
  const file = path.join(ownersDir(d.r.dir), 'alpha.questions.json'), was = JSON.parse(d.store() || '[]'), at = new Date(Date.now() - days * 864e5).toISOString();
  const more = Array.from({ length: n }, (_, i) => ({ number: 100 + was.length + i, question: `Old ${i}?`, recommendation: 'Yes', other_options: ['No'], why: 'x', needs_person: false, asked_at: at, round: 'old', state: 'answered', answer: 'Yes', answered_at: at, answered_by: 'director', answer_why: 'y', given_at: at }));
  fs.writeFileSync(file, JSON.stringify([...was, ...more]));
}
