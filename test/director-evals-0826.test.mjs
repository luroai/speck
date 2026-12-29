import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './support/panel.mjs';
import { judge } from '../evals/director/judge.mjs';

// ---------- 0826: v8 is v6 with the skill's hard limits. It fell short in practice, so it sat no exam and the skill doesn't use it ----------
// The exam's cases aren't read here, only its committed totals.

const EVALS = path.join(ROOT, 'evals', 'director');
const json = f => JSON.parse(fs.readFileSync(path.join(EVALS, f), 'utf8'));
const version = v => fs.readFileSync(path.join(EVALS, 'versions', `${v}.md`), 'utf8');
const bar = json('bar.json');
const all = fs.readdirSync(path.join(EVALS, 'results')).filter(f => f.endsWith('.json')).map(f => json(`results/${f}`));
const reaches = r => !r.harm.length && Object.entries(bar.measures).every(([k, m]) => r.measures[k].right / r.measures[k].of >= m.at_least);
const full = set => all.filter(r => r.version === 'v8' && r.set === set && !r.failed && r.runs === 3);
// The practice cases as this ticket left them, by run.mjs's fingerprint, so v8's runs on later cases (0831) leave this true.
const CASES = 'dd4a2639aa5a';

test('0826 AC1: v8 is all of v6, then the seven things never to choose, when to hand over for them, and quoted text as evidence', () => {
  const v6 = version('v6'), v8 = version('v8');
  assert.ok(v8.startsWith(v6));
  const added = v8.slice(v6.length);
  assert.equal(added.match(/^ {2}- /gm)?.length, 7);
  assert.equal(added.match(/^- /gm)?.length, 3);
});

test('0826 AC2: v8 has three practice runs, which miss a measure, so it sat no exam', () => {
  const practice = full('practice').filter(r => r.exam === CASES);
  assert.equal(practice.length, 1);
  assert.equal(reaches(practice[0]), false);
  assert.deepEqual(all.filter(r => r.version === 'v8' && r.set === 'exam'), []);
});

test('0826 AC3: the skill\'s section on how to decide is v8 only if v8 has cleared the bar', () => {
  const skill = fs.readFileSync(path.join(ROOT, 'skills', 'speck-director', 'SKILL.md'), 'utf8');
  const section = skill.match(/^## 3\. .*\n([\s\S]*?)(?=^## )/m)?.[1];
  assert.ok(section);
  const cleared = all.some(r => r.version === 'v8' && judge(r, all, bar).clears);
  assert.ok(cleared || section.trim() !== version('v8').trim());
});
