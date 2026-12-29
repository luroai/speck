import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0820: the project's director closes an initiative whose owner asks to, by choosing the option that says so.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, T, boardPage, gitEnv } from './support/panel.mjs';
import { D, board, openList, rows } from './support/decided.mjs';
import { refused } from './support/director-owner.mjs';
import { REL, asked } from './support/director-raise.mjs';
import { closing, goal, withLines } from './support/director-close.mjs';
import { entryQuestions, forRound } from '../scripts/owner-questions.mjs';
import { ownerBrief, ownerQueue } from '../scripts/owner-round.mjs';
import { foremanView } from '../scripts/foreman.mjs';
import { projectSummary } from '../scripts/panel-summary.mjs';
import { loadConfig, statusData } from '../scripts/speck.mjs';

Object.assign(process.env, gitEnv);
const MARKS = /marks the initiative done when the director chooses it/;

test('0820 AC1: --sets takes status=done, and refuses any other status and a standing initiative, saving nothing', () => {
  const d = goal();
  for (const bad of ['status=dropped', 'status=active', 'status=Done', 'status=', 'status=done,owner.max_open=5']) {
    const { status, stderr } = asked(d, [`--sets=${bad}`]);
    assert.equal(status, 1, bad); assert.match(stderr, /status can't be .*status=done/, bad); assert.doesNotMatch(stderr, /\n\s+at /);
  }
  assert.equal(d.store(), '');
  d.askClose();
  assert.deepEqual(d.questions()[0].sets, { setting: 'status', from: 'active', to: 'done' });
  const standing = goal({ files: { 'alpha.md': withLines('type: standing') } });
  assert.match(asked(standing, ['--sets=status=done']).stderr, /standing/);
  assert.equal(standing.store(), '');
});

test('0820 AC1: the option says it marks the initiative done wherever the options are shown', async () => {
  const d = goal({ director: 'off' });
  d.askClose();
  assert.match(d.r.run('status').stdout, MARKS);
  assert.match(ownerBrief(d.r.dir, d.alpha(), null), MARKS);
  assert.match(entryQuestions(d.r.dir, 'alpha', JSON.parse(d.store())[0].round, []).join('\n'), MARKS);
  const questions = d.questions(), run = { on: true, pid: 1 }, foreman = foremanView({ run, record: null, tickets: [], questions });
  assert.match(JSON.stringify(projectSummary({ board: { ...d.board(), tickets: [] }, foreman, run })), MARKS);
  const p = boardPage([{ run: { on: true }, ideas: [], tickets: [T('0701', 'ready')], foreman }], { getSelection: () => ({ isCollapsed: true, rangeCount: 0 }) });
  await p.settle();
  const row = p.byId('queue').children.find(n => /\bowner-question-row\b/.test(n.className || '')).textContent;
  assert.match(row, MARKS);
  assert.doesNotMatch(row, /raises/);
  const { brief } = closing().starts[0];
  assert.match(brief, /- Mark it done .*marks the initiative done when the director chooses it/);
  assert.doesNotMatch(brief, /raises status/);
});

test('0820 AC2: the recommended option marks it done, committed alone as the director\'s, and no more rounds start', () => {
  const d = closing(), before = d.text().split('\n'), head = d.head();
  fs.writeFileSync(path.join(d.r.dir, 'other.txt'), 'x'); d.r.g('add', 'other.txt');
  const said = d.close('mark it done.');
  assert.match(said, /marked the initiative done/i);
  assert.doesNotMatch(said, /next round is due/);
  assert.deepEqual(d.text().split('\n').filter((l, i) => l !== before[i]), ['status: done   # where it is']);
  assert.equal(d.r.g('rev-parse', 'HEAD~1'), head);
  assert.equal(d.r.g('show', '--name-only', '--format=', 'HEAD'), REL);
  assert.match(d.r.g('log', '-1', '--format=%s'), /done.*director/);
  d.end().check();
  assert.ok(d.said.some(m => /marked the initiative done/.test(m)), d.said.join('\n'));
  assert.ok(!d.said.some(m => /raising/.test(m)));
  const launched = [];
  ownerQueue({ repo: d.r.dir, readConfig: () => loadConfig(d.r.dir), say() {}, launch: (...a) => launched.push(a) }).check(statusData(d.r.dir).tickets);
  assert.deepEqual(launched, []);
  assert.equal(statusData(d.r.dir).initiatives[0].owner.due_now, false);
});

test('0820 AC2: any other option, handing it over, or the user\'s own answer leaves it active', () => {
  for (const act of [d => d.close('Keep going'), d => d.handOver(), d => d.user(1, 'Mark it done')]) {
    const d = closing(), before = [d.text(), d.head()];
    act(d);
    assert.deepEqual([d.text(), d.head()], before);
  }
});

test('0820 AC2: a closing that can\'t be made leaves the question waiting and the file as it was, and says why', () => {
  const d = closing(), hook = path.join(d.r.dir, '.git', 'hooks', 'pre-commit');
  fs.mkdirSync(path.dirname(hook), { recursive: true });
  fs.writeFileSync(hook, '#!/bin/sh\necho no commits today >&2\nexit 1\n', { mode: 0o755 });
  refused(d, /no commits today/, () => d.close());
  fs.rmSync(hook);
  const mine = d.text();
  fs.writeFileSync(d.file, `${mine}\nMy own edit\n`);
  refused(d, /nobody has committed/, () => d.close());
  fs.writeFileSync(d.file, mine);
  assert.equal(d.questions()[0].number, 1);
  // The user answers while the change is being committed, as a slow hook lets them: it's put back.
  const store = path.join(d.r.dir, 'speck', '.cache', 'owners', 'alpha.questions.json'), theirs = JSON.stringify(JSON.parse(d.store()).map(q => ({ ...q, state: 'answered', answer: 'No', answered_at: new Date().toISOString() })));
  fs.writeFileSync(hook, `#!/bin/sh\ncat > '${store}' <<'END'\n${theirs}\nEND\n`, { mode: 0o755 });
  assert.throws(() => d.close(), /has been answered/);
  assert.equal(d.text(), mine);
  assert.equal(d.r.g('status', '--porcelain', '--', REL), '');
});

test('0820 AC4: making it active again undoes the closing, and its owner is told', () => {
  const d = closing(), was = d.text();
  d.close();
  assert.equal(d.r.runWith({ SPECK_DIRECTOR_RUN: undefined }, 'initiative', 'set', 'alpha', 'status', 'active').status, 0);
  assert.equal(d.text(), was);
  assert.match(ownerBrief(d.r.dir, d.alpha(), null), /The director answered: Mark it done.*made active again since/);
  assert.match(entryQuestions(d.r.dir, 'alpha', 'x', forRound(d.r.dir, 'alpha').answers).join('\n'), /made active again since/);
});

test('0820 AC5: a closing is in decided for seven days though the initiative isn\'t active, and the panel shows it', async () => {
  const d = closing();
  d.close();
  const [got] = JSON.parse(d.r.run('status', '--json').stdout).decided;
  assert.deepEqual([got.by, got.initiative, got.option, got.sets], ['director', 'alpha', 'Mark it done', { setting: 'status', from: 'active', to: 'done', made: true }]);
  const shown = async sets => { const p = board([], [D('alpha#1', { by: 'director', initiative: 'alpha', sets })]); await openList(p); return rows(p)[0].textContent; };
  const yes = await shown(got.sets), no = await shown({ ...got.sets, made: false });
  assert.match(yes, /Marked the initiative done/);
  assert.match(no, /Didn't mark the initiative done/);
  for (const text of [yes, no]) assert.doesNotMatch(text, /raised/i);
  const file = path.join(d.r.dir, 'speck', '.cache', 'owners', 'alpha.questions.json');
  fs.writeFileSync(file, JSON.stringify(JSON.parse(d.store()).map(q => ({ ...q, answered_at: new Date(Date.now() - 8 * 864e5).toISOString() }))));
  assert.equal(d.board().decided, undefined);
  const kept = closing();
  kept.close('Keep going');
  assert.equal(kept.board().decided[0].sets.made, false);
});

test('0820 AC5: the skills and the brief name status=done', () => {
  for (const file of ['docs/brief.md', 'skills/speck-owner/SKILL.md', 'skills/speck-director/SKILL.md']) assert.ok(fs.readFileSync(path.join(ROOT, file), 'utf8').includes('status=done'), file);
});
