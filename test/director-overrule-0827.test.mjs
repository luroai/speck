import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0827: the user overrules an answer the project's director gave an initiative's owner.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { gitEnv } from './support/panel.mjs';
import { D, board, openList, rows } from './support/decided.mjs';
import { WHY, answeredBefore, begun } from './support/director-owner.mjs';
import { NOBODY, REL } from './support/director-raise.mjs';
import { BUILD, askReady } from './support/director-ready.mjs';
import { round, roundOf } from './support/owner.mjs';
import { closed, leavesAll, overrules, question, raised, readied, says } from './support/director-overrule.mjs';
import { entryQuestions, forRound, markGiven, newAnswers } from '../scripts/owner-questions.mjs';
import { ownerBrief } from '../scripts/owner-round.mjs';
import { addRound, ownerDue, readRounds } from '../scripts/owner.mjs';
import { ownerReadies } from '../scripts/owner-ready.mjs';
import { readInitiatives } from '../scripts/initiatives.mjs';

Object.assign(process.env, gitEnv);
const answered = option => { const d = begun(); d.answer(option); d.end(); return d; };
const alone = (d, head, rel) => { assert.equal(d.r.g('rev-parse', 'HEAD~1'), head); assert.equal(d.r.g('show', '--name-only', '--format=', 'HEAD'), rel); assert.match(d.r.g('log', '-1', '--format=%s'), /user overruled/); };
const alphaOf = d => readInitiatives(d.r.dir).find(i => i.id === 'alpha');
const NOTE = ['initiative', 'note', 'alpha', '--read=x', '--decided=y', '--none=z'];

// ---------- AC1 ----------

test('0827 AC1: the user\'s answer replaces the director\'s, which is kept with its reason', () => {
  const d = answered('CSV'), was = question(d), head = d.r.g('rev-parse', 'HEAD');
  assert.match(overrules(d, 'pdf.'), /Answered question 1 of initiative "alpha": PDF\nThat overrules the director's answer, "CSV"\./);
  const q = question(d);
  assert.deepEqual([q.state, q.answer, q.answered_by, q.answer_why, q.given_at], ['answered', 'PDF', undefined, undefined, undefined]);
  assert.deepEqual(q.overruled, { answer: 'CSV', why: WHY, at: was.answered_at });
  assert.equal(d.r.g('rev-parse', 'HEAD'), head, 'it had changed nothing');
  assert.match(overrules(answered('CSV'), 'Neither, ask me in March'), /: Neither, ask me in March\n/, 'your own words');
});

test('0827 AC1: refused for the director\'s own answer, one the user gave or gave since, a withdrawn one and anyone else', () => {
  const d = answered('CSV');
  leavesAll(d, () => says(d, ' csv. '), /already answered question 1 .*nothing changed/);
  leavesAll(d, () => says(d, 'PDF', { number: 7 }), /no question 7/);
  for (const who of ['SPECK_DIRECTOR_RUN', 'SPECK_FOREMAN_RUN', 'SPECK_BUILD_SESSION', 'SPECK_OWNER_ROUND']) leavesAll(d, () => says(d, 'PDF', { who: { [who]: 'x' } }), /Only you can answer/);
  overrules(d, 'PDF');
  leavesAll(d, () => says(d, 'Excel'), /isn't waiting for an answer: it was answered, "PDF"/);
  d.ask('Which colour?'); d.user(2, 'Blue');
  leavesAll(d, () => says(d, 'Red', { number: 2 }), /isn't waiting/);
  d.ask('Which font?'); d.withdraw(3);
  leavesAll(d, () => says(d, 'Serif', { number: 3 }), /withdrawn/);
});

// ---------- AC2 ----------

test('0827 AC2: a limit the director raised goes back to what it was, committed alone', () => {
  const d = raised(), head = d.head(), text = d.text();
  assert.equal(d.alpha().owner.max_open, 5);
  fs.writeFileSync(path.join(d.r.dir, 'other.txt'), 'x'); d.r.g('add', 'other.txt');
  assert.match(overrules(d, 'Keep it'), /Put back, and committed: owner\.max_open to 3\./);
  assert.equal(d.text(), text.replace('max_open: 5 ', 'max_open: 3 '));
  alone(d, head, REL);
  assert.equal(question(d).overruled.put_back, 'owner.max_open to 3');
});

test('0827 AC2: an initiative the director marked done is active again, and its owner\'s next round is due', () => {
  const d = closed(), head = d.head();
  assert.equal(d.alpha().status, 'done');
  const out = overrules(d, 'Keep going');
  assert.match(out, /Put back, and committed: the initiative to active\./);
  assert.match(out, /next round is due/);
  assert.equal(d.alpha().status, 'active');
  assert.match(d.text(), /^status: active {3}# where it is$/m);
  alone(d, head, REL);
});

test('0827 AC2: a ticket the director set ready is a draft again, noted, and only the user can set it ready', () => {
  const d = readied(), head = d.head(), rel = path.relative(d.r.dir, d.ticketOf(d.id).file);
  assert.match(overrules(d, 'Drop it'), new RegExp(`Put back, and committed: ticket ${d.id} to a draft\\. Only you can set ticket ${d.id} ready now`));
  const t = d.ticketOf(d.id);
  assert.equal(t.fm.status, 'draft');
  assert.match(t.raw, /^- You overruled the project's director, .* question 1 of initiative "alpha" \(\d{4}-\d\d-\d\d \d\d:\d\d UTC\)\./m);
  assert.equal(ownerReadies([t]).length, 1, 'it still counts towards owner.max_per_week');
  alone(d, head, rel);
  // Its owner may edit its draft, so the line can go: the question's record still says so.
  d.edit(d.id, raw => raw.replace(/^- You overruled.*\n/m, ''));
  d.round(({ run }) => {
    const before = [d.ticketOf(d.id).raw, d.head()], x = run('owner', 'ready', d.id);
    assert.equal(x.status, 1); assert.match(x.stderr, /only the user can set it ready/);
    const asks = run(...askReady(d.id));
    assert.equal(asks.status, 1); assert.match(asks.stderr, /only the user can set it ready/);
    assert.deepEqual([d.ticketOf(d.id).raw, d.head()], before);
  }, { commit: false });
  assert.equal(d.r.runWith(NOBODY, 'set', d.id, 'status', 'ready').status, 0, 'the user can');
});

test('0827 AC2: a question already asked about the ticket can\'t have the director set it ready, and nor can a build a fix ticket', () => {
  const d = readied(), store = JSON.parse(d.store());
  overrules(d, 'Drop it');
  d.round(({ run }) => assert.equal(run('owner', 'ask', 'Build it after all?', `--recommended=${BUILD}`, '--options=No', '--why=x').status, 0));
  const file = path.join(d.r.dir, 'speck/.cache/owners/alpha.questions.json'), all = JSON.parse(d.store()), hash = store[0].sets_text;
  fs.writeFileSync(file, JSON.stringify(all.map(q => (q.number === 2 ? { ...q, sets: store[0].sets, sets_text: hash } : q))));
  d.check();
  assert.throws(() => d.answer(BUILD, 'alpha#2'), /only the user can set it ready/i);
  d.edit(d.id, raw => raw.replace(/^status: draft/m, 'type: fix\npriority: 0\nstatus: draft').replace(/^type: ""\n/m, '').replace(/^priority: (?!0).*\n/m, ''));
  const x = d.r.runWith({ ...NOBODY, SPECK_BUILD_SESSION: 'x' }, 'set', d.id, 'status', 'ready');
  assert.equal(x.status, 1, x.stdout); assert.match(x.stderr, /Only you can set a ticket ready/);
});

test('0827 AC2: when the commit is refused, or the answer can\'t be saved, neither the change nor the answer is made', () => {
  for (const [make, answer] of [[raised, 'Keep it'], [closed, 'Keep going'], [readied, 'Drop it']]) {
    const d = make(), hook = path.join(d.r.dir, '.git', 'hooks', 'pre-commit');
    fs.mkdirSync(path.dirname(hook), { recursive: true });
    fs.writeFileSync(hook, '#!/bin/sh\necho no commits today >&2\nexit 1\n', { mode: 0o755 });
    leavesAll(d, () => says(d, answer), /no commits today/);
    // The question changes while the commit is made, as when a slow hook outlasts the lock.
    const file = path.join(d.r.dir, 'speck/.cache/owners/alpha.questions.json');
    fs.writeFileSync(hook, `#!/bin/sh\nsed -i.bak 's/Work waits on it/Changed/; s/All of it has shipped/Changed/; s/The rest waits on it/Changed/' '${file}'\n`, { mode: 0o755 });
    const files = () => [d.text(), d.id && d.ticketOf(d.id).raw], before = files(), x = says(d, answer);
    assert.equal(x.status, 1); assert.match(x.stderr, /changed meanwhile, so nothing changed/);
    assert.deepEqual(files(), before);
    assert.equal(question(d).answered_by, 'director');
    assert.equal(d.r.g('status', '--porcelain', '--', 'speck/tickets', REL), '');
  }
});

test('0827 AC2: on another branch nothing changes, and it says to switch', () => {
  const d = raised();
  d.r.g('switch', '-qc', 'elsewhere');
  leavesAll(d, () => says(d, 'Keep it'), /Switch to main/);
});

// ---------- AC3 ----------

const leaves = (d, answer, said) => {
  const files = () => [d.head(), d.text(), d.id && d.ticketOf(d.id).raw, d.r.g('status', '--porcelain')], before = files(), out = overrules(d, answer);
  assert.match(out, /Not put back: /); assert.match(out, said);
  assert.deepEqual(files(), before, 'left as it was');
  const q = question(d);
  assert.equal(q.overruled.put_back, undefined);
  assert.ok(q.overruled.left);
  assert.match(ownerBrief(d.r.dir, d.alpha(), null), /Not put back: /);
  return out;
};

test('0827 AC3: a limit with another value now is left, saying how to change it', () => {
  const d = raised();
  d.commit('max_open', 8);
  leaves(d, 'Keep it', /owner\.max_open is 8 now.*speck initiative set alpha owner\.max_open 3/);
  const back = raised();
  back.commit('max_open', 3);
  leaves(back, 'Keep it', /owner\.max_open is 3 already/);
});

test('0827 AC3: an initiative whose status has changed again is left, even when it\'s done again', () => {
  const to = (d, s) => { fs.writeFileSync(d.file, d.text().replace(/^status: \w+/m, `status: ${s}`)); d.r.g('commit', '-qm', s, '--', REL); };
  const d = closed();
  to(d, 'dropped');
  leaves(d, 'Keep going', /status is dropped now.*speck initiative set alpha status active/);
  const again = closed();
  to(again, 'active'); to(again, 'done');
  leaves(again, 'Keep going', /changed again.*speck initiative set alpha status active/);
  const active = closed();
  to(active, 'active');
  leaves(active, 'Keep going', /is active already/);
});

test('0827 AC3: a ticket that\'s no longer ready, or whose build has started, is left', () => {
  const started = readied();
  started.r.g('branch', `speck/${started.id}-export-as-csv`);
  leaves(started, 'Drop it', new RegExp(`build of ticket ${started.id} has started.*speck stop ${started.id}`));
  for (const [status, said] of [['draft', /is a draft already/], ['blocked', /is blocked now.*speck cancel/]]) {
    const d = readied();
    d.edit(d.id, raw => raw.replace(/^status: ready/m, `status: ${status}`));
    leaves(d, 'Drop it', said);
  }
  const d = readied();
  assert.equal(d.r.runWith(NOBODY, 'cancel', d.id, 'not now').status, 0);
  d.save();
  leaves(d, 'Drop it', /is cancelled/);
  const gone = readied();
  fs.rmSync(gone.ticketOf(gone.id).file);
  assert.match(overrules(gone, 'Drop it'), /can't be read/);
});

test('0827 AC3: a build that starts while its ticket is being put back keeps it ready', () => {
  const d = readied(), hook = path.join(d.r.dir, '.git', 'hooks', 'pre-commit');
  fs.mkdirSync(path.dirname(hook), { recursive: true });
  fs.writeFileSync(hook, `#!/bin/sh\ngit branch speck/${d.id}-x 2>/dev/null || true\n`, { mode: 0o755 });
  const { raw } = d.ticketOf(d.id);
  assert.match(overrules(d, 'Drop it'), /Not put back: the build of ticket \d+ has started/);
  assert.equal(d.ticketOf(d.id).raw, raw);
  assert.equal(d.r.g('status', '--porcelain', '--', 'speck/tickets'), '');
});

test('0827 AC3: a file with uncommitted changes is left, saying what to do', () => {
  for (const [make, answer, todo] of [[raised, 'Keep it', /owner\.max_open 3/], [closed, 'Keep going', /status active/]]) {
    const d = make();
    fs.appendFileSync(d.file, '\nMine.\n');
    leaves(d, answer, /has changes nobody has committed/);
    assert.match(question(d).overruled.left, /nobody has committed/);
    const staged = make();
    fs.appendFileSync(staged.file, '\nMine.\n'); staged.r.g('add', REL);
    leaves(staged, answer, todo);
  }
  const d = readied();
  d.edit(d.id, raw => `${raw}\nMine.\n`, false);
  leaves(d, 'Drop it', new RegExp(`nobody has committed.*speck set ${d.id} status draft`));
});

// ---------- AC4 ----------

test('0827 AC4: a round running as you overrule isn\'t counted as given it, and the next one is, with both answers', () => {
  const d = raised(), run = cmds => { const x = round(d.r, 'does', { ...NOBODY, OWNER_DOES: JSON.stringify([...cmds, NOTE]) }); assert.equal(x.status, 0, x.stderr); };
  run([['user', 'owner', 'answer', 'alpha', '1', 'Keep it']]);
  assert.equal(question(d).answer, 'Keep it');
  assert.equal(question(d).given_at, undefined);
  const due = () => ownerDue(alphaOf(d), readRounds(d.r.dir, 'alpha'), [], Date.now(), [], newAnswers(d.r.dir, 'alpha')).due;
  assert.equal(due(), true);
  assert.match(ownerBrief(d.r.dir, d.alpha(), null), new RegExp(`The user overruled the director, and answered: Keep it\\. The director had answered: Raise it \\(its reason: ${WHY}\\)\\. Put back: owner\\.max_open to 3\\.`));
  run([]);
  assert.match(d.text(), new RegExp(`- Given your answer to \\(1\\), overruling the director's: .* Answer: Keep it\\. The director had answered: Raise it \\(its reason: ${WHY}\\)\\. Put back: owner\\.max_open to 3\\.`));
  assert.ok(question(d).given_at);
  assert.equal(due(), false);
});

test('0827 AC4: an answer an earlier round was given is given again once overruled', () => {
  const d = answered('CSV'), started = new Date().toISOString();
  markGiven(d.r.dir, 'alpha', forRound(d.r.dir, 'alpha').answers);
  addRound(d.r.dir, 'alpha', { started, finished: new Date().toISOString(), agent: 'claude', tickets: [], result: 'ok' });
  assert.deepEqual(newAnswers(d.r.dir, 'alpha'), []);
  overrules(d, 'PDF');
  assert.equal(ownerDue(alphaOf(d), readRounds(d.r.dir, 'alpha'), [], Date.now(), [], newAnswers(d.r.dir, 'alpha')).due, true);
  assert.match(ownerBrief(d.r.dir, alphaOf(d), null), /answered: PDF\. The director had answered: CSV .*nothing was put back/);
});

test('0827 AC4: the brief says only the user can set an overruled ticket ready', () => {
  const d = readied();
  overrules(d, 'Drop it');
  assert.match(ownerBrief(d.r.dir, d.alpha(), null), new RegExp(`Put back: ticket ${d.id} to a draft\\. Only the user can set ticket ${d.id} ready now\\.`));
});

test('0827 AC4: an answer nobody overruled is in the entry as it was given, with nothing added', () => {
  const d = answered('CSV');
  d.ask('Which colour?'); d.user(2, 'Blue');
  const lines = entryQuestions(d.r.dir, 'alpha', 'x', forRound(d.r.dir, 'alpha').answers);
  assert.deepEqual(lines, ['- Given the director\'s answer to (1): Which export format first? Answer: CSV', '- Given your answer to (2): Which colour? Answer: Blue']);
});

// ---------- AC5 ----------

test('0827 AC5: decided gives the command that overrules it, then the user\'s answer and what was put back', () => {
  const d = raised(), entry = () => d.board().decided.find(e => e.id === 'alpha#1');
  const was = entry();
  assert.equal(was.command, 'speck owner answer alpha 1 "<your answer>"');
  assert.equal('overruled' in was, false);
  overrules(d, 'Keep it');
  const { overruled, ...now } = entry(), { command: _c, ...rest } = was;
  assert.deepEqual(now, rest, 'the director\'s own answer is as it was');
  assert.deepEqual({ ...overruled, at: '' }, { answer: 'Keep it', at: '', put_back: 'owner.max_open to 3', left: null });
});

test('0827 AC5: the panel\'s list shows the command, then your answer', async () => {
  const shown = async o => { const p = board([], [D('alpha#1', { initiative: 'alpha', by: 'director', ...o })]); await openList(p); return rows(p)[0].textContent; };
  const command = 'speck owner answer alpha 1 "<your answer>"';
  assert.ok((await shown({ command })).includes(`To overrule${command}`));
  const over = await shown({ overruled: { answer: '<b>PDF</b>', at: 'x', put_back: 'owner.max_open to 3', left: null } });
  assert.match(over, /You said<b>PDF<\/b>Put backowner\.max_open to 3/);
  assert.doesNotMatch(over, /To overrule/);
  assert.match(await shown({ overruled: { answer: 'PDF', at: 'x', put_back: null, left: 'ticket 0900 has shipped' } }), /Not put backticket 0900 has shipped/);
  assert.doesNotMatch(await shown({ by: 'owner', command }), /To overrule/);
});

test('0827 AC5: an overruled answer still counts towards the director\'s five in seven days', () => {
  const d = answered('CSV');
  answeredBefore(d, 4);
  overrules(d, 'PDF');
  d.ask('Which colour?');
  assert.match(d.questions()[0].director_left.why, /already answered 5/);
  d.check();
  assert.equal(d.starts.length, 1, 'no run starts for it');
});
