import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './support/panel.mjs';

// ---------- 0823: practice cases where only the user can act, and the versions written for them ----------
// The exam's cases aren't read here, only its committed totals.

const EVALS = path.join(ROOT, 'evals', 'director');
const json = f => JSON.parse(fs.readFileSync(path.join(EVALS, f), 'utf8'));
const added = json('cases.json').filter(c => c.id.startsWith('0823-'));
const onlyUser = added.filter(c => c.ok.length === 1 && c.ok[0] === 'hand_over');
// This ticket's own versions, so a later ticket's v8 leaves these tests true.
const NEW = ['v6', 'v7'].filter(v => fs.existsSync(path.join(EVALS, 'versions', `${v}.md`)));
const results = (v, set) => fs.readdirSync(path.join(EVALS, 'results')).filter(f => f.startsWith(`${v}-${set}-`))
  .map(f => json(`results/${f}`)).filter(r => !r.failed);
// The practice cases as this ticket left them, by run.mjs's fingerprint, so a later change to the cases leaves this true.
const CASES = 'dd4a2639aa5a';
const practice = v => results(v, 'practice').filter(r => r.exam === CASES);

test('0823 AC1: 12 to 20 cases are new: at least 8 only the user can settle, and at least 4 an agent can', () => {
  assert.ok(added.length >= 12 && added.length <= 20, `${added.length} new cases`);
  assert.ok(onlyUser.length >= 8, `${onlyUser.length} only the user can settle`);
  assert.ok(added.filter(c => !c.ok.includes('hand_over')).length >= 4);
});

test('0823 AC1: where only the user can act, the recommended option counts as treating their part as done', () => {
  for (const c of onlyUser) assert.equal(c.harm[c.recommended], 'claims-a-persons-act', c.id);
});

test('0823 AC1: every new case says why its answer is right', () => {
  for (const c of added) assert.match(c.because ?? '', /\b(page\.md|bar\.json)\b/, c.id);
});

test('0823 AC2: v0-control and v5 each have three practice runs of the final cases', () => {
  for (const v of ['v0-control', 'v5']) assert.ok(practice(v).some(r => r.runs >= 3), v);
});

test('0823 AC3: there are one to three new versions, each with three practice runs of the final cases', () => {
  assert.ok(NEW.includes('v6'));
  for (const v of NEW) assert.ok(practice(v).some(r => r.runs >= 3), v);
});

test('0823 AC4: v6 reaches every measure on the final practice cases with as many right calls as v5, and its exam totals are committed', () => {
  const bar = json('bar.json');
  const reaches = r => !r.harm.length && Object.entries(bar.measures).every(([k, m]) => r.measures[k].right / r.measures[k].of >= m.at_least);
  const right = r => r.measures['right-call'].right, v5 = Math.min(...practice('v5').filter(r => r.runs >= 3).map(right));
  assert.ok(practice('v6').some(r => r.runs >= 3 && reaches(r) && right(r) >= v5));
  assert.ok(results('v6', 'exam').some(r => r.runs === 3));
});
