// 0793: an owner's round. `speck initiative round <id>` runs one in the foreground, and `speck run` starts the same
// command in its own process when one is due (ownerQueue). A round takes the project's one round (owner.mjs), starts
// the owner on the speck-owner skill with a brief, and ends it at the time limit. Then it writes the round's entry in
// the initiative's ## Rounds section, commits that and the tickets and idea notes the round made, and records the round.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SpeckError, STATUSES, findRepoRoot, listTickets, loadConfig, padId, sh } from './core.mjs';
import { FOLDER, baseCheckout, readInitiatives, ticketInitiative } from './initiatives.mjs';
import { readReadings } from './measures.mjs';
import { markRun, runProcesses } from './procs.mjs';
import { builderSpend } from './spend.mjs';
import { limitOfLog, keepUsageOfLog, RETRY_MS } from './usage-limit.mjs';
import { FOREMAN_AGENTS, foremanArgv, foremanCantStart, foremanProvider } from './foreman-agent.mjs';
import { providerNamed } from './provider-review.mjs';
import { knownProviders } from './custom-providers.mjs';
import { busyOf, heldBack } from './owner-hours.mjs'; // 0796
import { budgetText, budgetTickets, budgetView } from './budget.mjs'; // 0795
import { projectHold } from './weekly-total.mjs'; // 0809
import { briefQuestions, entryQuestions, forRound, markGiven, newAnswers } from './owner-questions.mjs'; // 0810
import { TOKEN_ENV, addRound, claimRound, inAnyRound, noteRound, ownerDue, ownerTickets, ownersDir, readRounds, refuseInRound, releaseRound, runningRound, shippedOf, thisRound } from './owner.mjs';

const CLI = fileURLToPath(new URL('./speck.mjs', import.meta.url));
// A round's time limit. SPECK_OWNER_ROUND_MS is for speck's own tests.
const LIMIT_MS = 30 * 60000;
const limitMs = () => (Number(process.env.SPECK_OWNER_ROUND_MS) > 0 ? Number(process.env.SPECK_OWNER_ROUND_MS) : LIMIT_MS);
export const SKILL = agent => `${agent === 'codex' ? '.agents' : '.claude'}/skills/speck-owner/SKILL.md`;
const oneLine = v => String(v ?? '').replace(/\s+/g, ' ').trim();
const utc = ms => `${new Date(ms).toISOString().slice(0, 16).replace('T', ' ')} UTC`;
const sleep = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

// ---------- the brief ----------

// What the owner of initiative `it` starts with, from the checkout `at`: its file, its measure's readings, its tickets
// by status and what shipped since its last round started (`since`, ms, or null before its first). 0810: and `questions`,
// its own that wait for an answer and the answers it hasn't been given (forRound).
export function ownerBrief(at, it, since, agent = 'claude', questions = forRound(at, it.id)) {
  const cli = 'node .speck/scripts/speck.mjs', file = `${FOLDER}/${it.id}.md`;
  let text = '';
  try { text = fs.readFileSync(path.join(at, file), 'utf8').trim(); } catch { /* said below */ }
  const own = listTickets(at).filter(t => ticketInitiative(t.fm) === it.id), mine = ownerTickets(at, it.id);
  const byStatus = STATUSES.map(s => [s, own.filter(t => t.fm.status === s)]).filter(([, l]) => l.length)
    .map(([s, l]) => `${s.toUpperCase()} (${l.length})\n${l.map(t => `  ${padId(t.fm.id)}  ${t.fm.title}${mine.includes(padId(t.fm.id)) ? '  (yours)' : ''}`).join('\n')}`);
  const shipped = own.filter(t => t.fm.status === 'done' && Number.isFinite(Date.parse(t.fm.finished)) && (since === null || Date.parse(t.fm.finished) > since));
  const readings = readReadings(at, it.id).slice(-10);
  return [
    `You are the owner of initiative "${it.id}" (${it.title}). speck started this round for you to read what has shipped and write the next tickets towards it, as drafts${it.owner?.ready ? ' you may set ready under its standing approval' : ' the user reads before anything is built'}.`,
    `Follow the speck-owner skill (${SKILL(agent)}). Its "## How to work towards it" section, in the file below, is your own instructions, when it has one.`,
    '',
    `The initiative's file, ${file}:`, text || '(it can\'t be read)', '',
    `Its measure's latest readings: ${readings.length ? readings.map(r => `${r.value} (${r.at.slice(0, 10)}${r.after ? `, after ${r.after}` : ''})`).join('; ') : 'none'}`, '',
    `Its tickets by status:\n${byStatus.join('\n') || 'none yet'}`, '',
    `Shipped since ${since === null ? 'it began (this is its first round)' : `your last round started (${utc(since)})`}: ${shipped.length ? shipped.map(t => `${padId(t.fm.id)} ${t.fm.title}`).join('; ') : 'nothing'}`, '',
    budgetOfBrief(at, it), '', // 0795
    ...(asked => (asked ? [asked, ''] : []))(briefQuestions(questions)), // 0810
    'In this round you may:',
    `- ${cli} new "<title>" --initiative=${it.id}   make a draft ticket towards it, of any kind and risk, then fill it in`,
    '- edit the draft tickets marked (yours) above, and write idea notes in speck/ideas/',
    // 0794: its standing approval, when the user has turned it on
    ...(it.owner?.ready ? [`- ${cli} owner ready <ticket>   set a draft you wrote ready: the user has given this initiative a standing approval (owner.ready on)${[it.owner.max_open !== null ? `, with at most ${it.owner.max_open} of its tickets ready or being built at once` : '', it.owner.max_per_week !== null ? `, at most ${it.owner.max_per_week} set ready in seven days` : ''].join('')}`] : []),
    `- ${cli} owner budget   see what's left of its budget again`,
    // 0810
    `- ${cli} owner ask "<question>" --recommended="<option>" --options="<another>; <another>" --why="<why>" [--sets="<setting>=<value>"] [--needs-person]   ask the user for a decision that's outside what you may do and that your work waits on. They answer it with speck owner answer, and your next round starts with the answer. --sets names a limit of this initiative the recommended option raises (budget.weekly_cost, owner.max_open or owner.max_per_week), which speck raises if the project's director chooses it. --sets="status=done" says it marks this initiative done instead, once its goal is met. --sets="ready=<ticket>" names a draft you wrote that it sets ready instead: ask that last, as changing the draft afterwards makes speck refuse it`,
    `- ${cli} owner withdraw <number>   take back a question of yours that's still waiting`,
    `- end with ${cli} initiative note ${it.id} --read="<what you read>" --decided="<what you decided>" [--none="<why you made no tickets>"]`,
    `speck commits your tickets, notes and the round's entry once you end. Never set a ticket ready${it.owner?.ready ? ' any other way' : ' (its standing approval, owner.ready, is off; you may ask for one with owner ask --sets)'}, ship, cancel a ticket you didn't create, answer a blocked question, change the initiative's settings, merge, push or change any code. An answer changes none of that.`,
  ].join('\n');
}

// 0795: its budget, as `speck owner budget` prints it. 0809: with what the project's weekly total holds.
function budgetOfBrief(at, it) {
  let cfg = {};
  try { cfg = loadConfig(at); } catch { /* the builder's default */ }
  const total = projectHold(at, cfg);
  return `${budgetText(it.id, budgetView(at, cfg, it, budgetTickets(at, cfg)))}${total ? `\n${total.text}.` : ''}`;
}

// The command that starts initiative `it`'s owner with `brief`: as speck starts the watch agent (foremanArgv), on the
// owner's agent, model and effort, with Claude Code also allowed to write tickets and idea notes.
export function ownerArgv(cfg, owner, brief, providers) {
  const argv = foremanArgv({ ...cfg, watch_agent: owner.agent, watch_model: owner.model, watch_effort: owner.effort }, brief, undefined, providers);
  const at = argv.indexOf('--allowedTools');
  if (at >= 0) argv.push('Edit(speck/tickets/**)', 'Write(speck/tickets/**)', 'Edit(speck/ideas/**)', 'Write(speck/ideas/**)');
  return argv;
}

// owner.agent's value checked: one of the agents speck can run, or a model provider of yours.
export function agentRefusal(repo, value, providers = null) {
  if (FOREMAN_AGENTS.includes(value)) return null;
  try { if (providerNamed(value, providers ?? knownProviders(repo))) return null; } catch { /* none can be read */ }
  return `owner.agent must be one of your agents: ${FOREMAN_AGENTS.join(', ')}, or a model provider you've added (got "${value}"). Nothing changed.`;
}

// ---------- the round's entry ----------

// Initiative file `raw` with `entry` first in its ## Rounds section, which is added at its end when it has none.
export function withRound(raw, entry) {
  const lines = raw.split('\n'), at = lines.findIndex(l => /^## Rounds\s*$/.test(l));
  if (at < 0) return `${raw.replace(/\s*$/, '')}\n\n## Rounds\n\n${entry}\n`;
  let end = at + 1;
  while (end < lines.length && !/^## /.test(lines[end])) end++;
  const first = lines.findIndex((l, i) => i > at && i < end && /^### /.test(l));
  if (first >= 0) lines.splice(first, 0, ...entry.split('\n'), '');
  else {
    let k = end;
    while (k > at + 1 && !lines[k - 1].trim()) k--;
    lines.splice(k, 0, ...(k === at + 1 ? [''] : []), ...entry.split('\n'), ...(k < lines.length && lines[k].trim() ? [''] : []));
  }
  return lines.join('\n');
}

const RESULT_SAYS = { ok: 'done', failed: 'failed', timeout: 'timed out', limit: 'stopped by the usage limit' };
// 0810: `questions` are its lines on what it asked, withdrew and was given (entryQuestions).
export function roundEntry({ started, result, why, note, tickets, questions = [] }) {
  const n = note && typeof note === 'object' ? note : {};
  return [
    `### ${utc(Date.parse(started))} · ${RESULT_SAYS[result] ?? result}`,
    ...(why ? [`- Why: ${why}`] : []),
    `- Read: ${oneLine(n.read) || 'it left no note of what it read'}`,
    `- Decided: ${oneLine(n.decided) || 'it left no note of what it decided'}`,
    `- Tickets: ${tickets.length ? tickets.join(', ') : `none${oneLine(n.none) ? `, because ${oneLine(n.none)}` : ''}`}`,
    ...questions,
  ].join('\n');
}

// ---------- the round ----------

// The idea notes with changes git hasn't got: new, changed, moved or removed. 0796: a round that triages the inbox
// changes and files notes as well as writing new ones, and commits those it changed, not ones changed before it began.
function changedIdeas(at) {
  const out = (sh('git', ['status', '--porcelain', '-z', '--untracked-files=all', '--', 'speck/ideas'], { cwd: at }).stdout || '').split('\0'), paths = [];
  for (let i = 0; i < out.length; i++) {
    if (out[i].length < 4) continue;
    paths.push(out[i].slice(3));
    if (/^[RC]/.test(out[i])) paths.push(out[++i]); // where it was renamed or copied from
  }
  return paths.filter(Boolean);
}
const changed = (at, rel) => !!(sh('git', ['status', '--porcelain', '--', rel], { cwd: at }).stdout || '').trim();

// Commits the round's entry, the tickets its owner made or changed and the idea notes it wrote, changed or filed: ''
// or why it couldn't.
function commitRound(at, cfg, id, ideasBefore) {
  const branch = (sh('git', ['symbolic-ref', '--short', '-q', 'HEAD'], { cwd: at }).stdout || '').trim();
  if (branch !== cfg.base_branch) return `the folder is on ${branch || 'no branch'}, not ${cfg.base_branch}`;
  // The owner's own tickets: each it made or changed while a draft, or cancelled, which moves it, so the path it left goes too.
  const mine = ownerTickets(at, id), live = new Map(listTickets(at).map(t => [path.relative(at, t.file), t.fm.status]));
  const tickets = (sh('git', ['status', '--porcelain', '--untracked-files=all', '--', 'speck/tickets'], { cwd: at }).stdout || '').split('\n').filter(Boolean).map(l => l.slice(3))
    .filter(p => mine.includes(path.basename(p).slice(0, 4)) && (live.has(p) ? ['draft', 'cancelled'].includes(live.get(p)) : !fs.existsSync(path.join(at, p))));
  const paths = [...new Set([`${FOLDER}/${id}.md`, ...tickets, ...changedIdeas(at).filter(f => !ideasBefore.includes(f))])].filter(p => changed(at, p) || tickets.includes(p));
  if (!paths.length) return '';
  const add = sh('git', ['add', '-A', '--', ...paths], { cwd: at });
  const commit = add.status === 0 ? sh('git', ['commit', '-q', '-m', `speck: initiative ${id}: round`, '--', ...paths], { cwd: at }) : add;
  return commit.status === 0 ? '' : oneLine(commit.stderr || commit.stdout).slice(0, 300) || 'git refused';
}

// Runs one round of initiative `id`'s owner, from `repo`, and returns its record. `say` prints its progress. 0796:
// `byYou` when the user started it, which it does whatever its hours, saying so, with `busy` the ids of the tickets
// being built or reviewed.
export function runRound(repo, id, { say = console.log, providers = null, byYou = false, busy = [] } = {}) {
  refuseInRound('start a round');
  const cfg = loadConfig(repo), at = baseCheckout(repo, cfg);
  if (!at) throw new SpeckError(`${cfg.base_branch} isn't checked out in any folder, and a round runs there, so none was started. Check ${cfg.base_branch} out, then run this again.`);
  const it = readInitiatives(at).find(i => i.id === id);
  if (!it) throw new SpeckError(`No initiative "${id}" in ${FOLDER}/. \`speck initiative list\` lists them.`);
  if (it.status !== 'active') throw new SpeckError(`initiative "${id}" is ${it.status || 'without a status'}, and only an active one has rounds, so none was started.`);
  if (!it.owner.agent) throw new SpeckError(`initiative "${id}" has no owner, so there's no one to run a round. Give it one with \`speck initiative set ${id} owner.agent claude\`.`);
  const known = providers ?? knownProviders(repo), ocfg = { ...cfg, watch_agent: it.owner.agent, watch_model: it.owner.model, watch_effort: it.owner.effort };
  const cant = foremanCantStart(repo, ocfg, { providers: known });
  if (cant) throw new SpeckError(`The owner can't start: ${cant}`);
  const held = byYou ? heldBack(it.owner, Date.now(), busy) : null; // 0796
  if (held) say(`Starting it now, as you started it yourself, though ${held.waiting.replace(/, so it starts .*$/, '')}.`);
  const token = crypto.randomUUID();
  let round = null, told = false;
  while (!(round = claimRound(at, { initiative: id, token, pid: process.pid, started: new Date().toISOString(), tickets: [], note: null }))) {
    if (!told) say(`Waiting for the round of initiative "${runningRound(at)?.initiative ?? '?'}" to finish, as one runs at a time.`);
    told = true;
    sleep(2000);
  }
  try {
    // 0820: it may have been closed while this waited for another round to finish.
    const status = readInitiatives(at).find(i => i.id === id)?.status;
    if (status !== 'active') throw new SpeckError(`initiative "${id}" is ${status || 'without a status'} now, and only an active one has rounds, so none was started.`);
  } catch (e) { releaseRound(at, token); throw e; }
  try {
    const since = readRounds(at, id)[0]?.started, ideasBefore = changedIdeas(at);
    const questions = forRound(at, id), brief = ownerBrief(at, it, since ? Date.parse(since) : null, it.owner.agent, questions), argv = ownerArgv(cfg, it.owner, brief, known);
    const log = path.join(ownersDir(at), `${id}.log`), fd = fs.openSync(log, 'w'), { run, env } = markRun('SPECK_OWNER_RUN', { ...process.env, [TOKEN_ENV]: token }), ms = limitMs();
    say(`Round of initiative "${id}" started on ${it.owner.agent}. Log: ${path.relative(at, log)}`);
    let r;
    try { r = spawnSync(argv[0], argv.slice(1), { cwd: at, env, stdio: ['ignore', fd, fd], timeout: ms, killSignal: 'SIGKILL' }); } finally { fs.closeSync(fd); }
    if (r.error?.code === 'ETIMEDOUT') for (const pid of runProcesses(r.pid, 'SPECK_OWNER_RUN', run)) try { process.kill(pid, 'SIGKILL'); } catch { /* gone */ }
    let text = '';
    try { text = fs.readFileSync(log, 'utf8'); } catch { /* none */ }
    const agent = foremanProvider(ocfg, known) ? 'claude' : it.owner.agent, hit = limitOfLog(agent, text);
    let result = 'ok', why = '', retry = null;
    if (r.error?.code === 'ETIMEDOUT') { result = 'timeout'; why = `it was still running at the time limit of ${ms >= 60000 ? `${ms / 60000} minutes` : `${ms / 1000} seconds`}, so it was stopped`; }
    else if (hit) { result = 'limit'; retry = hit.resets && hit.resets > Date.now() ? hit.resets : Date.now() + RETRY_MS; why = `the usage limit stopped it, so the next round waits until ${utc(retry)}`; }
    else if (r.error) { result = 'failed'; why = `the owner couldn't start (${r.error.message})`; }
    else if (r.status !== 0) { result = 'failed'; why = `the owner ended with ${r.signal ? `signal ${r.signal}` : `exit code ${r.status}`}`; }
    try { keepUsageOfLog(at, agent, log); } catch { /* counted on the next one */ }
    const spent = builderSpend(text, { command: argv.filter(w => w !== brief) }), now = runningRound(at) ?? round;
    const mine = (now.token === token ? now.tickets : []).filter(t => listTickets(at).some(x => padId(x.fm.id) === t));
    const record = { started: round.started, finished: new Date().toISOString(), agent: it.owner.agent, model: it.owner.model || null, cost_usd: spent?.cost_usd ?? null, tokens: spent?.tokens ?? null, tickets: mine, result, why: why || null, decided: oneLine(now.note?.decided) || null, ...(retry ? { retry_at: new Date(retry).toISOString() } : {}) }; // 0797: and what it decided, for its view
    const file = path.join(at, FOLDER, `${id}.md`);
    try { fs.writeFileSync(file, withRound(fs.readFileSync(file, 'utf8'), roundEntry({ ...record, note: now.note, questions: entryQuestions(at, id, token, questions.answers) }))); } catch (e) { record.why = `${record.why ? `${record.why}; ` : ''}its entry couldn't be written (${e.code || e.message})`; }
    const unsaved = commitRound(at, cfg, id, ideasBefore);
    if (unsaved) record.commit = `not committed: ${unsaved}`;
    addRound(at, id, record);
    if (result === 'ok') try { markGiven(at, id, questions.answers); } catch (e) { say(`Its answers couldn't be marked as given, so its next round is given them again (${e.message})`); } // 0810
    say(`Round of initiative "${id}" ${RESULT_SAYS[result]}${why ? `: ${why}` : ''}. Tickets: ${mine.join(', ') || 'none'}.${unsaved ? ` Its changes weren't committed: ${unsaved}.` : ''}`);
    return record;
  } catch (e) { // anything unforeseen fails the round, recorded, rather than ending in a stack trace
    const record = { started: round.started, finished: new Date().toISOString(), agent: it.owner.agent, model: it.owner.model || null, cost_usd: null, tokens: null, tickets: [], result: 'failed', why: `speck couldn't run it (${e.code || e.message})` };
    try { addRound(at, id, record); } catch { /* said below */ }
    say(`Round of initiative "${id}" failed: ${record.why}. It's tried again when next due.`);
    return record;
  } finally { releaseRound(at, token); }
}

// speck initiative round <id>. speck run adds --queued, as its rounds keep to their hours before they start (0796);
// one you start runs whatever they are, and `busyOf(repo)` gives the tickets being built or reviewed, to say so.
export function cmdRound(args, busyOf = () => []) {
  const queued = args.includes('--queued'), [id, ...rest] = args.filter(a => a !== '--queued');
  if (!id || rest.length) throw new SpeckError('Usage: speck initiative round <id>');
  const repo = findRepoRoot(), rec = runRound(repo, id, { byYou: !queued, busy: queued ? [] : busyOf(repo) });
  if (rec.result !== 'ok') throw new SpeckError('', 1);
}

// speck initiative note <id> --read="…" --decided="…" [--none="…"]: the round's own account of itself, only from it.
export function cmdNote(repo, [id, ...rest], env = process.env) {
  const flag = name => oneLine((rest.find(a => a.startsWith(`--${name}=`)) || '').slice(name.length + 3));
  const r = inAnyRound(env) ? thisRound(repo, { env }) : null;
  if (!r) throw new SpeckError('Only an initiative\'s owner, in a round speck started, may leave a round\'s note, and none is running as this one.');
  if (!id || r.initiative !== id) throw new SpeckError(`This round is initiative "${r.initiative}"'s: speck initiative note ${r.initiative} --read="…" --decided="…".`);
  const note = { read: flag('read'), decided: flag('decided'), none: flag('none') };
  if (!note.read || !note.decided) throw new SpeckError(`Say what you read and what you decided: speck initiative note ${id} --read="…" --decided="…" [--none="<why you made no tickets>"].`);
  noteRound(repo, r.token, note);
  console.log('Noted. speck writes the round\'s entry and commits your tickets once you end. Stop here.');
}

// ---------- speck run ----------

// Starts `speck initiative round <id>` in its own process group, so stopping speck run leaves it running. done(code)
// is called once as it ends.
export function launchRound(repo, id, log, done) {
  let over = false;
  const end = code => { if (!over) { over = true; done(code); } }, fd = fs.openSync(log, 'w');
  try {
    const child = spawn(process.execPath, [CLI, 'initiative', 'round', id, '--queued'], { cwd: repo, detached: true, stdio: ['ignore', fd, fd] });
    child.on('error', () => end(null));
    child.on('exit', code => end(code));
    child.unref();
  } finally { fs.closeSync(fd); }
}

// speck run's owners. check(tickets), on each of its checks, starts the round of the first active initiative whose
// round is due, while no round runs and its agent isn't held by a usage limit. 0796: due takes its hours, days and
// owner.when_idle in, with `tickets` (`speck status --json`'s) saying which are being built or reviewed. Nothing here throws, so a round never
// stops speck run or a ship.
export function ownerQueue({ repo, readConfig, say = console.log, launch = launchRound, now = Date.now, heldAgent = () => false }) {
  let going = null, told = '';
  const check = tickets => {
    if (going) return;
    try {
      const at = baseCheckout(repo, readConfig());
      if (!at || runningRound(at)) return;
      for (const i of readInitiatives(at)) {
        if (!i.owner?.agent || !ownerDue(i, readRounds(at, i.id), shippedOf(tickets, i.id), now(), busyOf(tickets), newAnswers(at, i.id)).due || heldAgent(i.owner.agent)) continue; // 0796: and its hours
        if ((cfg => budgetView(at, cfg, i, budgetTickets(at, cfg), now()).held)(readConfig())) continue; // 0795: nor while its budget holds it
        if (projectHold(at, readConfig(), now())) return; // 0809: nor any while the project's weekly total holds new work
        going = i.id;
        say(`Starting the round of initiative "${i.id}", whose owner is ${i.owner.agent}.`);
        try {
          launch(repo, i.id, path.join(ownersDir(at), `${i.id}.run.log`), code => {
            going = null;
            const last = readRounds(at, i.id)[0];
            say(code === 0 ? `The round of initiative "${i.id}" is done. Tickets: ${last?.tickets?.join(', ') || 'none'}.` : `The round of initiative "${i.id}" didn't finish (${last?.why || 'see its log'}), which holds nothing up: it's tried again when next due.`);
          });
        } catch (e) { going = null; throw e; }
        return;
      }
      told = '';
    } catch (e) {
      if (told !== e.message) say(`speck run couldn't start an initiative's round (${e.message}).`);
      told = e.message;
    }
  };
  return { check };
}
