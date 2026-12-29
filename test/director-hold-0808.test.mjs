import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { runIn, gIn, BRANCH } from './support/ship.mjs';
import { read } from './support/merge-rounds.mjs';
import { changesRepo } from './support/changes.mjs';
import { PAGE } from './support/director.mjs';
import { initBare } from './support/git-env.mjs';
import { statusData } from '../scripts/speck.mjs';
import { loadConfig } from '../scripts/core.mjs';
import { shipQueue } from '../scripts/ship-queue.mjs';
import { prQueue } from '../scripts/pr-queue.mjs';
import { reviewPack, plainPack } from '../scripts/pack.mjs';

// ---------- 0808: a ticket that changes what the project's director may do ships only when the user ships it ----------

const PAGE_FILE = 'speck/director.md', CONFIG = 'speck/config.yml';
const OF_PAGE = /changes speck\/director\.md/, OF_SETTING = /turns director on in speck\/config\.yml/;
const shown = r => statusData(r.dir).tickets.find(t => t.id === '0001');
const write = (at, file, text) => fs.writeFileSync(path.join(at, file), text);
function commit(at, ...paths) {
  assert.equal(gIn(at, 'add', '-A', '--', ...paths).status, 0);
  const c = gIn(at, 'commit', '-qm', 'an edit');
  assert.equal(c.status, 0, c.stdout + c.stderr);
}
const setting = (at, line, key = 'director') => {
  const text = read(at, CONFIG), found = new RegExp(`^${key}:.*$`, 'm');
  write(at, CONFIG, found.test(text) ? text.replace(found, line) : `${text.trimEnd()}\n${line}\n`);
  commit(at, CONFIG);
};
const page = (at, text = PAGE) => { write(at, PAGE_FILE, text); commit(at, PAGE_FILE); };
const mergeMain = (r, ref = 'main') => { const m = gIn(r.wt, 'merge', '-q', '--no-edit', ref); assert.equal(m.status, 0, m.stdout + m.stderr); };

// An approved ticket that auto_ship covers. `base` changes main first, and the branch has those changes too.
function repo(base) {
  const r = changesRepo();
  r.g('reset', '-q', '--hard', 'HEAD~2'); // main without the commit that makes the ticket's merge conflict, nor the auto_ship one
  setting(r.dir, 'auto_ship: true', 'auto_ship');
  if (base) {
    base(r);
    mergeMain(r);
  }
  assert.equal(shown(r).auto_ship, true, shown(r).auto_ship_why);
  return r;
}
const queue = r => {
  const said = [], launched = [];
  const q = shipQueue(r.dir, loadConfig(r.dir), { say: m => said.push(m), launch: (_, id) => launched.push(id) });
  return { said, launched, check: () => q.check(statusData(r.dir).tickets) };
};
function held(r, why) {
  const t = shown(r), main = r.sha('main'), q = queue(r);
  assert.equal(t.auto_ship, false);
  assert.match(t.auto_ship_why, why);
  q.check();
  assert.deepEqual(q.launched, []);
  const out = runIn(r.dir, 'ship', '1', '--auto');
  assert.equal(out.status, 12, out.stdout + out.stderr);
  assert.match(out.stderr, why);
  assert.equal(r.sha('main'), main, 'nothing shipped');
}
function free(r) {
  const t = shown(r), q = queue(r);
  assert.equal(t.auto_ship_why, '');
  assert.equal(t.auto_ship, true);
  q.check();
  assert.deepEqual(q.launched, ['0001']);
  assert.ok(!reviewPack(r.dir, '1').includes('ships only when you ship it'));
}
const withPage = r => page(r.dir);

for (const [what, base, change] of [
  ['adds', undefined, r => page(r.wt)],
  ['changes', withPage, r => page(r.wt, PAGE.replace('200', '900'))],
  ['renames', withPage, r => { gIn(r.wt, 'mv', PAGE_FILE, 'speck/old-director.md'); commit(r.wt, 'speck'); }],
  ['removes', withPage, r => { gIn(r.wt, 'rm', '-q', PAGE_FILE); commit(r.wt, 'speck'); }],
]) test(`0808 AC1: a ticket that ${what} the page never ships by itself`, () => {
  const r = repo(base);
  change(r);
  held(r, OF_PAGE);
});

test('0808 AC1: whatever auto_ship, auto_ship_risk and its risk say', () => {
  const r = repo();
  page(r.wt);
  setting(r.dir, 'auto_ship_risk: [low, high]', 'auto_ship_risk');
  held(r, OF_PAGE);
  setting(r.dir, 'auto_ship: false', 'auto_ship');
  held(r, OF_PAGE);
});

test('0808 AC1: the user can still ship it', () => {
  const r = repo();
  page(r.wt);
  const out = runIn(r.dir, 'ship', '1');
  assert.equal(out.status, 0, out.stdout + out.stderr);
  assert.equal(read(r.dir, PAGE_FILE), PAGE);
});

for (const [what, base, line] of [
  ['adds director: on', undefined, 'director: on'],
  ['changes off to on', r => setting(r.dir, 'director: off'), 'director: "on"   # go'],
]) test(`0808 AC2: a ticket that ${what} never ships by itself`, () => {
  const r = repo(base);
  setting(r.wt, line);
  held(r, OF_SETTING);
});

test('0808 AC2: turning it off, or changing another setting, holds nothing', () => {
  const off = repo(r => setting(r.dir, 'director: on'));
  setting(off.wt, 'watch: decide', 'watch');
  free(off);
  setting(off.wt, 'director: off');
  free(off);
});

test("0808 AC3: the base branch's own changes, merged in, hold nothing", () => {
  const r = repo();
  page(r.dir);
  setting(r.dir, 'director: on');
  free(r); // not merged in yet
  mergeMain(r);
  free(r);
  page(r.dir, PAGE.replace('200', '300')); // and main moves on again
  free(r);
  mergeMain(r);
  page(r.wt, PAGE); // its own change, back to what main had before
  held(r, OF_PAGE);
});

test("0808 AC3: nor do the remote base branch's, merged in before the local one has them", () => {
  const r = repo();
  const origin = `${r.dir}-origin.git`;
  initBare(origin);
  r.g('remote', 'add', 'origin', origin);
  r.g('push', '-q', '-u', 'origin', 'main');
  page(r.dir);
  r.g('push', '-q', 'origin', 'main');
  r.g('reset', '-q', '--hard', 'HEAD~1');
  mergeMain(r, 'origin/main');
  free(r);
  page(r.wt, PAGE.replace('200', '900'));
  held(r, OF_PAGE);
});

test('0808 AC4: both review packs name the file and the setting', () => {
  const r = repo();
  page(r.wt);
  setting(r.wt, 'director: on');
  assert.match(shown(r).auto_ship_why, OF_PAGE);
  assert.match(shown(r).auto_ship_why, OF_SETTING);
  for (const pack of [reviewPack(r.dir, '1'), plainPack(r.dir, '1')]) {
    assert.match(pack, OF_PAGE);
    assert.match(pack, OF_SETTING);
  }
});

test('0808 AC4: speck run says why once, and again when the ticket is approved again', () => {
  const r = repo();
  page(r.wt);
  const said = [], pr = prQueue(r.dir, loadConfig(r.dir), { say: m => said.push(m), launch: () => {} });
  pr.check(statusData(r.dir).tickets);
  assert.equal(said.filter(m => OF_PAGE.test(m)).length, 1, 'in pull request mode too');
  const q = queue(r);
  q.check();
  q.check();
  assert.equal(q.said.length, 1, q.said.join('\n'));
  assert.match(q.said[0], /^0001 is approved/);
  assert.match(q.said[0], OF_PAGE);
  const file = path.join(r.wt, 'speck/tickets/0001-export-bookings.md'), text = fs.readFileSync(file, 'utf8');
  fs.writeFileSync(file, text.replace(/^status: .*$/m, 'status: reviewing'));
  q.check();
  fs.writeFileSync(file, text);
  q.check();
  assert.equal(q.said.length, 2);
});

test("0808 AC5: the brief's auto-ship rules name the page", () => {
  const rules = fs.readFileSync(new URL('../docs/brief.md', import.meta.url), 'utf8').split('\n').find(l => l.includes('auto_ship_tasks: true'));
  assert.ok(rules.includes(PAGE_FILE));
});
