#!/usr/bin/env node
// speck: Plan in ten minutes. Come back to it shipped.
// Deterministic helpers used by the speck skills. No dependencies.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ideaCounts } from './idea-counts.mjs';
import { criteriaPassed, speckNameOf, newTicketText, TEMPLATES, STATUSES, TYPES, SpeckError, sh, git, findRepoRoot, loadConfig, contentLines, sectionText, setField, blank, ticketType, ticketKind, ticketPriority, byPriority, reviewerSettings, ticketAgents, syncHeader, ticketsDir, ideasDir, doneIdeasDir, repoPath, listTickets, findTicket, placeTicket, nextId, slugify, lintTicket, ticketRounds, posix, STATUS_LINE, ideaStatus, writeField, worktreeList, worktreePath, padId, ticketsElsewhere, checkNotBeingBuilt, builderSpent, reviewerCost, watchSpent, delegatedSpent, totalSpent, roundTokenCount, cmdSpend, cmdPrices, pausedSince, waitFields } from './core.mjs';
import { cmdReview, cmdRecord, cmdNext, cmdReviewerSettings, cmdReviewRunning, cmdPrompt, cmdDiff } from './review.mjs';
import { cmdPack } from './pack.mjs';
import { cmdPr, prShown } from './pull-request.mjs';
import { cmdPicture } from './pictures.mjs';
import { cmdOutput } from './output.mjs';
import { cmdDiffstat } from './diffstat.mjs';
import { cmdClose, commitTicketOnly } from './close.mjs';
import { SKILL_DIRS, cmdDoctor, cmdInit } from './install.mjs';
import { cmdShip, shipState, autoShipWhyNot, receiptWhyNot } from './ship.mjs'; import { directorHold } from './director-hold.mjs'; // 0808
import { criteriaText, criteriaChange, criteriaChanges, criteriaDecided, criteriaNow, shippedCriteriaChanged } from './criteria-changed.mjs'; import { shipBoard, shipLines, shipsDecided } from './director-ship.mjs'; // 0830
import { cmdMergeCheck } from './merge-check.mjs';
import { cmdDetect } from './detect.mjs'; import { dropsDecided } from './director-inbox.mjs'; import { madeDecided, madeLines } from './director-ticket.mjs'; /* 0833 */ import { cmdRestore } from './restore.mjs'; /* 0832 */ import { cmdKeys } from './keys.mjs'; import { cmdLogins } from './logins.mjs'; // 0635
import { cmdProjects } from './projects.mjs'; import { cmdServe } from './serve.mjs'; // 0755. 0756: speck serve
import { boardBuilders } from './build-model.mjs'; import { levelNames } from './levels.mjs'; import { levelBuilds, ticketBuild } from './level-builds.mjs'; import { knownProviders } from './custom-providers.mjs'; // 0662. 0667: what each level builds with. 0669: and each ticket
import { cmdAgents } from './your-agents.mjs';
import { cmdConfig } from './config.mjs'; import { cmdConfigShow } from './settings.mjs';
import { cmdTest } from './turns.mjs';
import { cmdPanel, panelServer } from './panel.mjs';
import { cmdRun, cmdPause, cmdPlay, cmdStop, resumeCommandOf, processRows, buildKilled, resumeHint, runState } from './run.mjs';
import { foremanView, foremanLines, readForeman, fixingOf } from './foreman.mjs'; import { bareMain } from './bare-main.mjs'; import { questionsNow } from './owner-ask.mjs'; /* 0810 */ import { directorsLines, forUser } from './owner-questions.mjs'; import { directorAsksDecided } from './director-asks.mjs'; /* 0811 */ import { leftChecks, appChecking } from './app-check.mjs'; // 0679. 0713: appChecking
import { withForeman, foremanBoard, foremanTicketLines, decidedFor, withCalls } from './foreman-took.mjs';
import { agentView, readAgentState, cmdForeman, cmdWatch } from './foreman-agent.mjs';
import { buildStop, countStop, wontResume } from './stop-wait.mjs'; import { removeScratch } from './scratch.mjs';
import { roundRunning } from './review-running.mjs';
import { runInProcess } from './in-process.mjs';
import { questionFacts } from './question-facts.mjs'; import { cmdSplitOff } from './split-off.mjs'; // 0563
import { goWithResumable, goWithWaiting, callsOf } from './go-with.mjs';
import { handedBack } from './hand-back.mjs'; import { buildSession, buildExit, buildPaused, buildRunning } from './build-records.mjs'; import { noteThisBuild } from './seen-builds.mjs';
import { changesPending } from './changes-asked.mjs'; import { cmdChanges } from './changes.mjs';
import { cmdApp } from './app.mjs'; import { checkStream, streamArg, streamsOf, ticketStream } from './streams.mjs'; /* 0784 */ import { SET_USAGE, BLANKABLE, setSeveralReady } from './set-ready.mjs'; // 0634, 0681
import { startWaits, startedOn, mergeBuiltOn, markBuiltOn, builtOnWaiting, CancelledWhy } from './built-on.mjs'; // 0674
import { baseCheckout, checkTicketInitiative, cmdLintInitiatives, initiativeArg, initiativesView, printActive, readInitiatives, ticketInitiative } from './initiatives.mjs'; import { cmdInitiative } from './initiative-measure.mjs'; import { checkRoundCancel, checkRoundNew, checkRoundSet, noteRoundTicket, roundTicketText } from './owner.mjs'; /* 0793 */ import { busyOf } from './owner-hours.mjs'; /* 0796 */ import { withBudgetWaits } from './budget.mjs'; /* 0795 */ import { NOT_READINGS } from './measures.mjs'; /* 0788, 0789 */ import { withViewExtras } from './initiative-view.mjs'; // 0797: each initiative's rounds, approval and agents, for its view on the board
import { checkUserReady, cmdOwner, directorMade, ownerDecided } from './owner-ready.mjs'; import { cmdBuiltOn } from './built-on-cancelled.mjs'; import { cmdDirector, directorLines } from './director.mjs'; import { directorBoard, directorDecided } from './director-board.mjs'; /* 0807 */ import { stuckCalls, withDirectorAsks } from './director-stuck.mjs'; import { fixBoard, fixLines, fixesDecided } from './director-fix.mjs'; /* 0829 */ import { isDirectorsAsk } from './watch-ask.mjs'; /* 0828 */ import { projectHold } from './weekly-total.mjs'; // 0794, 0710, 0806, 0809
import { beginBoardCheck } from './closed-board.mjs'; import { carriedTickets } from './carried-status.mjs'; // 0721. 0781

// Every name speck.mjs exported before it was split into modules (0018, 0078) can still be imported from it.
export { panelServer };
export { runWorker } from './run.mjs';
export { serveWorker } from './serve.mjs'; // 0771: speck serve on new code, in a worker the process you started starts
export { TEMPLATES, SpeckError, sh, findRepoRoot, parseYaml, loadConfig, parseTicket, setField, reviewerSettings, ticketHeader, syncHeader, findTicket, nextId, lintTicket, changedLines, ticketRounds, writeField, worktreeList, padId } from './core.mjs';
export { stripRounds, validateVerdict, nextAction } from './review.mjs';
export { splitCommand, commandArgs, verdictFromOutput } from './reviewers.mjs';
export { reviewPack } from './pack.mjs';
export { replaceSection, pathsOutside, commitTicketOnly } from './close.mjs';
export { installTooling, doctorChecks } from './install.mjs';
export { shipTicket } from './ship.mjs';
export { shipQueue } from './ship-queue.mjs';
export { readableLog } from './build-log.mjs';

// `ticketed (<ids>)`, with the new id added unless it's already listed. Any other value is replaced.
export function ticketedStatus(value, id) {
  const m = value.match(/^ticketed\b\s*(?:\(([^)]*)\))?(.*)$/);
  const ids = m ? (m[1] || '').split(',').map(s => s.trim()).filter(Boolean) : [];
  if (!ids.includes(id)) ids.push(id);
  return `ticketed (${ids.join(', ')})${m ? m[2] : ''}`;
}

function cmdNew(args) {
  const repo = findRepoRoot();
  const cfg = loadConfig(repo);
  const title = args.filter(a => !a.startsWith('--')).join(' ').trim();
  if (!title) throw new SpeckError('Usage: speck new <title> [--source=path] [--type=bug|fix] [--stream=<id>] [--initiative=<id>]');
  const source = (args.find(a => a.startsWith('--source=')) || '').slice(9);
  // Every --type must be --type=bug or every one --type=fix, so a mistyped or second, different value creates nothing.
  const types = args.filter(a => a === '--type' || a.startsWith('--type=')).map(a => a.slice(7));
  const badType = types.find(v => !TYPES.includes(v) || v !== types[0]);
  if (badType !== undefined) throw new SpeckError(`--type must be --type=bug or --type=fix, given once (got "${badType}"). Leave it out for any other ticket.`);
  const type = types[0] || '', stream = streamArg(args, cfg), initiative = initiativeArg(args, repo); checkRoundNew(repo, initiative); // 0784, 0788. 0793: a round's tickets serve its initiative
  // The source is checked before anything is written, so a mistyped path creates no ticket.
  // A note in speck/ideas/ that has already been filed in speck/ideas/done/ is found there.
  let sourceFile = source && path.resolve(repo, source);
  const isFile = f => fs.statSync(f, { throwIfNoEntry: false })?.isFile();
  const inInbox = sourceFile && path.dirname(sourceFile) === ideasDir(repo);
  if (inInbox && !isFile(sourceFile) && isFile(path.join(doneIdeasDir(repo), path.basename(sourceFile))))
    sourceFile = path.join(doneIdeasDir(repo), path.basename(sourceFile));
  if (sourceFile && !isFile(sourceFile))
    throw new SpeckError(`No idea note at ${source}. Check the path (relative to the repo root), then run this again.`);
  const filed = inInbox && path.join(doneIdeasDir(repo), path.basename(sourceFile));
  if (filed && filed !== sourceFile && fs.existsSync(filed))
    throw new SpeckError(`${repoPath(repo, filed)} already exists, so ${source} can't be filed there once it's ticketed. Rename one of them, then run this again.`);
  const id = nextId(repo);
  // A note that gets a status is filed in speck/ideas/done/, so the ticket points at it there.
  const note = sourceFile && fs.readFileSync(sourceFile, 'utf8');
  const target = note && STATUS_LINE.test(note) && filed ? filed : sourceFile;
  let text = newTicketText(id, title, target && target !== path.resolve(repo, source) ? repoPath(repo, target) : source);
  if (type) text = setField(text, 'type', type);
  if (stream) text = setField(text, 'stream', stream);
  if (initiative) text = roundTicketText(setField(text, 'initiative', initiative), initiative); // 0793: noted as its owner's in a round
  // A fix ticket mends a broken base branch, which holds up every ship, so it starts at priority 0, ahead of everything.
  if (type === 'fix') text = setField(text, 'priority', 0);
  const file = path.join(ticketsDir(repo), `${id}-${slugify(title)}.md`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text); noteRoundTicket(repo, id); // 0793
  if (sourceFile) {
    if (STATUS_LINE.test(note)) {
      fs.writeFileSync(sourceFile, note.replace(STATUS_LINE, (_, head, value) => head + ticketedStatus(value, id)));
      if (target !== sourceFile) { fs.mkdirSync(doneIdeasDir(repo), { recursive: true }); fs.renameSync(sourceFile, target); }
    } else console.error(`⚠️ ${source} has no \`Status:\` line, so its status couldn't be updated. Add \`Status: ticketed (${id})\` to it by hand.`);
  }
  console.log(path.relative(process.cwd(), file));
}

function cmdCheck(args) {
  if (!/^\d+$/.test(args[0] ?? '')) return cmdLintInitiatives(args); // 0788: an initiative's id, or every initiative
  const repo = findRepoRoot();
  const cfg = loadConfig(repo);
  const t = findTicket(repo, args[0]);
  const { errors, warnings, acceptanceCriteria } = lintTicket(t, cfg);
  for (const e of errors) console.log(`✗ ${e}`);
  for (const w of warnings) console.log(`! ${w}`);
  if (!errors.length) console.log(`✓ ${t.fm.id} passes size rules (${acceptanceCriteria.length} acceptance criteria, size ${t.fm.size}, risk ${t.fm.risk}).`);
  if (errors.length) throw new SpeckError('', 1);
}

function cmdSet(args) {
  if (/^\d+$/.test(args[1] ?? '')) return setSeveralReady(args, cmdSet); // 0681: `speck set <id> <id>… status ready`
  const [id, key, ...rest] = args;
  const value = rest.join(' ');
  // priority and the build settings can be cleared, with `speck set <id> priority ""`.
  if (!id || !key || (!value && !((key === 'priority' || BLANKABLE.includes(key)) && rest.length))) throw new SpeckError(SET_USAGE);
  checkSetValue(key, value);
  const repo = findRepoRoot();
  const cfg = loadConfig(repo);
  const t = findTicket(repo, id); checkRoundSet(repo, t, key); if (key === 'status' && value === 'ready') checkUserReady(repo, t); // 0793: in a round, only a draft its owner made. 0821: ready is the user's
  checkNotBeingBuilt(repo, cfg, t);
  checkSetTicket(t, cfg, key, value);
  // Setting ready commits the ticket, as the panel does, since `speck start` and `speck run` need it committed on the
  // base branch. Every refusal comes before the first write.
  const ready = key === 'status' && value === 'ready';
  if (ready) {
    const branch = sh('git', ['symbolic-ref', '--short', '-q', 'HEAD'], { cwd: repo }).stdout.trim();
    if (branch !== cfg.base_branch)
      throw new SpeckError(`This checkout is ${branch ? `on "${branch}"` : 'not on a branch'}, not ${cfg.base_branch}, so setting ${t.fm.id} ready would commit it to the wrong branch. Switch to ${cfg.base_branch}, then run this again.`);
  }
  const original = t.raw;
  const from = setTicketField(repo, t, key, value);
  // A ticket already committed as ready has nothing to commit.
  const changed = ready && sh('git', ['status', '--porcelain', '--', ...new Set([t.file, from].map(f => path.relative(repo, f)))], { cwd: repo }).stdout.trim();
  if (changed) {
    const commit = commitTicketOnly(repo, t.file, original, `speck(${padId(t.fm.id)}): ready`, from);
    if (commit.status !== 0)
      throw new SpeckError(`Couldn't commit ${posix(path.relative(repo, from))}, so ${t.fm.id} is unchanged:\n${(commit.stderr || commit.stdout || '').trim().split('\n').slice(-5).join('\n')}\nFix that, then run this again.`);
  }
  console.log(value === '' ? `${t.fm.id} ${key} is now blank` : `${t.fm.id} ${key} → ${value}`);
}

// `speck set`'s checks and write, shared with the panel so the two can't drift. The checks throw a SpeckError saying
// why, before anything is written. checkSetValue needs no ticket, so `speck set` makes it before looking one up.
export function checkSetValue(key, value) {
  if (key === 'priority' && value !== '' && !/^[0-5]$/.test(value))
    throw new SpeckError(`priority must be a whole number from 1 to 5, 0 on a fix ticket, or "" to clear it (got ${JSON.stringify(value)}).`);
}

export function checkSetTicket(t, cfg, key, value) {
  if (key === 'priority' && value === '0' && ticketType(t) !== 'fix')
    throw new SpeckError(`priority must be a whole number from 1 to 5 (got "0"): priority 0 is only for a fix ticket, and ${t.fm.id} isn't one.`);
  if (key === 'stream' && value) checkStream(value, cfg); // 0784
  if (key === 'initiative' && value) checkTicketInitiative(value, t.file); // 0788
  if (key !== 'status') return;
  if (t.fm.status === 'done') throw new SpeckError(`Ticket ${t.fm.id} is done and shipped, so its status can't change.`); // shipped work stays shipped (0439)
  if (!STATUSES.includes(value)) throw new SpeckError(`status must be one of ${STATUSES.join(', ')}.`);
  if (value === 'cancelled') throw new SpeckError(`Use \`speck cancel ${t.fm.id} "<reason>"\` instead: cancelling records the reason.`); // `set` would lose it
  if (value === 'ready') {
    const { errors } = lintTicket(t, cfg);
    if (errors.length) throw new SpeckError(`Not ready: it fails the ready check (\`speck check ${t.fm.id ?? '<id>'}\`):\n${errors.map(e => `  ✗ ${e}`).join('\n')}`);
  }
}

// Returns where the ticket was before, which differs from t.file when a status change moved it.
export function setTicketField(repo, t, key, value) {
  const from = t.file;
  writeField(t, key, value);
  // Setting done moves the ticket into speck/tickets/done/, and any other status brings it back.
  if (key === 'status') placeTicket(repo, t, value);
  return from;
}

// Cancelling is a status change with a why. The reason and the date are part of the record, so it gets its own
// command rather than `speck set`. The ticket is filed with the finished ones, where it stays visible as cancelled.
function cmdCancel(args) {
  const [id, ...rest] = args;
  if (!id) throw new SpeckError('Usage: speck cancel <id> "<reason>"');
  const reason = rest.join(' ').trim();
  const repo = findRepoRoot();
  const t = findTicket(repo, id); checkRoundCancel(repo, t); // 0793
  // Every refusal comes before the first write, so a refused cancel changes nothing.
  if (blank(reason)) throw new SpeckError(`Give a reason: speck cancel ${t.fm.id} "<reason>".`);
  checkNotBeingBuilt(repo, loadConfig(repo), t, 'cancel');
  if (t.fm.status === 'done') throw new SpeckError(`Ticket ${t.fm.id} is done, so it can't be cancelled: delivered work is part of the record.`);
  if (t.fm.status === 'cancelled') throw new SpeckError(`Ticket ${t.fm.id} is already cancelled.`);
  // Stored as a JSON string, so text like `false`, `0` or `a "quoted" word` reads back exactly as typed. A reason kept from an earlier cancel is replaced in place.
  let text = setField(t.raw, 'cancel_reason', JSON.stringify(reason));
  text = setField(text, 'cancelled', new Date().toISOString().slice(0, 10));
  fs.writeFileSync(t.file, syncHeader(waitFields(setField(text, 'status', 'cancelled'), t.fm.status, 'cancelled')));
  placeTicket(repo, t, 'cancelled');
  console.log(`${t.fm.id} cancelled → ${path.relative(repo, t.file)}`);
  removeScratch(t.fm.id);
}

// ---------- start a build ----------

// True if `p` exists in commit `rev`, following committed symlinks the way a checkout would (speck's own repo links
// .speck/scripts to ../scripts). Nothing on disk or in the index counts.
function inCommit(repo, rev, p, hops = 0) {
  const parts = p.split('/').filter(Boolean);
  for (let i = 0; i < parts.length; i++) {
    const r = sh('git', ['ls-tree', rev, '--', parts.slice(0, i + 1).join('/')], { cwd: repo });
    const [mode, , obj] = r.stdout.trim().split(/\s+/);
    if (r.status !== 0 || !obj) return false;
    if (mode === '120000') {
      const target = sh('git', ['cat-file', '-p', obj], { cwd: repo }).stdout;
      const next = path.posix.normalize(path.posix.join(parts.slice(0, i).join('/'), target, ...parts.slice(i + 1)));
      return hops < 10 && !next.startsWith('..') && inCommit(repo, rev, next, hops + 1);
    }
  }
  return true;
}

// Starts building a ready ticket, or a blocked one with no branch: makes its branch from the local base branch, in its own worktree when worktrees
// are on, sets it to building and commits that there. Anything that goes wrong before the start commit is undone.
function cmdStart(args) {
  const id = args[0];
  if (!id) throw new SpeckError('Usage: speck start <id>');
  const repo = findRepoRoot();
  const cfg = loadConfig(repo);
  const t = findTicket(repo, id);
  const pad = t.fm.id;
  // 0217: a build resuming a ticket its last build left stopped starts here, so the time it waited stops counting.
  const note = countStop(repo, pad);
  if (note) console.log(note.trim());
  // An existing build comes first, so resuming from anywhere (even inside its worktree) gets the path to carry on in.
  const list = worktreeList(repo);
  const existing = git(['for-each-ref', '--format=%(refname:short)', `refs/heads/${cfg.branch_prefix}${pad}-*`], repo).split('\n').filter(Boolean);
  if (existing.length) {
    const at = list.find(w => existing.includes(w.branch));
    throw new SpeckError(at
      ? `Ticket ${pad} has already started: ${at.branch} is checked out at\n${at.path}\nCarry on the build there.`
      : `Ticket ${pad} already has a branch, ${existing.join(', ')}. Check it out to carry on the build, or delete it to start again.`);
  }
  // 0219: a blocked ticket with no branch was stopped before its build started it, so it starts as a ready one does.
  if (t.fm.status !== 'ready' && t.fm.status !== 'blocked') throw new SpeckError(`Ticket ${pad} is "${t.fm.status}", not "ready". Only a ready ticket can be started.`);
  const { why: waits, on } = startWaits(repo, cfg, t, () => statusTickets(repo, cfg));
  if (waits) throw new SpeckError(waits);
  const rel = posix(path.relative(repo, t.file));
  if (git(['status', '--porcelain', '--', rel], repo).trim())
    throw new SpeckError(`${rel} has uncommitted changes. Commit it first, so the build starts from the ticket as you approved it.`);
  // Named after the ticket's file, which keeps its name when the title changes.
  const branch = `${cfg.branch_prefix}${path.basename(t.file, '.md')}`;
  if (cfg.worktrees !== true) {
    if (git(['status', '--porcelain', ...NOT_READINGS], repo).trim()) throw new SpeckError('You have uncommitted or untracked changes. Commit or remove them so the working tree is clean, then run this again.');
    const from = git(['branch', '--show-current'], repo).trim() || git(['rev-parse', 'HEAD'], repo).trim();
    git(['switch', '-q', '-c', branch, cfg.base_branch], repo);
    try { finishStart(repo, pad, on, cfg.base_branch); } catch (e) {
      sh('git', ['checkout', '-q', '-f', from], { cwd: repo }); // drops the half-made status change with the branch
      sh('git', ['branch', '-D', branch], { cwd: repo });
      throw e;
    }
    console.log(`${startedOn(on)}Started ${pad} on ${branch}, in this checkout:\n${fs.realpathSync(repo)}`);
    return;
  }
  // A worktree only has what's in the base commit it's made from, so the CLI and every installed skill must be there.
  const skills = SKILL_DIRS.flatMap(d => {
    const abs = path.join(repo, d);
    const names = fs.existsSync(abs) ? fs.readdirSync(abs).filter(n => n.startsWith('speck-')) : [];
    return (names.length ? names : ['speck-build']).map(n => `${d}/${n}/SKILL.md`);
  });
  const missing = ['.speck/scripts/speck.mjs', ...skills].filter(p => !inCommit(repo, cfg.base_branch, p));
  if (missing.length) {
    const what = [...new Set(missing.map(m => m.startsWith('.speck/') ? '.speck/' : m))];
    throw new SpeckError(`${what.join(', ')} ${missing.length > 1 ? 'aren\'t' : 'isn\'t'} in ${cfg.base_branch}'s latest commit, so a worktree wouldn't have ${missing.length > 1 ? 'them' : 'it'}. Commit .speck/ and the skills folders on ${cfg.base_branch} (git add .speck .claude/skills .agents/skills, then commit), then run this again.`);
  }
  const at = worktreePath(list[0].path, branch);
  if (fs.existsSync(at)) throw new SpeckError(`There's already a folder at ${at}. Move or remove it, then run this again.`);
  fs.mkdirSync(path.dirname(at), { recursive: true });
  git(['worktree', 'add', '-q', '-b', branch, at, cfg.base_branch], repo);
  const undo = () => { sh('git', ['worktree', 'remove', '--force', at], { cwd: repo }); sh('git', ['branch', '-D', branch], { cwd: repo }); };
  const setup = String(cfg.worktree_setup || '').trim();
  if (setup) {
    console.log(`Running worktree_setup in the new worktree: ${setup}`);
    const r = sh('sh', ['-c', setup], { cwd: at });
    if (r.status !== 0) {
      undo();
      const tail = (r.stderr || r.stdout).trim().split('\n').slice(-5).join('\n');
      throw new SpeckError(`worktree_setup (${setup}) failed with exit ${r.status}, so the worktree and branch were removed and ${pad} is still ready.${tail ? `\n${tail}` : ''}`);
    }
  }
  try { finishStart(at, pad, on, cfg.base_branch); } catch (e) { undo(); throw e; }
  console.log(`${startedOn(on)}Started ${pad} on ${branch}, in its own worktree. Do all of the build there:\n${at}`);
}

function finishStart(dir, pad, on = null, base = '') {
  if (on) { mergeBuiltOn(dir, pad, on, base); markBuiltOn(findTicket(dir, pad), on); } // 0674
  writeField(findTicket(dir, pad), 'status', 'building');
  git(['add', '-A', '--', 'speck/tickets'], dir);
  git(['commit', '-q', '-m', `speck(${pad}): start`], dir);
}

// Every ticket once. A ticket being built elsewhere replaces this checkout's copy of it, so it shows under its real status.
function statusTickets(repo, cfg) {
  const tickets = listTickets(repo);
  for (const t of ticketsElsewhere(repo, cfg)) {
    const i = tickets.findIndex(x => x.fm.id === t.fm.id);
    if (i >= 0) tickets[i] = t; else tickets.push(t);
  }
  return tickets;
}

// The text after `Self-check:` on the first line of Notes that starts with it (a list marker before it is allowed), or null.
function selfCheck(lines) {
  for (const line of (sectionText(lines) || '').split('\n')) {
    const m = line.match(/^\s*(?:[-*+]\s+)?Self-check:(.*)$/);
    if (m) return m[1].trim() || null;
  }
  return null;
}

export { buildPaused }; // still imported from speck.mjs (0078)

// A ticket a build has in hand, which a killed build leaves behind.
const inHand = t => t.fm.status === 'building' || t.fm.status === 'reviewing';
// 0796: the ids of the tickets among parsed `tickets` whose build or review round is running now, as statusData gives
// build_running and review_running, for an initiative owner's owner.when_idle.
function busyTickets(repo, tickets) {
  const runs = runsOf(repo), leads = groupLeader();
  return tickets.filter(t => inHand(t) && (buildRunning(runs, t.fm.id, leads) || roundRunning(runs, t.fm.id, ticketRounds(t.raw).rounds.length) !== null)).map(t => padId(t.fm.id));
}

// The main checkout's speck/.cache/runs/, where speck run keeps its records and logs.
export function runsOf(repo) {
  let main = repo;
  try { main = worktreeList(repo)[0]?.path || repo; } catch { /* not a git checkout: this one */ }
  return path.join(main, 'speck', '.cache', 'runs');
}

// What `speck status --json` prints: everything status knows, for programs such as the control panel.
// The field names are a contract (0030); don't rename them.
// Whether a pid leads its own process group, as a build speck run launched does. ps runs once, and only if needed.
const groupLeader = (rows = null) => pid => { try { rows ??= processRows(); } catch { rows = []; } return rows.some(([p, , g]) => p === pid && g === pid); };
// 0177: one ticket's status, worktree and build_running as statusData gives them, reading only that ticket: from the
// worktree its branch is checked out in, as statusTickets does, or else from here.
export function ticketShown(repo, id) {
  let t = ticketsElsewhere(repo, loadConfig(repo), id).at(-1);
  if (!t) try { t = findTicket(repo, id); } catch { return null; }
  return t ? { status: t.fm.status, worktree: t.at || null, build_running: buildRunning(runsOf(repo), t.fm.id, groupLeader()) } : null;
}

// 0713: the watch agent's record and its questions to you, for appChecking, from parsed `tickets`.
const watchAgentOf = (runs, tickets) => ({ state: readAgentState(runs), asks: agentView(runs, tickets.map(t => ({ id: t.fm.id, status: t.fm.status }))).asks });
// Board entry `e` with app_checking: whether speck is checking its question in the app, so it waits for speck, not you.
const withAppCheck = (cfg, agent, e) => ({ ...e, app_checking: appChecking(cfg, e, agent.state, agent.asks) });

export function statusData(repo) {
  beginBoardCheck(); // 0721: a new check may see a new base tip; log and shipped answers still key on their own deps
  const cfg = loadConfig(repo);
  const tickets = statusTickets(repo, cfg);
  const done = new Set(tickets.filter(t => t.fm.status === 'done').map(t => padId(t.fm.id)));
  const cancelled = new Set(tickets.filter(t => t.fm.status === 'cancelled').map(t => padId(t.fm.id))); // 0686
  const runs = runsOf(repo);
  const leads = groupLeader(), director = directorBoard(repo, cfg, runs), ships = shipBoard(repo, cfg, runs, director.acts), fixing = director.acts ? 'tell' : fixingOf(cfg), builderOf = boardBuilders(cfg, repo), providers = knownProviders(repo);
  const watchAgent = watchAgentOf(runs, tickets), initiatives = readInitiatives(repo); // 0713, 0788
  const startsOnOf = (t, waiting_on) => {
    const w = t.fm.status === 'ready' && waiting_on.length === 1 ? startWaits(repo, cfg, t, () => tickets) : {};
    return { starts_on: w.on?.id ?? null, start_clash: w.clash ?? null };
  };
  const entries = tickets.map(t => {
    const lint = lintTicket(t, cfg, initiatives);
    const facts = questionFacts(contentLines(t.sections['blocked question'])); // 0283
    const after = Array.isArray(t.fm.after) ? t.fm.after : [];
    const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : null);
    const builtOn = ['done', 'cancelled'].includes(t.fm.status) ? null : builtOnWaiting(repo, cfg, t.fm), shipsAfter = builtOn && !builtOn.cancelled ? builtOn.id : '', waiting_on = after.filter(id => !done.has(padId(id))); // 0674
    const criteria_change = ['done', 'cancelled'].includes(t.fm.status) ? null : criteriaChange(t.at || repo, cfg, t.fm.id), criteria_changed = criteria_change !== null, criteria_decided = criteria_changed && criteriaDecided(t.at || repo, cfg, t), all = ticketRounds(t.raw).rounds; // 0565, 0802
    const director_hold = ['done', 'cancelled'].includes(t.fm.status) ? '' : directorHold(t.at || repo, cfg, t.fm.id), whyNot = held => autoShipWhyNot(cfg, padId(t.fm.id), t.fm.risk, all, ticketKind(t), changesPending(t.raw, all).length > 0, held, ['done', 'cancelled'].includes(t.fm.status) ? '' : () => receiptWhyNot(repo, t.fm.id, all), leftChecks(t.sections.notes), builtOn ?? '', director_hold), { criteria_let, director_ship } = ships(padId(t.fm.id), t.fm.status, criteria_change, !criteria_decided, () => whyNot(false) === ''), shipsWhyNot = whyNot(criteria_changed && !criteria_decided && !criteria_let); // 0629. 0679. 0674. 0808. 0830: ships
    const stop = inHand(t) ? buildStop(runs, t.fm.id) : null, builder = builderSpent(runs, t.fm.id), watch = watchSpent(runs, t.fm.id), delegated = delegatedSpent(runs, t.fm.id);
    return withAppCheck(cfg, watchAgent, withForeman(t, fixing, { // 0317
      ...t.fm,
      // 0388: the builder and reviewer it would use now: its own, or else the settings'. 0391: a provider's, by its name
      ...builderOf(t.fm), build_with: ticketBuild(t.fm, cfg, providers), // 0545: and the model its builds run on. 0669: its Builder fact, and where it comes from
      reviewer: ticketAgents(t.fm, cfg).reviewer,
      type: ticketType(t), stream: ticketStream(t.fm) || null, initiative: ticketInitiative(t.fm) || null, // 0784, 0788
      kind: ticketKind(t), task: undefined, // 0350, 0492: its kind, not the old task line it may still have
      priority: ticketPriority(t),
      path: posix(path.relative(t.at || repo, t.file)),
      worktree: t.at || null,
      acceptance_criteria: criteriaText(t.sections['acceptance criteria']),
      blocked_question: facts.question || null,
      // 0283: the option the build recommends, whether any option changes what you'd notice, and whether it's a clear winner; null when unknown
      blocked_recommendation: facts.recommendation,
      blocked_other_options: facts.otherOptions ?? null, // 0589
      blocked_noticeable: facts.noticeable, ...director.facts(t), // 0807
      blocked_clear: facts.clear, blocked_size_guard: facts.sizeGuard, blocked_check_in_app: facts.checkInApp ?? null, blocked_review_limit: facts.reviewLimit === true, // 0563: true on a block by the size guard. 0636: what to check in the running app. 0680: true at the review limit
      // 0284: whether speck run can resume its build, so the panel can offer to go with the recommendation
      blocked_resumable: t.fm.status === 'blocked' && goWithResumable(runs, t.fm.id, cfg),
      lint: { errors: lint.errors.length, warnings: lint.warnings.length },
      problem: sectionText(t.sections.problem),
      outcome: sectionText(t.sections.outcome),
      out_of_scope: sectionText(t.sections['out of scope']),
      notes: sectionText(t.sections.notes),
      self_check: selfCheck(t.sections.notes),
      lint_messages: { errors: lint.errors, warnings: lint.warnings },
      review_model: reviewerSettings(t.fm, cfg).model, // 0382: the model its review runs on, the ticket's or the config's, or null
      // 0167: whether speck ship --auto would ship it once approved, so the panel knows an approved one is waiting for you
      auto_ship: shipsWhyNot === '', // 0356, 0565
      auto_ship_why: shipsWhyNot, director_hold, // 0583: why it won't ship by itself, or nothing when it will. 0808: that it changes what the director may do, or nothing
      criteria_passed: criteriaPassed(ticketRounds(t.raw).rounds), // 0583: the ticks in its full view
      criteria_changed, criteria_decided: ['done', 'cancelled'].includes(t.fm.status) ? null : criteria_decided, // 0802: whether a recorded decision covers the change, so it doesn't stop auto-ship. null once its branch has gone
      director_made: directorMade(t), // 0833: { at, why, note } when the project's director made it from an inbox note, or null
      criteria_let, director_ship, criteria_changes: criteriaChanges(criteria_change), // 0830: whether the director and a second agent let it ship with them, and where they are with it. 0588: what each was when it was set ready and is now, or null
      rounds: ticketRounds(t.raw).rounds.map(r => ({
        round: r?.meta?.round ?? null,
        reviewer: r?.meta?.reviewer ?? null,
        verdict: r?.verdict?.verdict ?? null,
        seconds: num(r?.meta?.seconds),
        tokens: roundTokenCount(r), // 0546: as the round saved them
      })),
      // 0223: the review round being run now, or null: whether the reviewer or the builder is at work on a reviewing ticket.
      review_running: inHand(t) ? roundRunning(runs, t.fm.id, ticketRounds(t.raw).rounds.length) : null,
      waiting_on, after_cancelled: waiting_on.filter(id => cancelled.has(padId(id))), ships_after: shipsAfter || null, built_on_cancelled: builtOn?.cancelled ? builtOn.id : null, // 0675: and the ticket it was built on, until that one has shipped. 0710: or that was cancelled
      ...startsOnOf(t, waiting_on), // 0675: starts_on, the approved ticket it can start on. 0737: start_clash, the one whose approved work clashes with the base branch
      // 0217: once a build of it has started again, a stopped build is no longer shown as stopped.
      // 0284: nor is one waiting for speck run to resume it with the recommendation you went with.
      build_exit: stop?.counted || (inHand(t) && goWithWaiting(runs, t.fm.id)) ? null : buildExit(runs, t.fm.id),
      session: buildSession(runs, t.fm.id, cfg, resumeCommandOf(cfg)),
      paused: buildPaused(runs, t.fm.id),
      paused_at: (at => (at === null ? null : new Date(at).toISOString()))(buildPaused(runs, t.fm.id) ? pausedSince(path.join(runs, `${t.fm.id}.paused`)) : null),
      build_running: buildRunning(runs, t.fm.id, leads),
      handed_back: handedBack(runs, t.fm.id),
      build_stopped: !!stop?.killed && !stop.counted,
      build_stopped_at: stop?.killed && !stop.counted && stop.since !== null ? new Date(stop.since).toISOString() : null, build_wont_resume: !!stop?.killed && !stop.counted && wontResume(cfg, runs, t.fm.id), // 0616: resumed once already, or it can't be
      ship: shipState(runs, t.fm.id), watch_tokens: watch.tokens, watch_cost_usd: watch.cost_usd, delegated_tokens: delegated.tokens, delegated_cost_usd: delegated.cost_usd, // 0525: the watch agent's spend, 0534: Codex sessions started in its worktree
      pull_request: prShown(runs, t.fm.id, t.fm), // 0295: its pull request's link, or why it couldn't be opened
      builder_tokens: builder.tokens, builder_cost_usd: builder.cost_usd, builder_models: builder.models ?? [], reviewer_cost_usd: reviewerCost(ticketRounds(t.raw).rounds, runs, t.fm.id), ...totalSpent(runs, t.fm.id, ticketRounds(t.raw).rounds, Date.now() - 7 * 864e5), // 0529, 0530, 0595: and what it spent in the last 7 days: builder_models, 0526: total_cost_usd, total_tokens, total_cost_unknown
    }));
  });
  entries.sort(byPriority);
  const dir = path.join(repo, 'speck', 'ideas');
  const ideas = (fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.md')).sort() : []).map(f => {
    const text = fs.readFileSync(path.join(dir, f), 'utf8');
    return { path: `speck/ideas/${f}`, title: (text.match(/^# (.+)$/m) || [])[1]?.trim() || f, status: ideaStatus(text) || null, body: text };
  });
  // The command that reopens a build's session, for the panel. A config without the setting gets the default (0289:
  // Codex's, for Codex builds).
  // 0568: what speck decided in the last 7 days. A shipped ticket has no branch to compare, so its criteria come from history. Left out when there are none.
  // 0589: with each one's question and other options.
  const streams = streamsOf(cfg); // 0784: left out when the project has none
  // 0794: and each ticket an initiative's owner set ready under its standing approval, with that initiative.
  const changed = e => (e.status === 'done' ? shippedCriteriaChanged(repo, cfg, e.id, tickets.find(t => t.fm.id === e.id)?.sections['acceptance criteria']) : e.criteria_changed), kept = id => callsOf(runs, id), decided = [...withCalls(decidedFor(entries, changed), kept), ...directorDecided(entries, changed, id => [...kept(id), ...stuckCalls(runs, id)]), ...shipsDecided(entries, runs, e => criteriaNow(tickets.find(t => t.fm.id === e.id)?.sections['acceptance criteria'])), ...directorAsksDecided(baseCheckout(repo, cfg) ?? repo, initiatives), ...ownerDecided(tickets), ...fixesDecided(tickets), ...dropsDecided(ideas), ...madeDecided(repo, tickets)].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  return { tickets: entries, ...(decided.length ? { decided } : {}), ideas, idea_counts: ideaCounts(repo), resume_command: resumeCommandOf(cfg), levels: levelNames(cfg), level_builds: levelBuilds(cfg, repo), ...(streams.length ? { streams } : {}), initiatives: withViewExtras(withBudgetWaits(entries, initiativesView(initiatives, tickets, baseCheckout(repo, cfg) ?? repo, new Date(), busyOf(entries)), projectHold(baseCheckout(repo, cfg) ?? repo, cfg)), baseCheckout(repo, cfg) ?? repo, tickets) }; // 0795: each ready ticket's budget_wait. 0809: and the project's weekly total's. 0662: the levels the panel's Level picker offers. 0667: and what each builds with. 0796: busy, for owner.when_idle
}

function cmdStatus(args = []) {
  const repo = findRepoRoot();
  if (args.includes('--json')) return console.log(JSON.stringify(statusData(repo), null, 2));
  const cfg = loadConfig(repo), runs = runsOf(repo);
  const tickets = statusTickets(repo, cfg), name = speckNameOf(cfg); // 0576
  const bare = bareMain(repo), asked = questionsNow(repo, cfg), questions = asked.filter(forUser); for (const l of directorLines(repo, cfg)) console.log(l); // 0749, 0806: said even with no tickets yet
  if (!tickets.length && !bare && !asked.length) { console.log('No tickets yet. Capture an idea, then run /speck-ticket.'); return printActive(repo, cfg, tickets, busyTickets(repo, tickets)); }
  // 0285: the Foreman, as the panel's header shows it, from speck run's own record. Blocked tickets are listed below.
  const director = directorBoard(repo, cfg, runs), board = foremanBoard(tickets, cfg, runs, watchAgentOf(runs, tickets), director), agent = withDirectorAsks(repo, cfg, runs, agentView(runs, board, name), board), foremanOn = new Map(board.map(b => [b.id, b])); // 0317
  for (const line of foremanLines(foremanView({ run: runState(runs), record: readForeman(runs), tickets: board, fixing: fixingOf(cfg), agent, name, bare, director: director.acts, questions }))) console.log(line); for (const line of asked.filter(q => !forUser(q)).flatMap(directorsLines)) console.log(line); // 0811
  if (!tickets.length) { console.log('No tickets yet. Capture an idea, then run /speck-ticket.'); return printActive(repo, cfg, tickets, busyTickets(repo, tickets)); }
  const order = ['approved', 'blocked', 'reviewing', 'building', 'ready', 'draft', 'done', 'cancelled'];
  for (const s of order) {
    const group = tickets.filter(t => t.fm.status === s).map(t => ({ t, id: t.fm.id, type: ticketType(t), priority: ticketPriority(t) })).sort(byPriority);
    if (!group.length) continue;
    // 0709: an approved ticket built on one that hasn't shipped waits for that one, not for you.
    // 0710: one built on a ticket that was cancelled never ships after it, so it's yours, with the ways on.
    const on = new Map(s === 'approved' ? group.map(({ t }) => [t.fm.id, builtOnWaiting(repo, cfg, t.fm)]).filter(([, b]) => b) : []);
    const after = new Map([...on].filter(([, b]) => !b.cancelled).map(([id, b]) => [id, b.id]));
    // 0781: nor does one speck run is carrying on after its auto-ship failed, in the panel's words (0338).
    const carried = s === 'approved' ? carriedTickets(runs, tickets, groupLeader()) : new Map(), handled = id => carried.has(id) && !on.get(id)?.cancelled, fixes = s === 'draft' ? fixBoard(repo, cfg, runs, tickets) : new Map(), ships = new Map(s === 'approved' && director.acts ? statusData(repo).tickets.map(e => [e.id, e.director_ship]) : []), theirs = id => (ships.get(id)?.will === true || isDirectorsAsk(agent, id)) && runState(runs).on, yours = group.filter(({ t }) => !after.has(t.fm.id) && !handled(t.fm.id) && !theirs(t.fm.id)).length; // 0830: theirs, the director's and a second agent's to decide
    console.log(`\n${s.toUpperCase()} (${group.length})${s === 'approved' && yours ? `: ${yours < group.length ? `${yours} ` : ''}waiting for you. Read \`speck pack <id>\`, then run /speck-ship <id>` : ''}`);
    for (const { t, priority } of group) {
      console.log(`  ${t.fm.id}${TYPES.includes(t.fm.type) ? ` ${t.fm.type}` : ''}  P${priority === null ? '-' : typeof priority === 'object' ? JSON.stringify(priority) : priority}  ${t.fm.size}/${t.fm.risk}  ${t.fm.title}${ticketStream(t.fm) ? `  [${ticketStream(t.fm)}]` : ''}`);
      if (t.at) console.log(`        ↳ being built in ${t.at}`);
      if (handled(t.fm.id)) console.log(`        ↳ ${name} is handling it. ${carried.get(t.fm.id)}.`);
      else if (after.has(t.fm.id)) console.log(`        ↳ ships after ${after.get(t.fm.id)}, which it was built on: nothing to do until that has shipped`);
      else if (on.get(t.fm.id)?.cancelled) console.log(`        ! ${CancelledWhy(t.fm.id, on.get(t.fm.id).id, cfg.base_branch)}`);
      for (const line of [...shipLines(ships.get(t.fm.id)), ...fixLines(fixes.get(t.fm.id)), ...(s === 'draft' ? madeLines(t) : [])]) console.log(line); const killed = inHand(t) ? buildKilled(runs, t.fm.id) : null;
      if (killed) console.log(`        ! Build stopped unexpectedly. ${resumeHint(cfg, killed)}`);
      for (const line of foremanTicketLines(foremanOn.get(t.fm.id), contentLines(t.sections['blocked question']).join(' '), name)) console.log(line); // 0317
      if (s === 'cancelled' && !blank(t.fm.cancel_reason)) console.log(`        ❌ ${t.fm.cancel_reason}`);
    }
  }
  printActive(repo, cfg, tickets, busyTickets(repo, tickets)); // 0788. 0796
  const { waiting, inbox, ticketed } = ideaCounts(repo);
  console.log(`\nIDEAS (${waiting + inbox + ticketed}: ${waiting} waiting, ${inbox} in the inbox, ${ticketed} ticketed) in speck/ideas/`);
}

const HELP = `speck: Plan in ten minutes. Come back to it shipped.

  speck init                          set up speck in this repo, or update it (re-run any time)
  speck doctor                        check that Node.js, git, the builder and the reviewer are ready
  speck detect                        print what setup needs to know about this folder and machine, as JSON
  speck agents [--json]               every agent speck knows: whether it's yours, installed and signed in (or has its key), its models and its latest usage; speck agents add|remove <agent> changes this machine's list of your agents
  speck new <title> [--source=path] [--stream=<id>] [--initiative=<id>]   create the next numbered draft ticket (--stream: in that work stream; --initiative: linked to that initiative)
  speck initiative new "<title>" [--standing]   create an initiative, a goal tickets link to, in speck/initiatives/ (--standing: work that goes on with no end; speck initiative list: list them, with their tickets counted by status)
  speck initiative show <id>          its goal, its measure's readings, its tickets by status and what shipped in each of the last eight weeks
  speck initiative measure <id>       take a reading of its measure now (speck run takes one after each of its tickets ships, or once a day)
  speck initiative set <id> <key> <value>   change one of its settings, such as status or measure.target, and commit its file (an unknown key lists them all)
  speck owner ready <ticket>          in an owner's round: set a draft it wrote ready, when its initiative's standing approval (owner.ready) is on
  speck owner budget [<initiative>]   what's left of an initiative's budget: its cost in the last seven days, its usage windows and whether it's held (in a round: the round's)
  speck owner answer <initiative> <number> "<answer>"   answer a question an initiative's owner asked you, with one of its options or your own words, or overrule the director's answer to it (in a round, its owner asks with speck owner ask and takes one back with speck owner withdraw)
  speck director                      whether the project's director is on, what speck/director.md tells it, what the project has cost against its weekly total and anything wrong with that page (speck director answer|hand-over <id>, or <initiative>#<number>: only the director, about a blocked question or one an owner asked; speck director agree|hand-over <id>: only its second agent, about an answer that changes how the work is checked; speck director let-ship|hand-over <id>: only it or its second agent, about a ticket whose criteria changed; speck director ready|hand-over <id>: only it, about a fix ticket speck wrote; speck director drop <note>: only it, for an inbox note something else covers; speck director ticket <note>: only it, to make a draft ticket from an inbox note)
  speck initiative round <id>         run a round of its owner now (owner.agent), which reads what shipped and writes the next tickets as drafts
  speck check <id>                    the ready check: check a ticket against the size rules, or an initiative's file by its id (no id: every initiative's)
  speck lint <id>                     another name for speck check, which still works
  speck set <id> <field> <value>      update a ticket field (status ready runs the ready check first and commits the ticket; priority "" clears it)
  speck set <id> <id>… status ready   set several tickets ready, one commit each; names any it left, and why
  speck config set <key> <value>      change one setting, checked first: your own (builder, reviewer, auto_ship...) for this machine only, the rest in speck/config.yml
  speck config set --repo <key> <value>     change speck/config.yml's value instead; --machine <key> "" removes this machine's own value
  speck config show [--json]          the main settings by group, with each one's value, whether it's the default and what it does, as the panel's Settings view explains them
  speck keys [set|remove <provider>]  which model providers have an API key on this machine; set saves one, read unseen from the input, remove deletes it
  speck logins [set|show|remove <name>]  the test logins saved on this machine; set saves one, its password read unseen from the input, show prints one, remove deletes it
  speck projects [add [<folder>]|remove <name or folder>|off <name or folder>|on <name or folder>]  your speck projects on this machine, with each one's version and whether its panel and speck run are running; add and remove change the list, kept in ~/.config/speck/projects.json; off keeps a project on it but leaves it out of speck serve, and on puts it back
  speck start <id>                    start building a ready ticket, in its own worktree if worktrees are on
  speck cancel <id> "<reason>"         cancel a ticket, and record why
  speck status [--json]               tickets by status, blocked first (--json: everything, for programs)
  speck panel [--port <n>]           a control panel in your browser, at http://127.0.0.1:4777 (--url https://<hostname>: also
                                      there, behind a private tunnel; --background: on its own, until speck panel --stop)
  speck serve [--port <n>] [--url https://<hostname>] [--background|--stop]   start and look after a panel for every project on speck projects'
                                      list, each on its own copy of speck and port, until Ctrl+C, and show them all at one address, http://127.0.0.1:4777
                                      unless --port gives another, opening on All projects (--url: also there, behind a private tunnel;
                                      --background: on its own, until speck serve --stop, which stops its panels)
  speck serve --install|--uninstall   make speck serve start by itself at boot or login and again if it stops (a systemd user service
                                      on Linux, a launch agent on a Mac), or stop that and remove what --install wrote
  speck run [--background]            start a build for each ready ticket as it becomes ready, and ship approved ones auto_ship covers, until stopped (--background: on its own, as the panel's switch turns it on)
  speck pause <id>                    hold a build speck run launched where it is, until it's played
  speck play <id>                     carry a paused build on from where it was paused
  speck stop <id>                     end a build speck run launched for good, and block its ticket
  speck diffstat                      changed lines against the size limit
  speck test [--fresh]                run the test command in a turn, or reuse the result for the same code (--fresh: always run it)
  speck test --recorded               print the result recorded for the same code (the full suite's first), without running any tests
  speck test --files <file>…          run only those test files with commands.test_files (blank: the whole suite)
                                      and the files commands.checks lists
  speck test --related [<file>…]      the same, with every test file that names a file this branch changed
  speck review <id> [--tests=f] [--response=f]   run one review round; exits 12 if it's still running after 9 minutes
  speck review <id> --wait            wait up to 9 more minutes for the round that is running
  speck record <id> <verdict.json> [--reviewer=x] record a round from another reviewer
  speck prompt <id> [--tests=f] [--response=f]  print the reviewer prompt (for subagent reviewers)
  speck reviewer-settings <id>        print and save the model and effort to start a reviewer with
  speck review-running <id> [--ended] show the next round as running in the panel until speck record (for subagent reviewers; --ended: the round was given up on)
  speck diff <id>                     the changes since the reviewer's last round, as the reviewer sees them
  speck close <id>                    write the review and delivery logs, set approved and commit, once the reviewer approves
  speck next <id>                     what the builder should do next: review, fix, block or ship
  speck app <id> [--stop]             start your app (commands.start) from the ticket's checkout on a free port and print its address, leaving it running (--stop: stop it, with every process it started; --start "<command>" [--url "<address>"]: start it that way instead, saved as commands.start when that's blank)
  speck pack <id> [--plain]           print the review pack (--plain: a short one in plain English, for someone who
                                      doesn't read code)
  speck picture <id> <file> "<caption>"  keep a picture of a visual change with the ticket's review pack (--clear instead of a file and caption: remove its pictures)
  speck prices <model>                the rates speck prices a model's tokens at, per million tokens, from the table that ships with this release
  speck spend [--by=model|week|month] what the tickets spent on AI, by ticket, or by model, week or month; --since=/--until=<YYYY-MM-DD> count only spend that ended on or after, or on or before, a day; --json prints it as JSON; --backfill recovers past spend from Claude Code transcripts and saved review rounds
  speck output <id>                   print a task ticket's folder in the main checkout's outputs/, making it if missing
  speck merge-check <id>              what merging the base branch into the ticket's branch would conflict on, as JSON
  speck changes <id> "<note>"         send changes you want back to an approved ticket's build: speck run resumes
                                      it to make them, and it's reviewed and approved again before it ships
  speck built-on <id> --rebuild|--keep  when the ticket a build started on was cancelled: start its build again from the
                                      base branch (--rebuild), or keep that ticket's work in it, reviewed as its own (--keep)
  speck ship <id> [--auto]            merge an approved ticket into the base branch (the user's gate; --auto
                                      ships only if auto_ship in speck/config.yml allows it for this ticket)
  speck pr <id>                       push an approved ticket's branch and open its pull request with gh (ship_mode: pr)
  speck watch <action> <id> ...       what the agent speck run starts to look into a stop or a build running long
                                      may do: resume, reship, fix, ask, decide or tell (only that agent may run it)
  speck answer <id> "<text>"          answer speck's question about a ticket
  speck dismiss <id>                  dismiss speck's question about a ticket
  speck restore <note>                bring back an inbox note the project's director dropped, as it was before
`;

const COMMANDS = { init: cmdInit, doctor: cmdDoctor, detect: cmdDetect, agents: cmdAgents, new: cmdNew, check: cmdCheck, lint: cmdCheck, initiative: args => cmdInitiative(args, statusTickets, busyTickets), owner: cmdOwner, director: cmdDirector, set: cmdSet, config: args => args[0] === 'show' ? cmdConfigShow(args.slice(1)) : cmdConfig(args), keys: cmdKeys, logins: cmdLogins, projects: cmdProjects, serve: cmdServe, start: cmdStart, cancel: cmdCancel, status: cmdStatus, panel: cmdPanel, run: args => args.includes('--background') ? import('./run-background.mjs').then(m => m.runBackground()) : cmdRun(), pause: cmdPause, play: cmdPlay, stop: cmdStop, diffstat: cmdDiffstat, test: cmdTest,
  review: cmdReview, record: cmdRecord, prompt: cmdPrompt, 'reviewer-settings': cmdReviewerSettings, 'review-running': cmdReviewRunning, diff: cmdDiff, close: cmdClose, next: cmdNext, pack: cmdPack, picture: cmdPicture, app: cmdApp, prices: cmdPrices, spend: cmdSpend, output: cmdOutput, 'merge-check': cmdMergeCheck, changes: cmdChanges, ship: cmdShip, pr: cmdPr, watch: cmdWatch, 'split-off': cmdSplitOff, 'built-on': cmdBuiltOn, answer: a => cmdForeman(['answer', ...a]), dismiss: a => cmdForeman(['dismiss', ...a]), foreman: cmdForeman, restore: cmdRestore }; // 0486: foreman still works

// Runs one command line, as `node speck.mjs <args>` does: a SpeckError it ends with is thrown.
function dispatch([cmd, ...args]) {
  if (!cmd || cmd === 'help' || cmd === '--help') console.log(HELP);
  else if (COMMANDS[cmd]) { try { COMMANDS[cmd](args); } finally { noteThisBuild(cmd, args); } }
  else throw new SpeckError(`Unknown command "${cmd}".\n\n${HELP}`);
}

// Runs one speck command, `args` as given after `speck` on the command line, in this process: see runInProcess.
export { runInProcess };
export const runCommand = (args, opts) => runInProcess(() => dispatch(args), opts);

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    dispatch(process.argv.slice(2));
  } catch (e) {
    if (e instanceof SpeckError) { if (e.message) console.error(e.message); process.exit(e.code); }
    throw e;
  }
}
