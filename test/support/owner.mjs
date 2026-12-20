// 0793: shared by an initiative owner's tests: an initiative with an owner, a stand-in for the owner's agent and a
// round of it.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { env } from './panel.mjs';
import { speckProcess } from './cli.mjs';
import { initiative } from './initiatives.mjs';
import { ownersDir, releaseRound } from '../../scripts/owner.mjs';

const CLI = path.resolve(import.meta.dirname, '..', '..', 'scripts', 'speck.mjs');

// Initiative alpha's file, with `body` when given, with an owner on Claude, on the model opus, and `o`'s other owner settings.
export const owned = (o = {}, body = undefined) => initiative({ owner: `\n${Object.entries({ agent: 'claude', model: 'opus', ...o }).map(([k, v]) => `  ${k}: ${v}`).join('\n')}` }, body);

// A folder with a stand-in `claude` that does what OWNER_MODE says: ok (makes a ticket and an idea note, leaves its
// note and reports a cost), fail (exits 3), sleep (runs past any time limit) or limit (refused for the usage limit).
// Made afresh for each round, as a test's temporary folders are removed once it ends, and a round must never find the
// real claude instead.
export function fakeOwner() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'speck-owner-bin-')), bin = path.join(dir, 'claude');
  fs.writeFileSync(bin, `#!${process.execPath}
const { spawnSync } = require('node:child_process'), fs = require('node:fs');
const speck = (...a) => { const r = spawnSync(process.execPath, [process.env.OWNER_CLI, ...a], { encoding: 'utf8' }); if (r.status !== 0) { console.error(r.stderr); process.exit(9); } return r.stdout; };
const mode = process.env.OWNER_MODE;
if (mode === 'fail') process.exit(3);
if (mode === 'sleep') setTimeout(() => {}, 600000);
else if (mode === 'limit') { console.log(JSON.stringify({ type: 'rate_limit_event', rate_limit_info: { status: 'rejected', resetsAt: 4070908800 } })); process.exit(1); }
else {
  speck('new', 'Next step', '--initiative=alpha');
  fs.mkdirSync(require('node:path').dirname(process.env.OWNER_IDEA), { recursive: true });
  fs.writeFileSync(process.env.OWNER_IDEA, '# From the owner\\n\\nCaptured: 2026-12-20 10:00 · Status: inbox\\n');
  speck('initiative', 'note', 'alpha', '--read=the shipped tickets', '--decided=one more ticket');
  console.log(JSON.stringify({ type: 'result', is_error: false, total_cost_usd: 0.25, usage: { input_tokens: 10, output_tokens: 5 } }));
}
`, { mode: 0o755 });
  return dir;
}

// Runs `speck initiative round alpha` in repo `r` with the stand-in in `mode`.
export const round = (r, mode, more = {}) => speckProcess(r.dir, { ...env, PATH: `${fakeOwner()}${path.delimiter}${env.PATH}`, OWNER_CLI: CLI, OWNER_MODE: mode, OWNER_IDEA: path.join(r.dir, 'speck', 'ideas', '2026-12-20-from-the-owner.md'), ...more }, 'initiative', 'round', 'alpha');

// A round of `initiative` held by this process, as speck holds one while it runs: { env } for a command run in it, and
// end() to give it up.
export function roundOf(r, id = 'alpha') {
  const token = crypto.randomUUID();
  fs.writeFileSync(path.join(ownersDir(r.dir), 'running.json'), JSON.stringify({ initiative: id, token, pid: process.pid, started: new Date().toISOString(), tickets: [] }));
  return { env: { SPECK_OWNER_ROUND: token }, end: () => releaseRound(r.dir, token) };
}
