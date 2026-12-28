import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0781: speck status says an approved ticket speck run is carrying on is being handled, not waiting for you.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { shipRepo } from './support/speck.mjs';
import { panelModel } from './support/panel.mjs';
import { statusData } from '../scripts/speck.mjs';
import { projectSummary } from '../scripts/panel-summary.mjs';

const WORKING = 'Handed back to its build, which is working on it';
const AGAIN = 'It will be shipped again when main or its branch has a new commit';
const at = s => new Date(Date.now() + s * 1000).toISOString();

// A build is running only while its pid is alive and leads its own process group, so one stand-in does for every test.
let build = null;
const buildPid = () => (build ??= spawn(process.execPath, ['-e', 'setTimeout(() => {}, 60000)'], { detached: true, stdio: 'ignore' })).pid;
after(() => build?.kill('SIGKILL'));

// 0001 approved. By default its auto-ship ended without shipping, it was handed back to its build since, that build has
// ended, speck run is on and nothing else is on its way. `other` adds a second ticket with that status.
function board({ running = false, on = true, handed = at(2), ship = { auto: true, started: at(0), ended: at(1), message: 'Tests failed.' }, other = null } = {}) {
  const r = shipRepo(), runs = path.join(r.dir, 'speck', '.cache', 'runs');
  if (other) {
    const file = path.join(r.dir, r.run('new', 'Another').stdout.trim());
    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(/^status: draft/m, `status: ${other}`));
  }
  fs.mkdirSync(runs, { recursive: true });
  const write = (name, v) => fs.writeFileSync(path.join(runs, name), v);
  if (on) write('run.lock', String(process.pid));
  if (ship) write('0001.ship.json', JSON.stringify({ pid: 1, ...ship }));
  write('0001.json', JSON.stringify({ session: 's', ...(running ? { pid: buildPid() } : { pid: 1, exited: at(0), code: 0 }), ...(handed ? { handed_back: handed } : {}) }));
  const res = r.run('status');
  assert.equal(res.status, 0, res.stderr);
  const part = res.stdout.split(/\n(?=[A-Z]+ \(\d+\))/).find(s => s.startsWith('APPROVED'));
  const block = id => (part.match(new RegExp(`^  ${id} [^\\n]*(\\n {8}[^\\n]*)*`, 'm')) || [''])[0];
  return { ...r, on, head: part.split('\n')[0], block, data: statusData(r.dir) };
}
// The panel's page and the bridge, from the same records.
const page = b => panelModel()({ ...b.data, run: { on: b.on } }).queue.find(t => t.id === '0001');
const needsYou = b => projectSummary({ board: b.data, foreman: { word: 'Idle', tone: 'idle', fixing: 'tell', blocked: [], agent: { asks: [] } }, run: { on: b.on } })
  .needs.some(n => n.id === '0001');

const CARRIED = { 'its build running': [{ running: true }, WORKING], 'another ticket on its way': [{ other: 'ready' }, AGAIN] };
for (const [name, [o, words]] of Object.entries(CARRIED)) {
  test(`0781 AC1 AC2: handed back, ${name}: not counted as waiting for you, and its line says what speck is doing`, () => {
    const b = board(o);
    assert.equal(b.head, 'APPROVED (1)');
    assert.ok(b.block('0001').includes(`↳ speck is handling it. ${words}.`), b.block('0001'));
    assert.equal(page(b).carried_by, words, 'the same words as the panel');
    assert.equal(needsYou(b), false, 'as the bridge counts it');
  });
}

test('0781 AC1: with another approved ticket that does wait for you, the header counts only that one', () => {
  const b = board({ other: 'approved' });
  assert.match(b.head, /^APPROVED \(2\): 1 waiting for you\. .*\/speck-ship/);
  assert.match(b.block('0001'), /is handling it/);
  assert.doesNotMatch(b.block('0002'), /is handling it/);
});

test('0781 AC2: the line uses the name you gave speck', () => {
  const b = board({ running: true });
  const cfg = path.join(b.dir, 'speck', 'config.yml');
  fs.writeFileSync(cfg, `${fs.readFileSync(cfg, 'utf8').replace(/^speck_name:.*\n/m, '')}\nspeck_name: Rex\n`);
  assert.match(b.run('status').stdout, /↳ Rex is handling it\. /);
});

const YOURS = {
  'speck run off': { on: false, other: 'ready' },
  'speck run off, its build still running': { on: false, running: true },
  'nothing else on its way': {},
  'only a draft beside it': { other: 'draft' },
  'handed back before that ship, not since': { handed: at(-600), other: 'ready' },
  'never handed back': { handed: null, other: 'ready' },
};
for (const [name, o] of Object.entries(YOURS)) {
  test(`0781 AC3: its auto-ship failed and nothing carries it on (${name}): still waiting for you`, () => {
    const b = board(o);
    assert.equal(b.head, 'APPROVED (1): waiting for you. Read `speck pack <id>`, then run /speck-ship <id>');
    assert.doesNotMatch(b.block('0001'), /is handling it/);
    assert.equal(page(b).carried_by, null);
    assert.equal(needsYou(b), true);
  });
}

test('0781 AC3: one built on a ticket since cancelled can\'t ship as it is, so it\'s still yours, whatever its build is doing', () => {
  const b = board({ running: true, other: 'cancelled' });
  const file = path.join(b.dir, 'speck', 'tickets', '0001-export-bookings.md');
  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(/^status: approved/m, 'built_on: "0002"\nstatus: approved'));
  b.g('add', 'speck/tickets'); b.g('commit', '-qm', 'cancelled'); b.g('branch', 'speck/0002-another'); // a cancelled ticket counts once committed on its branch
  const out = b.run('status').stdout;
  assert.match(out, /^APPROVED \(1\): waiting for you\./m);
  assert.match(out, /! .*0002, which was cancelled/);
  assert.doesNotMatch(out, /is handling it/);
});
