// 0807: a repo whose ticket 0001 is blocked on a question, with the project's director on and its page committed on the
// base branch, and speck run's queue for the director with a stand-in for the agent it starts.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { blockedRepo } from './blocked.mjs';
import { loadConfig, statusData } from '../../scripts/speck.mjs';
import { directorQueue } from '../../scripts/director-run.mjs';
import { directorAct } from '../../scripts/director-answer.mjs';
import { readDirectorState } from '../../scripts/director-board.mjs';

export const REC = 'Keep the old layout', OTHER = 'Use the new layout', THIRD = 'Ask for a design first';
export const ASKED = `Which layout should the export page have?\n\nRecommended: ${REC}\nOther options: ${OTHER}; ${THIRD}\nChanges what you'd notice: yes\nClear winner: no`;
export const PAGE = '---\nweekly_total: 200\n---\n\n## Priorities\n- Ship the import tool first.\n\n## Never\n- Never email a customer.\n';
export const NOW = new Date('2026-12-29T10:00:00Z'), WHEN = '2026-12-29 10:00 UTC';

// Commits `text` as speck/director.md on main, whatever is checked out. null takes the page away.
export function commitPage(r, text) {
  const tmp = `${r.dir}.page-${process.pid}`;
  r.g('worktree', 'add', '-q', tmp, 'main');
  try {
    const file = path.join(tmp, 'speck', 'director.md');
    if (text === null) fs.rmSync(file); else fs.writeFileSync(file, text);
    r.g('-C', tmp, 'add', '-A');
    r.g('-C', tmp, 'commit', '-qm', 'page');
  } finally { r.g('worktree', 'remove', '--force', tmp); }
}
export function set(r, key, value) { // uncommitted, so it moves no branch
  const file = path.join(r.dir, 'speck', 'config.yml'), text = fs.readFileSync(file, 'utf8'), line = new RegExp(`^${key}:.*$`, 'm');
  fs.writeFileSync(file, line.test(text) ? text.replace(line, `${key}: ${value}`) : `${text.trimEnd()}\n${key}: ${value}\n`);
}

export function directed({ question = ASKED, watch = 'decide', director = 'on', page = PAGE, risk = 'low', edit = s => s, record, o = {} } = {}) {
  const r = blockedRepo({ question, ...(record !== undefined ? { record } : {}) });
  const text = edit(r.ticket().replace(/^risk: .*$/m, `risk: ${risk}`));
  if (text !== r.ticket()) { fs.writeFileSync(r.file, text); r.g('commit', '-qm', 'edited', r.file); }
  if (page !== null) commitPage(r, page);
  set(r, 'watch', watch);
  set(r, 'director', director);
  const a = { starts: [], said: [], live: new Set(), running: new Set() };
  a.q = directorQueue({ repo: r.dir, runs: () => r.runs, readConfig: () => loadConfig(r.dir), running: a.running, say: m => a.said.push(m), providers: [], cantStart: () => '', alive: pid => a.live.has(pid), withToken: () => [],
    start: (argv, cwd, log, env) => { const pid = 93000 + a.starts.length; a.starts.push({ argv, cwd, log, pid, token: env.SPECK_DIRECTOR_RUN, brief: argv[argv.indexOf('-p') + 1] }); a.live.add(pid); return { pid, exited: () => !a.live.has(pid) }; }, ...o });
  const board = () => statusData(r.dir);
  a.check = (tickets = board().tickets) => { a.q.check(tickets); return tickets; };
  a.end = (log = '') => { if (log) fs.writeFileSync(a.starts.at(-1).log, log); a.live.clear(); };
  a.act = (...args) => directorAct(r.dir, args, { token: a.starts.at(-1)?.token, now: NOW });
  a.answer = (option = REC, id = '0001') => a.act('answer', id, option, '--changes-check=no', '--why=The page puts the import tool first'); // 0834: its options change no check
  a.handOver = (why = 'Only the user can pay for it') => a.act('hand-over', '0001', `--why=${why}`);
  return { r, a, board, t: () => board().tickets.find(x => x.id === '0001'), rec: () => JSON.parse(fs.readFileSync(r.record, 'utf8')) };
}

export const WORDS = ['claude', '-p', '/speck-build {id}', '--session-id', '{session}'];
export const LIMIT = 'No approval after 3 review rounds. What next?\n\nRecommended: Stop the ticket here\nOther options: allow 2 more review rounds; ship it as it is\nReview limit: yes';
export const SIZE = 'Over the limit. What next?\n\nRecommended: Raise the limit to 9000\nOther options: Split off the PDF export; Carry on as it is\nSize guard: yes';
export const answered = n => Array.from({ length: n }, (_, i) => `- The director answered: Option ${i} (2026-12-2${i} 10:00 UTC). Why: it fits.`).join('\n');
export const again = (d, question) => { // the build asks another question
  fs.writeFileSync(d.r.file, d.r.ticket().replace(/^status: .*$/m, 'status: blocked').replace(/(## Blocked question\n)[\s\S]*$/, `$1${question}\n`));
  d.r.g('commit', '-qam', 'asked again');
};
// Runs `act`, which must refuse saying `said`, and checks it changed nothing.
export function refuses(d, said, act) {
  const before = [d.r.head(), d.r.ticket(), fs.readFileSync(d.r.record, 'utf8'), JSON.stringify(readDirectorState(d.r.runs)), fs.readdirSync(d.r.runs).sort().join()];
  assert.throws(act, e => { assert.match(e.message, said); assert.equal(e.name, 'SpeckError'); return true; });
  assert.deepEqual([d.r.head(), d.r.ticket(), fs.readFileSync(d.r.record, 'utf8'), JSON.stringify(readDirectorState(d.r.runs)), fs.readdirSync(d.r.runs).sort().join()], before, 'nothing changed');
}
export const started = o => { const d = directed(o); d.a.check(); assert.equal(d.a.starts.length, 1, d.a.said.join('\n')); return d; };
