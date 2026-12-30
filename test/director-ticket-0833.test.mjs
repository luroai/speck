import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0833: the project's director turns an inbox note into a draft ticket.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, T, click, fakePage, full, gitEnv, items, top } from './support/panel.mjs';
import { board, openList, rows } from './support/decided.mjs';
import { FACTS, NOTES, REASON, at, drafts, inbox, make, many, note, sorting, ticketArgs } from './support/director-inbox.mjs';
import { findTicket, lintTicket, loadConfig } from '../scripts/speck.mjs';

Object.assign(process.env, gitEnv); // the commands commit in this process
const doc = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const last = d => d.board().tickets.filter(t => t.status === 'draft').map(t => t.id).sort().at(-1);
const filed = name => `speck/ideas/done/${name}.md`;

// ---------- AC1 ----------

test('0833 AC1: it makes a draft from the note, which is ticketed and filed, committed together and alone', () => {
  const d = sorting(), head = d.head();
  fs.writeFileSync(path.join(d.r.dir, 'other.txt'), 'x'); d.r.g('add', 'other.txt');
  const said = make(d, 'csv'), id = last(d), t = findTicket(d.r.dir, id), rel = path.relative(d.r.dir, t.file);
  assert.ok(said.includes(id) && said.includes(rel), said);
  assert.deepEqual([t.fm.title, t.fm.status, t.fm.source, t.fm.initiative, t.fm.type, t.fm.priority], [FACTS.title, 'draft', filed('csv'), '', '', 3]);
  const e = d.board().tickets.find(x => x.id === id);
  assert.deepEqual([e.problem, e.outcome, e.out_of_scope, e.acceptance_criteria], [FACTS.problem, FACTS.outcome, '- Excel files.', FACTS.criterion]);
  assert.match(e.notes, /^- Made by the project's director from the inbox note speck\/ideas\/done\/csv\.md \(\d{4}-\d\d-\d\d \d\d:\d\d UTC\)\. Why: Exporting bookings is on the page, and nothing covers it$/m);
  assert.deepEqual(lintTicket(t, loadConfig(d.r.dir)).errors, []);
  assert.ok(!fs.existsSync(d.file('csv')));
  assert.equal(d.read('done/csv'), NOTES.csv.replace('Status: inbox', `Status: ticketed (${id})`));
  assert.equal(d.r.g('rev-parse', 'HEAD~1'), head);
  assert.deepEqual(d.r.g('show', '--no-renames', '--name-only', '--format=', 'HEAD').split('\n').sort(), [at('csv'), filed('csv'), rel].sort());
  assert.equal(d.r.g('status', '--porcelain', '--', 'speck/ideas', 'speck/tickets'), '');
  assert.equal(d.read('sheet'), NOTES.sheet);
});

test('0833 AC1: it works as a command, with a space after each flag and no --out-of-scope, and is refused outside the run', () => {
  const d = sorting(), args = ['director', 'ticket', at('csv'), '--title', 'T one', '--problem', 'P.', '--outcome', 'O.', '--criterion', '1. A.', '--criterion', 'B.', '--why', REASON];
  const no = d.r.runWith({ SPECK_DIRECTOR_RUN: undefined }, ...args);
  assert.equal(no.status, 1); assert.match(no.stderr, /nothing changed/);
  const yes = d.r.runWith({ SPECK_DIRECTOR_RUN: d.starts[0].token }, ...args);
  assert.equal(yes.status, 0, yes.stderr);
  const [t] = drafts(d);
  assert.deepEqual([t.title, t.acceptance_criteria, t.out_of_scope], ["T one", ["A.", "B."], "-"]);
});

test('0833 AC1: odd words in a title, a reason or a note\'s name are kept as they are', () => {
  const name = "it's $& #1 — ü", title = 'Say "hi": 50% # $& \\ off', d = sorting({ notes: { [name]: note('Odd') } });
  make(d, name, { title, why: 'It costs $1 (see $&). Why: so' });
  const [t] = drafts(d);
  assert.deepEqual([t.title, t.source, t.director_made.why, t.director_made.note], [title, filed(name), 'It costs $1 (see $&). Why: so', filed(name)]);
});

test('0833 AC1: a run may drop some and ticket others, and speck run says which', () => {
  const d = sorting({ notes: { ...NOTES, ...many(1) } });
  make(d, 'n1'); d.drop('sheet', at('csv'));
  const [t] = drafts(d);
  d.end().check();
  assert.ok(d.said.some(s => s.includes('dropped 1 of 3 notes') && s.includes(`${t.id} from ${at('n1')}`)), d.said.join('\n'));
  assert.equal(d.state().running, null);
  assert.ok(!fs.readdirSync(d.runs).some(f => /director-act|lock/.test(f)));
});

// ---------- AC2 ----------

test('0833 AC2: a note refused for the run\'s limit of three is given to the next run, and one left alone isn\'t', () => {
  const d = sorting({ notes: many(5) });
  for (const n of ['n1', 'n2', 'n3']) make(d, n);
  const before = [d.head(), d.read('n4')];
  assert.throws(() => make(d, 'n4'), /already made 3.*nothing changed/s);
  assert.throws(() => make(d, 'n4'), /already made 3/);
  assert.deepEqual([d.head(), d.read('n4'), drafts(d).length], [...before, 3]);
  d.end().check().check();
  assert.equal(d.starts.length, 1, 'not within a day');
  d.later().check();
  assert.equal(d.starts.length, 2);
  assert.ok(d.starts[1].brief.includes(at('n4'))); assert.ok(!d.starts[1].brief.includes(at('n5')));
  d.end().check(); d.later().check();
  assert.equal(d.starts.length, 2, 'left alone this time');
});

// d with ten drafts the director made, over four runs, and n11 to come.
function ten() {
  const d = inbox({ notes: many(9) });
  for (let i = 0; i < 9; i += 3) { d.put('extra', note(`Extra ${i}`, { status: 'idea' })); d.check(); for (let n = 1; n <= 3; n++) make(d, `n${i + n}`); d.end().check(); if (i < 6) { for (const n of Object.keys(many(9)).slice(i + 3)) d.put(n, `${d.read(n)}More.\n`); d.later(); } }
  d.put('n10', note('Note 10')); d.put('n11', note('Note 11')); d.later().check();
  make(d, 'n10');
  assert.equal(drafts(d).length, 10);
  return d;
}

test('0833 AC2: refused while ten are still drafts, and given again once fewer are', () => {
  const d = ten(), runs = d.starts.length, before = [d.head(), d.read('n11')];
  assert.throws(() => make(d, 'n11'), /10 drafts.*nothing changed/s);
  assert.deepEqual([d.head(), d.read('n11'), drafts(d).length], [...before, 10]);
  d.end().check(); d.later().check();
  assert.equal(d.starts.length, runs, 'ten are still drafts');
  d.put('n12', note('Note 12')); d.check();
  assert.equal(d.starts.length, runs + 1);
  assert.ok(!d.starts.at(-1).brief.includes(at('n11')), 'nor beside a new one');
  assert.match(d.starts.at(-1).brief, /10 .*still drafts/);
  d.end().check();
  const file = findTicket(d.r.dir, drafts(d)[0].id).file;
  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(/^status: draft/m, 'status: cancelled')); d.commit();
  d.later().check();
  assert.ok(d.starts.at(-1).brief.includes(at('n11')));
  make(d, 'n11');
  d.end().check(); d.later().check();
  assert.equal(d.starts.length, runs + 2);
});

test('0833 AC2: a run that couldn\'t start leaves a note that waits for room waiting', () => {
  let cannot = '';
  const d = sorting({ notes: many(4), o: { cantStart: () => cannot } });
  for (const n of ['n1', 'n2', 'n3']) make(d, n);
  assert.throws(() => make(d, 'n4'), /already made 3/);
  d.end().check(); cannot = 'no key here'; d.later().check();
  assert.equal(d.starts.length, 1);
  cannot = ''; d.later().check();
  assert.ok(d.starts[1].brief.includes(at('n4')));
});

// ---------- AC3 ----------

test('0833 AC3: speck status shows that the director made it and why, and the board has it', () => {
  const d = sorting();
  make(d, 'csv');
  const [t] = drafts(d), out = d.r.run('status').stdout;
  assert.deepEqual([t.director_made.why, t.director_made.note], [REASON, filed('csv')]);
  assert.match(out, new RegExp(`${t.id} .*\\n +→ The director made it from an inbox note: ${REASON}`));
  assert.equal(d.board().tickets.find(x => x.id !== t.id).director_made, null);
  d.r.run('set', t.id, 'status', 'ready');
  assert.equal(findTicket(d.r.dir, t.id).fm.status, 'ready', 'you may set it ready');
});

test('0833 AC3: the panel shows it on the draft and in its full view', async () => {
  const made = { at: '2026-12-30T08:00:00.000Z', why: REASON, note: filed('csv') }, said = `Made by the director from an inbox note: ${REASON}`;
  const boards = [{ errors: [], warnings: [] }, { errors: ['Line 3 is wrong.'], warnings: [] }].map(m => ({ tickets: [full('0002', { director_made: made, lint_messages: m, lint: { errors: m.errors.length, warnings: 0 } }), full('0003', { director_made: null })], ideas: [] }));
  const p = fakePage(boards), pane = p.byId('full-ticket'), times = () => pane.textContent.split(said).length - 1;
  await p.settle();
  const [a, b] = items(p);
  assert.ok(a.textContent.includes(said)); assert.ok(!b.textContent.includes('Made by the director'));
  click(top(a));
  click(p.all(items(p)[0]).find(n => n.tagName === 'button' && n.textContent === 'Full ticket'));
  assert.equal(times(), 1);
  p.timers.shift()(); await p.settle();
  assert.ok(pane.textContent.includes('Line 3 is wrong.')); assert.equal(times(), 1, 'still, once its ready check is drawn again');
});

test('0833 AC3: neither the director, an owner nor a build can set it ready, whatever its type', () => {
  const d = sorting();
  make(d, 'csv');
  const [{ id }] = drafts(d), status = () => findTicket(d.r.dir, id).fm.status, file = findTicket(d.r.dir, id).file;
  assert.throws(() => d.act(['ready', id, '--why=x']), /only sorts the ideas inbox/);
  for (const type of ['', 'fix']) {
    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(/^type: \S+/m, `type: "${type}"`)); 
    for (const key of ['SPECK_DIRECTOR_RUN', 'SPECK_BUILD_SESSION', 'SPECK_FOREMAN_RUN']) {
      const x = d.r.runWith({ [key]: d.starts[0].token }, 'set', id, 'status', 'ready');
      assert.equal(x.status, 1, key); assert.match(x.stderr, /Only you can set a ticket ready/, key);
    }
  }
  assert.equal(status(), 'draft');
  d.end().check().check(); d.later().check();
  assert.equal(d.starts.length, 1, 'no run is started for it');
});

// ---------- AC4 ----------

test('0833 AC4: each is in decided once, and the panel lists it with the note\'s title, the ticket and the reason', async () => {
  const d = sorting();
  make(d, 'csv', { title: 'Download the bookings' });
  const [t] = drafts(d), { decided } = d.board();
  assert.equal(decided.length, 1);
  const [e] = decided;
  assert.deepEqual([e.by, e.title, e.ticket, e.ticket_title, e.why, e.note], ['director', 'Export bookings as CSV', t.id, 'Download the bookings', REASON, filed('csv')]);
  const p = board([T(t.id, 'draft')], decided);
  await openList(p);
  assert.equal(rows(p).length, 1);
  for (const s of ['Decided by the director', 'Export bookings as CSV', `${t.id} · Download the bookings`, REASON]) assert.ok(rows(p)[0].textContent.includes(s), s);
  d.r.run('set', t.id, 'status', 'ready');
  assert.equal(d.board().decided.length, 1, 'still, once you set it ready');
});

test('0833 AC4: one over seven days old isn\'t there, and one whose note has gone has the ticket\'s title', () => {
  const old = sorting();
  make(old, 'csv', {}, { now: new Date(Date.now() - 8 * 864e5) });
  assert.equal(old.board().decided, undefined);
  const d = sorting();
  make(d, 'csv', { title: 'Download the bookings' }); fs.rmSync(d.file('done/csv'));
  assert.equal(d.board().decided[0].title, 'Download the bookings');
});

// ---------- AC5 ----------

test('0833 AC5: the brief of a run, the skill, the docs and the help have the command', () => {
  const { brief } = sorting().starts[0], skill = doc('skills/speck-director/SKILL.md');
  for (const text of [brief, skill]) for (const s of ['director ticket', '--title=', '--problem=', '--outcome=', '--criterion=', '--out-of-scope=', '--why=']) assert.ok(text.includes(s), s);
  assert.match(brief, /section 8 and section 9/); assert.match(skill, /^## 9\. /m);
  assert.match(doc('docs/brief.md'), /^\| `speck director ticket <note> --title="<title>" --problem="<problem>" --outcome="<outcome>" --criterion="<criterion>" --why="<why>"` \|/m);
  assert.match(inbox().r.run('help').stdout, /speck director ticket <note>/);
});

test('0833 AC5: with the director off no run starts and the command is refused', () => {
  const d = inbox({ director: 'off' });
  d.check();
  assert.equal(d.starts.length, 0);
  assert.throws(() => d.act(ticketArgs('csv'), { token: 'x' }), /nothing changed/);
  assert.equal(d.board().tickets[0].director_made, null);
});
