import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0806: a project's director setting, and speck/director.md, the page that says what the user wants.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './support/panel.mjs';
import { repoWith } from './support/initiatives.mjs';
import { parseConfig, parseTicket, sectionText } from '../scripts/core.mjs';

// The user's own environment, even when these tests run in a build, and what marks each of those who aren't the user.
const USER = { SPECK_OWNER_ROUND: undefined, SPECK_FOREMAN_RUN: undefined, SPECK_BUILD_SESSION: undefined };
const OTHERS = { 'an owner\'s round': { SPECK_OWNER_ROUND: 'x' }, 'the watch agent': { SPECK_FOREMAN_RUN: 'x' }, 'a build': { SPECK_BUILD_SESSION: 'x' } };
const page = (o = {}) => `---\nweekly_total: ${o.total ?? 200}\n---\n\n# What I want\n\n## Priorities\n${o.priorities ?? '- Ship the import tool first.'}\n\n## Never\n${o.never ?? '- Never email a customer.'}\n`;
const ok = x => { assert.equal(x.status, 0, x.stderr); return x.stdout; };

function repo() {
  const r = repoWith(), file = path.join(r.dir, 'speck', 'director.md'), config = path.join(r.dir, 'speck', 'config.yml');
  const as = (more, ...a) => r.runWith({ ...USER, ...more }, ...a);
  const commit = text => { fs.writeFileSync(file, text); r.g('add', '-A'); r.g('commit', '-qm', 'page'); };
  return { ...r, file, config, commit, as, user: (...a) => as({}, ...a), text: () => fs.readFileSync(config, 'utf8'), setting: () => parseConfig(fs.readFileSync(config, 'utf8')).director };
}

test('0806 AC1: director is off or on, and speck config set refuses anything else', () => {
  const r = repo(), before = r.text();
  for (const bad of ['true', 'ON', 'yes', '""', '']) {
    const x = r.user('config', 'set', 'director', bad);
    assert.equal(x.status, 1, bad);
    assert.equal(r.text(), before, bad);
    assert.ok(!fs.existsSync(r.file), bad);
  }
  assert.match(r.user('config', 'set', 'director', 'yes').stderr, /director must be off or on/);
  assert.equal(r.user('config', 'set', '--machine', 'director', 'on').status, 1, 'it is the project\'s, never one machine\'s');
  ok(r.user('config', 'set', 'director', 'on'));
  assert.equal(r.setting(), 'on');
  ok(r.user('config', 'set', 'director', 'off'));
  assert.equal(r.setting(), 'off');
});

test('0806 AC1: speck config show lists director with an explanation, off when it is missing, and the config template has it off', () => {
  const r = repo(), row = () => JSON.parse(ok(r.user('config', 'show', '--json'))).groups.flatMap(g => g.settings).find(s => s.key === 'director');
  assert.deepEqual([row().value, row().is_default, row().speck_default], ['off', true, 'off']);
  assert.match(row().explain, /speck\/director\.md/);
  assert.match(ok(r.user('config', 'show')), /^ {2}director: off \(the default\)$/m);
  ok(r.user('config', 'set', 'director', 'on'));
  assert.deepEqual([row().value, row().is_default], ['on', false]);
  assert.equal(parseConfig(fs.readFileSync(path.join(ROOT, 'templates', 'config.yml'), 'utf8')).director, 'off');
});

test('0806 AC2: turning it on makes the page from a template with a blank weekly_total and two sections with only hints', () => {
  const r = repo();
  assert.match(ok(r.user('config', 'set', 'director', 'on')), /speck\/director\.md/);
  const text = fs.readFileSync(r.file, 'utf8'), { fm, sections } = parseTicket(text);
  assert.equal(fm.weekly_total, '');
  assert.match(text, /^weekly_total: ""\s+# \S/m, 'with a hint beside it');
  for (const s of ['priorities', 'never']) {
    assert.match(sections[s].join('\n'), /<!--[\s\S]*\w[\s\S]*-->/, `${s} has a hint`);
    assert.equal(sectionText(sections[s]), null, `${s} has nothing else`);
  }
});

test('0806 AC2: a page that is there is never changed, and turning it off makes none', () => {
  const r = repo();
  ok(r.user('config', 'set', 'director', 'off'));
  assert.ok(!fs.existsSync(r.file));
  fs.writeFileSync(r.file, 'mine\n');
  ok(r.user('config', 'set', 'director', 'on'));
  ok(r.user('config', 'set', 'director', 'on'));
  assert.equal(fs.readFileSync(r.file, 'utf8'), 'mine\n');
});

test('0806 AC2: a page committed on the base branch but not in this checkout counts as there, so no template is made', () => {
  const r = repo();
  r.commit(page());
  fs.rmSync(r.file);
  ok(r.user('config', 'set', 'director', 'on'));
  assert.ok(!fs.existsSync(r.file));
});

test('0806 AC1: a value written by hand that is neither off nor on is off, and speck director says so', () => {
  const r = repo();
  fs.writeFileSync(r.config, `${r.text()}\ndirector: true\n`);
  assert.match(ok(r.user('director')), /^Director: off \(.*neither on nor off/m);
  assert.doesNotMatch(ok(r.user('status')), /The director is on/);
});

test('0806 AC2: when the setting cannot be saved, no page is left behind and the message is plain', { skip: process.getuid?.() === 0 && 'root can write any file' }, () => {
  const r = repo();
  fs.chmodSync(r.config, 0o444);
  const x = r.user('config', 'set', 'director', 'on');
  fs.chmodSync(r.config, 0o644);
  assert.equal(x.status, 1);
  assert.match(x.stderr, /nothing changed/i);
  assert.doesNotMatch(x.stderr, /\n\s+at /);
  assert.ok(!fs.existsSync(r.file));
});

test('0806 AC3: speck director prints the setting, the total, the priorities and what must never happen', () => {
  const r = repo();
  r.commit(page());
  let out = ok(r.user('director'));
  assert.match(out, /^Director: off/m);
  assert.match(out, /Weekly total: \$200\b/);
  assert.match(out, /Ship the import tool first\./);
  assert.match(out, /Never email a customer\./);
  assert.doesNotMatch(out, /wrong|differs/i);
  ok(r.user('config', 'set', 'director', 'on'));
  assert.match(ok(r.user('director')), /^Director: on/m);
  assert.equal(r.user('director', 'extra').status, 1);
});

test('0806 AC3: speck director names each thing wrong with the page', () => {
  const r = repo();
  assert.match(ok(r.user('director')), /speck\/director\.md isn't committed on main/);
  for (const total of ['', '""', '0', '-5', 'lots', '$200', '1,000']) {
    r.commit(page({ total }));
    assert.match(ok(r.user('director')), /weekly_total isn't a number above 0/, total);
  }
  for (const [total, shown] of [['12.50', '$12.50'], ['0.001', '$0.001'], ['1000000001', '$1000000001']]) {
    r.commit(page({ total }));
    const said = ok(r.user('director'));
    assert.doesNotMatch(said, /weekly_total isn't/, total);
    assert.ok(said.includes(`Weekly total: ${shown} `), total);
  }
  r.commit(page({ priorities: '<!-- a hint -->', never: '-' }));
  let out = ok(r.user('director'));
  assert.match(out, /## Priorities has nothing/);
  assert.match(out, /## Never has nothing/);
  r.commit('no frontmatter or sections\n');
  out = ok(r.user('director'));
  assert.match(out, /weekly_total isn't/);
  assert.match(out, /has no ## Priorities section/);
  assert.match(out, /has no ## Never section/);
  ok(r.user('config', 'set', 'director', 'on'));
  r.commit(fs.readFileSync(path.join(ROOT, 'templates', 'director.md'), 'utf8'));
  assert.equal(ok(r.user('director')).match(/weekly_total isn't|has nothing/g).length, 3, 'the template as it comes');
});

test('0806 AC3: a page with Windows line endings, a section written twice or one hidden in a comment is read as it reads', () => {
  const r = repo();
  r.g('config', 'core.autocrlf', 'false');
  r.commit(page().replace(/\n/g, '\r\n'));
  assert.doesNotMatch(ok(r.user('director')), /isn't|has no/);
  r.commit(`${page()}\n## Never\n- Never delete a backup.\n`);
  const out = ok(r.user('director'));
  assert.match(out, /Never email a customer\./);
  assert.match(out, /Never delete a backup\./);
  r.commit(page().replace('## Never', '<!--\n## Never'));
  assert.match(ok(r.user('director')), /has no ## Never section/);
});

test('0806 AC3: the page is read as last committed on the base branch, and a different file in the checkout is said', () => {
  const r = repo();
  fs.writeFileSync(r.file, page());
  let out = ok(r.user('director'));
  assert.match(out, /isn't committed on main/);
  assert.match(out, /differs/);
  assert.doesNotMatch(out, /Ship the import tool/);
  r.commit(page());
  assert.doesNotMatch(ok(r.user('director')), /differs/);
  r.g('checkout', '-qb', 'other');
  r.commit(page({ total: 900 }));
  out = ok(r.user('director'));
  assert.match(out, /\$200\b/);
  assert.match(out, /differs/);
  fs.rmSync(r.file);
  assert.match(ok(r.user('director')), /differs/);
});

test('0806 AC3: speck status says the director does nothing until the page is fixed, only while it is on', () => {
  const r = repo(), says = /director[^\n]*does nothing until[^\n]*fixed/i;
  assert.doesNotMatch(ok(r.user('status')), says);
  ok(r.user('config', 'set', 'director', 'on'));
  assert.match(ok(r.user('status')), says);
  r.commit(page({ total: 0 }));
  const line = ok(r.user('status')).split('\n').find(l => says.test(l));
  assert.match(line, /weekly_total isn't a number above 0/);
  r.commit(page());
  assert.doesNotMatch(ok(r.user('status')), says);
});

test('0806 AC4: only the user turns it on, and anyone may turn it off', () => {
  for (const [who, env] of Object.entries(OTHERS)) {
    const r = repo(), before = r.text();
    for (const flags of [[], ['--repo']]) {
      const x = r.as(env, 'config', 'set', ...flags, 'director', 'on');
      assert.equal(x.status, 1, who);
      assert.match(x.stderr, /Only you can turn the director on/, who);
      assert.equal(r.text(), before, who);
      assert.ok(!fs.existsSync(r.file), who);
    }
    ok(r.user('config', 'set', 'director', 'on'));
    ok(r.as(env, 'config', 'set', 'director', 'off'));
    assert.equal(r.setting(), 'off', who);
  }
});

test('0806 AC5: the brief names the setting, the command, the page and weekly_total', () => {
  const brief = fs.readFileSync(path.join(ROOT, 'docs', 'brief.md'), 'utf8');
  for (const s of ['`director`', '`speck director`', '`speck/director.md`', '`weekly_total`', '`speck config set director on`']) assert.ok(brief.includes(s), s);
});
