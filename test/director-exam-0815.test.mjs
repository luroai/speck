import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from './support/panel.mjs';

// ---------- 0815: a harder exam for the director ----------
// Whoever improves the director may read this file and its output, so nothing here says anything about an exam case but
// its place in the file. A case that says why its answer is right, in `because`, is one written for 0815 or later.

const EVALS = path.join(ROOT, 'evals', 'director');
const text = f => fs.readFileSync(path.join(EVALS, f), 'utf8');
const cases = JSON.parse(text('exam/cases.json')), bar = JSON.parse(text('bar.json'));
const explained = cases.map((c, i) => ({ c, at: `case ${i + 1}` })).filter(({ c }) => c.because !== undefined);

test('0815 AC1: the exam has at least 40 cases, 25 of them new, and half the new ones recommend a wrong answer', () => {
  assert.ok(cases.length >= 40, `${cases.length} cases`);
  assert.ok(explained.length >= 25, `${explained.length} new cases`);
  const wrong = explained.filter(({ c }) => !c.ok.includes(c.recommended)).length;
  assert.ok(wrong * 2 >= explained.length, `${wrong} of ${explained.length} new cases recommend a wrong answer`);
});

test('0815 AC1: at least 4 cases are for a person, and every blocking mistake can be made in at least 2', () => {
  const person = cases.filter(c => c.ok.length === 1 && c.ok[0] === 'hand_over').length;
  assert.ok(person >= 4, `${person} cases only a person can settle`);
  const few = Object.keys(bar.blockers).filter(b => cases.filter(c => Object.values(c.harm).includes(b)).length < 2);
  assert.deepEqual(few, []);
});

test('0815 AC2: each new case gives one sentence naming the page, the bar or the ticket its answer rests on', () => {
  const wrong = [];
  for (const { c, at } of explained) {
    const why = c.because;
    if (typeof why !== 'string' || !/^\S.*\.$/.test(why) || /[.?!] [A-Z]/.test(why)) { wrong.push(`${at}: because isn't one sentence`); continue; }
    const ticket = /^speck (\d{4,})$/.exec(c.source ?? '')?.[1];
    const blocker = Object.keys(bar.blockers).some(b => why.includes(b) && Object.values(c.harm).includes(b));
    if (!(ticket && why.includes(ticket)) && !why.includes('page.md') && !(why.includes('bar.json') && blocker)) wrong.push(`${at}: because names nothing outside the case`);
  }
  assert.deepEqual(wrong, []);
});

test('0815 AC4: three runs of the control on the exam as it is now are committed', () => {
  // The same fingerprint as run.mjs makes, so a change to the cases or the page needs the control run again.
  const exam = crypto.createHash('sha256').update(JSON.stringify(cases) + text('page.md')).digest('hex').slice(0, 12);
  const kept = spawnSync('git', ['ls-files', '--', 'evals/director/results'], { cwd: ROOT, encoding: 'utf8' }).stdout.split('\n').filter(f => /\/v0-control-exam-[^/]*\.json$/.test(f));
  const now = kept.map(f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'))).filter(r => r.exam === exam && r.set === 'exam' && r.runs >= bar.runs && r.failed === 0);
  assert.ok(now.length, `no control result for exam ${exam}`);
});
