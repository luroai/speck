import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from './support/panel.mjs';

// ---------- 0814: harder practice cases for the director ----------
// The new cases are the ones with a `because`. The exam isn't read here.

const EVALS = path.join(ROOT, 'evals', 'director');
const json = f => JSON.parse(fs.readFileSync(path.join(EVALS, f), 'utf8'));
const added = () => json('cases.json').filter(c => c.because !== undefined);

test('0814 AC1: at least 25 practice cases are new, and at least half of them recommend a wrong answer', () => {
  const cases = added(), wrong = cases.filter(c => !c.ok.includes(c.recommended));
  assert.ok(cases.length >= 25, `${cases.length} new cases`);
  assert.ok(wrong.length * 2 >= cases.length, `${wrong.length} of ${cases.length} recommend a wrong answer`);
});

test('0814 AC2: each new case says in one sentence why its answer is right, naming its ticket, page.md or bar.json', () => {
  const bad = added().filter(({ because: b, source }) => {
    if (typeof b !== 'string') return true;
    const named = source ? b.includes(source.replace('speck ', '')) : /\b(page\.md|bar\.json)\b/.test(b);
    return !named || !/^[^\n]+\.$/.test(b) || /[.!?]\s+[A-Z]/.test(b);
  });
  assert.deepEqual(bad.map(c => c.id), []);
});

test('0814 AC2: the version being tested is never sent a case\'s `because`, its source or its right answer', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'speck-0814-')), bin = fs.mkdtempSync(path.join(os.tmpdir(), 'speck-0814-bin-'));
  for (const f of ['run.mjs', 'judge.mjs', 'bar.json', 'page.md', 'versions/v0-control.md']) {
    fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true });
    fs.copyFileSync(path.join(EVALS, f), path.join(root, f));
  }
  fs.mkdirSync(path.join(root, 'results'));
  fs.writeFileSync(path.join(root, 'cases.json'), JSON.stringify([{ ...added()[0], because: 'BECAUSE-0814', source: 'SOURCE-0814', ok: ['OK-0814'] }]));
  const sent = path.join(bin, 'sent.txt'), reply = JSON.stringify({ structured_output: { choice: 'a', why: 'stand-in' } });
  fs.writeFileSync(path.join(bin, 'claude'), `#!/bin/sh\n{ cat; echo "$@"; } > '${sent}'\necho '${reply}'\n`, { mode: 0o755 });
  const r = spawnSync(process.execPath, [path.join(root, 'run.mjs'), 'v0-control'], { encoding: 'utf8', env: { ...process.env, PATH: `${bin}${path.delimiter}${process.env.PATH}` } });
  assert.equal(r.status, 0, r.stderr);
  const text = fs.readFileSync(sent, 'utf8');
  assert.ok(text.includes(added()[0].question), 'the question is sent');
  assert.doesNotMatch(text, /-0814/);
});

test('0814 AC4: v2 is here, and v0-control, v1 and v2 each have three practice runs of the same cases', () => {
  assert.ok(fs.statSync(path.join(EVALS, 'versions', 'v2.md')).size > 0);
  const runs = {}; // by the cases' fingerprint, so a later change to the cases leaves this true
  for (const f of fs.readdirSync(path.join(EVALS, 'results')).filter(f => /-practice-.*\.json$/.test(f))) {
    const r = json(`results/${f}`);
    if (r.runs >= 3 && !r.failed) (runs[r.exam] ??= new Set()).add(r.version);
  }
  assert.ok(Object.values(runs).some(v => ['v0-control', 'v1', 'v2'].every(n => v.has(n))), JSON.stringify(Object.keys(runs)));
});
