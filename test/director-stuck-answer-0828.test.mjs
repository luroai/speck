import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0828: the director's answer to speck's question about stuck work: what speck run does with it, what the code refuses
// and who speck says gave it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { env, fakePage, fullViewOf, gitEnv } from './support/panel.mjs';
import { speck } from './support/cli.mjs';
import { answered, set } from './support/director.mjs';
import { changed } from './support/director-ship.mjs';
import { FACTS, OTHER, Q, REC, THIRD, WHEN, WHY, refuses, started, stuck } from './support/director-stuck.mjs';
import { shipsAgain } from '../scripts/director-stuck-act.mjs';
import { directorAnswers } from '../scripts/director-board.mjs';
import { whoWent } from '../scripts/foreman-took.mjs';
import { projectSummary } from '../scripts/panel-summary.mjs';
import { foremanReply } from '../scripts/foreman-answer.mjs';

Object.assign(process.env, gitEnv); // the commands commit in this process
const status = d => speck(d.r.dir, env, 'status').stdout;
const carry = d => d.w.q.check(d.board().tickets);

// An approved ticket auto_ship covers, whose ship was refused, with speck's question about it.
const AGAIN = 'Ship it again', SHIP = [`--recommended=${AGAIN}`, `--options=${OTHER}`];
function approved(facts = SHIP) {
  const { r } = changed({ reword: null }), file = path.join(r.wt, 'speck', 'tickets', fs.readdirSync(path.join(r.wt, 'speck', 'tickets')).find(f => f.startsWith('0001-')));
  return stuck({ facts, question: 'Is the network back?', r: { ...r, file, ticket: () => fs.readFileSync(file, 'utf8') } });
}

// ---------- AC3 ----------

test('0828 AC3: an answer is noted with its reason, and speck run resumes the build with it, once', () => {
  for (const [said, option] of [[REC, REC], [`${THIRD.toUpperCase()}.`, THIRD]]) {
    const d = started();
    d.answer(said);
    assert.ok(d.r.ticket().includes(`\n- The director answered speck's question: ${option} (${WHEN}). Why: ${WHY}\n`), d.r.ticket());
    assert.doesNotMatch(d.view().word, /Needs you/, 'nor while the build is about to carry on');
    d.end();
    carry(d);
    assert.equal(d.w.resumed.length, 1);
    const message = d.w.resumed[0].argv.find(a => a.includes(Q));
    assert.ok(message.includes(`The project's director answered for the user, choosing this option: ${option}. Why: ${WHY}.`), message);
    assert.doesNotMatch(message, /asked the user|Their answer/);
    d.w.running.clear();
    carry(d);
    assert.equal(d.w.resumed.length, 1);
    assert.equal(d.starts.length, 1);
  }
});

test('0828 AC3: only one of the options is taken, with a reason, and each run acts once', () => {
  const d = started();
  refuses(d, /isn't one of the options/, () => d.answer('Something else'));
  refuses(d, /Say which option/, () => d.act(['answer', '0001', `--why=${WHY}`]));
  refuses(d, /Say why/, () => d.act(['answer', '0001', REC]));
  refuses(d, /this one, so nothing changed/, () => d.act(['answer', '0001', REC, `--why=${WHY}`], { token: 'other' }));
  refuses(d, /This run is for/, () => d.act(['answer', '0002', REC, `--why=${WHY}`]));
  refuses(d, /This run is for a question/, () => d.act(['let-ship', '0001', `--why=${WHY}`]));
  d.answer();
  refuses(d, /already dealt with/, () => d.handOver());
});

test('0828 AC3: for an approved ticket auto_ship covers it can only ship it again, which speck run does once', () => {
  const d = approved();
  d.check();
  assert.match(d.starts[0].brief, /Leave the export as it is {3}\(speck refuses this one: the ticket is approved/);
  refuses(d, /says something else/, () => d.answer(OTHER));
  d.answer(AGAIN);
  d.end();
  carry(d);
  carry(d);
  assert.deepEqual([d.w.again, d.w.resumed], [['0001'], []]);
  const none = approved([`--recommended=${REC}`, `--options=${OTHER}`]);
  none.check();
  assert.match(none.starts[0].brief, /speck would refuse any answer, because ticket 0001 is approved/);
  refuses(none, /no option says just that/, () => none.answer(REC));
});

test('0828 AC3: only an option that says just to ship it again counts as that', () => {
  for (const o of ['Ship it again', 'ship it again, once.', 'Reship it', 'Ship 0001 again now', 'Try the ship again', 'Retry the ship']) assert.ok(shipsAgain(o), o);
  for (const o of ['Leave it for now', 'Don\'t ship it again', 'Fix the lock, then ship it again', 'Ship it again tomorrow', 'Ship it again once the network is back', 'Ship it', 'Never reship it', '']) assert.ok(!shipsAgain(o), o);
});

test('0828 AC2: an approved ticket whose ship was refused isn\'t yours to ship while the director is to answer', async () => {
  const d = approved(), board = d.board(), t = board.tickets.find(x => x.id === '0001'), run = { on: true };
  t.ship = { running: false, auto: true, started: new Date().toISOString(), ended: new Date(Date.now() + 1000).toISOString(), message: 'The network is down.' };
  const needs = foreman => projectSummary({ board, foreman, run }).needs.map(n => n.why), page = async foreman => {
    const p = fakePage([{ ...board, run, foreman }]);
    await p.settle();
    return (await fullViewOf(p, '0001')).textContent;
  };
  assert.deepEqual(needs(d.view()), []);
  assert.match(await page(d.view()), /The director will answer speck's question about it/);
  d.check().end();
  assert.deepEqual(needs(d.view()), ['manager', 'ship']);
  assert.doesNotMatch(await page(d.view()), /The director will answer/);
});

// ---------- AC4 ----------

test('0828 AC4: it refuses a question that needs a person, and one you answered or dismissed first', () => {
  const person = started({ facts: [...FACTS, '--needs-person'] });
  assert.match(person.starts[0].brief, /speck would refuse any answer, because speck's question about 0001 needs a person/);
  refuses(person, /needs a person/, () => person.answer());
  for (const [action, said] of [['answer', /the user answered it/], ['dismiss', /the user dismissed it/]]) {
    const d = started();
    d.reply(action);
    refuses(d, said, () => d.answer());
    refuses(d, said, () => d.handOver());
    d.end();
    assert.equal(d.agent().asks.length, 0);
    assert.match(d.said.at(-1), /was settled or its ticket moved on before the director had/);
  }
});

test('0828 AC4: when the claim is already taken, only that reply counts', () => {
  const d = started();
  const [did] = fs.readFileSync(path.join(d.r.runs, 'run.foreman-did.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l));
  const claim = path.join(d.r.runs, `run.foreman-answer.0001.${did.at.replace(/\D/g, '')}.claim`);
  fs.writeFileSync(claim, '{}');
  refuses(d, /already been dealt with/, () => d.answer());
  fs.rmSync(claim);
  d.answer(); // the refusal used up nothing
  assert.throws(() => d.reply(), /already been dealt with: the director answered it/);
});

test('0828 AC4: it refuses once the ticket has moved on', () => {
  const edit = (d, fn) => { fs.writeFileSync(d.r.file, fn(d.r.ticket())); d.r.g('commit', '-qm', 'work', d.r.file); };
  const rec = (d, o) => fs.writeFileSync(d.r.record, JSON.stringify({ ...JSON.parse(fs.readFileSync(d.r.record, 'utf8')), ...o }));
  for (const [move, said] of [
    [d => edit(d, s => s.replace(/^status: .*$/m, 'status: reviewing')), /moved on from building to reviewing/],
    [d => edit(d, s => s.replace('- A note.', '- Another note.')), /its branch has new work/],
    [d => rec(d, { session: 'another' }), /another build of it has run/],
    [d => rec(d, { pid: process.pid, exited: undefined }), /its build is running/],
    [d => fs.rmSync(d.r.record), /can't resume/],
    [d => set(d.r, 'director', 'off'), /director isn't on/],
  ]) {
    const d = started();
    move(d);
    refuses(d, said, () => d.answer());
  }
});

test('0828 AC4: an answer whose build has been carried on before speck run gets to it isn\'t carried out', () => {
  const d = started();
  d.answer();
  fs.writeFileSync(path.join(d.r.dir, 'new.txt'), 'x');
  d.r.g('add', 'new.txt'); d.r.g('commit', '-qm', 'by hand');
  carry(d);
  assert.equal(d.w.resumed.length, 0);
  assert.ok(d.w.said.some(m => /didn't carry out the director's answer/.test(m)), d.w.said.join('\n'));
});

test('0828 AC4: it refuses an option that may let the ticket past the size limit, by the question or why it was asked', () => {
  const named = started({ facts: ['--recommended=Raise max_changed_lines to 9000', `--options=${OTHER}`] });
  assert.match(named.starts[0].brief, /9000 {3}\(speck refuses this one/);
  refuses(named, /past the size limit/, () => named.answer('Raise max_changed_lines to 9000'));
  named.answer(OTHER.toLowerCase());
  const d = stuck({ ask: false });
  d.asks('What next?', ['--recommended=Carry on anyway', '--options=Split off the export'], 'The change is over the size limit');
  d.check();
  refuses(d, /past the size limit/, () => d.answer('Carry on anyway'));
  d.answer('Split off the export');
});

test('0828 AC4: its three answers on a ticket count these and its build\'s questions together', () => {
  const full = started({ notes: `${answered(2)}\n- The director answered speck's question: Old (2026-12-28 10:00 UTC). Why: it fits.` });
  assert.match(full.starts[0].brief, /already answered 3 questions/);
  refuses(full, /already answered 3 questions about ticket 0001/, () => full.answer());
  const d = started({ notes: answered(2) });
  d.answer();
  assert.equal(directorAnswers(d.r.ticket().split('\n')).length, 3);
});

test('0828 AC4: speck answer and speck dismiss still refuse the director', () => {
  const d = started();
  for (const action of ['answer', 'dismiss']) refuses(d, /only you can/, () => foremanReply(d.r.dir, action, '0001', 'x', { env: { SPECK_DIRECTOR_RUN: d.starts[0].token } }));
});

// ---------- AC5 ----------

test('0828 AC5: each answer is in decided once, as the director\'s, with the question, the reason and the other options', () => {
  for (const [d, option, question, others] of [[started(), REC, Q, [OTHER, THIRD]], [approved().check(), AGAIN, 'Is the network back?', [OTHER]]]) {
    d.answer(option);
    d.end();
    carry(d);
    const { decided } = d.board();
    assert.equal(decided.length, 1);
    const { id, by, why, option: went, question: asked, other_options } = decided[0];
    assert.deepEqual({ id, by, why, went, asked, other_options }, { id: '0001', by: 'director', why: WHY, went: option, asked: question, other_options: others });
  }
});

test('0828 AC5: wherever speck says who answered, it names the director', () => {
  const d = started();
  d.answer();
  d.end();
  assert.match(d.said.at(-1), /^0001: The director answered speck's question: Keep the test/);
  const said = status(d);
  assert.match(said, /asked you about 0001: [^\n]* The director answered it at [^\n]*: Keep the test/);
  assert.match(said, /✓ The director answered speck's question: Keep the test/);
  assert.doesNotMatch(said, /You answered/);
  assert.equal(d.board().tickets.find(t => t.id === '0001').went_with.by, 'director');
  assert.equal(whoWent({ by: 'director' }), 'The director answered its question', 'a build\'s own reads as it did');
});

test('0828 AC5: the director\'s skill names both commands for one', () => {
  const skill = fs.readFileSync(new URL('../skills/speck-director/SKILL.md', import.meta.url), 'utf8'), part = skill.split(/^## 5\. /m)[1]?.split(/^## /m)[0] ?? '';
  for (const s of ['speck director answer <id>', 'speck director hand-over <id>', 'Ship it again']) assert.ok(part.includes(s), s);
});
