// 0805: when a usage limit ends partway through one of speck run's checks, the build that stopped on it still goes first.
import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { limitQueues } from '../scripts/reviewer-limit.mjs';
import { saveRecord } from '../scripts/build-records.mjs';
import { T } from './support/panel.mjs';

const RESET = Date.parse('2026-11-10T12:30:00Z');

test('0805 AC1: a limit that ends after speck run\'s check has looked holds new work until the next check carries on the stopped build', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'speck-limit-'));
  let now = RESET - 1;
  const starts = [], running = new Set(), cfg = { base_branch: 'main', branch_prefix: 'speck/', builder: 'claude' };
  const words = ['claude', '-p', '/speck-build {id}', '--session-id', '{session}'];
  const q = limitQueues({ repo: dir, runs: () => dir, settings: () => ({ cfg, words, max: 1 }), running, say: () => {}, now: () => now, graceMs: 0,
    statusOf: () => 'building', resumeHint: () => '', startBuild: id => { running.add(id); starts.push(id); } });
  saveRecord(path.join(dir, '0001.json'), { id: '0001', session: 's-0001', cwd: dir, pid: 1, exited: new Date(now).toISOString(), exit_code: 1 });
  saveRecord(path.join(dir, 'run.usage-limit.json'), { resets: new Date(RESET).toISOString(), carry_on: new Date(RESET).toISOString(), builds: ['0001'] });
  const tickets = [T('0001', 'building'), T('0002', 'ready')];
  q.check(tickets);
  assert.deepEqual(starts, [], 'still held when the check looks');
  now = RESET + 1; // the limit ends before the same check comes to the ready tickets
  assert.equal(q.heldSays('claude'), 'Claude\'s usage limit is reached', 'new work doesn\'t take the stopped build\'s slot');
  q.check(tickets);
  assert.deepEqual(starts, ['0001'], 'the stopped build goes first');
  assert.equal(q.heldSays('claude'), null, 'then new work may start');
});
