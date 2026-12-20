import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0794: an initiative's standing approval, which lets its owner set its own tickets ready.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { good } from './support/panel.mjs';
import { initiative, repoWith } from './support/initiatives.mjs';
import { owned, roundOf } from './support/owner.mjs';
import { readInitiatives } from '../scripts/initiatives.mjs';
import { statusData } from '../scripts/speck.mjs';
import { parseTicket } from '../scripts/core.mjs';

const READY_KEYS = ['owner.ready', 'owner.max_open', 'owner.max_per_week'];
const refused = (x, re, label) => { assert.equal(x.status, 1, `${label ?? ''} ${x.stdout}`); assert.match(x.stderr, re, label); assert.doesNotMatch(x.stderr, /\n\s+at /, label); };
const ok = (x, label) => assert.equal(x.status, 0, `${label ?? ''} ${x.stderr}`);
// The user's own environment: none of a round's, the watch agent's or a build's marks, even when these tests run in a build.
const USER = { SPECK_OWNER_ROUND: undefined, SPECK_FOREMAN_RUN: undefined, SPECK_BUILD_SESSION: undefined };
const statusOf = file => parseTicket(fs.readFileSync(file, 'utf8')).fm.status;

// A repo with initiative alpha (owned when `text` gives it an owner), committed.
function repo(text = initiative()) {
  const r = repoWith({ 'alpha.md': text });
  r.g('add', '-A'); r.g('commit', '-qm', 'alpha');
  const as = (more, ...a) => r.runWith({ ...USER, ...more }, ...a);
  return { ...r, as, user: (...a) => as({}, ...a), alpha: () => readInitiatives(r.dir).find(i => i.id === 'alpha'), text: () => fs.readFileSync(path.join(r.idir, 'alpha.md'), 'utf8') };
}

// A draft the round `env` makes for alpha, filled in so it passes the ready check, with frontmatter `o` changed.
function draft(r, env, o = {}, title = 'Next step') {
  const made = r.as(env, 'new', title, '--initiative=alpha');
  ok(made, 'speck new');
  const file = path.join(r.dir, made.stdout.trim()), raw = fs.readFileSync(file, 'utf8');
  let head = raw.slice(0, raw.indexOf('\n---', 4) + 4);
  for (const [k, v] of Object.entries(o)) head = new RegExp(`^${k}:`, 'm').test(head) ? head.replace(new RegExp(`^${k}:.*$`, 'm'), `${k}: ${v}`) : head.replace(/\n---$/, `\n${k}: ${v}\n---`);
  fs.writeFileSync(file, `${head}\n${good}\n## Notes\n- Made by the owner.\n`);
  return { file, id: path.basename(file).slice(0, 4) };
}

test('0794 AC1: owner.ready, owner.max_open and owner.max_per_week are changed with speck initiative set and listed in settings', () => {
  const r = repo(owned());
  assert.deepEqual([r.alpha().owner.ready, r.alpha().owner.max_open, r.alpha().owner.max_per_week], [false, null, null], 'off and no limits by default');
  const settings = () => statusData(r.dir).initiatives.find(i => i.id === 'alpha').settings, of = k => settings().find(s => s.key === k);
  for (const k of READY_KEYS) { assert.ok(of(k), k); assert.equal(of(k).blank, true, k); assert.equal(of(k).value, '', k); }
  assert.deepEqual(of('owner.ready').choices, ['off', 'on']);
  for (const [key, value] of [['owner.ready', 'on'], ['owner.max_open', '3'], ['owner.max_per_week', '10']]) ok(r.user('initiative', 'set', 'alpha', key, value), `${key} ${value}`);
  assert.deepEqual([r.alpha().owner.ready, r.alpha().owner.max_open, r.alpha().owner.max_per_week], [true, 3, 10]);
  assert.equal(of('owner.max_open').value, 3);
  assert.deepEqual(r.alpha().errors, []);
  ok(r.user('initiative', 'set', 'alpha', 'owner.max_open', ''));
  assert.equal(r.alpha().owner.max_open, null, 'blank: no limit');
  ok(r.user('initiative', 'set', 'alpha', 'owner.ready', 'off'));
  assert.equal(r.alpha().owner.ready, false);
  const before = r.text();
  for (const [key, value, re] of [['owner.ready', 'yes', /off or on/], ['owner.max_open', '-1', /whole number/], ['owner.max_open', '1.5', /whole number/], ['owner.max_per_week', 'many', /whole number/]])
    refused(r.user('initiative', 'set', 'alpha', key, value), re, `${key} ${value}`);
  assert.equal(r.text(), before);
});

test('0794 AC2, AC3: in a round, speck owner ready sets its own draft ready, of any kind and risk, says so and is listed in decided', () => {
  const r = repo(owned({ ready: 'on' }));
  const { env, end } = roundOf(r);
  let a, b;
  try {
    a = draft(r, env, { risk: 'high', kind: 'task', output: 'report' }, 'A high-risk task');
    b = draft(r, env, {}, 'A low-risk change');
    ok(r.as(env, 'owner', 'ready', a.id), 'high-risk task');
    ok(r.as(env, 'owner', 'ready', b.id), 'low-risk code');
  } finally { end(); }
  for (const t of [a, b]) {
    assert.equal(statusOf(t.file), 'ready');
    assert.match(fs.readFileSync(t.file, 'utf8'), /^- Set ready by the owner of initiative "alpha" under its standing approval \(\d{4}-\d\d-\d\d \d\d:\d\d UTC\)\.$/m);
  }
  assert.equal(r.g('status', '--porcelain', '--', path.relative(r.dir, a.file)), '', 'committed');
  const decided = statusData(r.dir).decided ?? [];
  for (const t of [a, b]) {
    const d = decided.find(x => x.id === t.id);
    assert.ok(d, `${t.id} in decided`);
    assert.equal(d.initiative, 'alpha');
    assert.match(d.option, /standing approval/);
  }
});

test('0794 AC2: speck owner ready refuses, changing nothing, whatever isn\'t its own draft under a standing approval within its limits', () => {
  const r = repo(owned({ ready: 'on', max_open: 1 }));
  r.write('0002-mine-before.md', 'id: "0002"\ntitle: Linked before\nstatus: draft\nsize: S\nrisk: low\ninitiative: alpha', good);
  r.write('0003-none.md', 'id: "0003"\ntitle: No initiative\nstatus: draft\nsize: S\nrisk: low', good);
  r.put('beta.md', initiative({ id: '"beta"' }));
  r.write('0004-beta.md', 'id: "0004"\ntitle: Beta\nstatus: draft\nsize: S\nrisk: low\ninitiative: beta', good);
  r.g('add', '-A'); r.g('commit', '-qm', 'tickets');
  const { env, end } = roundOf(r);
  try {
    const bad = draft(r, env, {}, 'Not filled in');
    fs.writeFileSync(bad.file, fs.readFileSync(bad.file, 'utf8').replace(/## Acceptance criteria[\s\S]*?## Out of scope/, '## Out of scope'));
    const mine = draft(r, env), second = draft(r, env, {}, 'Second');
    const files = [bad.file, mine.file, second.file, ...['0002-mine-before.md', '0003-none.md', '0004-beta.md'].map(f => path.join(r.dir, 'speck', 'tickets', f))];
    const before = files.map(f => fs.readFileSync(f, 'utf8'));
    refused(r.user('owner', 'ready', mine.id), /only in an owner's round/, 'outside a round');
    refused(r.as({ SPECK_OWNER_ROUND: 'forged' }, 'owner', 'ready', mine.id), /round/, 'a forged token');
    refused(r.as(env, 'owner', 'ready', '2'), /didn't create/, 'linked, but not made by the owner');
    refused(r.as(env, 'owner', 'ready', '3'), /initiative "alpha"/, 'no initiative');
    refused(r.as(env, 'owner', 'ready', '4'), /initiative "alpha"/, 'another initiative');
    refused(r.as(env, 'owner', 'ready', bad.id), /ready check/, 'fails the ready check');
    assert.deepEqual(files.map(f => fs.readFileSync(f, 'utf8')), before, 'nothing changed');
    ok(r.as(env, 'owner', 'ready', mine.id));
    refused(r.as(env, 'owner', 'ready', mine.id), /isn't a draft/, 'already ready');
    refused(r.as(env, 'owner', 'ready', second.id), /owner\.max_open/, 'at max_open');
    assert.equal(statusOf(second.file), 'draft');
  } finally { end(); }
});

test('0794 AC2: owner.max_per_week counts what it set ready in the last seven days', () => {
  const r = repo(owned({ ready: 'on', max_per_week: 2 }));
  const day = ms => new Date(Date.now() - ms).toISOString().slice(0, 16).replace('T', ' ');
  const line = when => `\n## Notes\n- Set ready by the owner of initiative "alpha" under its standing approval (${when} UTC).\n`;
  r.write('0002-recent.md', 'id: "0002"\ntitle: Recent\nstatus: done\nsize: S\nrisk: low\ninitiative: alpha', good + line(day(2 * 864e5)), 'speck/tickets/done');
  r.write('0003-old.md', 'id: "0003"\ntitle: Old\nstatus: done\nsize: S\nrisk: low\ninitiative: alpha', good + line(day(8 * 864e5)), 'speck/tickets/done');
  r.g('add', '-A'); r.g('commit', '-qm', 'tickets');
  const { env, end } = roundOf(r);
  try {
    const one = draft(r, env), two = draft(r, env, {}, 'Two');
    ok(r.as(env, 'owner', 'ready', one.id), 'one of two this week, the eight-day-old one not counted');
    refused(r.as(env, 'owner', 'ready', two.id), /owner\.max_per_week/);
    assert.equal(statusOf(two.file), 'draft');
  } finally { end(); }
});

test('0794 AC4: only the user turns a standing approval on or widens its limits', () => {
  const r = repo(owned({ max_open: 3, max_per_week: 5 }));
  const before = r.text();
  for (const [who, more] of [['a build', { SPECK_BUILD_SESSION: 's' }], ['the watch agent', { SPECK_FOREMAN_RUN: 't' }], ['a round', { SPECK_OWNER_ROUND: 'x' }]]) {
    // A round may change no setting at all (0793).
    const re = who === 'a round' ? /owner can't change an initiative's settings/ : /Only you can turn/;
    refused(r.as(more, 'initiative', 'set', 'alpha', 'owner.ready', 'on'), re, `${who}: on`);
    refused(r.as(more, 'initiative', 'set', 'alpha', 'owner.max_open', '4'), re, `${who}: wider`);
    refused(r.as(more, 'initiative', 'set', 'alpha', 'owner.max_per_week', ''), re, `${who}: no limit`);
  }
  assert.equal(r.text(), before, 'nothing changed');
  ok(r.as({ SPECK_BUILD_SESSION: 's' }, 'initiative', 'set', 'alpha', 'owner.max_open', '2'), 'narrowing is allowed');
  ok(r.user('initiative', 'set', 'alpha', 'owner.ready', 'on'));
  ok(r.as({ SPECK_FOREMAN_RUN: 't' }, 'initiative', 'set', 'alpha', 'owner.ready', 'off'), 'turning it off is allowed');
  ok(r.user('initiative', 'set', 'alpha', 'owner.ready', 'on'));
  ok(r.user('initiative', 'set', 'alpha', 'status', 'done'));
  refused(r.as({ SPECK_BUILD_SESSION: 's' }, 'initiative', 'set', 'alpha', 'status', 'active'), /Only you can turn/, 'making it active again');
  assert.equal(r.alpha().status, 'done');
});

test('0794 AC4: turning it off, or the initiative no longer being active, stops the owner, and ready tickets stay ready', () => {
  const r = repo(owned({ ready: 'on' }));
  const { env, end } = roundOf(r);
  try {
    const a = draft(r, env), b = draft(r, env, {}, 'B');
    ok(r.as(env, 'owner', 'ready', a.id));
    end();
    ok(r.user('initiative', 'set', 'alpha', 'owner.ready', 'off'));
    const again = roundOf(r);
    try {
      refused(r.as(again.env, 'owner', 'ready', b.id), /standing approval is off/);
      again.end();
      ok(r.user('initiative', 'set', 'alpha', 'owner.ready', 'on'));
      ok(r.user('initiative', 'set', 'alpha', 'status', 'done'));
      const third = roundOf(r);
      try { refused(r.as(third.env, 'owner', 'ready', b.id), /isn't active/); } finally { third.end(); }
    } finally { again.end(); }
    assert.equal(statusOf(b.file), 'draft');
    assert.equal(statusOf(a.file), 'ready', 'already ready stays ready');
  } finally { end(); }
});
