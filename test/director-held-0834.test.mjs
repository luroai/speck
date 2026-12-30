import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0834: an answer of the project's director that changes how the work is checked waits for a second agent.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, T, env, fakePage, fullViewOf, gitEnv } from './support/panel.mjs';
import { speck } from './support/cli.mjs';
import { D, board, openList, rows } from './support/decided.mjs';
import { LIMIT, answered, refuses } from './support/director.mjs';
import { AGAINST, AGREES, COLOUR, DROP, KEEP, WHY, heldRepo, kept, looking } from './support/director-held.mjs';
import { foremanView } from '../scripts/foreman.mjs';
import { goWith } from '../scripts/go-with.mjs';
import { allowedRounds } from '../scripts/review.mjs';
import { namesCheck } from '../scripts/director-held.mjs';
import { givenOn } from '../scripts/director-stuck.mjs';

Object.assign(process.env, gitEnv); // the commands commit in this process
const status = d => speck(d.r.dir, env, 'status').stdout;
const view = async t => { const p = fakePage([], { fetch: async url => ({ ok: true, status: 200, json: async () => (/\/log$/.test(url) ? { text: '', truncated: false } : { run: { on: true }, tickets: [JSON.parse(JSON.stringify(t))], ideas: [] }) }) }); await p.settle(); return (await fullViewOf(p, '0001')).textContent; };
const needs = d => foremanView({ run: { on: true, pid: 1 }, record: null, tickets: d.board().tickets, fixing: 'decide' }).word;

// ---------- AC1 ----------

test('0834 AC1: an answer to a build\'s question is refused without --changes-check, changing nothing', () => {
  const d = heldRepo();
  d.a.check();
  for (const flags of [[], ['--changes-check'], ['--changes-check='], ['--changes-check=maybe'], ['--changes-check=yes', '--changes-check=no']])
    refuses(d, /--changes-check=yes or --changes-check=no/, () => d.go(['answer', '0001', COLOUR, ...flags, '--why=x']));
  d.go(['answer', '0001', COLOUR, '--changes-check', 'no', '--why', 'x']);
  assert.equal(d.status(), 'building');
});

test('0834 AC1: a no counts as yes when the option names a test, a check, a limit, a criterion or a review', () => {
  const d = heldRepo();
  d.a.check();
  assert.match(d.choose(DROP, 'no'), /names "test"/);
  assert.equal(d.status(), 'blocked');
  assert.equal(d.t().director_choice.option, DROP);
  for (const yes of ['Drop the test', 'Skip tests', 'Ship it untested', 'Relax the lint check', 'Raise the retry limit', 'Reword criterion 3', 'Change the acceptance criteria', 'Drop AC2', 'Skip the review', 'Set max_review_rounds to 9', 'Turn off testTimeout', 'Leave it unchecked'])
    assert.ok(namesCheck(yes), yes);
  for (const no of ['Use the latest layout', 'Mend the checkout page', 'Add a checkbox', 'Preview it first', 'Keep the blue button', 'Enter the contest']) assert.equal(namesCheck(no), null, no);
});

test('0834 AC1: an option that only allows more review rounds isn\'t one, and one that does more is', () => {
  const d = heldRepo({ question: LIMIT });
  d.a.check();
  d.choose('allow 2 more review rounds', 'no');
  assert.deepEqual([d.status(), allowedRounds(d.r.ticket())], ['building', 2]);
  for (const only of ['allow 2 more review rounds', 'Give it another round of review', 'Fix F3, with two more rounds', 'Allow an extra review round']) assert.equal(namesCheck(only, true), null, only);
  for (const more of ['Allow 2 more review rounds and drop the test', 'Allow 2 more review rounds, skipping the lint check', 'Allow more rounds without the full review']) assert.ok(namesCheck(more, true), more);
});

// ---------- AC2 ----------

test('0834 AC2: a no is taken at once, and a yes is kept while a second agent of another make argues against it', () => {
  const now = heldRepo();
  now.a.check();
  now.choose(COLOUR, 'no');
  assert.equal(now.status(), 'building');
  now.next();
  assert.equal(now.a.starts.length, 1);

  const d = heldRepo(), before = d.r.ticket();
  d.a.check();
  assert.match(d.choose(), /not taken yet/);
  assert.equal(d.r.ticket(), before);
  assert.equal(d.rec().go_with, undefined);
  d.next();
  d.a.check();
  assert.equal(d.a.starts.length, 2, d.a.said.join('\n'));
  const { argv, brief } = d.last();
  assert.equal(argv[0], 'codex');
  for (const s of ['The export test fails. What next?', DROP, KEEP, COLOUR, `The director chose: ${DROP}`, WHY, '## Acceptance criteria', 'Never email a customer.', 'argue against', 'speck.mjs director agree 0001 --why=', 'speck.mjs director hand-over 0001 --why=', '.agents/skills/speck-director/SKILL.md'])
    assert.ok(brief.includes(s), s);
  assert.ok(d.a.said.some(m => /^0001: The director chose: Drop the slow test .*second agent/.test(m)), d.a.said.join('\n'));
  assert.ok(!d.a.said.some(m => /The director answered/.test(m)), 'a kept answer isn\'t said to be given');
  assert.deepEqual(d.c.stopped, [d.a.starts[0].token], 'nothing the director left running reads the second agent\'s run');
});

test('0834 AC2: agree takes the director\'s answer as it\'s taken today', () => {
  const d = looking();
  assert.match(d.agree(), /resumes its build/);
  assert.equal(d.status(), 'building');
  const { go_with } = d.rec();
  assert.deepEqual([go_with.option, go_with.by, go_with.why, go_with.head], [DROP, 'director', WHY, d.r.head()]);
  assert.equal(d.t().went_with.by, 'director');
  d.next();
  assert.ok(d.a.said.some(m => m.startsWith(`0001: The second agent (Codex) agreed with the director's answer: ${DROP}`)), d.a.said.join('\n'));
  assert.equal(d.a.starts.length, 2);
  const more = heldRepo({ question: LIMIT });
  more.a.check(); more.choose('allow 2 more review rounds'); more.next().agree();
  assert.equal(allowedRounds(more.r.ticket()), 2);
});

test('0834 AC2: the director\'s own brief says what to give, and the second agent\'s run goes after a build\'s question', () => {
  const d = kept();
  assert.ok(d.a.starts[0].brief.includes('--changes-check=<yes or no>'));
  d.a.end();
  const t = d.t();
  d.a.check([t, { ...t, id: '0002', director_choice: null, director_will: true, blocked_question_key: 'k', build_running: true }]);
  assert.equal(d.a.starts.length, 1, 'a build\'s question comes first');
  d.c.held.add('codex');
  d.a.check();
  assert.equal(d.a.starts.length, 1, 'it waits out a usage limit');
  assert.equal(d.t().director_left, null, 'and is still to look');
  d.c.held.clear();
  d.a.check();
  assert.equal(d.a.starts.length, 2);
});

test('0834 AC2: the second agent is of another make than the one that gave the answer, whatever the settings say since', () => {
  const d = kept(), cfg = path.join(d.r.dir, 'speck', 'config.yml');
  fs.appendFileSync(cfg, '\nwatch_agent: codex\n');
  d.next();
  assert.equal(d.last().argv[0], 'codex');
});

test('0834 AC2: what the second agent\'s run costs counts towards the ticket', () => {
  const d = looking();
  d.agree();
  d.next(`${JSON.stringify({ type: 'turn.completed', usage: { input_tokens: 100, cached_input_tokens: 0, output_tokens: 5 } })}\n`);
  assert.ok(d.t().watch_tokens > 0);
});

// ---------- AC3 ----------

test('0834 AC3: while the second agent is to look, the question isn\'t waiting for you, and status and the panel say so', async () => {
  const d = kept();
  for (const step of [() => {}, () => d.next()]) {
    step();
    assert.deepEqual([d.t().director_will, d.t().director_left], [true, null]);
    assert.equal(needs(d), 'Idle');
    assert.match(status(d), /→ A second agent is to look at the director's choice before it's taken: Drop the slow test/);
    const full = await view(d.t());
    assert.match(full, /A second agent is to look at the director's choice before it's taken: Drop the slow test/);
    assert.doesNotMatch(full, /Waiting for you/);
  }
});

const ends = {
  'hands it over': [() => { const d = looking(); d.against(); return d; }, /the second agent \(Codex\) argued against it: Nothing else checks an empty export/],
  'hands it over, once its run is over': [() => { const d = looking(); d.against(); return d.next(); }, /the second agent \(Codex\) argued against it: Nothing else checks an empty export/],
  'ends without a command': [() => looking().next(), /its run ended without an answer/],
  'can\'t start': [() => {
    let n = 0;
    const live = new Set();
    const d = heldRepo({ o: { start: (argv, cwd, log, env) => { if (n++) return { error: 'spawn E2BIG' }; live.add(1); d.a.starts.push({ argv, log, token: env.SPECK_DIRECTOR_RUN }); return { pid: 1, exited: () => !live.has(1) }; } } });
    d.a.check(); d.choose(); live.clear();
    return d.next();
  }, /it couldn't start: spawn E2BIG/],
  'can\'t be told to be of another make': [() => { const d = kept(), file = path.join(d.r.runs, 'run.director-held.json'), h = JSON.parse(fs.readFileSync(file, 'utf8')); h['0001'][0].make = null; fs.writeFileSync(file, JSON.stringify(h)); return d.next(); }, /can't tell which make/],
  'has no other make to run on': [() => { const d = kept({ ready: ['claude'] }); return d.next(); }, /no agent of another make/],
  'runs too long': [() => { const d = looking(); d.c.at += 31 * 60000; d.a.check(); return d; }, /time limit of 30 minutes/],
};
for (const [name, [reach, why]] of Object.entries(ends))
  test(`0834 AC3: when the second agent ${name}, it waits for you with the director's choice, its reason and why it wasn't taken`, async () => {
    const d = reach(), n = d.a.starts.length;
    d.next();
    assert.equal(d.a.starts.length, n, 'nobody is asked again');
    assert.equal(d.status(), 'blocked');
    assert.deepEqual([d.t().director_will, d.t().director_choice], [false, null]);
    assert.equal(needs(d), 'Needs you 1');
    for (const text of [status(d), await view(d.t())]) {
      assert.match(text, /The director chose: Drop the slow test/);
      assert.ok(text.includes(WHY));
      assert.match(text, why);
    }
    assert.equal(d.board().decided, undefined);
  });

test('0834 AC3: your own answer stands until the director\'s is taken', () => {
  const d = looking();
  assert.equal(goWith(d.r.dir, '0001').status, 200);
  const ticket = d.r.ticket();
  refuses(d, /no longer blocked/, () => d.agree());
  refuses(d, /no longer blocked/, () => d.against());
  d.next();
  assert.equal(d.r.ticket(), ticket);
  assert.ok(d.a.said.some(m => /answered or changed before the second agent/.test(m)), d.a.said.join('\n'));
  assert.equal(d.rec().go_with.by, undefined);
});

test('0834 AC3: a record of kept answers that can\'t be read leaves the question with you', () => {
  for (const text of ['{', '[]', '{"0001":7}', '{"0001":[null,{"key":1}],"__proto__":[]}']) {
    const d = kept();
    fs.writeFileSync(path.join(d.r.runs, 'run.director-held.json'), text);
    d.next();
    assert.deepEqual([d.a.starts.length, d.t().director_will, d.t().director_choice], [1, false, null], text);
    assert.equal(needs(d), 'Needs you 1');
  }
});

// ---------- AC5 ----------

test('0834 AC5: an answer taken this way is in decided once, with both reasons, and the Notes have a line for each agent', async () => {
  const d = looking(), at = new Date();
  d.agree({ now: at });
  const { decided } = d.board();
  assert.equal(decided.length, 1);
  assert.deepEqual([decided[0].by, decided[0].option, decided[0].why, decided[0].other_options, decided[0].second.called, decided[0].second.why], ['director', DROP, WHY, [KEEP, COLOUR], 'Codex', AGREES]);
  const lines = d.r.ticket().split('\n');
  assert.equal(lines.filter(l => l.startsWith(`- The director answered: ${DROP}`) && l.endsWith(WHY)).length, 1);
  assert.equal(lines.filter(l => l.startsWith('- The second agent (Codex) agreed') && l.endsWith(AGREES)).length, 1);
  const p = board([], [D('0001', { ...decided[0] })]);
  await openList(p);
  const [row, ...rest] = rows(p);
  assert.equal(rest.length, 0);
  for (const s of ['Decided by the director', WHY, `Codex: ${AGREES}`]) assert.ok(row.textContent.includes(s), s);
});

test('0834 AC5: with the director off, a kept answer changes nothing', () => {
  const d = kept();
  fs.writeFileSync(path.join(d.r.dir, 'speck', 'config.yml'), fs.readFileSync(path.join(d.r.dir, 'speck', 'config.yml'), 'utf8').replace(/^director: on$/m, 'director: off'));
  d.next();
  assert.equal(d.a.starts.length, 1);
  assert.deepEqual([d.t().director_will, d.t().director_choice, d.t().director_left], [false, null, null]);
  assert.equal(d.t().foreman_will, true, 'watch has it back');
});

test('0834 AC5: the skill and the brief name the option and the command', () => {
  for (const f of [['skills', 'speck-director', 'SKILL.md'], ['docs', 'brief.md']]) {
    const text = fs.readFileSync(path.join(ROOT, ...f), 'utf8');
    for (const s of ['--changes-check=yes', 'speck director agree <id> --why="<why>"', 'speck director hand-over <id>']) assert.ok(text.includes(s), `${f.at(-1)}: ${s}`);
  }
});

test('0834 AC4: a kept answer counts once towards the three, whether it was stopped or taken', () => {
  const given = d => givenOn(d.r.runs, '0001', d.r.ticket().split('\n'));
  const two = s => s.replace('- A note.', `- A note.\n${answered(2)}`);
  const stopped = looking({ edit: two });
  assert.equal(given(stopped), 3);
  stopped.against();
  assert.equal(given(stopped), 3);
  const taken = looking({ edit: two });
  taken.agree(); // the third, which doesn't count against itself
  assert.equal(given(taken), 3);
});

test('0834 AC5: in the panel, a question with no kept answer reads as before', async () => {
  assert.match(await view(T('0001', 'blocked', { blocked_question: 'A or B?', director_will: true, director_choice: null })), /The director will answer it/);
});
