import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0792: a standing initiative, which goes on with no end: its file, its measure, and its count of tickets shipped by week.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, T } from './support/panel.mjs';
import { boardOf, boardView } from './support/board-view.mjs';
import { BODY, initiative, measure, repoWith } from './support/initiatives.mjs';
import { initiativeShape, initiativesView, readInitiatives } from '../scripts/initiatives.mjs';
import { parseTicket } from '../scripts/core.mjs';
import { statusData } from '../scripts/speck.mjs';

const ENDLESS = BODY.replace(/\n## Done when[\s\S]*/, '');
const standing = (o = {}, body = ENDLESS) => initiative({ type: 'standing', ...o }, body);
const reading = value => `${JSON.stringify({ at: '2026-12-02T10:00:00.000Z', value, commit: null, after: null })}\n`;
const ok = r => { assert.equal(r.status, 0, r.stderr); return r.stdout; };
const refused = (r, re) => { assert.equal(r.status, 1); assert.match(r.stderr, re); assert.doesNotMatch(r.stderr, /\n\s+at /); };
// Noon `days` days before today, in local time.
const daysAgo = days => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() - days, 12).toISOString(); };
// One shipped today, two a week ago and one five weeks ago, with one ready and one cancelled.
function shippedRepo(o = {}) {
  const r = repoWith({ 'alpha.md': standing(o) });
  ok(r.run('set', '1', 'initiative', 'alpha'));
  r.shipped('0003', daysAgo(0)); r.shipped('0004', daysAgo(7)); r.shipped('0005', daysAgo(7)); r.shipped('0006', daysAgo(35));
  r.shipped('0007', daysAgo(0), { initiative: 'beta' }); r.shipped('0008', daysAgo(0), { status: 'cancelled' });
  return r;
}

test('0792 AC1: type is goal or standing, blank or missing is goal, and only a goal needs its Done when', () => {
  for (const type of [null, '""', '', 'goal']) {
    assert.deepEqual(initiativeShape('alpha', initiative({ type })), [], `${type}`);
    assert.match(initiativeShape('alpha', initiative({ type }, ENDLESS)).join(), /^The "Done when" section is missing\.$/);
  }
  assert.deepEqual(initiativeShape('alpha', standing()), []);
  assert.deepEqual(initiativeShape('alpha', standing({}, BODY)), [], 'one it has does no harm');
  for (const s of ['Goal', 'Why']) assert.match(initiativeShape('alpha', standing({}, ENDLESS.replace(`## ${s}`, '## Other'))).join(), new RegExp(`^The "${s}" section is missing\\.$`));
  for (const type of ['ongoing', 'Standing', 'constructor', '[standing, goal]', '[standing]', '\n  standing: yes']) assert.match(initiativeShape('alpha', initiative({ type })).join(), /^type must be goal or standing/, type);
});

test('0792 AC1: speck initiative new --standing makes one with no Done when, which speck lint accepts once filled in', () => {
  const r = repoWith();
  const file = path.join(r.dir, ok(r.run('initiative', 'new', 'Keep the inbox triaged', '--standing')).trim()), text = fs.readFileSync(file, 'utf8'), t = parseTicket(text);
  assert.deepEqual([t.fm.id, t.fm.title, t.fm.type, t.fm.status], ['keep-the-inbox-triaged', 'Keep the inbox triaged', 'standing', 'active']);
  assert.deepEqual(Object.keys(t.sections), ['goal', 'why']);
  fs.writeFileSync(file, text.replace(/<!--[\s\S]*?-->/g, 'Filled in.'));
  ok(r.run('lint', 'keep-the-inbox-triaged'));
  const goal = path.join(r.dir, ok(r.run('initiative', 'new', 'A goal')).trim());
  assert.equal(parseTicket(fs.readFileSync(goal, 'utf8')).fm.type, 'goal');
  const n = fs.readdirSync(r.idir).length;
  for (const bad of [['--standing'], ['X', '--standing=yes'], ['X', '--standing', '--standing'], ['X', '--standing', '--other']]) refused(r.run('initiative', 'new', ...bad), /Usage: .*--standing/);
  assert.equal(fs.readdirSync(r.idir).length, n);
});

test('0792 AC1: speck initiative set changes the type, and says when the goal it makes has no Done when', () => {
  const r = repoWith({ 'alpha.md': initiative({}, ENDLESS) }), set = v => r.run('initiative', 'set', 'alpha', 'type', v), type = () => readInitiatives(r.dir)[0].type;
  assert.doesNotMatch(ok(set('standing')), /Done when/);
  assert.equal(type(), 'standing');
  ok(r.run('check', 'alpha'));
  const before = fs.readFileSync(path.join(r.idir, 'alpha.md'), 'utf8');
  refused(set('ongoing'), /goal or standing/);
  assert.equal(fs.readFileSync(path.join(r.idir, 'alpha.md'), 'utf8'), before);
  for (const v of ['goal', '']) {
    ok(set('standing'));
    assert.match(ok(set(v)), /"Done when" section is missing/);
    assert.equal(type(), 'goal');
  }
});

test('0792 AC2: a standing initiative\'s reading is on target or off it, and never reached or a reason to mark it done', () => {
  for (const [value, says] of [[60, 'on target'], [50, 'on target'], [40, 'off target'], [null, null]]) {
    const r = repoWith({ 'alpha.md': standing({ measure: measure({ command: `echo ${value}` }) }), ...(value === null ? {} : { 'alpha.measures.jsonl': reading(value) }) });
    const i = statusData(r.dir).initiatives[0];
    assert.deepEqual([i.reached, i.on_target], [false, says && says === 'on target']);
    for (const args of [['status'], ['initiative', 'show', 'alpha'], ['initiative', 'list'], ...(value === null ? [] : [['initiative', 'measure', 'alpha']])]) {
      const out = ok(r.run(...args));
      assert.doesNotMatch(out, /reached|mark it done/, args.join(' '));
      assert.match(out, says ? new RegExp(`${value}, target at least 50: ${says}`) : /No reading yet, target at least 50\n/, args.join(' '));
    }
  }
});

test('0792 AC3: speck status and show label it standing and give what shipped this week and last in place of done', () => {
  const r = shippedRepo(), status = ok(r.run('status')), show = ok(r.run('initiative', 'show', 'alpha'));
  assert.match(status, /\n {2}alpha {2}Alpha goal \(standing\): 1 ready, 1 cancelled, 1 shipped this week, 2 last week\n/);
  assert.match(show, /^alpha {2}Alpha goal \(standing, active\)\n/);
  assert.match(show, /\n1 shipped this week, 2 last week\n/);
  assert.match(show, /\nSHIPPED THIS WEEK \(1\)\n {2}0003 .*\n\nSHIPPED LAST WEEK \(2\)\n {2}0004 .*\n {2}0005 /);
  assert.doesNotMatch(show, /DONE|0006|0007/);
  assert.match(ok(repoWith({ 'alpha.md': standing() }).run('status')), /Alpha goal \(standing\): 0 shipped this week, 0 last week\n/);
});

test('0792 AC3: its JSON gives every initiative its type, and a standing one its two counts', () => {
  const r = shippedRepo();
  r.put('beta.md', initiative({ id: 'beta' }));
  const [a, b] = ['alpha', 'beta'].map(id => statusData(r.dir).initiatives.find(i => i.id === id));
  assert.deepEqual([a.type, a.shipped_this_week, a.shipped_last_week], ['standing', 1, 2]);
  assert.equal(a.tickets.done.length, 4, 'every ticket is still there');
  assert.equal(b.type, 'goal');
  for (const k of ['shipped_this_week', 'shipped_last_week', 'on_target']) assert.ok(!(k in b), k);
});

test('0792 AC3: a week starts as Monday does in local time, through a change of year and of clocks', () => {
  for (const monday of [[2026, 11, 28], [2027, 0, 4], [2027, 2, 29], [2026, 9, 26]]) {
    const at = (days, h, m = 0) => new Date(monday[0], monday[1], monday[2] + days, h, m).toISOString();
    const tickets = [at(0, 0), at(-1, 23, 59), at(-7, 0), at(-8, 23, 59), '', 'soon'].map((finished, i) => ({ fm: { id: String(i + 1), status: 'done', initiative: 'a', finished } }));
    const all = [{ id: 'a', title: 'A', type: 'standing', status: 'active', measure: null }];
    for (const [now, want] of [[at(0, 0, 1), [1, 2]], [at(6, 23, 59), [1, 2]], [at(7, 0), [0, 1]], [at(14, 9), [0, 0]]]) {
      const [i] = initiativesView(all, tickets, ROOT, new Date(now));
      assert.deepEqual([i.shipped_this_week, i.shipped_last_week], want, now);
    }
  }
});

test('0792 AC4: the board gives a standing initiative\'s count for this week in place of done out of all', async () => {
  const tickets = { done: [{ id: '0009', finished: daysAgo(0) }], ready: ['0001'], cancelled: ['0002'] }, m = { command: 'x', target: 50, direction: 'up', unit: '' };
  const row = (id, o) => ({ id, title: id, type: 'standing', status: 'active', tickets, measure: null, latest: null, reached: false, shipped_this_week: 1, shipped_last_week: 4, on_target: null, ...o });
  const p = boardView([boardOf([T('0001', 'ready', { initiative: 'A' })], { initiatives: [row('A'), row('B', { shipped_this_week: 0, measure: m, latest: { value: 60 }, on_target: true }), row('C', { measure: m, latest: { value: 4 }, on_target: false }),
    { id: 'D', title: 'D', type: 'goal', status: 'active', tickets, measure: m, latest: { value: 60 }, reached: true }] })]);
  await p.settle();
  assert.deepEqual(p.byId('board-initiatives').children.slice(1).map(b => b.children.map(c => c.textContent)), [
    ['A', '1 shipped this week', ''], ['B', '0 shipped this week', '60, target 50: on target'], ['C', '1 shipped this week', '4, target 50: off target'], ['D', '1 of 3 done, 1 cancelled', '60, target 50: reached']]);
});

test('0792 AC5: the brief has one standing example of the right shape, and it and speck\'s help name --standing', () => {
  const brief = fs.readFileSync(path.join(ROOT, 'docs', 'brief.md'), 'utf8');
  const examples = [...brief.matchAll(/```markdown\n(---\n[\s\S]*?)```/g)].map(m => m[1]).filter(e => parseTicket(e).fm.type === 'standing');
  assert.equal(examples.length, 1);
  assert.deepEqual(initiativeShape(parseTicket(examples[0]).fm.id, examples[0]), []);
  for (const k of ['speck initiative new "<title>" --standing', '`type`', '`shipped_this_week`', '`shipped_last_week`', '`on_target`']) assert.ok(brief.includes(k), k);
  assert.match(ok(repoWith().run('help')), /speck initiative new "<title>" \[--standing\]/);
});
