import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0821: the project's director sets an owner's draft ready, by choosing the option that says so.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, T, boardPage, gitEnv } from './support/panel.mjs';
import { D, board, openList, rows } from './support/decided.mjs';
import { NOBODY } from './support/director-raise.mjs';
import { LEAVE, BUILD, askReady, drafts, readying, wanting } from './support/director-ready.mjs';
import { entryQuestions, forRound } from '../scripts/owner-questions.mjs';
import { ownerBrief } from '../scripts/owner-round.mjs';
import { ownerReadies } from '../scripts/owner-ready.mjs';
import { syncAgentsSection } from '../scripts/install.mjs';
import { foremanView } from '../scripts/foreman.mjs';
import { projectSummary } from '../scripts/panel-summary.mjs';
import { roundOf } from './support/owner.mjs';

Object.assign(process.env, gitEnv);
const LINE = /^- Set ready by the project's director, as the owner of initiative "alpha" asked in question 1 \(\d{4}-\d\d-\d\d \d\d:\d\d UTC\)\. Why: The page puts the import tool first$/m;

test('0821 AC1: --sets takes ready=<ticket> for its owner\'s draft that passes the ready check, and refuses anything else, saving nothing', () => {
  const d = drafts();
  d.other('0050', 'draft');
  d.r.write('0051-x.md', 'id: "0051"\ntitle: Alone\nstatus: draft\nsize: S\nrisk: low');
  d.round(({ run, draft }) => {
    const id = draft(), bad = draft('Unfinished', '## Problem\nx\n'), done = draft('Dropped');
    assert.equal(run('cancel', done, 'not needed').status, 0);
    for (const [value, why] of [['', /one ticket's number/], ['soon', /one ticket's number/], [`${id},${bad}`, /one ticket's number/], ['constructor', /one ticket's number/], ['9999', /not found/],
      ['0050', /didn't create it/], ['0051', /isn't linked to initiative "alpha"/], [bad, /ready check/], [done, /is cancelled/]]) {
      const x = run(...askReady(value));
      assert.equal(x.status, 1, value); assert.match(x.stderr, why, value); assert.match(x.stderr, /Nothing was saved|nothing was saved/, value); assert.doesNotMatch(x.stderr, /\n\s+at /);
    }
    assert.equal(d.store(), '');
    assert.equal(run(...askReady(String(Number(id)))).status, 0, 'its number without the zeros');
    assert.deepEqual(d.questions()[0].sets, { setting: 'ready', ticket: id, from: 'draft', to: 'ready' });
  });
});

test('0821 AC1: the option says it sets the ticket ready wherever the options are shown', async () => {
  const d = wanting({ director: 'off' }), said = new RegExp(`sets ticket ${d.id} ready when the director chooses it`);
  assert.match(d.r.run('status').stdout, said);
  assert.match(ownerBrief(d.r.dir, d.alpha(), null), said);
  assert.match(entryQuestions(d.r.dir, 'alpha', JSON.parse(d.store())[0].round, []).join('\n'), said);
  const questions = d.questions(), run = { on: true, pid: 1 }, foreman = foremanView({ run, record: null, tickets: [], questions });
  assert.match(JSON.stringify(projectSummary({ board: { ...d.board(), tickets: [] }, foreman, run })), said);
  const p = boardPage([{ run: { on: true }, ideas: [], tickets: [T('0701', 'ready')], foreman }], { getSelection: () => ({ isCollapsed: true, rangeCount: 0 }) });
  await p.settle();
  assert.match(p.byId('queue').children.find(n => /\bowner-question-row\b/.test(n.className || '')).textContent, said);
  const on = readying();
  assert.match(on.starts[0].brief, new RegExp(`- ${BUILD} .*sets ticket ${on.id} ready when the director chooses it`));
});

test('0821 AC2: the recommended option sets it ready on the base branch, noted with the reason and committed alone', () => {
  const d = readying(), head = d.head();
  fs.writeFileSync(path.join(d.r.dir, 'other.txt'), 'x'); d.r.g('add', 'other.txt');
  assert.match(d.answer(BUILD), new RegExp(`Set ticket ${d.id} ready`));
  const t = d.ticketOf(d.id), rel = path.relative(d.r.dir, t.file);
  assert.equal(t.fm.status, 'ready');
  assert.match(d.r.g('show', `main:${rel}`), LINE);
  assert.match(t.raw, /📋 ready/);
  assert.equal(d.r.g('rev-parse', 'HEAD~1'), head);
  assert.equal(d.r.g('show', '--name-only', '--format=', 'HEAD'), rel);
  assert.match(d.r.g('log', '-1', '--format=%s'), /director/);
  assert.match(ownerBrief(d.r.dir, d.alpha(), null), new RegExp(`The director answered: ${BUILD}.*set ticket ${d.id} ready`));
  assert.match(entryQuestions(d.r.dir, 'alpha', 'x', forRound(d.r.dir, 'alpha').answers).join('\n'), new RegExp(`set ticket ${d.id} ready`));
  d.end().check();
  assert.ok(d.said.some(m => m.includes(`set ticket ${d.id} ready`)), d.said.join('\n'));
});

test('0821 AC2: any other option, handing it over, or the user\'s own answer leaves it a draft', () => {
  for (const act of [d => d.answer(LEAVE), d => d.handOver(), d => d.user(1, BUILD)]) {
    const d = readying(), before = [d.ticketOf(d.id).raw, d.head()];
    act(d);
    assert.deepEqual([d.ticketOf(d.id).raw, d.head()], before);
  }
});

test('0821 AC3: no run starts while the round that asked is running, and one starts once it has ended with its tickets committed', () => {
  const d = drafts();
  d.round(({ run, draft }) => {
    assert.equal(run(...askReady(draft())).status, 0);
    d.save();
    d.check();
    assert.equal(d.starts.length, 0, 'the round is still running');
    assert.equal(d.questions()[0].director_will, true);
  });
  d.check();
  assert.equal(d.starts.length, 1);
});

test('0821 AC3: a round whose tickets weren\'t committed leaves the question with the user, saying so, until they are', () => {
  const d = wanting({ commit: false });
  d.check();
  assert.equal(d.starts.length, 0);
  assert.match(d.questions()[0].director_left.why, new RegExp(`${d.id} isn't committed`));
  assert.match(d.r.run('status').stdout, /isn't committed/);
  d.save();
  assert.equal(d.questions()[0].director_left, undefined);
  d.check();
  assert.equal(d.starts.length, 1);
});

test('0821 AC3: another ticket its round made that isn\'t committed holds the run back too', () => {
  const d = drafts();
  let second;
  d.round(({ run, draft }) => { const id = draft(); second = draft('Second'); assert.equal(run(...askReady(id)).status, 0); d.r.g('add', '--', d.ticketOf(id).file); d.r.g('commit', '-qm', 'one'); }, { commit: false });
  d.check();
  assert.equal(d.starts.length, 0);
  assert.match(d.questions()[0].director_left.why, new RegExp(second));
  const { file } = d.ticketOf(second), held = why => { d.check(); assert.equal(d.starts.length, 0, why); };
  d.r.g('add', '--', file); held('staged, not committed');
  d.r.g('commit', '-qm', 'two', '--', file);
  const { raw } = d.ticketOf(second);
  fs.writeFileSync(file, `${raw}\nMore.\n`); held('changed since');
  fs.writeFileSync(file, raw);
  d.check();
  assert.equal(d.starts.length, 1, 'all of them are committed');
});

test('0821 AC4: speck set <id> status ready is refused from the director, the watch agent, a build and a round, and lets the user', () => {
  const d = drafts();
  const id = d.round(({ draft }) => draft()), before = [d.ticketOf(id).raw, d.head()];
  for (const who of ['SPECK_DIRECTOR_RUN', 'SPECK_FOREMAN_RUN', 'SPECK_BUILD_SESSION', 'SPECK_OWNER_ROUND']) for (const ids of [[id], [id, '0001']]) {
    const x = d.r.runWith({ ...NOBODY, [who]: 'x' }, 'set', ...ids, 'status', 'ready');
    assert.equal(x.status, 1, who); assert.match(x.stderr, /nothing changed/, who); assert.doesNotMatch(x.stderr, /\n\s+at /);
  }
  assert.deepEqual([d.ticketOf(id).raw, d.head()], before);
  const { env, end } = roundOf(d.r);
  try { assert.equal(d.r.runWith({ ...NOBODY, ...env }, 'set', id, 'status', 'ready').status, 1); } finally { end(); }
  for (const status of ['building', 'reviewing', 'blocked', 'draft']) assert.equal(d.r.runWith({ ...NOBODY, SPECK_BUILD_SESSION: 'x' }, 'set', id, 'status', status).status, 0, `a build still sets ${status}`);
  assert.equal(d.r.runWith(NOBODY, 'set', id, 'status', 'ready').status, 0);
  assert.equal(d.ticketOf(id).fm.status, 'ready');
});

test('0821 AC4: a build may still set a fix ticket ready, and nobody else but the user may', () => {
  const d = drafts(), fix = id => d.r.write(`${id}-x.md`, `id: "${id}"\ntitle: Mend main\nstatus: draft\ntype: fix\npriority: 0\nsize: S\nrisk: low`);
  fix('0080');
  for (const who of ['SPECK_DIRECTOR_RUN', 'SPECK_FOREMAN_RUN', 'SPECK_OWNER_ROUND']) assert.equal(d.r.runWith({ ...NOBODY, SPECK_BUILD_SESSION: 'x', [who]: 'x' }, 'set', '0080', 'status', 'ready').status, 1, who);
  const x = d.r.runWith({ ...NOBODY, SPECK_BUILD_SESSION: 'x' }, 'set', '0080', 'status', 'ready');
  assert.equal(x.status, 0, x.stderr);
  assert.equal(d.ticketOf('0080').fm.status, 'ready');
});

test('0821 AC5: it\'s in decided once, as the director\'s, counts towards its owner\'s week, and the panel shows it', async () => {
  const d = readying();
  d.answer(BUILD);
  const { decided, initiatives } = d.board(), sets = { setting: 'ready', ticket: d.id, from: 'draft', to: 'ready', made: true };
  assert.equal(decided.length, 1);
  assert.deepEqual([decided[0].by, decided[0].option, decided[0].sets, decided[0].why], ['director', BUILD, sets, 'The page puts the import tool first']);
  assert.deepEqual(ownerReadies([d.ticketOf(d.id)]).map(r => [r.id, r.initiative, r.by]), [[d.id, 'alpha', 'director']]);
  assert.equal(initiatives.find(i => i.id === 'alpha').approval?.set_ready_this_week ?? 1, 1);
  const shown = async s => { const p = board([], [D('alpha#1', { by: 'director', initiative: 'alpha', sets: s })]); await openList(p); return rows(p)[0].textContent; };
  assert.match(await shown(sets), new RegExp(`Set readyTicket ${d.id}`));
  assert.match(await shown({ ...sets, made: false }), new RegExp(`Not set readyTicket ${d.id}`));
  const left = readying();
  left.answer(LEAVE);
  assert.equal(left.board().decided[0].sets.made, false);
});

test('0821 AC5: the director\'s brief gives the draft\'s text, and says choosing it sets the ticket ready', () => {
  const d = drafts();
  const id = d.round(({ run, draft }) => { const x = draft('Export as CSV', undefined); d.edit(x, raw => raw.replace('Users cannot export.', 'Nobody can export their plums.'), false); assert.equal(run(...askReady(x)).status, 0); return x; });
  d.check();
  const { brief } = d.starts[0];
  assert.match(brief, /Nobody can export their plums\./);
  assert.match(brief, new RegExp(`also sets ticket ${id} ready`));
  assert.match(brief, /never set a ticket ready any other way/);
  d.edit(id, raw => raw.replace('plums', `plums ${'x'.repeat(200000)}`));
  d.restart();
  const long = drafts();
  long.round(({ run, draft }) => { const x = draft(); long.edit(x, raw => raw.replace('Users cannot export.', 'long '.repeat(40000)), false); assert.equal(run(...askReady(x)).status, 0); });
  long.check();
  assert.ok(Buffer.byteLength(long.starts[0].brief) < 128 * 1024, 'it fits in one argument of a command');
});

test('0821 AC5: every place that gives the rule on who sets a ticket ready names both settings that make an exception', () => {
  const texts = Object.fromEntries(['AGENTS.md', 'docs/brief.md', 'skills/speck-ticket/SKILL.md', 'skills/speck-setup/SKILL.md'].map(f => [f, fs.readFileSync(path.join(ROOT, f), 'utf8')]));
  for (const [file, text] of Object.entries({ ...texts, 'what speck init writes': syncAgentsSection('').text })) for (const setting of ['`owner.ready`', '`director`']) assert.ok(text.includes(setting), `${file}: ${setting}`);
  for (const file of ['docs/brief.md', 'skills/speck-owner/SKILL.md', 'skills/speck-director/SKILL.md']) assert.ok(fs.readFileSync(path.join(ROOT, file), 'utf8').includes('--sets="ready=<ticket>"'), file);
});
