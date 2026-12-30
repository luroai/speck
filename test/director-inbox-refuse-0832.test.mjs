import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0832: what speck refuses when the director drops an inbox note, or anyone restores one, changing nothing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { gitEnv } from './support/panel.mjs';
import { refused } from './support/director-owner.mjs';
import { NOTES, WHY, at, inbox, note, sorting } from './support/director-inbox.mjs';

Object.assign(process.env, gitEnv); // the commands commit in this process

test('0832 AC3: refused from anything but the sorting run going now, which may do nothing else', () => {
  const d = sorting();
  refused(d, /none is running as this one/, () => d.drop('sheet', at('csv'), WHY, { token: 'other' }));
  for (const args of [['answer', '0001', 'x', '--why=x'], ['ready', '0001', '--why=x'], ['hand-over', '0001', '--why=x'], ['let-ship', '0001', '--why=x']]) refused(d, /only sorts the ideas inbox/, () => d.act(args));
  const { token } = d.starts[0];
  d.end().check();
  refused(d, /none is running as this one/, () => d.drop('sheet', at('csv'), WHY, { token }));
  const q = inbox(); q.ask(); q.check();
  refused(q, /isn't sorting the ideas inbox/, () => q.drop('sheet', at('csv')));
});

test('0832 AC3: refused without a note, a reason or what covers it, or with two of them', () => {
  const d = sorting(), by = `--covered-by=${at('csv')}`, why = `--why=${WHY}`;
  for (const args of [['drop'], ['drop', at('sheet'), why], ['drop', at('sheet'), by], ['drop', at('sheet'), 'x', by, why], ['drop', at('sheet'), by, '--covered-by=0001', why], ['drop', at('sheet'), by, why, '--force']]) refused(d, /nothing changed/, () => d.act(args));
});

test('0832 AC3: refused for a note the run wasn\'t given', () => {
  const d = sorting({ notes: { ...NOTES, mine: note('Mine', { status: 'idea' }) } });
  d.put('late', note('Late'));
  for (const name of ['mine', 'late', 'missing', '../tickets/0001-x', 'done/sheet']) refused(d, /wasn't given/, () => d.drop(name, at('csv')));
});

test('0832 AC3: refused once the note has changed, left the inbox or gone, committed or not', () => {
  for (const commit of [true, false]) for (const change of [s => `${s}More.\n`, s => s.replace('Status: inbox', 'Status: idea'), s => s.replace('Status: inbox', 'Status: dropped')]) {
    const d = sorting();
    d.put('sheet', change(NOTES.sheet), commit);
    refused(d, /changed|inbox/, () => d.drop('sheet', at('csv')));
  }
  const gone = sorting(); fs.rmSync(gone.file('sheet'));
  refused(gone, /nothing changed/, () => gone.drop('sheet', at('csv')));
  const loose = sorting(); loose.r.g('rm', '-q', '--cached', at('sheet'));
  refused(loose, /committed/, () => loose.drop('sheet', at('csv')));
});

test('0832 AC3: refused when what covers it is itself, isn\'t there, or is a cancelled ticket or a dropped note', () => {
  const d = sorting({ notes: { ...NOTES, old: note('Old', { status: 'dropped' }) } });
  d.ticket('0041', 'cancelled');
  for (const by of [at('sheet'), 'sheet.md', `./${at('sheet')}`, d.file('sheet')]) refused(d, /itself/, () => d.drop('sheet', by));
  for (const by of ['0999', at('missing'), 'speck/tickets/0001-x.md', '../../README.md', 'constructor']) refused(d, /nothing changed/, () => d.drop('sheet', by));
  refused(d, /cancelled/, () => d.drop('sheet', '0041'));
  refused(d, /dropped/, () => d.drop('sheet', at('old')));
});

test('0832 AC3: of two notes that cover each other only one goes', () => {
  const d = sorting();
  d.drop('sheet', at('csv'));
  refused(d, /dropped/, () => d.drop('csv', at('sheet')));
  assert.equal(d.read('csv'), NOTES.csv);
});

test('0832 AC3: refused off the base branch, with the director off or for a reason holding the home folder\'s path', () => {
  const d = sorting();
  refused(d, /home folder/, () => d.drop('sheet', at('csv'), `See ${process.env.HOME}/notes`));
  d.r.g('checkout', '-qb', 'other');
  refused(d, /not main/, () => d.drop('sheet', at('csv')));
  d.r.g('checkout', '-q', 'main');
  const cfg = path.join(d.r.dir, 'speck', 'config.yml');
  fs.writeFileSync(cfg, fs.readFileSync(cfg, 'utf8').replace(/^director: on/m, 'director: off'));
  refused(d, /isn't on/, () => d.drop('sheet', at('csv')));
});

test('0832 AC3: a failed commit changes nothing, and the note can still be dropped', () => {
  const d = sorting(), hook = path.join(d.r.dir, '.git', 'hooks', 'pre-commit');
  fs.mkdirSync(path.dirname(hook), { recursive: true });
  fs.writeFileSync(hook, '#!/bin/sh\necho no >&2\nexit 1\n', { mode: 0o755 });
  refused(d, /Couldn't commit/, () => d.drop('sheet', at('csv')));
  fs.rmSync(hook);
  d.drop('sheet', at('csv'));
});

test('0832 AC4: speck restore refuses any note the director didn\'t drop, and a path that isn\'t one', () => {
  const d = inbox({ notes: { ...NOTES, triage: note('Triage', { status: 'dropped' }), mine: note('Mine', { status: 'idea' }) } });
  for (const name of ['triage', 'mine', 'csv', 'missing', '../tickets/0001-x']) refused(d, /nothing changed/, () => d.restore(name));
  const x = d.r.runWith({}, 'restore');
  assert.equal(x.status, 1); assert.match(x.stderr, /Usage: speck restore <note>/);
});

test('0832 AC4: speck restore is refused to every agent speck starts, and for a note with changes nobody committed', () => {
  const d = sorting();
  d.drop('sheet', at('csv'));
  for (const key of ['SPECK_DIRECTOR_RUN', 'SPECK_FOREMAN_RUN', 'SPECK_BUILD_SESSION', 'SPECK_OWNER_ROUND', 'SPECK_REVIEW_RUN']) {
    refused(d, /Only you/, () => d.restore('sheet', { [key]: 'x' }));
  }
  d.put('sheet', `${d.read('sheet')}More.\n`, false);
  refused(d, /committed/, () => d.restore('sheet'));
});
