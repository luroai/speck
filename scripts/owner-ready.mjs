// 0794: an initiative's standing approval. With owner.ready on, its owner sets the draft tickets it wrote ready itself,
// in its round, with `speck owner ready <ticket>`: the user saying yes beforehand to whatever the owner writes for that
// one initiative, of any kind and risk, within the limits owner.max_open and owner.max_per_week. Each ticket set ready
// this way says so in its Notes, and is listed in what speck decided for you. Only the user turns it on or widens it,
// apart from a limit the project's director raises by answering an owner's question (0816, director-raise.mjs). 0820: only the user marks an initiative done or drops it too, apart from
// the director's answer to an owner that asks to close its own (director-close.mjs). 0821: the director's answer can also set
// ready a draft its owner asked about (director-ready.mjs), standing approval or not, within the same checks and limits.
import fs from 'node:fs';
import path from 'node:path';
import { SpeckError, findRepoRoot, findTicket, listTickets, loadConfig, padId, posix, sh, ticketType, writeField } from './core.mjs';
import { commitTicketOnly, replaceSection } from './close.mjs';
import { lintTicket } from './lint.mjs';
import { readInitiatives, ticketInitiative } from './initiatives.mjs';
import { countOf, moneyOf, ownerOf, settingValue } from './initiative-settings.mjs';
import { inAnyRound, ownerTickets, thisRound } from './owner.mjs';
import { budgetText, budgetTickets, budgetView, clearsText } from './budget.mjs'; // 0795
import { projectHold } from './weekly-total.mjs'; // 0809
import { ownerQuestion } from './owner-ask.mjs'; // 0810
import { allQuestions } from './owner-questions.mjs'; // 0827


const WEEK_MS = 7 * 864e5;
// What counts as one of its tickets being ready or being built, for owner.max_open.
const OPEN = ['ready', 'building', 'reviewing', 'blocked'];
const utc = ms => `${new Date(ms).toISOString().slice(0, 16).replace('T', ' ')} UTC`;

// The line a ticket set ready this way gets in its Notes, and what reads it back.
export const readyLine = (initiative, now) => `- Set ready by the owner of initiative "${initiative}" under its standing approval (${utc(now)}).`;
const LINE = /^\s*[-*]\s+Set ready by the owner of initiative "([^"]+)" under its standing approval \((\d{4}-\d\d-\d\d) (\d\d:\d\d) UTC\)\.?\s*$/;
// 0821: the same for one the project's director set ready, by its answer to the owner's question `number`.
const byDirector = (as, why, now) => `- Set ready by the project's director, ${as} (${utc(now)}). Why: ${why}`;
export const directorReadyLine = (initiative, number, why, now) => byDirector(`as the owner of initiative "${initiative}" asked in question ${number}`, why, now);
const DIRECTOR_LINE = /^\s*[-*]\s+Set ready by the project's director, as the owner of initiative "([^"]+)" asked in question \d+ \((\d{4}-\d\d-\d\d) (\d\d:\d\d) UTC\)\. Why: /;

// 0829: and for a fix ticket speck's watch agent wrote, which counts towards no owner's limits. Each time one among
// `tickets` (parsed) was set ready so: { id, title, at, why }.
export const fixReadyLine = (why, now) => byDirector('as a fix speck wrote', why, now);
const FIX_LINE = /^\s*[-*]\s+Set ready by the project's director, as a fix speck wrote \((\d{4}-\d\d-\d\d) (\d\d:\d\d) UTC\)\. Why: (.*)$/;
export const fixReadies = tickets => tickets.flatMap(t => (Array.isArray(t.sections?.notes) ? t.sections.notes : []).flatMap(line => {
  const m = typeof line === 'string' ? line.match(FIX_LINE) : null, at = m ? Date.parse(`${m[1]}T${m[2]}:00Z`) : NaN;
  return Number.isFinite(at) ? [{ id: padId(t.fm.id), title: String(t.fm.title ?? ''), at: new Date(at).toISOString(), why: m[3].trim() }] : [];
}));

// 0833: the line in a draft the project's director made from the inbox note `note`, and what reads it back from parsed ticket
// `t`: { at, why, note }, or null. Only the user ever sets one ready.
export const madeLine = (note, why, now) => `- Made by the project's director from the inbox note ${note} (${utc(now)}). Why: ${why}`;
const MADE_LINE = /^\s*[-*]\s+Made by the project's director from the inbox note (speck\/ideas\/done\/.+?\.md) \((\d{4}-\d\d-\d\d) (\d\d:\d\d) UTC\)\. Why: (.*)$/;
export function directorMade(t) {
  for (const line of Array.isArray(t.sections?.notes) ? t.sections.notes : []) {
    const m = typeof line === 'string' ? line.match(MADE_LINE) : null, at = m ? Date.parse(`${m[2]}T${m[3]}:00Z`) : NaN;
    if (Number.isFinite(at)) return { at: new Date(at).toISOString(), why: m[4].trim(), note: m[1] };
  }
  return null;
}

// 0827: and for one put back to a draft, as the user overruled that answer. From then on only the user sets it ready.
export const overruledLine = (initiative, number, now) => `- You overruled the project's director, which had set this ticket ready in answer to question ${number} of initiative "${initiative}" (${utc(now)}). It's a draft again, and only you can set it ready.`;
const OVERRULED_LINE = /^\s*[-*]\s+You overruled the project's director, which had set this ticket ready /;
// Told by the question's record, as the owner may edit its draft, and by that line too, for the moment before the record
// is saved and for a record that can't be read.
const overruledReady = (repo, id, t) => (Array.isArray(t.sections?.notes) ? t.sections.notes : []).some(l => OVERRULED_LINE.test(l))
  || allQuestions(repo, id).some(q => q.overruled && q.readied === true && q.sets?.ticket === padId(t.fm.id));

// Each time a ticket among `tickets` (parsed) was set ready by an owner, or by the director for one (0821), as both count
// towards the owner's limits: { id, title, initiative, at, by }, at an ISO time and by 'owner' or 'director'.
export function ownerReadies(tickets) {
  return tickets.flatMap(t => (Array.isArray(t.sections?.notes) ? t.sections.notes : []).flatMap(line => {
    const m = typeof line === 'string' ? line.match(LINE) ?? line.match(DIRECTOR_LINE) : null, at = m ? Date.parse(`${m[2]}T${m[3]}:00Z`) : NaN;
    return Number.isFinite(at) ? [{ id: padId(t.fm.id), title: String(t.fm.title ?? ''), initiative: m[1], at: new Date(at).toISOString(), by: LINE.test(line) ? 'owner' : 'director' }] : [];
  }));
}

// The entries `decided` in `speck status --json` gets for tickets owners set ready in the 7 days before `now`. 0821: one the
// director set ready is there as its answer (directorAsksDecided).
export const ownerDecided = (tickets, now = Date.now()) => ownerReadies(tickets).filter(r => r.by === 'owner' && now - Date.parse(r.at) <= WEEK_MS)
  .map(r => ({ id: r.id, title: r.title, option: `Set it ready under initiative "${r.initiative}"'s standing approval`, at: r.at, criteria_changed: false, initiative: r.initiative, by: 'owner', question: null, other_options: [] }));

const BUILD = 'a build';
// Who isn't the user: an owner's round, the director's run (0807), the watch agent's run and a build speck run started. What they may not do.
export const notTheUser = env => (inAnyRound(env) ? 'an initiative\'s owner in its round' : env.SPECK_DIRECTOR_RUN ? 'the project\'s director' : env.SPECK_FOREMAN_RUN ? 'the watch agent' : env.SPECK_BUILD_SESSION ? BUILD : null);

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

// 0821: `speck set <id> status ready` is only the user's, for ticket `t`. A round is refused by checkRoundSet (owner.mjs). A
// build may still set a fix ticket ready, so mending a broken base branch waits for nobody (0116), unless the user overruled
// the director's answer that set it ready (0827) or the director made it from an inbox note (0833).
export function checkUserReady(repo, t, env = process.env) {
  const who = notTheUser(env), id = t.fm.id;
  if (who && !(who === BUILD && ticketType(t) === 'fix' && !directorMade(t) && !overruledReady(repo, ticketInitiative(t.fm), t))) throw new SpeckError(`Only you can set a ticket ready with speck set, and this is ${who}, so nothing changed: ${padId(id)} waits for the user.`);
}

// Why ticket `t` isn't a draft, and why it fails the ready check, or null: shared by all that may set one ready but the user.
export const notDraft = t => (t.fm.status === 'draft' ? null : `ticket ${padId(t.fm.id)} is ${t.fm.status}, and it isn't a draft`);
export function failsCheck(cfg, t) {
  const { errors } = lintTicket(t, cfg), pad = padId(t.fm.id);
  return errors.length ? `ticket ${pad} fails the ready check (\`speck check ${pad}\`): ${errors.join(' ').replace(/\.$/, '')}` : null;
}

// 0821: whether ticket `t` is a draft the owner of initiative `id` created that passes the ready check: null, or why not.
export function notItsDraft(repo, cfg, id, t) {
  const pad = padId(t.fm.id);
  if (ticketInitiative(t.fm) !== id) return `ticket ${pad} isn't linked to initiative "${id}"`;
  if (!ownerTickets(repo, id).includes(pad)) return `ticket ${pad} is linked to initiative "${id}", but its owner didn't create it`;
  if (notDraft(t)) return notDraft(t);
  if (overruledReady(repo, id, t)) return `the user overruled the director's answer that set ticket ${pad} ready, so only the user can set it ready`; // 0827
  return failsCheck(cfg, t);
}

// 0821: what stops one more ticket of initiative `it` being set ready for its owner now, whether the owner does it or the
// director: its limits, its budget and the project's weekly total. Each as { why, clears }, `clears` when it ends by itself.
export function readyHolds(repo, cfg, it, now = Date.now()) {
  const all = listTickets(repo), { max_open, max_per_week } = it.owner, many = n => `${n} ticket${n === 1 ? '' : 's'}`;
  const open = all.filter(x => ticketInitiative(x.fm) === it.id && OPEN.includes(x.fm.status)).length;
  if (max_open !== null && open + 1 > max_open) return [{ why: `initiative "${it.id}" already has ${many(open)} ready or being built, and owner.max_open is ${max_open}` }];
  const week = ownerReadies(all).filter(x => x.initiative === it.id && now - Date.parse(x.at) <= WEEK_MS).length;
  if (max_per_week !== null && week + 1 > max_per_week) return [{ why: `initiative "${it.id}"'s owner has had ${many(week)} set ready in the last seven days, and owner.max_per_week is ${max_per_week}` }];
  const b = budgetView(repo, cfg, it, budgetTickets(repo, cfg), now), total = projectHold(repo, cfg, now); // 0795: nor while its budget holds its new work. 0809: nor while the project's weekly total does
  return [...(b.held ? [{ why: `initiative "${it.id}"'s budget holds its new work: ${b.why}`, clears: clearsText(b) }] : []), ...(total ? [{ why: total.text }] : [])];
}

// 0821: why nothing can be set ready from the checkout `repo`, or null: a ticket is only ready once the base branch has it so.
export function notOnBase(repo, cfg) {
  const branch = sh('git', ['symbolic-ref', '--short', '-q', 'HEAD'], { cwd: repo }).stdout.trim();
  return branch === cfg.base_branch ? null : `this checkout is ${branch ? `on "${branch}"` : 'not on a branch'}, not ${cfg.base_branch}`;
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
  const Cap = why => `${why[0].toUpperCase()}${why.slice(1)}`, not = notItsDraft(repo, cfg, r.initiative, t);
  if (not) throw new SpeckError(`${Cap(not)}, so its owner can't set it ready. Nothing changed.`);
  const holds = readyHolds(repo, cfg, it, now);
  if (holds.length) throw new SpeckError(`${holds.map(h => `${h.why}, so ${pad} stays a draft${h.clears ? ` and ${h.clears}` : ''}`).join('. ')}. Nothing changed.`);
  const elsewhere = notOnBase(repo, cfg);
  if (elsewhere) throw new SpeckError(`${Cap(elsewhere)}, so setting ${pad} ready would commit it to the wrong branch. Nothing changed.`);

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
