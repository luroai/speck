import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0830: what the two agents' agreement covers, what they're refused, and where it shows.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { T, gitEnv, queueRows, round } from './support/panel.mjs';
import { board, rows, openList } from './support/decided.mjs';
import { set } from './support/director.mjs';
import { DIRECTOR_WHY, NEW, SECOND_WHY, changed, full, page, refused, waits, useQueue } from './support/director-ship.mjs';
import { statusData } from '../scripts/speck.mjs';
import { shipQueue } from '../scripts/ship-queue.mjs';
import { reviewPack, plainPack } from '../scripts/pack.mjs';
import { projectSummary } from '../scripts/panel-summary.mjs';

Object.assign(process.env, gitEnv); // the commands commit in this process
useQueue(shipQueue);
const ROOT = path.resolve(import.meta.dirname, '..');

// ---------- AC3 ----------

test('0830 AC3: criteria that change again hold it again, and both are asked again', () => {
  const d = changed().both();
  assert.equal(d.t().auto_ship, true);
  d.edit(s => s.replace(NEW, '1. Export button downloads something.'));
  waits(d);
  assert.deepEqual(statusData(d.r.dir).decided ?? [], []);
  d.check();
  assert.equal(d.starts.length, 3);
  assert.equal(d.starts[2].argv[0], 'codex');
  d.letShip();
  waits(d);
  d.end();
  assert.equal(d.starts[3].argv[0], 'claude');
  d.letShip();
  assert.equal(d.t().auto_ship, true);
});

test('0830 AC3: merging the base branch in leaves it agreed', () => {
  const d = changed().both();
  fs.writeFileSync(path.join(d.r.dir, 'other.txt'), 'main moved on\n');
  d.r.g('commit', '-qam', 'main moves on');
  d.inBranch('merge', '-q', '--no-edit', 'main');
  assert.equal(d.t().criteria_let, true);
  assert.equal(d.t().auto_ship, true);
});

test('0830 AC3: whatever else holds a ticket still does once both let it ship', () => {
  for (const [key, value, why] of [['auto_ship', 'false', /auto_ship is off/], ['auto_ship_risk', '[high]', /auto_ship_risk only allows/]]) {
    const d = changed().both();
    set(d.r, key, value);
    waits(d, why);
    assert.match(reviewPack(d.r.dir, '1'), /something else does/);
  }
  const own = changed().both();
  fs.appendFileSync(path.join(own.r.wt, 'speck', 'director.md'), '- More.\n');
  own.inBranch('add', 'speck/director.md');
  own.inBranch('commit', '-qm', 'the page');
  waits(own, /changes speck\/director\.md/);
});

test('0830 AC3: let-ship is refused from anything but the run started for that ticket, once', () => {
  const d = changed();
  refused(d, /Only a run speck run started/, () => d.letShip());
  d.check();
  refused(d, /Only a run speck run started/, () => d.act(['let-ship', '0001', '--why=x'], { token: 'other' }));
  refused(d, /This run is for ticket 0001, not 0002/, () => d.act(['let-ship', '0002', '--why=x']));
  refused(d, /only asked whether ticket 0001 ships/, () => d.act(['answer', '0001', 'Yes', '--why=x']));
  refused(d, /Say why/, () => d.act(['let-ship', '0001']));
  refused(d, /takes only the ticket/, () => d.act(['let-ship', '0001', 'please', '--why=x']));
  const second = d.starts[0].token;
  d.letShip();
  refused(d, /already dealt with/, () => d.letShip());
  d.end();
  refused(d, /Only a run speck run started/, () => d.act(['let-ship', '0001', '--why=x'], { token: second }));
  waits(d);
});

test('0830 AC3: let-ship is refused when the ticket is no longer approved, its criteria changed or the director is off', () => {
  const again = changed().check();
  again.edit(s => s.replace(NEW, '1. Something else.'));
  refused(again, /aren't the ones you were given/, () => again.letShip());
  const loose = changed().check(), file = path.join(loose.r.wt, 'speck/tickets/0001-export-bookings.md');
  fs.writeFileSync(file, loose.ticket().replace(NEW, '1. Not committed.'));
  refused(loose, /aren't the ones you were given/, () => loose.letShip());
  const back = changed().check();
  back.edit(s => s.replace(/^status: approved/m, 'status: building'));
  refused(back, /is building now, no longer approved/, () => back.letShip());
  back.end();
  assert.match(back.said.join('\n'), /moved on/);
  const off = changed().check();
  set(off.r, 'director', 'off');
  refused(off, /director isn't on/, () => off.letShip());
});

test('0830 AC3: a line in the Notes lets nothing ship, and a record nobody can read lets nothing ship', () => {
  const d = changed();
  d.edit(s => s.replace('- A note.', '- A second agent let this ship.\n- The director let this ship with its changed criteria (2026-12-29 10:00 UTC): x'));
  waits(d);
  const e = changed().both();
  fs.writeFileSync(path.join(e.r.runs, 'run.director-ships.json'), '{"0001": {"key": 3, "constructor": 1}, "x": null');
  waits(e);
});

// ---------- AC4 ----------

test('0830 AC4: it is in decided once, as the director\'s, with both reasons, and the Notes have each answer', () => {
  const d = changed().both(), decided = statusData(d.r.dir).decided;
  assert.equal(decided.length, 1);
  const [x] = decided;
  assert.deepEqual([x.id, x.by, x.criteria_changed, x.why, x.second.why, x.second.called], ['0001', 'director', true, DIRECTOR_WHY, SECOND_WHY, 'Codex']);
  const notes = d.ticket().split('## Notes')[1].split('\n## ')[0];
  assert.match(notes, new RegExp(`- The second agent \\(Codex\\) let this ship with its changed criteria \\([^)]+\\): ${SECOND_WHY}`));
  assert.match(notes, new RegExp(`- The director let this ship with its changed criteria \\([^)]+\\): ${DIRECTOR_WHY}`));
});

test('0830 AC4: both review packs show what changed and who let it ship', () => {
  const d = changed().both();
  for (const pack of [reviewPack, plainPack]) {
    const said = pack(d.r.dir, '1');
    assert.match(said, /Export button downloads a CSV\. \| Export button downloads an Excel file\./);
    for (const s of ['director and a second agent, Codex, let it ship', SECOND_WHY, DIRECTOR_WHY, 'still ships by itself']) assert.ok(said.includes(s), s);
  }
});

const KEY = { key: 'k', stage: null, will: false, left: null, let: null };
const approved = o => T('0701', 'approved', { rounds: [round(1, 10)], criteria_changed: true, criteria_decided: false, criteria_let: false, auto_ship: false, criteria_changes: [{ n: 1, change: 'changed', before: 'Then.', now: 'Now.' }], ...o });

test('0830 AC4: the panel lists it as the director\'s with both reasons, marked as having changed criteria', async () => {
  const entry = { id: '0701', title: 'T', option: 'Let it ship with its changed criteria', at: '2026-12-29T10:00:00Z', criteria_changed: true, by: 'director', why: DIRECTOR_WHY, let_ship: true, second: { called: 'Codex', why: SECOND_WHY }, question: null, other_options: [] };
  const p = board([approved({ criteria_let: true, auto_ship: true })], [entry]);
  await openList(p);
  assert.equal(rows(p).length, 1);
  const said = rows(p)[0].textContent;
  for (const s of ['Decided by the director', DIRECTOR_WHY, `2nd agentCodex: ${SECOND_WHY}`, 'Its criteria changed']) assert.ok(said.includes(s), `${s} in ${said}`);
});

test('0830 AC4: the panel says who is deciding and who let it ship, without saying it waits for you', async () => {
  const deciding = approved({ director_ship: { ...KEY, will: true, stage: 'second' } }), let_ = { second: { why: SECOND_WHY }, director: { why: DIRECTOR_WHY } };
  assert.match(await full(deciding), /director and a second agent will decide whether it ships/);
  const row = queueRows(await page([deciding]))[0].textContent;
  assert.ok(!/waiting for you/.test(row), row);
  const needs = (t, on = true) => JSON.stringify(projectSummary({ board: { tickets: [t] }, foreman: {}, run: { on } })).includes('"why":"ship"');
  assert.deepEqual([needs(deciding), needs(deciding, false), needs(approved())], [false, true, true]);
  const done = await full(approved({ criteria_let: true, auto_ship: true, director_ship: { ...KEY, let: let_ } }));
  for (const s of ['let it ship with them, so it still ships by itself', SECOND_WHY, DIRECTOR_WHY]) assert.ok(done.includes(s), s);
});

// ---------- AC5 ----------

test('0830 AC5: with the director off nothing changes: no run, and what was agreed counts for nothing', () => {
  const d = changed({ director: 'off' }).check();
  assert.equal(d.starts.length, 0);
  waits(d);
  assert.equal(d.t().director_ship, null);
  const was = changed().both();
  set(was.r, 'director', 'off');
  waits(was);
  assert.match(reviewPack(was.r.dir, '1'), /doesn't ship by itself/);
});

test('0830 AC5: the skill and the brief give both commands', () => {
  for (const file of ['skills/speck-director/SKILL.md', 'docs/brief.md']) {
    const text = fs.readFileSync(path.join(ROOT, file), 'utf8');
    for (const s of ['speck director let-ship <id> --why="<why>"', 'speck director hand-over <id> --why="<why>"']) assert.ok(text.includes(s), `${s} in ${file}`);
  }
});
