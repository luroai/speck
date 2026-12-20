// 0797: an initiative's view on the full-screen board (templates/initiative-view.js): what `speck status --json` adds
// to each initiative for it, its last ten rounds, how much of its standing approval is used and the agents its owner can
// be, and the panel's two writes from it, a setting changed with `speck initiative set` and a round started now.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SpeckError, loadConfig, padId } from './core.mjs';
import { FOLDER, baseCheckout, readInitiatives, ticketInitiative } from './initiatives.mjs';
import { ownersDir, readRounds, runningRound } from './owner.mjs';
import { ownerReadies } from './owner-ready.mjs';
import { FOREMAN_AGENTS, foremanCantStart } from './foreman-agent.mjs';
import { ownerArgv } from './owner-round.mjs';
import { onPath } from './install.mjs';
import { knownProviders } from './custom-providers.mjs';

const CLI = fileURLToPath(new URL('./speck.mjs', import.meta.url));
export const ROUNDS_SHOWN = 10;
const WEEK_MS = 7 * 864e5;
const OPEN = ['ready', 'building', 'reviewing', 'blocked']; // as owner.max_open counts them (owner-ready.mjs)
const text = v => (typeof v === 'string' ? v.trim() : '');
const utcMinute = ms => `${new Date(ms).toISOString().slice(0, 16).replace('T', ' ')} UTC`;

// What each round in initiative file `raw`'s ## Rounds section decided, by the minute its heading gives.
export function decidedByHeading(raw) {
  const out = new Map();
  let at = null, inRounds = false;
  for (const line of String(raw ?? '').split('\n')) {
    if (/^## /.test(line)) { inRounds = /^## Rounds\s*$/.test(line); at = null; continue; }
    if (!inRounds) continue;
    const head = line.match(/^### (\d{4}-\d\d-\d\d \d\d:\d\d UTC)\b/);
    if (head) { at = head[1]; continue; }
    const d = at && line.match(/^- Decided: (.*)$/);
    if (d && !out.has(at)) out.set(at, d[1].trim());
  }
  return out;
}

// Initiative `id`'s last ten rounds, newest first: { started, finished, result, why, decided, tickets }. What a round
// decided is in its record from 0797 on, and read from its entry in the initiative's file in `at` for one before.
export function lastRounds(at, id) {
  const rounds = readRounds(at, id).slice(0, ROUNDS_SHOWN);
  let byHeading = null;
  const fromFile = started => {
    if (!byHeading) { try { byHeading = decidedByHeading(fs.readFileSync(path.join(at, FOLDER, `${id}.md`), 'utf8')); } catch { byHeading = new Map(); } }
    return byHeading.get(utcMinute(Date.parse(started))) ?? null;
  };
  return rounds.map(r => ({ started: r.started, finished: typeof r.finished === 'string' ? r.finished : null, result: text(r.result) || null, why: text(r.why) || null,
    decided: text(r.decided) || fromFile(r.started), tickets: Array.isArray(r.tickets) ? r.tickets.map(t => padId(String(t))) : [] }));
}

// How much of initiative `id`'s standing approval is used, from `tickets` (parsed) at `now`: how many of its tickets are
// ready or being built (owner.max_open) and how many its owner set ready in the last seven days (owner.max_per_week).
export function approvalUse(id, tickets, now = Date.now()) {
  return { open: tickets.filter(t => ticketInitiative(t.fm) === id && OPEN.includes(t.fm.status)).length,
    set_ready_this_week: ownerReadies(tickets).filter(r => r.initiative === id && now - Date.parse(r.at) <= WEEK_MS).length };
}

// The agents an owner can be (owner.agent): speck's own and every model provider, as `speck initiative set` allows them.
export function ownerAgents(repo) {
  let providers = [];
  try { providers = knownProviders(repo).map(p => p.name).filter(n => typeof n === 'string' && n); } catch { /* speck's own only */ }
  return [...new Set([...FOREMAN_AGENTS, ...providers])];
}

// `view`, the initiatives as initiativesView gives them, each with what its view adds: `rounds`, `approval` and
// `agents`, from `at`, the checkout with their records, and `tickets`, every ticket (parsed).
export function withViewExtras(view, at, tickets, now = Date.now()) {
  const agents = ownerAgents(at);
  return view.map(i => ({ ...i, rounds: lastRounds(at, i.id), approval: approvalUse(i.id, tickets, now), agents }));
}

// ---------- the panel's writes ----------

// Runs speck with `args` in `repo`: { status, out, err }.
function runSpeck(repo, args) {
  return new Promise(resolve => {
    let out = '', err = '';
    let child;
    try { child = spawn(process.execPath, [CLI, ...args], { cwd: repo, stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { return resolve({ status: null, out, err: e.message }); }
    child.stdout.on('data', c => { out += c; });
    child.stderr.on('data', c => { err += c; });
    child.on('error', e => resolve({ status: null, out, err: e.message }));
    child.on('close', status => resolve({ status, out, err }));
  });
}

// POST /api/initiatives/<id>/settings/<key>, with the value as its body: `speck initiative set <id> <key> <value>`.
// Resolves with { status, body }: 200 and what it said, or 400 and its refusal, when nothing changed.
export async function panelInitiativeSet(repo, id, key, value, run = runSpeck) {
  if (typeof value !== 'string') return { status: 400, body: { error: 'Give the setting\'s value, so nothing changed.' } };
  if (/[\r\n]/.test(value)) return { status: 400, body: { error: `${key} must be on one line, so nothing changed.` } };
  const r = await run(repo, ['initiative', 'set', id, key, value]);
  const said = s => String(s ?? '').trim();
  if (r.status === 0) return { status: 200, body: { ok: true, message: said(r.out) } };
  return { status: 400, body: { error: said(r.err) || said(r.out) || `speck initiative set couldn't run${r.status === null ? '' : ` (exit code ${r.status})`}, so nothing changed.` } };
}

// Starts `speck initiative round <id>` on its own, in its own process group, so the round carries on if the panel
// stops. Its output goes where speck run's rounds' does. Throws when it can't start.
function launchRound(repo, at, id) {
  const log = path.join(ownersDir(at), `${id}.run.log`), fd = fs.openSync(log, 'w');
  try {
    const child = spawn(process.execPath, [CLI, 'initiative', 'round', id], { cwd: repo, detached: true, stdio: ['ignore', fd, fd] });
    child.on('error', () => {});
    child.unref();
  } finally { fs.closeSync(fd); }
}

// POST /api/initiatives/<id>/round: starts a round of its owner now, as `speck initiative round <id>` does. Refuses,
// starting nothing, what that would refuse at once, and an owner whose program isn't installed, which would fail at
// once with only its log saying so. `launch` and `installed` are for tests.
export function panelInitiativeRound(repo, id, { launch = launchRound, installed = onPath } = {}) {
  const refuse = (status, error) => ({ status, body: { error } });
  try {
    const cfg = loadConfig(repo), at = baseCheckout(repo, cfg);
    if (!at) return refuse(409, `${cfg.base_branch} isn't checked out in any folder, and a round runs there, so none was started. Check ${cfg.base_branch} out, then try again.`);
    const it = readInitiatives(at).find(i => i.id === id);
    if (!it) return refuse(404, `No initiative "${id}" in ${FOLDER}/, so no round was started.`);
    if (it.status !== 'active') return refuse(409, `initiative "${id}" is ${it.status || 'without a status'}, and only an active one has rounds, so none was started.`);
    if (!it.owner.agent) return refuse(409, `initiative "${id}" has no owner, so there's no one to run a round. Give it one with owner.agent first.`);
    const running = runningRound(at);
    if (running && running.initiative === id) return refuse(409, `A round of initiative "${id}" is already running, so another wasn't started.`);
    const known = knownProviders(repo), cant = foremanCantStart(repo, { ...cfg, watch_agent: it.owner.agent, watch_model: it.owner.model, watch_effort: it.owner.effort }, { providers: known, installed });
    if (cant) return refuse(409, `The owner can't start, so no round was started: ${cant}`);
    const program = ownerArgv(cfg, it.owner, '', known)[0];
    if (typeof program === 'string' && program && !installed(program)) return refuse(409, `The owner can't start, so no round was started: ${program} isn't installed here (it isn't on the PATH). Install it, or choose another agent in owner.agent.`);
    launch(repo, at, id);
    return { status: 200, body: { ok: true, message: running ? `Round started. It begins once the round of initiative "${running.initiative}" finishes, as one runs at a time.` : 'Round started.' } };
  } catch (e) {
    return refuse(500, `Couldn't start the round: ${e instanceof SpeckError ? e.message : e?.message || e}`);
  }
}
