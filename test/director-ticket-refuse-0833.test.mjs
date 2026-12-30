import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0833: what speck refuses when the director makes a ticket from an inbox note, changing nothing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { gitEnv } from './support/panel.mjs';
import { refused } from './support/director-owner.mjs';
import { FACTS, NOTES, at, drafts, inbox, make, note, sorting, ticketArgs } from './support/director-inbox.mjs';

Object.assign(process.env, gitEnv); // the commands commit in this process

test('0833 AC2: refused from anything but the sorting run going now', () => {
  const d = sorting(), { token } = d.starts[0];
  refused(d, /none is running as this one/, () => make(d, 'csv', {}, { token: 'other' }));
  d.end().check();
  refused(d, /none is running as this one/, () => make(d, 'csv', {}, { token }));
  const q = inbox(); q.ask(); q.check();
  refused(q, /isn't sorting the ideas inbox/, () => make(q, 'csv'));
});

test('0833 AC2: refused with anything missing, empty, given twice or unknown', () => {
  const d = sorting();
  for (const key of Object.keys(FACTS).filter(k => k !== 'out-of-scope')) for (const v of [null, '', ' ']) refused(d, /nothing (?:was )?changed/, () => make(d, 'csv', { [key]: v }));
  for (const key of ['title', 'problem', 'outcome', 'why']) refused(d, /nothing (?:was )?changed/, () => make(d, 'csv', { [key]: ['a', 'b'] }));
  refused(d, /nothing (?:was )?changed/, () => make(d, 'csv', { 'out-of-scope': '' }));
  refused(d, /nothing changed/, () => make(d, 'csv', { force: 'x' }));
  refused(d, /nothing changed/, () => d.act([...ticketArgs('csv'), at('sheet')]));
  refused(d, /nothing (?:was )?changed/, () => d.act(['ticket']));
});

test('0833 AC2: refused when the draft would fail the ready check, or its text would break the ticket', () => {
  const d = sorting();
  refused(d, /ready check.*6 acceptance criteria/s, () => make(d, 'csv', { criterion: ['a', 'b', 'c', 'd', 'e', 'f'] }));
  for (const key of ['problem', 'outcome', 'criterion', 'out-of-scope']) for (const v of ['## Notes', '<!-- hidden', 'a <!-- b --> c']) if (!(v === '## Notes' && /cr|out-/.test(key))) refused(d, /nothing changed/, () => make(d, 'csv', { [key]: v }));
});

test('0833 AC2: refused for a note the run wasn\'t given, or that has changed, left the inbox, gone or been dealt with', () => {
  const d = sorting({ notes: { ...NOTES, mine: note('Mine', { status: 'idea' }) } });
  for (const name of ['mine', 'missing', '../tickets/0001-x', 'done/csv']) refused(d, /wasn't given/, () => make(d, name));
  make(d, 'csv');
  refused(d, /already/, () => make(d, 'csv'));
  refused(d, /already/, () => d.drop('csv', at('sheet')));
  assert.equal(drafts(d).length, 1);
  for (const commit of [true, false]) for (const change of [s => `${s}More.\n`, s => s.replace('Status: inbox', 'Status: idea')]) {
    const e = sorting();
    e.put('csv', change(NOTES.csv), commit);
    refused(e, /changed|inbox/, () => make(e, 'csv'));
  }
  const gone = sorting(); fs.rmSync(gone.file('csv'));
  refused(gone, /nothing changed/, () => make(gone, 'csv'));
  const back = sorting(); back.drop('sheet', at('csv')); back.restore('sheet');
  refused(back, /already dropped/, () => make(back, 'sheet'));
});

test('0833 AC2: refused off the base branch, with the director off, or when a note of that name is filed already', () => {
  const d = sorting();
  d.r.g('checkout', '-qb', 'other');
  refused(d, /not main/, () => make(d, 'csv'));
  d.r.g('checkout', '-q', 'main');
  d.put('done/csv', note('Old', { status: 'ticketed (0001)' }));
  refused(d, /done\/csv\.md already exists/, () => make(d, 'csv'));
  const cfg = path.join(d.r.dir, 'speck', 'config.yml');
  fs.writeFileSync(cfg, fs.readFileSync(cfg, 'utf8').replace(/^director: on/m, 'director: off'));
  refused(d, /isn't on/, () => make(d, 'sheet'));
});

test('0833 AC2: refused when any text it\'s given holds a private word or the home folder\'s path', t => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'home-')), was = process.env.HOME, file = path.join(home, '.config', 'speck', 'private-words');
  process.env.HOME = home; // never your own
  t.after(() => { process.env.HOME = was; });
  const d = sorting();
  for (const key of Object.keys(FACTS)) refused(d, /home folder/, () => make(d, 'csv', { [key]: `See ${process.env.HOME}/x` }));
  fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, 'zebrafish\n');
  for (const key of Object.keys(FACTS)) refused(d, /private words/, () => make(d, 'csv', { [key]: 'The Zebrafish list' }));
});

test('0833 AC2: a failed commit leaves the note, the tickets and what was staged as they were, and it can be tried again', () => {
  const d = sorting(), hook = path.join(d.r.dir, '.git', 'hooks', 'pre-commit');
  fs.mkdirSync(path.dirname(hook), { recursive: true });
  fs.writeFileSync(hook, '#!/bin/sh\necho no >&2\nexit 1\n', { mode: 0o755 });
  fs.writeFileSync(path.join(d.r.dir, 'other.txt'), 'x'); d.r.g('add', 'other.txt');
  refused(d, /Couldn't commit/, () => make(d, 'csv'));
  assert.equal(d.read('csv'), NOTES.csv);
  fs.rmSync(hook);
  make(d, 'csv');
  assert.equal(drafts(d).length, 1);
});

test('0833 AC1 self-check: a note whose name reads as a pattern takes no other note with it', () => {
  const d = sorting({ notes: { 'a*': note('Star'), ab: note('Other') } });
  fs.writeFileSync(d.file('ab'), `${d.read('ab')}More.\n`);
  make(d, 'a*');
  assert.equal(d.r.g('show', '--no-renames', '--name-only', '--format=', 'HEAD').split('\n').length, 3);
  assert.equal(d.r.g('status', '--porcelain', '--', 'speck/ideas'), `M ${at('ab')}`);
});

test('0833 AC2 self-check: a damaged record of what a run did stops neither a ticket nor the end of the run', () => {
  for (const record of ['{"tickets":[null],"waits":{}}', '{"tickets":{},"waits":[1,null]}', 'null', '{"ti']) {
    const d = sorting();
    fs.writeFileSync(path.join(d.runs, `run.director-act.${d.starts[0].token}.json`), record);
    make(d, 'csv');
    d.end().check();
    assert.match(d.said.at(-1), /made 1 draft ticket: /, record);
    assert.deepEqual([d.state().running, d.state().sorted.waits], [null, []], record);
  }
});
