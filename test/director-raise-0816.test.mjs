import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0816: the project's director raises a limit an initiative's owner asks about, by choosing the option that says so.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, T, boardPage, gitEnv } from './support/panel.mjs';
import { owned } from './support/owner.mjs';
import { D, board, openList, rows } from './support/decided.mjs';
import { refused } from './support/director-owner.mjs';
import { REL, asked, limits, raising } from './support/director-raise.mjs';
import { entryQuestions, forRound } from '../scripts/owner-questions.mjs';
import { ownerBrief } from '../scripts/owner-round.mjs';
import { foremanView } from '../scripts/foreman.mjs';
import { projectSummary } from '../scripts/panel-summary.mjs';

Object.assign(process.env, gitEnv);

test('0816 AC1: --sets takes a higher number for each of the three limits, and refuses anything else, saving nothing', () => {
  const d = limits();
  for (const [bad, why] of [['', /--sets/], ['owner.max_open', /--sets/], ['owner.max_open=', /owner\.max_open/], ['owner.max_open=3', /higher/], ['owner.max_open=2', /higher/], ['owner.max_open=4.5', /whole number/], ['owner.max_open=lots', /whole number/],
    ['owner.max_open=5,owner.max_per_week=20', /whole number/], ['budget.weekly_cost=$30', /amount/], ['weekly_total=500', /budget\.weekly_cost, owner\.max_open/], ['owner.ready=on', /can't be/], ['budget.hold_above=90', /can't be/], ['status=active', /can't be/], ['constructor=5', /can't be/]]) {
    const { status, stderr } = asked(d, [`--sets=${bad}`]);
    assert.equal(status, 1, bad); assert.match(stderr, why, bad); assert.doesNotMatch(stderr, /\n\s+at /);
  }
  assert.match(asked(d, ['--sets=owner.max_open=4', '--sets=owner.max_per_week=11']).stderr, /once/);
  assert.equal(d.store(), '');
  for (const s of ['owner.max_open=4', 'owner.max_per_week=11', 'budget.weekly_cost=20.50']) d.raise(s);
  assert.deepEqual(d.questions().map(q => q.sets), [{ setting: 'owner.max_open', from: 3, to: 4 }, { setting: 'owner.max_per_week', from: 10, to: 11 }, { setting: 'budget.weekly_cost', from: 20, to: 20.5 }]);
  const blank = limits({ files: { 'alpha.md': owned({ max_open: '""' }) } });
  for (const s of ['owner.max_open=5', 'budget.weekly_cost=5']) assert.match(asked(blank, [`--sets=${s}`]).stderr, /isn't set to a number/);
  assert.equal(blank.store(), '');
});
test('0816 AC1: the change is shown wherever the options are', async () => {
  const d = limits({ director: 'off' }), said = /budget\.weekly_cost from 20 to 30/;
  d.raise('budget.weekly_cost=30');
  assert.match(d.r.run('status').stdout, said);
  assert.match(ownerBrief(d.r.dir, d.alpha(), null), said);
  const token = JSON.parse(d.store())[0].round;
  assert.match(entryQuestions(d.r.dir, 'alpha', token, []).join('\n'), said);
  const questions = d.questions(), run = { on: true, pid: 1 }, foreman = foremanView({ run, record: null, tickets: [], questions });
  assert.match(JSON.stringify(projectSummary({ board: { ...d.board(), tickets: [] }, foreman, run })), said);
  const p = boardPage([{ run: { on: true }, ideas: [], tickets: [T('0701', 'ready')], foreman }], { getSelection: () => ({ isCollapsed: true, rangeCount: 0 }) });
  await p.settle();
  assert.match(p.byId('queue').children.find(n => /\bowner-question-row\b/.test(n.className || '')).textContent, said);
  assert.match(raising('budget.weekly_cost=30').starts[0].brief, /- Raise it .*budget\.weekly_cost from 20 to 30/);
});

test('0816 AC2: the recommended option raises the setting in the file, committed alone as the director\'s, and the next round is told', () => {
  for (const [sets, setting, from, to] of [['budget.weekly_cost=30', 'budget.weekly_cost', 20, 30], ['owner.max_open=6', 'owner.max_open', 3, 6], ['owner.max_per_week=12', 'owner.max_per_week', 10, 12]]) {
    const d = raising(sets), before = d.text().split('\n'), head = d.head();
    fs.writeFileSync(path.join(d.r.dir, 'other.txt'), 'x'); d.r.g('add', 'other.txt');
    assert.match(d.answer('raise it.'), new RegExp(`${setting.replace('.', '\\.')} from ${from} to ${to}`));
    const changed = d.text().split('\n').filter((l, i) => l !== before[i]);
    assert.equal(changed.length, 1);
    assert.match(changed[0], new RegExp(`${setting.split('.')[1]}: ${to}\\b`));
    if (setting === 'owner.max_open') assert.match(changed[0], /# at once/);
    assert.equal(d.r.g('rev-parse', 'HEAD~1'), head);
    assert.equal(d.r.g('show', '--name-only', '--format=', 'HEAD'), REL);
    assert.match(d.r.g('log', '-1', '--format=%s'), /director/);
    assert.equal(JSON.parse(d.store())[0].answered_by, 'director');
    assert.match(ownerBrief(d.r.dir, d.alpha(), null), new RegExp(`The director answered: Raise it.*${setting.replace('.', '\\.')} is now ${to}`));
    assert.match(entryQuestions(d.r.dir, 'alpha', 'x', forRound(d.r.dir, 'alpha').answers).join('\n'), new RegExp(`is now ${to}`));
    d.end().check();
    assert.ok(d.said.some(m => m.includes(`from ${from} to ${to}`)), d.said.join('\n'));
  }
});

test('0816 AC2: any other option, handing it over, or the user\'s own answer changes nothing', () => {
  for (const act of [d => d.answer('Keep it'), d => d.handOver(), d => d.user(1, 'Raise it')]) {
    const d = raising('owner.max_open=5'), before = [d.text(), d.head()];
    act(d);
    assert.deepEqual([d.text(), d.head()], before);
    assert.doesNotMatch(ownerBrief(d.r.dir, d.alpha(), null), /is now 5/);
  }
});

test('0816 AC2: a change that can\'t be made leaves the question waiting and the setting as it was, and says why', () => {
  const hook = d => { const f = path.join(d.r.dir, '.git', 'hooks', 'pre-commit'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, '#!/bin/sh\necho no commits today >&2\nexit 1\n', { mode: 0o755 }); return f; };
  const d = raising('owner.max_open=5'), f = hook(d);
  refused(d, /no commits today/, () => d.answer('Raise it'));
  assert.equal(d.questions()[0].number, 1);
  fs.rmSync(f);
  const mine = d.text();
  fs.writeFileSync(d.file, mine.replace('title:', 'title: ').concat('\nMy own edit\n'));
  refused(d, /nobody has committed/, () => d.answer('Raise it'));
  assert.match(d.text(), /My own edit/);
  fs.writeFileSync(d.file, mine);
  d.r.g('checkout', '-qb', 'elsewhere');
  refused(d, /elsewhere/, () => d.answer('Raise it'));
  d.r.g('checkout', '-q', 'main');
  d.answer('Raise it');
  assert.equal(d.alpha().owner.max_open, 5);
});

test('0816 AC2: a raise whose answer can\'t be saved is undone', () => {
  const d = raising('owner.max_open=5'), before = d.text();
  // The user answers while the change is being committed, as a slow hook lets them.
  const store = path.join(d.r.dir, 'speck', '.cache', 'owners', 'alpha.questions.json'), theirs = JSON.stringify(JSON.parse(d.store()).map(q => ({ ...q, state: 'answered', answer: 'No', answered_at: new Date().toISOString() })));
  const hook = path.join(d.r.dir, '.git', 'hooks', 'pre-commit');
  fs.mkdirSync(path.dirname(hook), { recursive: true });
  fs.writeFileSync(hook, `#!/bin/sh\ncat > '${store}' <<'END'\n${theirs}\nEND\n`, { mode: 0o755 });
  assert.throws(() => d.answer('Raise it'), /has been answered/);
  assert.equal(d.text(), before);
  assert.equal(d.r.g('status', '--porcelain', '--', REL), '');
  assert.equal(JSON.parse(d.store())[0].answer, 'No');
});

test('0816 AC5: each raise is in decided with its setting and old and new values, and the panel shows it', async () => {
  const d = raising('budget.weekly_cost=30');
  d.answer('Raise it');
  const [got] = JSON.parse(d.r.run('status', '--json').stdout).decided;
  assert.deepEqual([got.by, got.option, got.sets], ['director', 'Raise it', { setting: 'budget.weekly_cost', from: 20, to: 30, made: true }]);
  const shown = async sets => { const p = board([], [D('alpha#1', { sets })]); await openList(p); return rows(p)[0].textContent; };
  assert.match(await shown(got.sets), /Raised\s*budget\.weekly_cost from 20 to 30/);
  assert.match(await shown({ ...got.sets, made: false }), /Not raised/);
  const no = raising('budget.weekly_cost=30');
  no.answer('Keep it');
  assert.equal(no.board().decided[0].sets.made, false);
});

test('0816 AC5: the skills and the brief name --sets and each limit it takes', () => {
  const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8');
  for (const text of [read('docs', 'brief.md'), read('skills', 'speck-owner', 'SKILL.md')]) for (const w of ['--sets="<setting>=<value>"', 'budget.weekly_cost', 'owner.max_open', 'owner.max_per_week']) assert.ok(text.includes(w), w);
  assert.ok(read('skills', 'speck-director', 'SKILL.md').includes('weekly_total'));
  assert.doesNotMatch(read('docs', 'brief.md'), /Only you turn a standing approval on or widen its limits/);
});
