import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0807: the project's director answers a build's blocked question.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, env, gitEnv } from './support/panel.mjs';
import { speck } from './support/cli.mjs';
import { LIMIT, OTHER, REC, SIZE, THIRD, WHEN, WORDS, answered, refuses, started } from './support/director.mjs';
import { loadConfig } from '../scripts/speck.mjs';
import { directorAct, goesWithMoreRounds } from '../scripts/director-answer.mjs';
import { goWithQueue } from '../scripts/go-with.mjs';
import { foremanView } from '../scripts/foreman.mjs';
import { projectSummary } from '../scripts/panel-summary.mjs';
import { allowedRounds } from '../scripts/review.mjs';
import { splitOff } from '../scripts/split-off.mjs';
import { watchSpent } from '../scripts/spend.mjs';

Object.assign(process.env, gitEnv); // the commands commit in this process

// ---------- AC2 ----------

test('0807 AC2: an option it didn\'t recommend is noted with its reason and who chose it, and the build resumes with it', () => {
  const d = started({ risk: 'high' });
  assert.match(d.a.answer(OTHER.toUpperCase()), /Stop here/);
  assert.match(d.r.ticket(), /^status: building$/m);
  assert.ok(d.r.ticket().split('\n').includes(`- The director answered: ${OTHER} (${WHEN}). Why: The page puts the import tool first`), d.r.ticket());
  assert.equal(d.r.g('status', '--porcelain', '--', d.r.file).trim(), '', 'committed');
  const resumed = [];
  goWithQueue({ cfg: loadConfig(d.r.dir), words: WORDS, max: 1, running: new Set(), runs: () => d.r.runs, repo: d.r.dir, startBuild: (id, argv) => { resumed.push({ id, message: argv.find(w => w.includes(OTHER)) }); },
    saveRecord: (f, v) => fs.writeFileSync(f, JSON.stringify(v)) }).check(d.board().tickets);
  assert.equal(resumed.length, 1);
  assert.match(resumed[0].message, /director/);
  assert.match(resumed[0].message, /\/speck-build 0001/);
  assert.doesNotMatch(resumed[0].message, /recommended option|The user chose/);
  assert.equal(d.rec().go_with, undefined);
  assert.equal(d.t().went_with.by, 'director');
  d.a.end();
  d.a.check();
  assert.ok(d.a.said.some(m => m.includes(OTHER)), d.a.said.join('\n'));
  assert.equal(d.t().director_left, null);
});

test('0807 AC2: anything but an option the question records is refused', () => {
  const d = started();
  for (const option of ['Something else', 'Keep the old', `${REC}; ${OTHER}`, 'constructor']) refuses(d, /isn't one of the options/, () => d.a.answer(option));
  refuses(d, /Usage|option/, () => d.a.act('answer', '0001', '--why=x'));
  refuses(d, /--why/, () => d.a.act('answer', '0001', REC));
  const none = started({ question: 'What now?' });
  refuses(none, /records no options/, () => none.a.answer('Yes'));
});

test('0807 AC2: at the review limit, only an answer that goes with more rounds allows them', () => {
  const more = started({ question: LIMIT });
  more.a.answer('allow 2 more review rounds');
  assert.equal(allowedRounds(more.r.ticket()), 2);
  const stop = started({ question: LIMIT });
  stop.a.answer('Stop the ticket here');
  assert.equal(allowedRounds(stop.r.ticket()), 0);
  const elsewhere = started({ question: LIMIT.replace('\nReview limit: yes', '') });
  elsewhere.a.answer('allow 2 more review rounds');
  assert.equal(allowedRounds(elsewhere.r.ticket()), 0, 'not a question at the limit');
  for (const yes of ['allow 2 more review rounds', 'Fix F3, with two more rounds', 'Give it another round', 'Allow further review rounds']) assert.ok(goesWithMoreRounds(yes), yes);
  for (const no of ['Stop here', 'Ship it without more rounds', 'No more review rounds, cancel it', 'Split it rather than allow more rounds', 'Look around more']) assert.ok(!goesWithMoreRounds(no), no);
});

test('0807 AC2: the size guard\'s split it chose resumes the build with the split\'s steps, and the split-off ticket can be made', () => {
  const d = started({ question: SIZE });
  d.a.answer('Split off the PDF export');
  assert.equal(d.rec().go_with.split, true);
  const from = path.join(d.r.dir, '..', `scope-${process.pid}.md`);
  fs.writeFileSync(from, '## Problem\nNo PDF.\n\n## Outcome\nUsers can export a PDF.\n\n## Acceptance criteria\n1. The button downloads a PDF.\n');
  try {
    const made = splitOff(d.r.dir, '0001', 'Export a PDF', from);
    assert.match(d.r.g('show', `main:${d.r.g('ls-tree', '-r', '--name-only', 'main').split('\n').find(f => f.includes(`/${made}-`))}`), /director chose the split/);
  } finally { fs.rmSync(from, { force: true }); }
});

// ---------- AC3 ----------

for (const watch of ['off', 'decide'])
  test(`0807 AC3: a question handed over stays blocked, counts under Needs you and shows the reason, with watch ${watch}`, () => {
    const d = started({ watch }), head = d.r.ticket().match(/^status: .*$/m)[0];
    d.a.handOver();
    assert.equal(d.r.ticket().match(/^status: .*$/m)[0], head);
    assert.match(d.r.ticket(), /The director left this question to you .*Only the user can pay for it/);
    const shown = () => {
      const t = d.t();
      assert.deepEqual([t.status, t.director_will, t.director_left.why], ['blocked', false, 'Only the user can pay for it']);
      assert.equal(foremanView({ run: { on: true, pid: 1 }, record: null, tickets: d.board().tickets, fixing: watch }).word, 'Needs you 1');
      const summary = projectSummary({ board: d.board(), foreman: foremanView({ run: { on: true, pid: 1 }, record: null, tickets: d.board().tickets, fixing: watch }), run: { on: true } });
      assert.match(JSON.stringify(summary), /"why":"question"/, 'and in the panel\'s summary');
      assert.match(speck(d.r.dir, env, 'status').stdout, /Which layout[^\n]*\n\s+→ The director left it to you: Only the user can pay for it/);
    };
    shown(); // before speck run's next check, and after it
    d.a.end();
    d.a.check();
    shown();
    d.a.check();
    assert.equal(d.a.starts.length, 1);
  });

// ---------- AC5 ----------

test('0807 AC5: decided has the answer by the director, with the question, the reason and the options not chosen', () => {
  const at = new Date();
  const d = started();
  directorAct(d.r.dir, ['answer', '0001', THIRD, '--changes-check=no', '--why', 'It can be undone'], { token: d.a.starts[0].token, now: at });
  const [got, ...rest] = d.board().decided;
  assert.equal(rest.length, 0);
  assert.deepEqual({ ...got, at: '', title: '' }, { id: '0001', title: '', option: THIRD, at: '', criteria_changed: false, by: 'director', question: 'Which layout should the export page have?', why: 'It can be undone', other_options: [REC, OTHER] });
  assert.equal(got.at.slice(0, 16), at.toISOString().slice(0, 16));
});

test('0807: what a run cost is recorded on its ticket', () => {
  const d = started();
  d.a.end(`${JSON.stringify({ type: 'result', subtype: 'success', session_id: 's', total_cost_usd: 0.25, usage: { input_tokens: 10, output_tokens: 5 } })}\n`);
  d.a.check();
  assert.equal(watchSpent(d.r.runs, '0001').cost_usd, 0.25);
});

test('0807 AC5: the brief names both commands, the skill and the new line', () => {
  const brief = fs.readFileSync(path.join(ROOT, 'docs', 'brief.md'), 'utf8');
  for (const s of ['`speck director answer <id> "<option>" --why="<why>"`', '`speck director hand-over <id> --why="<why>"`', '`speck-director`', '`Needs a person: yes`']) assert.ok(brief.includes(s), s);
  const skill = fs.readFileSync(path.join(ROOT, 'skills', 'speck-director', 'SKILL.md'), 'utf8');
  for (const s of ['speck director answer <id>', 'speck director hand-over <id>', 'user-invocable: false']) assert.ok(skill.includes(s), s);
});
