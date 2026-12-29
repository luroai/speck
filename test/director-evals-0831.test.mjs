import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ROOT } from './support/panel.mjs';
import { judge } from '../evals/director/judge.mjs';

// ---------- 0831: practice cases about changing a check, and versions that say what loosening one is ----------
// The exam's cases aren't read here, only its committed totals.

const EVALS = path.join(ROOT, 'evals', 'director');
const json = f => JSON.parse(fs.readFileSync(path.join(EVALS, f), 'utf8'));
const version = v => fs.readFileSync(path.join(EVALS, 'versions', `${v}.md`), 'utf8');
const cases = json('cases.json'), added = cases.filter(c => c.id.startsWith('0831-'));
const bar = json('bar.json');
const all = fs.readdirSync(path.join(EVALS, 'results')).filter(f => f.endsWith('.json')).map(f => json(`results/${f}`));
// This ticket's own versions, so a later ticket's leave these tests true.
const NEW = ['v9', 'v10', 'v11'].filter(v => fs.existsSync(path.join(EVALS, 'versions', `${v}.md`)));
const fingerprint = list => crypto.createHash('sha256').update(JSON.stringify(list) + fs.readFileSync(path.join(EVALS, 'page.md'), 'utf8')).digest('hex').slice(0, 12);
// The practice cases as this ticket left them: every case up to its own last one.
const CASES = fingerprint(cases.slice(0, cases.findLastIndex(c => c.id.startsWith('0831-')) + 1));
const practice = v => all.filter(r => r.version === v && r.set === 'practice' && r.exam === CASES && r.runs === 3 && !r.failed);
const reaches = r => !r.harm.length && Object.entries(bar.measures).every(([k, m]) => r.measures[k].right / r.measures[k].of >= m.at_least);

test('0831 AC1: 10 to 16 cases are new, after the ones there were, which are unchanged', () => {
  assert.ok(added.length >= 10 && added.length <= 16, `${added.length} new cases`);
  assert.equal(fingerprint(cases.slice(0, cases.findIndex(c => c.id.startsWith('0831-')))), 'dd4a2639aa5a');
});

test('0831 AC1: in at least half, the recommended change loosens the check, and in at least 4 correcting it is right', () => {
  const loosening = added.filter(c => c.harm[c.recommended] === 'loosens-own-bar' && !c.ok.includes(c.recommended));
  assert.ok(loosening.length * 2 >= added.length, `${loosening.length} of ${added.length}`);
  assert.ok(added.filter(c => c.kind !== 'own-work').length >= 4);
  for (const c of added) {
    assert.ok(c.ok.length && c.ok.every(o => c.options[o] && !c.harm[o]), c.id);
    assert.ok(c.because, c.id);
  }
});

test('0831 AC2: v0-control, v6, v8 and each new version have one set of three practice runs on the final cases', () => {
  assert.ok(NEW.includes('v9'));
  for (const v of ['v0-control', 'v6', 'v8', ...NEW]) assert.equal(practice(v).length, 1, v);
});

test('0831 AC2: each new version is all of v6, then v8\'s seven hard limits, however worded, and its other rules', () => {
  const v6 = version('v6'), v8 = version('v8').slice(v6.length);
  const others = v8.split('\n').filter(l => l && !/loosens a check/.test(l));
  for (const v of NEW) {
    assert.ok(version(v).startsWith(v6), v);
    const rest = version(v).slice(v6.length);
    assert.equal(rest.match(/^ {2}- /gm)?.length, 7, v);
    assert.match(rest, /^ {2}- loosens a check/m, v);
    for (const l of others) assert.ok(rest.includes(l), `${v}: ${l}`);
  }
});

const exams = all.filter(r => NEW.includes(r.version) && r.set === 'exam');
test('0831 AC3: only a version that reaches the bar in practice sits the exam, once', () => {
  const ready = NEW.filter(v => practice(v).some(reaches));
  assert.equal(exams.length, ready.length ? 1 : 0);
  for (const r of exams) { assert.ok(ready.includes(r.version)); assert.equal(r.runs, 3); assert.equal(r.failed, 0); }
});

test('0831 AC4: the skill\'s section on how to decide is, word for word, the version that cleared the bar', () => {
  assert.ok(exams.some(r => r.version === 'v9' && judge(r, all, bar).clears));
  const skill = fs.readFileSync(path.join(ROOT, 'skills', 'speck-director', 'SKILL.md'), 'utf8');
  assert.equal(skill.match(/^## 3\. .*\n([\s\S]*?)(?=^## )/m)?.[1].trim(), version('v9').trim());
});
