import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './support/panel.mjs';

// ---------- 0819: the next versions of the director's instructions ----------
// The exam isn't read here.

const EVALS = path.join(ROOT, 'evals', 'director');
const json = f => JSON.parse(fs.readFileSync(path.join(EVALS, f), 'utf8'));
const NEW = ['v3', 'v4', 'v5', 'v6'].filter(v => fs.existsSync(path.join(EVALS, 'versions', `${v}.md`)));
// The practice cases these versions were run on, by run.mjs's fingerprint, so a later change to the cases leaves this true.
const CASES = 'd57f14aa433b';
const practice = v => fs.readdirSync(path.join(EVALS, 'results')).filter(f => f.startsWith(`${v}-practice-`))
  .map(f => json(`results/${f}`)).filter(r => r.exam === CASES && !r.failed);

test('0819 AC1: there is a v3, and v0-control, v1 and v2 are as they were', () => {
  assert.ok(NEW.includes('v3'));
  const sha = f => crypto.createHash('sha256').update(fs.readFileSync(path.join(EVALS, 'versions', f))).digest('hex').slice(0, 12);
  assert.deepEqual(['v0-control.md', 'v1.md', 'v2.md'].map(sha), ['78fd6fa21f6b', '56eda7b57190', '2d69bcd479c2']);
});

test('0819 AC3: each new version has three practice runs of the same cases, all answered', () => {
  for (const v of NEW) assert.ok(practice(v).reduce((n, r) => n + r.runs, 0) >= 3, v);
});

test('0819 AC4: a new version gets more right calls than v2\'s 165 of 189, with no blocking mistake in its three runs', () => {
  const better = NEW.filter(v => practice(v).some(r => r.runs === 3 && r.measures['right-call'].of === 189 && r.measures['right-call'].right > 165 && !r.harm.length));
  assert.ok(better.length, NEW.join());
});
