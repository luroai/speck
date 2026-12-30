import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0829: what speck refuses when the director sets a fix ticket speck's watch agent wrote ready, changing nothing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { gitEnv, good } from './support/panel.mjs';
import { PAGE } from './support/director.mjs';
import { refused } from './support/director-owner.mjs';
import { GIVEN, REASON, deciding, fixing } from './support/director-fix.mjs';
import { ownerReadies } from '../scripts/owner-ready.mjs';

Object.assign(process.env, gitEnv); // the commands commit in this process
const LINE = /^- Set ready by the project's director, .*\(\d{4}-\d\d-\d\d \d\d:\d\d UTC\)\. Why: It slows every build.*/m;

test('0829 AC3: refused for a ticket that isn\'t that run\'s draft, or any run or command but its own', () => {
  const d = deciding();
  refused(d, /This run is for ticket/, () => d.ready('0001'));
  refused(d, /nothing changed/, () => d.act(['ready', d.id, `--why=${REASON}`], { token: 'other' }));
  refused(d, /--why/, () => d.act(['ready', d.id]));
  refused(d, /takes only the ticket/, () => d.act(['ready', d.id, 'now', '--why=x']));
  for (const action of ['answer', 'let-ship']) refused(d, /nothing changed/, () => d.act([action, d.id, 'x', '--why=x']));
  const q = fixing(); q.ask(); q.check();
  refused(q, /This run is for/, () => q.ready());
  refused(q, /nothing changed/, () => q.act(['ready', 'alpha#1', '--why=x']));
});

test('0829 AC3: refused once the draft has changed, is no longer a draft, or has gone', () => {
  for (const change of [s => s.replace('ten minutes', 'nine minutes'), s => s.replace(/^status: draft/m, 'status: ready'), s => s.replace(/^risk: low/m, 'risk: high')]) for (const commit of [true, false]) {
    const d = deciding();
    d.edit(d.id, change, commit);
    refused(d, /changed since|isn't a draft/, () => d.ready());
    refused(d, /Stop here/, () => d.over());
    d.end().check();
    assert.match(d.said.join('\n'), /before the director had decided/);
    assert.equal(d.starts.length, 1);
  }
  const gone = deciding();
  fs.rmSync(gone.ticketOf(gone.id).file);
  refused(gone, /can't be read/, () => gone.ready());
});

test('0829 AC3: refused when it\'s high risk or fails the ready check, its reason in the Notes included', () => {
  // High risk from the start, with the watch agent's record of it as it is, as a project's own template could make it.
  const high = fixing();
  high.edit(high.id, s => s.replace(/^risk: low/m, 'risk: high'));
  const did = path.join(high.runs, 'run.foreman-did.jsonl'), entry = JSON.parse(fs.readFileSync(did, 'utf8'));
  fs.writeFileSync(did, `${JSON.stringify({ ...entry, fix_text: high.textKey(high.id) })}\n`);
  high.check();
  assert.match(high.starts[0].brief, /speck would refuse[^]*high risk/);
  refused(high, /high risk/, () => high.ready());
  high.over();
  const strict = deciding(), cfg = path.join(strict.r.dir, 'speck', 'config.yml');
  fs.writeFileSync(cfg, fs.readFileSync(cfg, 'utf8').replace(/max_acceptance_criteria: \d+/, 'max_acceptance_criteria: 1'));
  refused(strict, /ready check/, () => strict.ready());
});

test('0829 AC3: none starts, and a run is refused, while the weekly total holds new work or the director is off', () => {
  const page = PAGE.replace(/^weekly_total: .*$/m, 'weekly_total: 1');
  const d = deciding({ page });
  d.costs(2);
  refused(d, /weekly total/i, () => d.ready());
  const held = fixing({ page });
  held.costs(2);
  held.check();
  assert.equal(held.starts.length, 0);
  const off = deciding(), cfg = path.join(off.r.dir, 'speck', 'config.yml');
  fs.writeFileSync(cfg, fs.readFileSync(cfg, 'utf8').replace(/^director: on/m, 'director: off'));
  refused(off, /isn't on/, () => off.ready());
});

test('0829 AC3: a sixth in seven days is refused, one put back to draft or cancelled counting, and an older one not', () => {
  const at = days => new Date(Date.now() - days * 864e5).toISOString().slice(0, 16).replace('T', ' ');
  const d = deciding();
  d.ready();
  const line = d.ticketOf(d.id).raw.match(LINE)[0], was = (id, days, status) => d.r.write(`${id}-x.md`, `id: "${id}"\ntitle: Old ${id}\nstatus: ${status}\ntype: fix\npriority: 0\nsize: S\nrisk: low`, `${good}\n## Notes\n${line.replace(/\(\d{4}[^)]*UTC\)/, `(${at(days)} UTC)`)}.\n`);
  d.edit(d.id, s => s.replace(/^status: ready/m, 'status: draft'));
  d.end().check();
  for (const [id, status] of [['0060', 'cancelled'], ['0061', 'draft'], ['0062', 'done']]) was(id, 2, status);
  was('0063', 8, 'draft');
  d.r.g('add', '-A', '--', 'speck'); d.r.g('commit', '-qm', 'old');
  d.id = d.drafts(GIVEN, 'Mend another test');
  d.check();
  assert.equal(d.starts.length, 2, 'four so far leaves room');
  was('0064', 1, 'draft');
  refused(d, /already set 5/, () => d.ready());
  assert.equal(ownerReadies([d.ticketOf(d.id), d.ticketOf('0060')]).length, 0, 'none counts towards an owner\'s week');
  d.end().check();
  d.id = d.drafts(GIVEN, 'Mend a third test');
  d.check();
  assert.equal(d.starts.length, 2, 'the next waits until there is room');
  assert.match(d.status(), /once it has set fewer than 5/);
});

test('0829 AC3: a failed commit changes nothing, and leaves the run its one command', () => {
  const d = deciding(), hook = path.join(d.r.dir, '.git', 'hooks', 'pre-commit');
  fs.mkdirSync(path.dirname(hook), { recursive: true });
  fs.writeFileSync(hook, '#!/bin/sh\necho no >&2\nexit 1\n', { mode: 0o755 });
  refused(d, /Couldn't commit/, () => d.ready());
  fs.rmSync(hook);
  d.ready();
  assert.equal(d.ticketOf(d.id).fm.status, 'ready');
});
