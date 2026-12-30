import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0834: what the second agent's agree, and --changes-check, are refused for.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { env, gitEnv } from './support/panel.mjs';
import { speck } from './support/cli.mjs';
import { SIZE, again, answered, commitPage, refuses, set } from './support/director.mjs';
import { CHECKED, DROP, heldRepo, kept, looking } from './support/director-held.mjs';
import { started as stuck } from './support/director-stuck.mjs';

Object.assign(process.env, gitEnv); // the commands commit in this process

// ---------- AC1 ----------

test('0834 AC1: --changes-check is refused with anything but an answer to a build\'s question', () => {
  const d = heldRepo();
  d.a.check();
  refuses(d, /only for an answer/, () => d.go(['hand-over', '0001', '--changes-check=no', '--why=x']));
  const second = looking();
  refuses(second, /only for an answer/, () => second.go(['agree', '0001', '--changes-check=yes', '--why=x']));
  const s = stuck();
  assert.throws(() => s.act(['answer', '0001', 'Keep the test', '--changes-check=no', '--why=x']), /only for an answer/);
});

test('0834 AC1: a yes is refused for what an answer is refused for today', () => {
  const size = heldRepo({ question: SIZE });
  size.a.check();
  refuses(size, /size limit/, () => size.choose('Raise the limit to 9000'));
  const person = heldRepo({ question: `${CHECKED}\nNeeds a person: yes` });
  person.a.check();
  refuses(person, /needs a person/, () => person.choose());
});

// ---------- AC4 ----------

test('0834 AC4: agree is refused from anything but the run started for that answer', () => {
  const d = heldRepo();
  d.a.check();
  refuses(d, /isn't the second agent's/, () => d.agree());
  d.choose();
  refuses(d, /isn't the second agent's/, () => d.agree());
  const director = d.a.starts[0].token;
  d.next();
  for (const token of [undefined, '', 'made-up', director]) refuses(d, /Only the second agent/, () => d.go(['agree', '0001', '--why=x'], { token: token ?? '' }));
  refuses(d, /0001, not 0002/, () => d.go(['agree', '0002', '--why=x']));
  refuses(d, /only asked whether/, () => d.go(['answer', '0001', DROP, '--why=x']));
  refuses(d, /takes only/, () => d.go(['agree', '0001', DROP, '--why=x']));
  refuses(d, /--why/, () => d.go(['agree', '0001']));
  const x = speck(d.r.dir, { ...env, SPECK_DIRECTOR_RUN: undefined }, 'director', 'agree', '0001', '--why=x');
  assert.equal(x.status, 1);
  assert.match(x.stderr, /Only the second agent/);
  const token = d.a.starts.at(-1).token;
  d.agree();
  refuses(d, /already/, () => d.agree());
  d.next();
  refuses(d, /Only the second agent/, () => d.agree({ token }));
});

test('0834 AC4: agree is refused once the question has changed, and the new one is asked afresh', () => {
  const d = looking();
  again(d, CHECKED.replace('export test', 'import test'));
  refuses(d, /changed since/, () => d.agree());
  refuses(d, /changed since/, () => d.against());
  d.next();
  assert.equal(d.a.starts.length, 3);
  assert.match(d.last().brief, /You are the project's director/);
  d.choose();
  d.next();
  assert.match(d.last().brief, /You are a second agent/);
});

test('0834 AC4: agree is refused when the director\'s own answer would be by then', () => {
  const off = looking();
  set(off.r, 'director', 'off');
  refuses(off, /isn't on/, () => off.agree());
  const page = looking();
  commitPage(page.r, null);
  refuses(page, /isn't on/, () => page.agree());
  const lost = looking();
  fs.writeFileSync(lost.r.record, JSON.stringify({ id: '0001' }));
  refuses(lost, /can't be resumed/, () => lost.agree());
  const full = looking();
  fs.writeFileSync(full.r.file, full.r.ticket().replace('- A note.', `- A note.\n${answered(3)}`));
  full.r.g('commit', '-qam', 'three more');
  refuses(full, /already answered 3/, () => full.agree());
  full.against();
});

test('0834 AC4: the second agent\'s brief says when agree would be refused', () => {
  const d = kept();
  fs.writeFileSync(d.r.record, JSON.stringify({ id: '0001' }));
  d.next();
  assert.match(d.last().brief, /speck would refuse the director's answer now, because ticket 0001's build can't be resumed/);
  assert.ok(!d.last().brief.includes('director agree'));
});

test('0834 AC4: an answer the second agent stopped counts as one of the three', () => {
  const d = looking({ edit: s => s.replace('- A note.', `- A note.\n${answered(2)}`) });
  d.against();
  d.next();
  again(d, CHECKED.replace('export test', 'import test'));
  d.a.check();
  refuses(d, /already answered 3/, () => d.choose());
});

test('0834 AC4: agree that can\'t be committed changes nothing, and the run may still act', () => {
  const d = looking(), hook = path.join(d.r.dir, '.git', 'hooks', 'pre-commit');
  fs.mkdirSync(path.dirname(hook), { recursive: true });
  fs.writeFileSync(hook, '#!/bin/sh\necho refused by a hook >&2\nexit 1\n', { mode: 0o755 });
  refuses(d, /refused by a hook/, () => d.agree());
  refuses(d, /refused by a hook/, () => d.against());
  fs.rmSync(hook);
  d.agree();
  assert.equal(d.status(), 'building');
});
