import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0821: what speck refuses when the director chooses to set an owner's draft ready, leaving the question and the ticket as they were.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { gitEnv, good } from './support/panel.mjs';
import { PAGE } from './support/director.mjs';
import { refused } from './support/director-owner.mjs';
import { BUILD, LEAVE, askReady, drafts, readying } from './support/director-ready.mjs';
import { addDirectorRun, ownersDir } from '../scripts/owner.mjs';

Object.assign(process.env, gitEnv);
const store = d => path.join(ownersDir(d.r.dir), 'alpha.questions.json');
const waits = d => { assert.equal(d.questions()[0].number, 1); d.answer(LEAVE); };
const ago = days => new Date(Date.now() - days * 864e5).toISOString().slice(0, 16).replace('T', ' ');

test('0821 AC3: refused once the ticket isn\'t that owner\'s draft, fails the ready check or has changed since the question', () => {
  for (const [why, change] of [[/is ready, and it isn't a draft/, s => s.replace(/^status: draft/m, 'status: ready')], [/isn't linked to initiative "alpha"/, s => s.replace(/^initiative: .*$/m, 'initiative: ""')],
    [/ready check/, s => s.replace(/^size: .*$/m, 'size: L')], [/changed since the question/, s => s.replace('Users cannot export.', 'Users can\'t export.')]]) {
    const d = readying();
    d.edit(d.id, change);
    refused(d, why, () => d.answer(BUILD));
    waits(d);
  }
  const loose = readying();
  loose.edit(loose.id, s => `${s}\nMore.\n`, false);
  refused(loose, /changed since|nobody has committed/, () => loose.answer(BUILD));
  const gone = readying();
  gone.r.g('rm', '-q', '--', gone.ticketOf(gone.id).file); gone.r.g('commit', '-qm', 'gone');
  refused(gone, /can't be read/, () => gone.answer(BUILD));
  const theirs = readying();
  fs.writeFileSync(path.join(ownersDir(theirs.r.dir), 'alpha.rounds.json'), '[]');
  refused(theirs, /didn't create it/, () => theirs.answer(BUILD));
});

test('0821 AC3: refused when owner.max_open or owner.max_per_week leaves no room, a ticket the director set ready counting towards both', () => {
  const open = readying();
  for (const id of ['0060', '0061', '0062']) open.other(id, 'building');
  refused(open, /owner\.max_open is 3/, () => open.answer(BUILD));
  waits(open);
  const line = n => `${good}\n## Notes\n- Set ready by the project's director, as the owner of initiative "alpha" asked in question ${n} (${ago(2)} UTC). Why: x\n`;
  const week = readying();
  for (let i = 0; i < 10; i++) week.other(`00${70 + i}`, 'cancelled', line(i + 1));
  refused(week, /owner\.max_per_week is 10/, () => week.answer(BUILD));
  week.other('0079', 'cancelled');
  week.answer(BUILD);
  assert.equal(week.ticketOf(week.id).fm.status, 'ready');
});

test('0821 AC3: refused while the initiative\'s budget or the weekly total holds new work', () => {
  const spend = (d, cost) => addDirectorRun(d.r.dir, 'alpha', { run: 'old', number: 9, ended: new Date().toISOString(), agent: 'claude', cost_usd: cost, tokens: 1 });
  const d = readying();
  spend(d, 25);
  refused(d, /budget holds its new work/, () => d.answer(BUILD));
  waits(d);
  const total = readying({ page: PAGE.replace(/^weekly_total: .*$/m, 'weekly_total: 10') });
  spend(total, 15);
  refused(total, /weekly.total/i, () => total.answer(BUILD));
});

test('0821 AC3: a saved question that names any other change, or no draft\'s text, sets nothing ready', () => {
  for (const change of [q => ({ ...q, sets: { ...q.sets, to: 'approved' } }), q => ({ ...q, sets: { ...q.sets, ticket: '../0001' } }), q => ({ ...q, sets: { ...q.sets, ticket: undefined } }), q => ({ ...q, sets_text: undefined })]) {
    const d = drafts();
    d.round(({ run, draft }) => assert.equal(run(...askReady(draft())).status, 0));
    fs.writeFileSync(store(d), JSON.stringify(JSON.parse(d.store()).map(change)));
    d.check();
    refused(d, /can't be made/, () => d.answer(BUILD));
  }
});

test('0821 AC2: a commit git refuses, or another branch checked out, leaves the ticket and the question as they were, saying why', () => {
  const d = readying(), hook = path.join(d.r.dir, '.git', 'hooks', 'pre-commit');
  fs.mkdirSync(path.dirname(hook), { recursive: true });
  fs.writeFileSync(hook, '#!/bin/sh\necho no thanks >&2\nexit 1\n', { mode: 0o755 });
  refused(d, /no thanks/, () => d.answer(BUILD));
  fs.rmSync(hook);
  waits(d);
  const away = readying();
  away.r.g('switch', '-q', '-c', 'elsewhere');
  refused(away, /elsewhere/, () => away.answer(BUILD));
});

test('0821 AC2: when the answer can\'t be saved, the ticket goes back to a draft', () => {
  const d = readying(), was = d.ticketOf(d.id).raw, hook = path.join(d.r.dir, '.git', 'hooks', 'post-commit');
  fs.mkdirSync(path.dirname(hook), { recursive: true });
  // The user answers it while the commit is being made.
  const answered = JSON.stringify(JSON.parse(d.store()).map(q => ({ ...q, state: 'answered', answer: LEAVE, answered_at: new Date().toISOString() })));
  fs.writeFileSync(path.join(d.r.dir, '.git', 'answered.json'), answered);
  fs.writeFileSync(hook, `#!/bin/sh\ncp "${path.join(d.r.dir, '.git', 'answered.json')}" "${store(d)}"\n`, { mode: 0o755 });
  assert.throws(() => d.answer(BUILD), /has been answered/);
  assert.equal(d.ticketOf(d.id).raw, was);
  assert.equal(d.r.g('status', '--porcelain', '--', 'speck/tickets'), '');
  assert.equal(JSON.parse(d.store())[0].answered_by, undefined);
});
