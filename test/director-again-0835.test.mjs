import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0835: the project's director meets a question it has settled before.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, env, gitEnv } from './support/panel.mjs';
import { speck } from './support/cli.mjs';
import { D, board, openList, rows } from './support/decided.mjs';
import { NOW, OTHER, REC, again as askAgain, refuses } from './support/director.mjs';
import { refused } from './support/director-owner.mjs';
import { DROP, WHY as HELD_WHY } from './support/director-held.mjs';
import { BECAUSE, BEFORE, SUGGEST, again, ago, askedAgain, heldAgain, notesIn, past } from './support/director-again.mjs';
import { settledBefore } from '../scripts/director-again.mjs';
import { loadConfig } from '../scripts/speck.mjs';

Object.assign(process.env, gitEnv); // the commands commit in this process
const decided = (d, id) => d.board().decided.find(x => x.id === id);
const listed = d => settledBefore(d.r.dir, loadConfig(d.r.dir), d.r.runs, NOW.getTime());

// ---------- AC1 ----------

test('0835 AC1: the brief for a build\'s question lists earlier answers, newest first, with the ticket, question, option and reason', () => {
  const d = again({ give: r => { past(r, '0003', [{ at: ago(9) }]); past(r, '0004', [{ at: ago(2), question: 'Two lines\nof it?', option: OTHER, why: 'The new one is on the page' }]); } }), brief = d.brief();
  assert.ok(brief.includes(`- 0004 (ticket 0004, 2026-12-27): Two lines of it? You chose: ${OTHER}. Why: The new one is on the page.`), brief);
  assert.ok(brief.includes(`- 0003 (ticket 0003, 2026-12-20): ${BEFORE} You chose: ${REC}. Why: ${BECAUSE}.`));
  assert.ok(brief.indexOf('- 0004 (') < brief.indexOf('- 0003 ('));
  assert.ok(brief.includes('--same-as=') && brief.includes('--suggest='));
});

test('0835 AC1: one from over 30 days ago, one without its reason or question, one about stuck work and one never taken aren\'t listed', () => {
  const d = again({ run: false, give: r => {
    past(r, '0003', [{ at: ago(31) }]); past(r, '0004', [{}]); past(r, '0005', [{ question: null }]);
    const file = path.join(r.dir, 'speck', 'tickets', 'done', '0004-x.md');
    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('The director answered:', 'The director answered speck\'s question:'));
    fs.writeFileSync(path.join(r.runs, 'run.director-held.json'), JSON.stringify({ '0003': [{ key: 'k', option: REC, why: 'x', at: ago(1).toISOString(), second: null }] }));
  } });
  assert.deepEqual(listed(d), []);
  d.a.check();
  assert.ok(!d.brief().includes('--same-as'), 'with none, the brief is as it was');
  assert.deepEqual(listed(again({ run: false, give: r => past(r, '0003', [{ at: ago(29.9) }]) })).map(a => a.name), ['0003']);
});

test('0835 AC1: at most 20 are listed, each cut short, so the brief still fits in one argument', () => {
  const long = '日本語のとても長い質問'.repeat(300);
  const d = again({ edit: s => s.replace('- A note.', `- ${'a long note '.repeat(9000)}`), give: r => { for (let i = 10; i < 35; i++) past(r, `00${i}`, [{ at: ago(i / 2), question: long, why: long }]); } });
  assert.deepEqual(listed(d).map(a => a.ref), Array.from({ length: 20 }, (_, i) => `00${i + 10}`));
  assert.equal(d.brief().match(/^- 00\d\d \(ticket/gm).length, 20);
  assert.ok(Buffer.byteLength(d.brief()) < 100000, String(Buffer.byteLength(d.brief())));
  assert.ok(!d.brief().includes('\uFFFD'));
});

test('0835 AC1: two answers on one ticket are listed each under a name of its own, with its own reason', () => {
  const d = again({ give: r => past(r, '0003', [{ at: ago(5), question: 'First?', why: 'one' }, { at: ago(4), question: 'Second?', why: 'two' }]) });
  assert.deepEqual(listed(d).map(a => [a.name, a.question, a.why]), [['0003', 'Second?', 'two'], ['0003/2', 'First?', 'one']]);
  d.same('3/2');
  assert.match(d.notes()[0].text, /ticket 0003 asked: First\?/);
});

test('0835 AC1: the brief for an owner\'s question lists them too, with the initiative and number, and leaves out one you overruled', () => {
  const d = askedAgain(), brief = d.starts.at(-1).brief;
  assert.match(brief, /^- alpha#1 \(question 1 of initiative "alpha", .*\): Which export format first\? You chose: CSV\. Why: The page puts the import tool first\.$/m);
  assert.ok(brief.includes('--same-as='));
  d.user(1, 'PDF');
  assert.deepEqual(settledBefore(d.r.dir, loadConfig(d.r.dir), d.runs), []);
});

test('0835 AC1: records that can\'t be read, or hold odd values, leave the question to be answered as before', () => {
  const d = again({ give: r => {
    past(r, '0003', [{}]);
    fs.writeFileSync(path.join(r.runs, '0004.json'), '{');
    fs.writeFileSync(path.join(r.runs, '0005.json'), JSON.stringify({ calls: [null, { by: 'director', option: 'x', at: 'never', question: 'q' }, { by: 'director', option: 'x', at: ago(1).toISOString(), question: 'q', same_as: 7, idea_note: {} }] }));
  } });
  assert.deepEqual(listed(d).map(a => a.name), ['0003'], 'ticket 0005 is gone, and its reason with it');
  assert.match(d.same(), /Wrote/);
});

// ---------- AC2 ----------

test('0835 AC2: the answer to a build\'s question writes one idea note on the base branch, committed alone', () => {
  const d = again(), before = d.mainHead();
  fs.writeFileSync(path.join(d.main, 'staged.txt'), 'yours'); d.git('add', 'staged.txt');
  assert.match(d.same(), /resumes its build with .*Wrote speck\/ideas\/.*and committed it\. Stop here\.$/);
  const [note, ...rest] = d.notes();
  assert.equal(rest.length, 0);
  assert.match(note.text, /^# Say in AGENTS\.md that pages keep the old layout\n\nCaptured: \d{4}-\d\d-\d\d \d\d:\d\d · Status: inbox\nFrom ticket: 0001\nRaised by: agent\n\n## What\n/);
  for (const s of [BEFORE, BECAUSE, 'Which layout should the export page have?', `answer: ${REC}.`, 'The page puts the import tool first', SUGGEST, 'ticket 0003', 'ticket 0001']) assert.ok(note.text.includes(s), s);
  assert.ok(note.text.split('\n').length < 30);
  assert.equal(d.git('rev-parse', 'HEAD~1').trim(), before);
  assert.deepEqual(d.last().slice(1), [`A\t${note.path}`]);
  assert.match(d.git('status', '--porcelain'), /^A {2}staged\.txt/);
  assert.match(d.r.ticket(), /^status: building$/m);
  assert.equal(d.rec().go_with.option, REC);
});

test('0835 AC2: the answer to an owner\'s question does too', () => {
  const d = askedAgain();
  assert.match(d.same(), /next round is due.*Wrote speck\/ideas\//);
  const [note] = notesIn(d.r.dir);
  for (const s of ['question 1 of initiative "alpha" asked: Which export format first?', 'answer: CSV.', 'question 2 of initiative "alpha" asked: And for the report, which format?', 'answer: PDF.', 'Reports are read, not edited', SUGGEST, 'Status: inbox', 'Raised by: agent']) assert.ok(note.text.includes(s), s);
  assert.equal(d.r.g('show', '--name-only', '--format=', 'HEAD').trim(), note.path);
  assert.equal(JSON.parse(d.store())[1].answer, 'PDF');
});

test('0835 AC2: an answer held for a second agent writes its note only once it\'s taken', () => {
  const flags = ['--same-as=0003', `--suggest=${SUGGEST}`], choose = d => d.go(['answer', '0001', DROP, '--changes-check=yes', `--why=${HELD_WHY}`, ...flags]);
  const d = heldAgain();
  choose(d);
  assert.deepEqual(d.notes(), []);
  d.next();
  assert.match(d.agree(), /Wrote speck\/ideas\//);
  assert.ok(d.notes()[0].text.includes(`answer: ${DROP}. Its reason: ${HELD_WHY}.`));
  assert.equal(decided(d, '0001').idea_note, d.notes()[0].path);
  const no = heldAgain();
  choose(no); no.next(); no.against();
  assert.deepEqual(no.notes(), []);
});

test('0835 AC2: a note already there by that name, in the inbox or filed, is never written over', () => {
  const name = () => { const d = again(); d.same(); return d.notes()[0].path; }, rel = name(), d = again();
  fs.mkdirSync(path.join(d.main, 'speck', 'ideas', 'done'), { recursive: true });
  fs.writeFileSync(path.join(d.main, rel), 'yours');
  fs.writeFileSync(path.join(d.main, rel.replace('ideas/', 'ideas/done/').replace('.md', '-2.md')), 'filed');
  d.same();
  assert.equal(fs.readFileSync(path.join(d.main, rel), 'utf8'), 'yours');
  assert.equal(decided(d, '0001').idea_note, rel.replace('.md', '-3.md'));
});

// ---------- AC3 ----------

test('0835 AC3: refused, changing nothing, with one option without the other, a name not in the brief or a private word', () => {
  const d = again();
  for (const flags of [['--same-as=0003'], [`--suggest=${SUGGEST}`], ['--same-as=0003', '--suggest='], ['--same-as', '--suggest=x'], ['--same-as=0003', '--same-as=0004', '--suggest=x']])
    refuses(d, /together, each once/, () => d.go(...flags));
  for (const name of ['0004', '0001', '0003/2', 'alpha#1', 'constructor', '../0003']) refuses(d, /isn't one of the earlier answers/, () => d.same(name));
  const home = process.env.HOME, fake = fs.mkdtempSync(path.join(path.dirname(d.r.dir), 'home-'));
  fs.mkdirSync(path.join(fake, '.config', 'speck'), { recursive: true });
  fs.writeFileSync(path.join(fake, '.config', 'speck', 'private-words'), 'zebrafish\n');
  process.env.HOME = fake;
  try { refuses(d, /would hold/, () => d.same('0003', 'Ask Zebrafish first')); } finally { process.env.HOME = home; }
  refuses(d, /only for an answer/, () => d.a.act('hand-over', '0001', '--why=x', '--same-as=0003', '--suggest=x'));
  assert.deepEqual(d.notes(), []);
  assert.match(d.same('3'), /Wrote/, 'and the run may still answer');
  const o = askedAgain();
  refused(o, /isn't one of the earlier answers/, () => o.same('alpha#7'));
});

test('0835 AC3: an earlier answer that led to a note, or was the same as one that did, leads to no second one', () => {
  const first = { ref: '0003', at: ago(9).toISOString() }, note = 'speck/ideas/2026-12-21-gone.md'; // the note itself is long gone
  const give = r => { past(r, '0003', [{ at: ago(9) }]); past(r, '0004', [{ at: ago(8), same_as: first, idea_note: note }]); past(r, '0005', [{ at: ago(2), same_as: first }]); past(r, '0006', [{ at: ago(1), same_as: { ref: '0009', at: ago(50).toISOString() } }]); };
  for (const name of ['0003', '0004', '0005']) {
    const d = again({ give }), head = d.mainHead();
    assert.match(d.same(name), /already led to one: speck\/ideas\/2026-12-21-gone\.md/);
    assert.deepEqual([d.notes(), d.mainHead(), d.rec().calls[0].same_as.ref, decided(d, '0001').idea_note], [[], head, name, undefined]);
  }
  assert.match(again({ give }).same('0006'), /Wrote/);
});

test('0835 AC3: what\'s kept of a note outlasts the ticket\'s next answer', () => {
  const d = again();
  d.same();
  const { idea_note } = decided(d, '0001');
  askAgain(d, 'And the colour?\n\nRecommended: Blue\nOther options: Red');
  fs.writeFileSync(d.r.record, JSON.stringify({ ...d.rec(), exited: NOW.toISOString(), go_with: undefined }));
  d.a.end(); d.a.check();
  assert.ok(d.brief().includes('- 0001 (ticket 0001, 2026-12-29)'));
  assert.match(d.a.act('answer', '0001', 'Blue', '--changes-check=no', '--why=x', '--same-as=0001', '--suggest=y'), /already led to one/);
  assert.deepEqual(d.rec().calls.map(c => c.idea_note), [idea_note, undefined]);
});

test('0835 AC3: when the note can\'t be written the answer still stands, says so and leaves nothing behind', () => {
  const stands = (d, why) => {
    assert.match(d.same(), why);
    assert.match(d.r.ticket(), /^status: building$/m);
    assert.deepEqual([d.rec().go_with.option, decided(d, '0001').idea_note], [REC, undefined]);
  };
  const away = again();
  away.git('checkout', '-q', '-b', 'elsewhere');
  stands(away, /Your answer stands, but the idea note couldn't be written: .* not main/);
  const locked = again(), lock = path.resolve(locked.main, locked.git('rev-parse', '--git-path', 'index.lock').trim());
  fs.writeFileSync(lock, '');
  stands(locked, /Your answer stands, but the idea note couldn't be written: .*index\.lock/);
  fs.rmSync(lock);
  assert.deepEqual([locked.notes(), locked.git('status', '--porcelain').trim()], [[], '']);
  const over = askedAgain();
  over.user(1, 'PDF'); // after the brief listed it
  assert.match(over.same(), /Your answer stands.*overruled/);
  assert.deepEqual([notesIn(over.r.dir), JSON.parse(over.store())[1].answer], [[], 'PDF']);
});

// ---------- AC4 ----------

test('0835 AC4: decided and the panel\'s list name the note, which is all that\'s written', async () => {
  const d = again();
  d.same();
  const [{ path: note }] = d.notes(), entry = decided(d, '0001');
  assert.equal(entry.idea_note, note);
  assert.equal(d.git('status', '--porcelain').trim(), '');
  const o = askedAgain(), head = o.r.g('rev-parse', 'HEAD').trim();
  o.same();
  assert.equal(o.r.g('diff', '--name-only', head, 'HEAD').trim(), decided(o, 'alpha#2').idea_note);
  o.user(2, 'Excel');
  assert.equal(decided(o, 'alpha#2').idea_note, notesIn(o.r.dir)[0].path, 'still once you overrule the answer');
  const p = board([], [D('0001', entry), D('0002', { by: 'director', why: 'x' })]);
  await openList(p);
  const [one, two] = rows(p).map(r => r.textContent);
  assert.ok(one.includes('Idea note') && one.includes(note), one);
  assert.ok(!two.includes('Idea note'));
});

// ---------- AC5 ----------

test('0835 AC5: the skill and the brief name the two options', () => {
  for (const f of ['skills/speck-director/SKILL.md', 'docs/brief.md']) {
    const text = fs.readFileSync(path.join(ROOT, f), 'utf8');
    for (const s of ['--same-as=', '--suggest=']) assert.ok(text.includes(s), `${f}: ${s}`);
  }
});

test('0835 AC5: with the director off, nothing starts and the options are refused', () => {
  const d = again({ director: 'off' });
  assert.equal(d.a.starts.length, 0);
  assert.throws(() => d.same(), /none is running as this one/);
  assert.notEqual(speck(d.r.dir, env, 'director', 'answer', '0001', REC, '--same-as=0003', '--suggest=x', '--why=x').status, 0);
  assert.deepEqual(d.notes(), []);
});
