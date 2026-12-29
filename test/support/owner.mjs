// 0793: shared by an initiative owner's tests: an initiative with an owner, a stand-in for the owner's agent and a
// round of it.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { env } from './panel.mjs';
import { speckProcess } from './cli.mjs';
import { initiative } from './initiatives.mjs';
import { ownersDir, releaseRound } from '../../scripts/owner.mjs';

const CLI = path.resolve(import.meta.dirname, '..', '..', 'scripts', 'speck.mjs');

// Initiative alpha's file, with `body` when given, with an owner on Claude, on the model opus, and `o`'s other owner settings.
export const owned = (o = {}, body = undefined) => initiative({ owner: `\n${Object.entries({ agent: 'claude', model: 'opus', ...o }).map(([k, v]) => `  ${k}: ${v}`).join('\n')}` }, body);

// A folder with a stand-in `claude` that does what OWNER_MODE says: ok (makes a ticket and an idea note, leaves its
// note and reports a cost), triage (drops the note OWNER_DROP and tickets OWNER_SOURCE, 0796), fail (exits 3), sleep (runs past any time limit), limit (refused for the usage limit) or does (the speck commands in OWNER_DOES, one that starts with user as you would run it, 0810).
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
else if (mode === 'cancel') { speck('cancel', process.env.OWNER_CANCEL, 'no longer needed'); speck('initiative', 'note', 'alpha', '--read=its tickets', '--decided=drop one', '--none=it only dropped one'); }
else if (mode === 'triage') { // 0796: drops one inbox note and tickets another, as an owner's triage does
  fs.writeFileSync(process.env.OWNER_DROP, fs.readFileSync(process.env.OWNER_DROP, 'utf8').replace('Status: inbox', 'Status: dropped'));
  speck('new', 'From a note', '--source=' + process.env.OWNER_SOURCE, '--initiative=alpha');
  speck('initiative', 'note', 'alpha', '--read=the inbox', '--decided=dropped one, ticketed one');
}
else if (mode === 'does') { for (const [first, ...rest] of JSON.parse(process.env.OWNER_DOES)) { if (first !== 'user') { speck(first, ...rest); continue; } const token = process.env.SPECK_OWNER_ROUND; delete process.env.SPECK_OWNER_ROUND; speck(...rest); process.env.SPECK_OWNER_ROUND = token; } process.exit(Number(process.env.OWNER_EXIT || 0)); } // 0810: runs these speck commands, then ends with that exit code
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

// Starts `n` processes that each try, at the same moment, to take the round of `repo`, holding it a while once they
// have, and resolves with how many got it.
export async function claimAtOnce(repo, n) {
  const owner = path.resolve(import.meta.dirname, '..', '..', 'scripts', 'owner.mjs'), at = Date.now() + 1500;
  const code = `const { claimRound } = await import(${JSON.stringify(owner)}); while (Date.now() < ${at}); const got = claimRound(${JSON.stringify(repo)}, { initiative: 'alpha', token: crypto.randomUUID(), pid: process.pid, started: new Date().toISOString(), tickets: [] }); console.log(got ? 'got' : 'busy'); await new Promise(r => setTimeout(r, 1500));`;
  const outs = await Promise.all(Array.from({ length: n }, () => new Promise(resolve => {
    const child = spawn(process.execPath, ['--input-type=module', '-e', code], { env, stdio: ['ignore', 'pipe', 'inherit'] });
    let out = '';
    child.stdout.on('data', d => { out += d; });
    child.on('exit', () => resolve(out.trim()));
  })));
  return outs.filter(o => o === 'got').length;
}

