// auto_ship_tasks: off, a task waits for you to ship it (0355). On, auto_ship covers a task as it does a code ticket.
import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { autoShipWhyNot } from '../scripts/ship.mjs';
import { loadConfig } from '../scripts/core.mjs';
import { shipOrder } from '../scripts/ship-queue.mjs';
import { runIn } from './support/ship.mjs';
import { docRepo, DOC_BRANCH } from './support/doc-ship.mjs';
import { keepLatestReceipt } from './support/receipts.mjs';

// A test command that leaves a mark in the main checkout when it runs, and fails, so a ship that ran it can't pass.
const MARK = 'touch "$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)")/tests-ran"; false';
const why = (cfg, risk = 'low', ...more) => autoShipWhyNot(cfg, '0007', risk, [], 'task', ...more);
const ON = { auto_ship: true, auto_ship_risk: ['low'], auto_ship_tasks: true };

test('auto_ship_tasks is off unless set, and a task then waits for you whatever auto_ship says', () => {
  for (const cfg of [{ auto_ship: true, auto_ship_risk: ['low', 'high'] }, { ...ON, auto_ship_tasks: false }, { ...ON, auto_ship_tasks: 'true' }])
    assert.match(why(cfg), /0007 is a task, and a task waits for you to ship it/, JSON.stringify(cfg));
  const r = docRepo({ auto: true });
  assert.equal(loadConfig(r.dir).auto_ship_tasks, false, 'off in a new project');
  assert.match(fs.readFileSync(path.join(r.dir, 'speck', 'config.yml'), 'utf8'), /^auto_ship_tasks: false\b/m);
});

test('with auto_ship_tasks on, a task ships by itself only when a code ticket would', () => {
  assert.equal(why(ON), '');
  assert.match(why({ ...ON, auto_ship: false }), /auto_ship is off/);
  assert.match(why(ON, 'high'), /risk "high"/);
  assert.match(why(ON, 'low', true), /asked for changes/);
  assert.match(why(ON, 'low', false, true), /criteria changed/);
  assert.match(why(ON, 'low', false, false, 'no receipt'), /no receipt/);
  assert.match(why(ON, 'low', false, false, '', ['look at the page']), /check in the app/);
});

test('speck config set turns auto_ship_tasks on, and speck ship --auto then ships an approved task without running the tests', () => {
  const r = docRepo({ auto: true, test: MARK });
  const set = r.run('config', 'set', 'auto_ship_tasks', 'true');
  assert.equal(set.status, 0, set.stdout + set.stderr);
  r.g('commit', '-qam', 'tasks ship by themselves');
  keepLatestReceipt(r.wt); // as speck review keeps for a round it runs the reviewer for
  const t = JSON.parse(runIn(r.dir, 'status', '--json').stdout).tickets.find(x => x.id === '0001');
  assert.equal(t.auto_ship, true, t.auto_ship_why);
  assert.deepEqual(shipOrder([t]).map(x => x.id), ['0001'], 'the ship queue picks it');
  const out = r.run('ship', '1', '--auto');
  assert.equal(out.status, 0, out.stdout + out.stderr);
  assert.equal(r.statusIn(r.dir), 'done');
  assert.ok(!fs.existsSync(path.join(r.dir, 'tests-ran')), 'no tests ran');
  assert.equal(r.sha(DOC_BRANCH), '', 'its branch is gone');
});
