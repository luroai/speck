// 0794: an initiative's standing approval. With owner.ready on, its owner sets the draft tickets it wrote ready itself,
// in its round, with `speck owner ready <ticket>`: the user saying yes beforehand to whatever the owner writes for that
// one initiative, of any kind and risk, within the limits owner.max_open and owner.max_per_week. Each ticket set ready
// this way says so in its Notes, and is listed in what speck decided for you. Only the user turns it on or widens it,
// apart from a limit the project's director raises by answering an owner's question (0816, director-raise.mjs). 0820: only the user marks an initiative done or drops it too, apart from
// the director's answer to an owner that asks to close its own (director-close.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { SpeckError, findRepoRoot, findTicket, listTickets, loadConfig, padId, posix, sh, writeField } from './core.mjs';
import { commitTicketOnly, replaceSection } from './close.mjs';
import { lintTicket } from './lint.mjs';
import { readInitiatives, ticketInitiative } from './initiatives.mjs';
import { countOf, moneyOf, ownerOf, settingValue } from './initiative-settings.mjs';
import { inAnyRound, ownerTickets, thisRound } from './owner.mjs';
import { budgetText, budgetTickets, budgetView, clearsText } from './budget.mjs'; // 0795
import { projectHold } from './weekly-total.mjs'; // 0809
import { ownerQuestion } from './owner-ask.mjs'; // 0810


const WEEK_MS = 7 * 864e5;
// What counts as one of its tickets being ready or being built, for owner.max_open.
const OPEN = ['ready', 'building', 'reviewing', 'blocked'];
const utc = ms => `${new Date(ms).toISOString().slice(0, 16).replace('T', ' ')} UTC`;

// The line a ticket set ready this way gets in its Notes, and what reads it back.
export const readyLine = (initiative, now) => `- Set ready by the owner of initiative "${initiative}" under its standing approval (${utc(now)}).`;
const LINE = /^\s*[-*]\s+Set ready by the owner of initiative "([^"]+)" under its standing approval \((\d{4}-\d\d-\d\d) (\d\d:\d\d) UTC\)\.?\s*$/;

// Each time a ticket among `tickets` (parsed) was set ready by an owner: { id, title, initiative, at }, at an ISO time.
export function ownerReadies(tickets) {
  return tickets.flatMap(t => (Array.isArray(t.sections?.notes) ? t.sections.notes : []).flatMap(line => {
    const m = typeof line === 'string' ? line.match(LINE) : null, at = m ? Date.parse(`${m[2]}T${m[3]}:00Z`) : NaN;
    return Number.isFinite(at) ? [{ id: padId(t.fm.id), title: String(t.fm.title ?? ''), initiative: m[1], at: new Date(at).toISOString() }] : [];
  }));
}

// The entries `decided` in `speck status --json` gets for tickets owners set ready in the 7 days before `now`.
export const ownerDecided = (tickets, now = Date.now()) => ownerReadies(tickets).filter(r => now - Date.parse(r.at) <= WEEK_MS)
  .map(r => ({ id: r.id, title: r.title, option: `Set it ready under initiative "${r.initiative}"'s standing approval`, at: r.at, criteria_changed: false, initiative: r.initiative, by: 'owner', question: null, other_options: [] }));

// Who isn't the user: an owner's round, the director's run (0807), the watch agent's run and a build speck run started. What they may not do.
export const notTheUser = env => (inAnyRound(env) ? 'an initiative\'s owner in its round' : env.SPECK_DIRECTOR_RUN ? 'the project\'s director' : env.SPECK_FOREMAN_RUN ? 'the watch agent' : env.SPECK_BUILD_SESSION ? 'a build' : null);

// Refuses, from anyone but the user, a change to initiative frontmatter `was` that turns its standing approval on or
// widens its limits: owner.ready on, a limit raised or cleared, its budget's included (0816), and, while it's on, giving it an owner or making the
// initiative active again, which let its owner set tickets ready once more. 0820: and one that ends the initiative.
export function checkWidening(was, key, value, env = process.env) {
  const who = notTheUser(env);
  if (!who) return;
  if (key === 'status' && value !== 'active') throw new SpeckError(`Only you can mark an initiative done or drop it, and this is ${who}, so nothing changed.`); // 0820
  const owner = ownerOf(was);
  let widens = false;
  if (key === 'owner.ready') widens = value === 'on' && !owner.ready;
  else if (key === 'owner.max_open' || key === 'owner.max_per_week') {
    const had = countOf(settingValue(was, { key })), to = countOf(value);
    widens = had !== null && (value === '' || (to !== null && to > had));
  } else if (key === 'budget.weekly_cost' || key === 'budget.hold_above') { // 0816
    const had = moneyOf(settingValue(was, { key })), to = moneyOf(value);
    widens = had !== null && (value === '' || (to !== null && to > had));
  } else if (owner.ready && key === 'status') widens = value === 'active' && settingValue(was, { key }) !== 'active';
  else if (owner.ready && key === 'owner.agent') widens = value !== '' && !owner.agent;
  if (widens) throw new SpeckError(`Only you can turn an initiative's standing approval on or widen its limits, and this is ${who}, so nothing changed. Narrowing it, or turning it off, is allowed.`);
}

// speck owner ready <ticket>: in a round of an initiative whose standing approval is on, sets a draft its owner wrote
// ready, when it passes the ready check and no limit that's set would be passed. Every refusal comes before any write.
export function ownerReady(repo, id, { env = process.env, now = Date.now() } = {}) {
  if (!id || !/^\d+$/.test(id)) throw new SpeckError('Usage: speck owner ready <ticket>');
  if (!inAnyRound(env)) throw new SpeckError('speck owner ready works only in an owner\'s round, under its initiative\'s standing approval. To set a ticket ready yourself, run speck set <id> status ready.');
  const r = thisRound(repo, { env });
  if (!r) throw new SpeckError('This isn\'t the round running now, so nothing changed.');
  const cfg = loadConfig(repo), it = readInitiatives(repo).find(i => i.id === r.initiative);
  if (!it || it.status !== 'active') throw new SpeckError(`initiative "${r.initiative}" isn't active, so its owner can't set tickets ready. Nothing changed.`);
  if (!it.owner.ready) throw new SpeckError(`initiative "${r.initiative}"'s standing approval is off (owner.ready), so every ticket its owner writes waits for the user. Nothing changed.`);
  const t = findTicket(repo, id), pad = padId(t.fm.id);
  if (ticketInitiative(t.fm) !== r.initiative) throw new SpeckError(`Ticket ${pad} isn't linked to initiative "${r.initiative}", so its owner can't set it ready. Nothing changed.`);
  if (!ownerTickets(repo, r.initiative).includes(pad)) throw new SpeckError(`Ticket ${pad} is linked to initiative "${r.initiative}", but its owner didn't create it, so it waits for the user. Nothing changed.`);
  if (t.fm.status !== 'draft') throw new SpeckError(`Ticket ${pad} is ${t.fm.status}, and it isn't a draft, so there's nothing to set ready. Nothing changed.`);
  const { errors } = lintTicket(t, cfg);
  if (errors.length) throw new SpeckError(`Ticket ${pad} fails the ready check (\`speck check ${pad}\`), so it stays a draft:\n${errors.map(e => `  ✗ ${e}`).join('\n')}`);
  const all = listTickets(repo), max = it.owner;
  const open = all.filter(x => ticketInitiative(x.fm) === r.initiative && OPEN.includes(x.fm.status)).length;
  if (max.max_open !== null && open + 1 > max.max_open) throw new SpeckError(`initiative "${r.initiative}" already has ${open} ticket${open === 1 ? '' : 's'} ready or being built, and owner.max_open is ${max.max_open}, so ${pad} stays a draft. Nothing changed.`);
  const week = ownerReadies(all).filter(x => x.initiative === r.initiative && now - Date.parse(x.at) <= WEEK_MS).length;
  if (max.max_per_week !== null && week + 1 > max.max_per_week) throw new SpeckError(`initiative "${r.initiative}"'s owner has set ${week} ticket${week === 1 ? '' : 's'} ready in the last seven days, and owner.max_per_week is ${max.max_per_week}, so ${pad} stays a draft. Nothing changed.`);
  const b = budgetView(repo, cfg, it, budgetTickets(repo, cfg), now), total = projectHold(repo, cfg, now); // 0795: nor while its budget holds its new work. 0809: nor while the project's weekly total does
  const holds = [b.held ? `initiative "${r.initiative}"'s budget holds its new work: ${b.why}, so ${pad} stays a draft and ${clearsText(b)}` : '', total ? `${total.text}, and ${pad} stays a draft` : ''].filter(Boolean);
  if (holds.length) throw new SpeckError(`${holds.join('. ')}. Nothing changed.`);
  const branch = sh('git', ['symbolic-ref', '--short', '-q', 'HEAD'], { cwd: repo }).stdout.trim();
  if (branch !== cfg.base_branch) throw new SpeckError(`This checkout is ${branch ? `on "${branch}"` : 'not on a branch'}, not ${cfg.base_branch}, so setting ${pad} ready would commit it to the wrong branch. Nothing changed.`);

  const original = t.raw, rel = posix(path.relative(repo, t.file));
  const noted = replaceSection(original, 'Notes', old => (old ? `${old}\n${readyLine(r.initiative, now)}` : readyLine(r.initiative, now)), rel);
  let commit;
  try {
    fs.writeFileSync(t.file, noted);
    writeField({ ...t, raw: noted }, 'status', 'ready');
    commit = commitTicketOnly(repo, t.file, original, `speck(${pad}): ready, under initiative ${r.initiative}'s standing approval`);
  } catch (e) { commit = { status: 1, stderr: e.message }; try { fs.writeFileSync(t.file, original); } catch { /* never written */ } }
  if (commit.status !== 0) throw new SpeckError(`Couldn't commit ${rel}, so ${pad} is unchanged:\n${(commit.stderr || commit.stdout || '').trim().split('\n').slice(-5).join('\n')}`);
  console.log(`${pad} status → ready, under initiative "${r.initiative}"'s standing approval`);
}

// 0795: speck owner budget [<initiative>]: what's left of an initiative's budget. In a round, the round's initiative.
export function ownerBudget(repo, id, { env = process.env, now = Date.now() } = {}) {
  const r = inAnyRound(env) ? thisRound(repo, { env }) : null, want = id || r?.initiative;
  if (!want) throw new SpeckError('Usage: speck owner budget <initiative>   (in an owner\'s round, the initiative can be left out)');
  const it = readInitiatives(repo).find(i => i.id === want);
  if (!it) throw new SpeckError(`No initiative "${want}" in speck/initiatives/. \`speck initiative list\` lists them.`);
  const cfg = loadConfig(repo), total = projectHold(repo, cfg, now); // 0809
  console.log(`${budgetText(want, budgetView(repo, cfg, it, budgetTickets(repo, cfg), now), now)}${total ? `\n${total.text}.` : ''}`);
}

const OWNER_USAGE = 'Usage: speck owner ready <ticket>   (in an owner\'s round, under its initiative\'s standing approval), or speck owner budget [<initiative>], or speck owner answer <initiative> <number> "<answer>", or, in an owner\'s round, speck owner ask "<question>" … or speck owner withdraw <number>';
// speck owner <sub> …
export function cmdOwner(args) {
  const [sub, id, ...rest] = args;
  if (['ask', 'withdraw', 'answer'].includes(sub)) return ownerQuestion(findRepoRoot(), sub, args.slice(1)); // 0810
  if (sub === 'budget' && !rest.length) return ownerBudget(findRepoRoot(), id);
  if (sub !== 'ready' || rest.length) throw new SpeckError(OWNER_USAGE);
  return ownerReady(findRepoRoot(), id);
}
