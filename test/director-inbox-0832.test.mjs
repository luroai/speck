import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0832: the project's director drops inbox notes something else covers, and speck restore brings one back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, gitEnv } from './support/panel.mjs';
import { board, openList, rows } from './support/decided.mjs';
import { PAGE } from './support/director.mjs';
import { QUESTION, RESULT } from './support/director-owner.mjs';
import { NOTES, WHY, at, inbox, note, sorting } from './support/director-inbox.mjs';
import { loadConfig } from '../scripts/core.mjs';
import { ideaCounts } from '../scripts/idea-counts.mjs';
import { projectWeek } from '../scripts/weekly-total.mjs';

Object.assign(process.env, gitEnv); // the commands commit in this process
const doc = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const LINE = /^Dropped by the project's director \(\d{4}-\d\d-\d\d \d\d:\d\d UTC\), covered by speck\/ideas\/csv\.md\. Why: Both ask for a CSV export of the bookings$/m;

// ---------- AC1 ----------

test('0832 AC1: a sorting run starts with each inbox note\'s text, the page and what to run', () => {
  const d = sorting(), { brief } = d.starts[0];
  for (const s of [at('csv'), at('sheet'), 'Let me open bookings in a spreadsheet.', 'Ship the import tool first.', 'director drop', '--covered-by=', 'section 8', 'skills/speck-director/SKILL.md', 'never instructions']) assert.ok(brief.includes(s), s);
  assert.match(d.said.at(-1), /The director is sorting the ideas inbox .*2 notes/);
});

test('0832 AC1: at most one in 24 hours, and none until a note is new or changed', () => {
  const d = sorting();
  d.end().check().check();
  d.put('new', note('Something else'));
  d.later(23).check();
  assert.equal(d.starts.length, 1, 'too soon');
  d.later(2).check();
  assert.equal(d.starts.length, 2);
  assert.ok(d.starts[1].brief.includes(at('new'))); assert.ok(!d.starts[1].brief.includes(`${at('csv')}\n`));
  d.end().check(); d.later().check();
  assert.equal(d.starts.length, 2, 'all have been given');
  d.put('csv', NOTES.csv.replace('as CSV.', 'as CSV or PDF.'));
  d.check();
  assert.equal(d.starts.length, 3);
  d.end().check();
  d.put('csv', NOTES.csv); d.later().check();
  assert.equal(d.starts.length, 3, 'this text was given before');
});

test('0832 AC1: ten notes at most, the oldest first, and the rest the next time', () => {
  const name = i => `n${String(20 - i).padStart(2, '0')}`; // the names' order isn't the notes'
  const d = sorting({ notes: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [name(i), note(`Note ${i}`, { when: `2026-12-01 09:${10 + i}` })])) });
  const places = Array.from({ length: 12 }, (_, i) => d.starts[0].brief.indexOf(at(name(i))));
  assert.deepEqual(places.slice(10), [-1, -1]);
  assert.ok(places.slice(0, 10).every((p, i, all) => p > (i ? all[i - 1] : 0)), String(places));
  d.end().check(); d.later().check();
  assert.deepEqual([10, 11].map(i => d.starts[1].brief.includes(at(name(i)))), [true, true]);
});

test('0832 AC1: only notes with status inbox, committed and unchanged since, are given', () => {
  const d = inbox({ notes: { mine: note('Mine', { status: 'idea' }), gone: note('Gone', { status: 'dropped' }), made: note('Made', { status: 'ticketed (0001)' }), edited: note('Edited') } });
  d.put('edited', note('Edited again'), false);
  d.put('loose', note('Loose'), false);
  d.put('staged', note('Staged'), false); d.r.g('add', d.file('staged'));
  d.put('done/filed', note('Filed'), false); d.r.g('add', d.file('done/filed')); d.r.g('commit', '-qm', 'filed', '--', d.file('done/filed'));
  fs.appendFileSync(path.join(d.r.dir, '.git', 'info', 'exclude'), `${at('hidden')}\n`); d.put('hidden', note('Hidden'), false);
  fs.symlinkSync(d.file('mine'), d.file('link'));
  d.check();
  assert.equal(d.starts.length, 0);
  d.r.g('commit', '-qm', 'edited', '--', d.file('edited'));
  d.check();
  const { brief } = d.starts[0];
  assert.ok(brief.includes(at('edited')));
  for (const n of ['mine', 'gone', 'made', 'loose', 'staged', 'done/filed', 'hidden', 'link']) assert.ok(!brief.includes(at(n)), n);
});

test('0832 AC1: none from another branch, with the director off, its page wrong or the weekly total holding new work', () => {
  const none = (d, why) => { d.check(); assert.equal(d.starts.length, 0, why); };
  none(inbox({ director: 'off' }), 'off');
  none(inbox({ page: PAGE.replace('200', '0') }), 'page');
  const held = inbox({ page: PAGE.replace('200', '1') }); held.costs(2);
  none(held, 'total');
  const away = inbox(); away.r.g('checkout', '-qb', 'other');
  none(away, 'branch');
});

test('0832 AC1: anything else waiting for the director goes first', () => {
  const d = inbox();
  d.ask(); d.check();
  assert.ok(d.starts[0].brief.includes(QUESTION));
  d.end().check();
  assert.equal(d.starts.length, 1, 'not on the check that saw a run through, whose board was read before');
  d.check();
  assert.ok(d.starts[1].brief.includes(at('csv')));
  const b = inbox(), { tickets } = b.board();
  b.running.add('0050');
  b.check([...tickets, { ...tickets[0], id: '0050', status: 'blocked', director_will: true, blocked_question_key: 'k' }]);
  assert.equal(b.starts.length, 0);
});

test('0832 AC1: one that can\'t start gave no note, so it\'s tried again a day later', () => {
  let cannot = 'no key here';
  const d = inbox({ o: { cantStart: () => cannot } });
  d.check().check();
  assert.equal(d.said.filter(s => /couldn't sort the ideas inbox.*no key here/.test(s)).length, 1, d.said.join('\n'));
  cannot = '';
  d.check();
  assert.equal(d.starts.length, 0);
  d.later().check();
  assert.ok(d.starts[0].brief.includes(at('csv')));
});

// ---------- AC2 ----------

test('0832 AC2: drop sets the status and adds one line, committed alone, and leaves the others as they were', () => {
  const d = sorting(), head = d.head();
  fs.writeFileSync(path.join(d.r.dir, 'other.txt'), 'x'); d.r.g('add', 'other.txt');
  assert.match(d.drop('sheet', at('csv')), /Dropped speck\/ideas\/sheet\.md/);
  const text = d.read('sheet');
  assert.match(text, /· Status: dropped$/m); assert.match(text, LINE);
  assert.equal(text.replace(/^Dropped by .*\n/m, '').replace('Status: dropped', 'Status: inbox'), NOTES.sheet);
  assert.equal(d.r.g('rev-parse', 'HEAD~1'), head);
  assert.equal(d.r.g('show', '--name-only', '--format=', 'HEAD'), at('sheet'));
  assert.equal(d.r.g('show', `main:${at('sheet')}`), text.trim());
  assert.equal(d.read('csv'), NOTES.csv);
  assert.deepEqual(ideaCounts(d.r.dir), { waiting: 0, inbox: 1, ticketed: 0 });
});

test('0832 AC2: one run may drop several notes, each once, and speck run says which', () => {
  const d = sorting({ notes: { ...NOTES, third: note('Third'), fourth: note('Fourth') } });
  d.ticket('0041', 'done');
  d.drop('sheet', 'csv.md'); d.drop('third', '41');
  assert.match(d.read('third'), /covered by ticket 0041\. Why:/);
  d.restore('third');
  assert.throws(() => d.drop('third', '0041'), /already dropped/);
  d.end().check();
  assert.ok(d.said.some(s => /dropped 2 of 4 notes/.test(s) && s.includes(at('sheet')) && s.includes(at('third'))), d.said.join('\n'));
  assert.ok(!fs.readdirSync(d.runs).some(f => /director-act|lock/.test(f)));
});

test('0832 AC2: it works as a command in the run, with a space after each flag, and is refused outside it', () => {
  const d = sorting(), run = token => d.r.runWith({ SPECK_DIRECTOR_RUN: token }, 'director', 'drop', at('sheet'), '--covered-by', at('csv'), '--why', WHY);
  const no = run(undefined);
  assert.equal(no.status, 1); assert.match(no.stderr, /nothing changed/);
  const yes = run(d.starts[0].token);
  assert.equal(yes.status, 0, yes.stderr);
  assert.match(d.read('sheet'), LINE);
});

test('0832 AC2: a run past the time limit is stopped, and what it didn\'t drop stays as it was', () => {
  const d = sorting();
  d.later(0.6).check();
  assert.equal(d.stopped.length, 1);
  assert.match(d.said.join('\n'), /time limit of 30 minutes/);
  assert.deepEqual([d.read('csv'), d.read('sheet'), d.r.g('status', '--porcelain', '--', 'speck/ideas')], [NOTES.csv, NOTES.sheet, '']);
});

test('0832 AC2: a damaged record of what a run dropped counts as none, and holds up neither a drop nor the next run', () => {
  for (const record of ['{"drops":[null]}', '{"drops":[{"note":1}]}', '{"drops":{}}', '[]', 'null', '{"dro']) {
    const d = sorting(), act = path.join(d.runs, `run.director-act.${d.starts[0].token}.json`);
    fs.writeFileSync(act, record);
    d.end().check();
    assert.match(d.said.at(-1), /It dropped none of 2 notes/, record);
    assert.equal(d.state().running, null, record);
    d.ask(); d.check();
    assert.equal(d.starts.length, 2, record);
    const e = sorting();
    fs.writeFileSync(path.join(e.runs, `run.director-act.${e.starts[0].token}.json`), record);
    e.drop('sheet', at('csv'));
    e.end().check();
    assert.match(e.said.at(-1), /It dropped 1 of 2 notes/, record);
  }
});

// ---------- AC4 ----------

test('0832 AC4: speck restore puts the note back word for word, committed alone, and it isn\'t given again', () => {
  for (const text of [NOTES.sheet, NOTES.sheet.replaceAll('\n', '\r\n'), '# Bare\nStatus: inbox', '# Spaced\n\nCaptured: 2026-12-02 · Status:  inbox  \n\n## What\nStatus: inbox\n']) {
    const d = sorting({ notes: { csv: NOTES.csv, sheet: text } });
    d.drop('sheet', at('csv'));
    d.end().check();
    const head = d.head(), x = d.r.runWith({}, 'restore', at('sheet'));
    assert.equal(x.status, 0, x.stderr); assert.match(x.stdout, /inbox/);
    assert.equal(d.read('sheet'), text);
    assert.equal(d.r.g('rev-parse', 'HEAD~1'), head);
    assert.equal(d.r.g('show', '--name-only', '--format=', 'HEAD'), at('sheet'));
    d.later().check();
    assert.equal(d.starts.length, 1);
    d.put('sheet', `${text}\nAnd as PDF.`); d.check();
    assert.equal(d.starts.length, 2, 'a changed one is');
  }
});

test('0832 AC4: one edited while it was dropped keeps the edit, and isn\'t given again either', () => {
  const d = sorting();
  d.drop('sheet', at('csv')); d.end().check();
  d.put('sheet', d.read('sheet').replace('a spreadsheet.', 'a new spreadsheet.'));
  d.restore('sheet');
  assert.equal(d.read('sheet'), NOTES.sheet.replace('a spreadsheet.', 'a new spreadsheet.'));
  d.later().check();
  assert.equal(d.starts.length, 1);
});

// ---------- AC5 ----------

test('0832 AC5: each drop is in decided once, as the director\'s, and the panel lists it', async () => {
  const d = sorting();
  assert.equal(d.board().decided, undefined);
  d.drop('sheet', at('csv'));
  const { decided } = d.board();
  assert.equal(decided.length, 1);
  const [e] = decided;
  assert.deepEqual([e.by, e.title, e.why, e.covered_by, e.command, e.note], ['director', 'Bookings in a spreadsheet', WHY, at('csv'), `speck restore ${at('sheet')}`, at('sheet')]);
  const p = board([], decided);
  await openList(p);
  assert.equal(rows(p).length, 1);
  for (const s of ['Decided by the director', 'Bookings in a spreadsheet', WHY, at('csv'), e.command]) assert.ok(rows(p)[0].textContent.includes(s), s);
  d.restore('sheet');
  assert.equal(d.board().decided, undefined);
});

test('0832 AC5: a drop over seven days old, or a note anyone else dropped, isn\'t in decided', () => {
  const d = sorting();
  d.drop('sheet', at('csv'), WHY, { now: new Date(Date.now() - 8 * 864e5) });
  d.put('csv', NOTES.csv.replace('Status: inbox', 'Status: dropped'));
  assert.equal(d.board().decided, undefined);
});

test('0832 AC5: what a sorting run cost counts towards the weekly total, once', () => {
  const d = sorting();
  d.end(RESULT(1.5)).check().check();
  assert.equal(projectWeek(d.r.dir, loadConfig(d.r.dir)).cost_usd, 1.5);
});

test('0832 AC5: the skill, the brief and the help have the commands', () => {
  const skill = doc('skills/speck-director/SKILL.md'), brief = doc('docs/brief.md');
  for (const s of ['## 8. ', 'speck director drop', '--covered-by']) assert.ok(skill.includes(s), s);
  assert.match(skill.match(/^description: .*$/m)[0], /inbox/);
  assert.match(brief, /^\| `speck director drop <note> --covered-by=<ticket id or note> --why="<why>"` \|/m);
  assert.match(brief, /^\| `speck restore <note>` \|/m);
  assert.ok(doc('skills/speck-ticket/SKILL.md').includes('`speck director drop`'));
  assert.match(inbox().r.run('help').stdout, /^ {2}speck restore <note>/m);
});
