import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { runIn, gIn } from './support/ship.mjs';
import { read, TICKET } from './support/merge-rounds.mjs';
import { changesRepo } from './support/changes.mjs';
import { T, fakePage, queueRows, round, fullViewOf } from './support/panel.mjs';
import { D, board, rows, openList } from './support/decided.mjs';
import { statusData } from '../scripts/speck.mjs';
import { loadConfig } from '../scripts/core.mjs';
import { shipQueue } from '../scripts/ship-queue.mjs';
import { reviewPack, plainPack } from '../scripts/pack.mjs';

// ---------- 0802: with watch: decide, a criteria change that a recorded decision led to doesn't stop auto-ship ----------

const OLD = '1. Export button downloads a CSV.', NEW = '1. Export button downloads an Excel file.';
const BY_SPECK = '- Went with the recommendation: Excel (chosen by speck, as watch is decide, 2026-12-28 10:00 UTC).';
const BY_USER = '- Went with the recommendation: Excel (chosen by the user in the panel, 2026-12-28 10:00 UTC).';
const HELD = /acceptance criteria changed since it was set ready/;
const shown = r => statusData(r.dir).tickets.find(t => t.id === '0001');

function edit(r, fn, at = r.wt) {
  fs.writeFileSync(path.join(at, TICKET), fn(read(at, TICKET)));
  assert.equal(gIn(at, 'commit', '-qam', 'edit the ticket').status, 0);
}
const noted = line => s => (/^## Notes$/m.test(s) ? s.replace(/^## Notes$/m, `## Notes\n${line}`) : s.replace(/^## Review log$/m, `## Notes\n${line}\n\n## Review log`));
const reword = s => s.replace(OLD, NEW);
function repo(watch = 'decide') {
  const r = changesRepo();
  r.g('reset', '-q', '--hard', 'HEAD~2'); // main without the commit that makes the ticket's merge conflict, nor the auto_ship one
  const file = path.join(r.dir, 'speck', 'config.yml');
  fs.writeFileSync(file, read(r.dir, 'speck/config.yml').replace(/^auto_ship: .*$/m, 'auto_ship: true').replace(/^watch: \S+/m, `watch: ${watch}`));
  assert.equal(loadConfig(r.dir).watch, watch);
  r.g('commit', '-qam', 'settings');
  // The branch has the settings too, as one that started after they were set does.
  fs.copyFileSync(file, path.join(r.wt, 'speck', 'config.yml'));
  gIn(r.wt, 'commit', '-qam', 'speck: settings');
  return r;
}
const queued = r => {
  const launches = [];
  shipQueue(r.dir, loadConfig(r.dir), { say: () => {}, launch: (_, id) => launches.push(id), waiting: () => false }).check(statusData(r.dir).tickets);
  return launches;
};
function held(r, why = HELD) {
  const t = shown(r), main = r.sha('main');
  assert.equal(t.auto_ship, false);
  assert.match(t.auto_ship_why, why);
  assert.deepEqual(queued(r), []);
  const out = runIn(r.dir, 'ship', '1', '--auto');
  assert.equal(out.status, 12, out.stdout + out.stderr);
  assert.match(out.stderr, why);
  assert.equal(r.sha('main'), main, 'nothing shipped');
}

for (const [who, line] of [['speck', BY_SPECK], ['the user', BY_USER]])
  test(`0802 AC1: a change after a recommendation ${who} went with ships from the queue and with --auto`, () => {
    const r = repo();
    edit(r, noted(line));
    edit(r, reword);
    edit(r, s => s.replace(NEW, `${NEW}\n2. And a header row.`)); // a later change is after it too
    const t = shown(r);
    assert.equal(t.auto_ship_why, '');
    assert.equal(t.auto_ship, true);
    assert.equal(t.criteria_changed, true);
    assert.equal(t.criteria_decided, true);
    assert.equal(queued(r).length, 1);
    const out = runIn(r.dir, 'ship', '1', '--auto');
    assert.equal(out.status, 0, out.stdout + out.stderr);
    assert.ok(fs.existsSync(path.join(r.dir, 'speck/tickets/done/0001-export-bookings.md')));
  });

test('0802 AC1: a decision line that also says what a check in the app saw counts', () => {
  const r = repo();
  edit(r, noted(`${BY_SPECK} Checked in the app: it opens.`));
  edit(r, reword);
  assert.equal(shown(r).auto_ship, true);
});

test('0802 AC1: anything else that stops an automatic ship still does', () => {
  const r = repo();
  edit(r, noted(BY_SPECK));
  edit(r, reword);
  const file = path.join(r.dir, 'speck', 'config.yml');
  fs.writeFileSync(file, read(r.dir, 'speck/config.yml').replace(/^auto_ship: true$/m, 'auto_ship: false'));
  fs.copyFileSync(file, path.join(r.wt, 'speck', 'config.yml'));
  assert.match(shown(r).auto_ship_why, /auto_ship is off/);
  const pack = reviewPack(r.dir, '1');
  assert.match(pack, /### Criteria changed/);
  assert.ok(!/still ships by itself/.test(pack), 'the pack does not promise a ship');
});

test('0802 AC2: a change with no decision waits', () => {
  const r = repo();
  edit(r, reword);
  assert.equal(shown(r).criteria_decided, false);
  held(r);
});

test('0802 AC2: a change before the first decision waits, even with a decided one after it', () => {
  const r = repo();
  edit(r, reword);
  edit(r, noted(BY_SPECK));
  held(r);
  edit(r, s => s.replace(NEW, `${NEW}\n2. And a header row.`));
  held(r);
});

test('0802 AC2: a change made and undone before the decision still counts', () => {
  const r = repo();
  edit(r, reword);
  edit(r, s => s.replace(NEW, OLD));
  edit(r, noted(BY_SPECK));
  edit(r, reword);
  held(r);
});

test('0802 AC2: a change in the commit that adds the line did not come after it', () => {
  const r = repo();
  edit(r, s => reword(noted(BY_SPECK)(s)));
  held(r);
});

test('0802 AC2: a line that is not a recorded decision, or is outside the Notes, does not count', () => {
  for (const add of [noted('- Went with the recommendation, I think.'), noted('- Typed answer: Excel.'), s => s.replace(/^## Review log$/m, `## Review log\n${BY_SPECK}`)]) {
    const r = repo();
    edit(r, add);
    edit(r, reword);
    assert.equal(shown(r).auto_ship, false);
  }
});

test('0802 AC2: a decision that came in with a merge of the base branch is not the ticket\'s own', () => {
  const r = repo();
  edit(r, s => s.replace(/^## Problem$/m, `## Notes\n${BY_SPECK}\n## Problem`), r.dir); // main's copy has no Review log
  assert.equal(gIn(r.wt, 'merge', '-q', '--no-edit', 'main').status, 0);
  assert.ok(read(r.wt, TICKET).includes(BY_SPECK), 'the branch took it');
  edit(r, reword);
  assert.equal(shown(r).auto_ship, false);
});

// main rewords its copy's criterion, and the branch takes it in with a merge, `also` changing the merged ticket.
function mergeCriteria(r, also = s => s) {
  edit(r, s => s.replace(OLD, '1. Criteria from main.'), r.dir);
  assert.equal(gIn(r.wt, 'merge', '-q', '--no-commit', '--no-ff', 'main').status, 0);
  fs.writeFileSync(path.join(r.wt, TICKET), also(read(r.wt, TICKET)));
  assert.equal(gIn(r.wt, 'commit', '-qam', 'merge main').status, 0);
  assert.equal(gIn(r.wt, 'rev-parse', '--verify', '-q', 'HEAD^2').status, 0, 'a merge');
}

test('0802 AC1: criteria the base branch changed, merged in before the decision, are not the ticket\'s own change', () => {
  const r = repo();
  mergeCriteria(r);
  assert.match(read(r.wt, TICKET), /Criteria from main/);
  held(r); // no decision yet
  edit(r, noted(BY_SPECK));
  edit(r, s => s.replace('1. Criteria from main.', NEW));
  assert.equal(shown(r).auto_ship_why, '');
  assert.equal(queued(r).length, 1);
});

test('0802 AC2: a change made while merging, before the decision, is the ticket\'s own', () => {
  const r = repo();
  mergeCriteria(r, s => s.replace('1. Criteria from main.', '1. Something the build wrote.'));
  edit(r, noted(BY_SPECK));
  held(r);
});

test('0802 AC2: criteria merged in before the decision from a branch that is not the base branch count', () => {
  const r = repo();
  r.g('checkout', '-qb', 'elsewhere');
  edit(r, s => s.replace(OLD, '1. Criteria from elsewhere.'), r.dir);
  r.g('checkout', '-q', 'main');
  assert.equal(gIn(r.wt, 'merge', '-q', '--no-edit', 'elsewhere').status, 0);
  edit(r, noted(BY_SPECK));
  held(r);
});

test('0802 AC5: the brief gives the setting, the risk and the recorded line that let a changed ticket ship by itself', () => {
  const brief = fs.readFileSync(new URL('../docs/brief.md', import.meta.url), 'utf8');
  const rule = brief.split('\n').filter(l => l.includes('auto_ship_risk') && l.includes('Went with the recommendation'));
  assert.ok(rule.some(l => ['`watch: decide`', 'low-risk', 'criteria', 'Notes'].every(w => l.includes(w))), 'one paragraph on auto-ship names them all');
});

test('0802 AC1: merging the base branch in after a decided change leaves it decided', () => {
  const r = repo();
  edit(r, noted(BY_SPECK));
  edit(r, reword);
  fs.writeFileSync(path.join(r.dir, 'other.txt'), 'main moved on\n');
  r.g('commit', '-qam', 'main moves on');
  assert.equal(gIn(r.wt, 'merge', '-q', '--no-edit', 'main').status, 0);
  assert.equal(shown(r).criteria_decided, true);
});

test('0802 AC3: a ticket that is not low risk waits, even when auto_ship_risk covers it', () => {
  const r = repo();
  for (const dir of [r.dir, r.wt]) {
    const f = path.join(dir, 'speck', 'config.yml');
    fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/^auto_ship_risk: \[.*?\]/m, 'auto_ship_risk: [low, high]'));
    gIn(dir, 'commit', '-qam', 'speck: risks');
  }
  edit(r, s => noted(BY_USER)(s).replace(/^risk: low/m, 'risk: high'));
  edit(r, reword);
  assert.equal(shown(r).risk, 'high');
  held(r);
});

test('0802 AC3: with watch off, tell or fix it waits', () => {
  for (const watch of ['off', 'tell', 'fix']) {
    const r = repo(watch);
    edit(r, noted(BY_USER));
    edit(r, reword);
    held(r);
  }
});

test('0802 AC4: both packs show the change and say it ships by itself, or that it does not', () => {
  const r = repo();
  edit(r, noted(BY_SPECK));
  edit(r, reword);
  const undecided = repo();
  edit(undecided, reword);
  for (const pack of [reviewPack, plainPack]) {
    const said = pack(r.dir, '1'), waits = pack(undecided.dir, '1');
    for (const p of [said, waits]) assert.match(p, /\| 1 \| changed \| Export button downloads a CSV\. \| Export button downloads an Excel file\. \|/);
    assert.match(said, /still ships by itself/);
    assert.ok(!/doesn't ship by itself/.test(said));
    assert.match(waits, /doesn't ship by itself/);
  }
});

test('0802 AC4: Decided for you still marks the decision as one that changed the criteria', () => {
  const r = repo();
  const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
  edit(r, noted(BY_SPECK.replace('2026-12-28 10:00', now)));
  edit(r, reword);
  assert.deepEqual(statusData(r.dir).decided.map(d => [d.id, d.criteria_changed]), [['0001', true]]);
});

const approved = o => T('0701', 'approved', { rounds: [round(1, 10)], criteria_changed: true, criteria_decided: true, auto_ship: true, criteria_changes: [{ n: 1, change: 'changed', before: 'Then.', now: 'Now.' }], ...o });
const page = async t => {
  const p = fakePage([], { fetch: async url => ({ ok: true, status: 200, json: async () => (/\/log$/.test(url) ? { text: '', truncated: false } : JSON.parse(JSON.stringify({ tickets: [t], ideas: [], run: { on: true } }))) }) });
  await p.settle();
  return p;
};

test('0802 AC4: the panel shows a decided change without saying it waits for you because of it', async () => {
  const p = await page(approved());
  const tips = [queueRows(p)[0], ...p.all(queueRows(p)[0])].map(x => x.title).join(' ');
  assert.ok(!/criterion changed/.test(tips), tips);
  const text = (await fullViewOf(p, '0701')).textContent;
  assert.match(text, /I changed criterion 1 while building/);
  assert.match(text, /still ships by itself/);
  const off = (await fullViewOf(await page(approved({ auto_ship: false })), '0701')).textContent;
  assert.ok(!/ships by itself|because a criterion changed/.test(off), off);
});

test('0802 AC4: Decided for you marks it changed, and never says it waits or waited for you when it may not have', async () => {
  const say = async o => {
    const p = board([approved(o)], [D('0701', { criteria_changed: true })]);
    await openList(p);
    return p.all(rows(p)[0]).find(n => n.className === 'decided-says').textContent;
  };
  assert.equal(await say({}), 'I changed criterion 1 after a recorded decision, so this one still ships by itself.');
  assert.equal(await say({ auto_ship: false }), 'I changed criterion 1 after a recorded decision.');
  assert.equal(await say({ criteria_decided: false, auto_ship: false }), 'I changed criterion 1, so this one waits for you at Ship.');
  assert.equal(await say({ status: 'done', criteria_decided: null, criteria_changes: null }), 'I changed its criteria.');
});
