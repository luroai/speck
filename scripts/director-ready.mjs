// 0821: setting an owner's draft ready, the third change the project's director may make by choosing the recommended option
// of a question whose owner named it (`speck owner ask --sets="ready=<ticket>"`), within what's checked here, whatever the
// director was told. It's the second exception to Gate 1, after a standing approval, whose checks and limits it shares
// (owner-ready.mjs), and it works only while the director is on, which only the user turns on.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { SpeckError, findTicket, padId, parseTicket, posix, sh, writeField } from './core.mjs';
import { commitTicketOnly, replaceSection } from './close.mjs';
import { readInitiatives } from './initiatives.mjs';
import { gitSays } from './director-asks.mjs';
import { directorReadyLine, notItsDraft, notOnBase, readyHolds } from './owner-ready.mjs';

const hash = text => crypto.createHash('sha256').update(text).digest('hex');
const ID = /^\d{4,}$/;
// Ticket `id` as this checkout has it, or null when it can't be read.
const ticketOf = (at, id) => { try { return findTicket(at, id); } catch { return null; } };

// `ready=<value>` for initiative `id`, as setsArg gives it, with `text`, the draft's fingerprint. Throws no(why) unless
// it's a draft its owner created that passes the ready check.
export function readyArg(at, cfg, id, value, no) {
  if (!/^\d{1,9}$/.test(value)) throw no(`--sets="ready=<ticket>" takes one ticket's number (got "${value}").`);
  const t = findTicketOr(at, value, no), not = notItsDraft(at, cfg, id, t);
  if (not) throw no(`${not[0].toUpperCase()}${not.slice(1)}, so it can't be set ready.`);
  return { sets: { setting: 'ready', ticket: padId(t.fm.id), from: 'draft', to: 'ready' }, text: hash(t.raw) };
}
function findTicketOr(at, id, no) {
  try { return findTicket(at, id); } catch (e) { throw no(e.message); }
}

// Why the ticket question `q` of initiative `id` names can't be set ready now, or null when it can.
export function cantReady(at, cfg, id, q, now = Date.now()) {
  const { ticket, from, to } = q.sets;
  if (!ID.test(ticket ?? '') || from !== 'draft' || to !== 'ready' || typeof q.sets_text !== 'string') return 'the change it names can\'t be made: only a draft its owner wrote can be set ready';
  const it = readInitiatives(at).find(i => i.id === id), t = ticketOf(at, ticket);
  if (!it || !t) return `${it ? `ticket ${ticket}` : `initiative "${id}"`} can't be read`;
  const not = notOnBase(at, cfg) ?? notItsDraft(at, cfg, id, t);
  if (not) return not;
  if (hash(t.raw) !== q.sets_text) return `ticket ${ticket} has changed since the question was asked`;
  if (gitSays(at, t.file)) return `ticket ${ticket} has changes nobody has committed`;
  const holds = readyHolds(at, cfg, it, now);
  return holds.length ? holds.map(h => `${h.why}${h.clears ? `, and ${h.clears}` : ''}`).join('; ') : null;
}

// Sets draft `t` ready in the checkout `at`, with `line` in its Notes, committed alone as `subject`. `check(ticket)` says
// why the ticket can't be ready once it has that line, or null. Returns its path there. Throws, with nothing changed, when it can't be.
export function commitReady(at, t, line, subject, check) {
  const rel = posix(path.relative(at, t.file)), noted = replaceSection(t.raw, 'Notes', old => (old ? `${old}\n${line}` : line), rel);
  // Its reason is in the ticket now, so the ready check covers that too, such as for a private word.
  const not = check({ file: t.file, ...parseTicket(noted), raw: noted });
  if (not) throw new SpeckError(`With your reason in its Notes, ${not}, so nothing changed.`);
  let commit;
  try {
    fs.writeFileSync(t.file, noted);
    writeField({ ...t, raw: noted }, 'status', 'ready');
    commit = commitTicketOnly(at, t.file, t.raw, subject);
  } catch (e) { commit = { status: 1, stderr: e.message }; try { fs.writeFileSync(t.file, t.raw); } catch { /* never written */ } }
  if (commit.status !== 0) throw new SpeckError(`Couldn't commit ${rel}, so nothing changed:\n${(commit.stderr || commit.stdout || '').trim().split('\n').slice(-5).join('\n')}`);
  return rel;
}

// Sets that ticket ready in the checkout `at`, with a line in its Notes giving `why`, committed alone, and returns a
// function that undoes it, as makeChange does. Throws, with nothing changed, when it can't be.
export function setReady(at, cfg, id, q, why, now = Date.now()) {
  const cant = cantReady(at, cfg, id, q, now), { ticket } = q.sets;
  if (cant) throw new SpeckError(`${cant[0].toUpperCase()}${cant.slice(1)}, so nothing changed.`);
  const t = findTicket(at, ticket);
  if (hash(t.raw) !== q.sets_text) throw new SpeckError(`Ticket ${ticket} has changed since the question was asked, so nothing changed.`);
  const rel = commitReady(at, t, directorReadyLine(id, q.number, why, now), `speck(${ticket}): ready, by the project's director (question ${q.number} of initiative ${id})`, x => notItsDraft(at, cfg, id, x));
  const made = fs.readFileSync(t.file, 'utf8');
  return () => {
    try {
      if (fs.readFileSync(t.file, 'utf8') !== made) return `${rel} has changed since`;
      if (sh('git', ['branch', '--list', `${cfg.branch_prefix}${ticket}-*`], { cwd: at }).stdout.trim()) return 'its build has started';
      fs.writeFileSync(t.file, t.raw);
      const c = commitTicketOnly(at, t.file, made, `speck(${ticket}): back to draft, as the answer of the project's director (question ${q.number}) wasn't saved`);
      return c.status === 0 ? '' : (c.stderr || c.stdout || 'git refused').trim().split('\n').at(-1);
    } catch (e) { return e.code || e.message; }
  };
}

// The draft question `q` names, { rel, raw }, for the director's brief, or null when it can't be read.
export function draftOf(at, q) {
  const t = ticketOf(at, q.sets.ticket);
  return t && { rel: posix(path.relative(at, t.file)), raw: t.raw };
}
