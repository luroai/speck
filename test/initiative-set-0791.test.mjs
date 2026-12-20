import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0791: speck initiative set, which changes one setting of an initiative, and the list of them in speck status --json.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './support/panel.mjs';
import { initiative, measure, repoWith } from './support/initiatives.mjs';
import { initiativeShape, readInitiatives } from '../scripts/initiatives.mjs';
import { statusData } from '../scripts/speck.mjs';

const KEYS = ['title', 'status', 'type', 'measure', 'measure.command', 'measure.target', 'measure.direction', 'measure.unit', 'owner.agent', 'owner.model', 'owner.effort', 'owner.after_ship', 'owner.every', 'owner.hours', 'owner.days', 'owner.when_idle', 'owner.ready', 'owner.max_open', 'owner.max_per_week', 'budget.weekly_cost', 'budget.hold_above']; // 0793: and the owner's. 0796: and its hours. 0794: and its standing approval. 0795: and its budget
const measured = (m = {}, o = {}) => initiative({ measure: measure(m), ...o });
// A repo whose alpha initiative holds `text`, committed.
function repo(text = measured({ unit: '"%"' })) {
  const r = repoWith({ 'alpha.md': text }), file = path.join(r.idir, 'alpha.md');
  r.g('add', '-A'); r.g('commit', '-qm', 'alpha');
  return { ...r, file, text: () => fs.readFileSync(file, 'utf8'), set: (...a) => r.run('initiative', 'set', ...a), head: () => r.g('rev-parse', 'HEAD'), alpha: () => readInitiatives(r.dir).find(i => i.id === 'alpha') };
}
const ok = (x, label) => assert.equal(x.status, 0, `${label ?? ''} ${x.stderr}`);
const refused = (x, re, label) => { assert.equal(x.status, 1, label); assert.match(x.stderr, re, label); assert.doesNotMatch(x.stderr, /\n\s+at /, label); };
// Runs `args` and checks it's refused, with the file and the history as they were.
function changesNothing(r, args, re) {
  const before = r.text(), head = r.head();
  refused(r.set(...args), re, args.join(' '));
  assert.equal(r.text(), before, args.join(' '));
  assert.equal(r.head(), head, args.join(' '));
}

test('0791 AC1: each setting changes its own line only, keeping its comment, and commits the file alone', () => {
  const r = repo(measured({ target: '50        # half of them', unit: '"%"' }, { status: 'active           # active | done | dropped' }));
  fs.writeFileSync(path.join(r.dir, 'other.txt'), 'x');
  r.g('add', 'other.txt');
  for (const [key, value, line] of [
    ['title', 'Beta: a "new" goal', 'title: \'Beta: a "new" goal\''], ['status', 'done', 'status: done           # active | done | dropped'],
    ['measure.command', 'node -p "1 # 2"', '  command: \'node -p "1 # 2"\''], ['measure.target', '0.95', '  target: 0.95        # half of them'],
    ['measure.direction', 'down', '  direction: down'], ['measure.unit', 'ms', '  unit: ms'], ['measure.unit', '', '  unit: ""'],
  ]) {
    const before = r.text().split('\n'), head = r.head();
    const x = r.set('alpha', key, value);
    ok(x, key);
    assert.match(x.stdout, new RegExp(`alpha ${key.replace('.', '\\.')}`));
    const after = r.text().split('\n'), changed = after.filter((l, i) => l !== before[i]);
    assert.equal(after.length, before.length);
    assert.deepEqual(changed, [line]);
    assert.equal(r.g('rev-parse', 'HEAD~1'), head, 'one commit');
    assert.equal(r.g('show', '--name-only', '--format=', 'HEAD'), 'speck/initiatives/alpha.md');
  }
  assert.equal(r.g('diff', '--cached', '--name-only'), 'other.txt', 'what else was staged stays staged');
  assert.equal(r.run('check', 'alpha').status, 0);
});

test('0791 AC1: a value reads back exactly as it was given, whatever is in it', () => {
  const r = repo();
  for (const v of ['42', 'true', '[a, b]', '{}', '"quoted"', "it's", `both ' and "`, 'a # b', '$& $1', '---', 'a: b', '目標', '\\d+ "x" \'y\' # z']) {
    for (const [key, of] of [['title', i => i.title], ['measure.command', i => i.measure.command], ['measure.unit', i => i.measure.unit]]) {
      ok(r.set('alpha', key, v), `${key} ${v}`);
      assert.equal(of(r.alpha()), v, key);
      assert.deepEqual(r.alpha().errors, []);
    }
  }
  ok(r.set('alpha', 'title', 'Several', 'words'));
  assert.equal(r.alpha().title, 'Several words');
  for (const [v, n] of [['-2', -2], ['1e3', 1000], ['.5', 0.5], ['0', 0]]) { ok(r.set('alpha', 'measure.target', v)); assert.equal(r.alpha().measure.target, n); }
});

test('0791 AC1: Windows line endings and a line like it in the body stay as they were', () => {
  const body = '\n## Goal\nstatus: active\n\n## Why\nmeasure:\n  target: 1\n\n## Done when\nDone.\n';
  const text = initiative({ measure: measure() }, body).replaceAll('\n', '\r\n'), r = repo(text);
  ok(r.set('alpha', 'status', 'done')); ok(r.set('alpha', 'measure.target', '60')); ok(r.set('alpha', 'measure.unit', 'ms'));
  assert.equal(r.text(), text.replace('status: active', 'status: done').replace('target: 50', 'target: 60').replace('direction: up\r\n', 'direction: up\r\n  unit: ms\r\n'));
});

test('0791 AC1: a file not committed yet is committed, and setting what it already says makes no commit', () => {
  const r = repoWith({ 'alpha.md': initiative() }), set = (...a) => r.run('initiative', 'set', 'alpha', ...a);
  ok(set('status', 'active'));
  assert.equal(r.g('show', '--name-only', '--format=', 'HEAD'), 'speck/initiatives/alpha.md');
  const head = r.g('rev-parse', 'HEAD');
  ok(set('status', 'active'));
  assert.equal(r.g('rev-parse', 'HEAD'), head);
});

test('0791 AC2: an unknown initiative, key or value is refused with those it allows, and changes nothing', () => {
  const r = repo();
  for (const [args, re] of [
    [['nope', 'status', 'done'], /No initiative "nope"/], [['constructor', 'status', 'done'], /No initiative "constructor"/], [['../initiatives/alpha', 'status', 'done'], /No initiative/],
    ...['owner', 'id', 'created', 'constructor', '__proto__', 'measure.nope', 'measure.', 'Status'].map(k => [['alpha', k, 'x'], new RegExp(KEYS.join(', ').replaceAll('.', '\\.'))]),
    [['alpha', 'status', 'paused'], /active, done or dropped/], [['alpha', 'status', ''], /active, done or dropped/], [['alpha', 'status', 'constructor'], /active, done or dropped/],
    [['alpha', 'measure.direction', 'left'], /up or down/], [['alpha', 'measure.direction', ''], /up or down/],
    ...['fast', '', '1,000', '50%', '1e999', 'NaN'].map(v => [['alpha', 'measure.target', v], /must be a number/]),
    [['alpha', 'title', ' '], /title/], [['alpha', 'measure.command', ''], /measure ""/], [['alpha', 'measure', 'x'], /measure\.command/],
    [['alpha', 'status'], /Usage/], [['alpha'], /Usage/], [[], /Usage/],
  ]) changesNothing(r, args, re);
});

test('0791 AC2: a checkout on another branch, a commit that fails and a file it can\'t read are refused, and change nothing', () => {
  const r = repo();
  r.g('switch', '-q', '-c', 'elsewhere');
  changesNothing(r, ['alpha', 'status', 'done'], /not main/);
  r.g('switch', '-q', 'main');
  const hook = path.join(r.dir, '.git', 'hooks', 'pre-commit');
  fs.mkdirSync(path.dirname(hook), { recursive: true });
  fs.writeFileSync(hook, '#!/bin/sh\necho no thanks >&2\nexit 1\n', { mode: 0o755 });
  changesNothing(r, ['alpha', 'status', 'done'], /Couldn't commit[\s\S]*no thanks/);
  assert.equal(r.g('status', '--porcelain'), '');
  fs.rmSync(hook);
  r.put('broken.md', 'nothing here');
  refused(r.set('broken', 'status', 'done'), /speck check broken/);
  fs.mkdirSync(path.join(r.idir, 'odd.md'));
  refused(r.set('odd', 'status', 'done'), /speck check odd/);
  r.put('alpha.md', initiative({ measure: '42' }));
  changesNothing(r, ['alpha', 'measure.target', '5'], /measure ""/);
});

test('0791 AC3: a measure field on an initiative with none adds the measure, saying what it still needs, and "" removes it', () => {
  for (const none of [initiative(), initiative({ measure: '""' }), initiative({ measure: '' })]) {
    const r = repo(none);
    const first = r.set('alpha', 'measure.command', 'cat number.txt');
    ok(first);
    assert.match(first.stdout, /still needs measure\.target/);
    assert.match(r.text(), /\nmeasure: ?\n {2}command: cat number\.txt\n {2}direction: up\n---\n/);
    const second = r.set('alpha', 'measure.target', '50');
    ok(second);
    assert.doesNotMatch(second.stdout, /still needs/);
    assert.deepEqual(r.alpha().measure, { command: 'cat number.txt', target: 50, direction: 'up', unit: '' });
    assert.equal(r.run('check', 'alpha').status, 0);
    ok(r.set('alpha', 'measure', ''));
    assert.equal(r.text(), initiative());
  }
  const r = repo(measured({ unit: 'ms' }, { title: '"x"' }).replace('\n---\n', '\n\n---\n'));
  ok(r.set('alpha', 'measure', ''));
  assert.equal(r.text(), initiative({ title: '"x"' }).replace('\n---\n', '\n\n---\n'));
  const head = r.head();
  ok(r.set('alpha', 'measure', '')); ok(r.set('alpha', 'measure.unit', ''));
  assert.equal(r.head(), head, 'nothing to remove, and a blank unit adds no measure');
});

test('0791 AC3: a measure can\'t lose its command or its target, and one broken by hand can be put right', () => {
  const r = repo();
  changesNothing(r, ['alpha', 'measure.command', ''], /needs a command/);
  changesNothing(r, ['alpha', 'measure.target', ''], /must be a number/);
  const broken = repo(measured({ direction: null }));
  assert.equal(initiativeShape('alpha', broken.text()).length, 1);
  ok(broken.set('alpha', 'measure.direction', 'down'));
  assert.deepEqual(broken.alpha().errors, []);
  const list = repo(measured({ unit: '[a]' }));
  ok(list.set('alpha', 'measure.unit', 'a'));
  assert.deepEqual(list.alpha().errors, []);
  const odd = repo(initiative({ measure: '42' }));
  ok(odd.set('alpha', 'measure', ''));
  assert.equal(odd.text(), initiative());
});

test('0791 AC1: a file laid out so that a change would reach another line is left alone, and a blank unit that isn\'t there adds no line', () => {
  const r = repo(measured());
  const before = r.text();
  ok(r.set('alpha', 'measure.unit', ''));
  assert.equal(r.text(), before);
  // Each title line counts, and the last one is the one speck reads.
  const twice = repo(initiative().replace('status:', 'title: Second\nstatus:'));
  ok(twice.set('alpha', 'title', 'Third'));
  assert.equal(twice.text(), initiative().replace('status:', 'title: Third\nstatus:'));
  // A block inside the measure has a target of its own.
  const deep = repo(initiative({ measure: `${measure()}\n  more:\n    target: 9` }));
  changesNothing(deep, ['alpha', 'measure.target', '5'], /Change it in the file/);
});

test('0791 AC3: a first measure goes below the template\'s commented example, which stays', () => {
  const r = repoWith();
  const file = path.join(r.dir, r.run('initiative', 'new', 'A goal').stdout.trim()), before = fs.readFileSync(file, 'utf8');
  ok(r.run('initiative', 'set', 'a-goal', 'measure.target', '5'));
  const after = fs.readFileSync(file, 'utf8');
  assert.equal(after.replace('measure:\n  target: 5\n  direction: up\n', ''), before);
  ok(r.run('initiative', 'set', 'a-goal', 'measure', ''));
  assert.equal(fs.readFileSync(file, 'utf8'), before);
});

test('0791 AC4: speck status --json gives every setting with its value, what it allows and what it is', () => {
  const r = repo(), settings = () => statusData(r.dir).initiatives[0].settings, values = () => Object.fromEntries(settings().map(s => [s.key, s.value]));
  assert.deepEqual(settings().map(s => s.key), KEYS);
  assert.deepEqual(values(), { title: 'Alpha goal', status: 'active', type: '', measure: { command: 'cat number.txt', target: 50, direction: 'up', unit: '%' }, 'measure.command': 'cat number.txt', 'measure.target': 50, 'measure.direction': 'up', 'measure.unit': '%', 'owner.agent': '', 'owner.model': '', 'owner.effort': '', 'owner.after_ship': '', 'owner.every': '', 'owner.hours': '', 'owner.days': '', 'owner.when_idle': '', 'owner.ready': '', 'owner.max_open': '', 'owner.max_per_week': '', 'budget.weekly_cost': '', 'budget.hold_above': '' }); // 0793: and the owner's. 0796. 0794. 0795: its budget
  for (const s of settings()) {
    assert.deepEqual(Object.keys(s), ['key', 'value', 'type', 'choices', 'blank', 'about']);
    assert.ok(s.about && !s.about.includes('\n'), s.key);
  }
  assert.deepEqual(settings().map(s => [s.type, s.choices, s.blank]), [['text', null, false], ['choice', ['active', 'done', 'dropped'], false], ['choice', ['goal', 'standing'], true], ['remove', null, true], ['text', null, false], ['number', null, false], ['choice', ['up', 'down'], false], ['text', null, true],
    ['agent', null, true], ['text', null, true], ['choice', ['low', 'medium', 'high', 'xhigh', 'max'], true], ['choice', ['true', 'false'], true], ['interval', null, true], ['hours', null, true], ['days', null, true], ['choice', ['true', 'false'], true], ['choice', ['off', 'on'], true], ['count', null, true], ['count', null, true], ['money', null, true], ['percent', null, true]]); // 0793: the owner's. 0796. 0794: its standing approval. 0795: its budget
  // What the list says it allows is what the command takes.
  for (const s of settings()) {
    for (const c of s.choices ?? []) ok(r.set('alpha', s.key, c), `${s.key} ${c}`);
    if (s.key !== 'measure') assert.equal(r.set('alpha', s.key, '').status, s.blank ? 0 : 1, s.key);
  }
  ok(r.set('alpha', 'measure', ''));
  assert.deepEqual(Object.entries(values()).filter(([k]) => k.startsWith('measure')).map(([, v]) => v), ['', '', '', '', '']);
  r.put('alpha.md', measured({ target: 'fast' }));
  assert.deepEqual([values()['measure.target'], values()['measure.command']], ['fast', 'cat number.txt'], 'a value put in by hand is shown as it is');
});

test('0791 AC5: the brief and speck\'s help name the command and every setting', () => {
  const brief = fs.readFileSync(path.join(ROOT, 'docs', 'brief.md'), 'utf8');
  assert.ok(brief.includes('speck initiative set <id> <key> <value>'));
  for (const k of KEYS) assert.ok(brief.includes(`\`${k}\``), k);
  const r = repoWith();
  assert.match(r.run('help').stdout, /speck initiative set <id> <key> <value>/);
  assert.match(r.run('initiative').stderr, /speck initiative set/);
});
