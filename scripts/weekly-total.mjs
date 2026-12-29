// 0809: the project's weekly total. While the director is on, `weekly_total` in the committed speck/director.md caps what
// the whole project may cost in any seven days: every ticket's builds, review rounds and other runs, in an initiative or
// not, and every initiative's owner rounds. Once it has cost that much, speck run starts no build of a ready ticket and
// no owner's round, and speck owner ready refuses. A build that has started carries on, and approved tickets still ship.
import fs from 'node:fs';
import { padId, ticketRounds } from './core.mjs';
import { BACKFILL_BUILDS, costedRounds, jsonLines, runRecord, spendParts } from './spend.mjs';
import { runsOf } from './spend-view.mjs';
import { WEEK_MS, budgetTickets, dollars, utc, weekOf } from './budget.mjs';
import { DIRECTOR_RUNS, ownersDir, readDirectorRuns, readRounds } from './owner.mjs';
import { DIRECTOR_PAGE, directorOn, directorView, money } from './director-page.mjs';

const known = v => typeof v === 'number' && Number.isFinite(v);
const roundsOf = t => { try { return ticketRounds(t.raw).rounds; } catch { return []; } }; // rounds it can't read count nothing

// Each ticket's id with its saved review rounds, once, however many files or worktrees have a copy of the ticket.
function ticketsOnce(repo, cfg) {
  const all = new Map();
  for (const t of budgetTickets(repo, cfg)) {
    const id = padId(t.fm.id), rounds = all.get(id) ?? new Map();
    for (const r of roundsOf(t)) rounds.set(JSON.stringify([r?.meta?.round, r?.meta?.saved_at, r?.meta?.reviewer]), r);
    all.set(id, rounds);
  }
  return [...all].map(([id, rounds]) => ({ id, rounds: [...rounds.values()] }));
}

// Every cost of the project's work, as { ended (ms), cost_usd }, cost_usd null when speck doesn't know it. A build or a
// review round that left no usage at all, which speck spend leaves out, is one it doesn't know, unless speck spend
// --backfill has found it since. Every initiative with
// owner rounds counts, whatever its status, even one whose file has gone.
function costsOf(repo, cfg) {
  const runs = runsOf(repo), found = new Set(jsonLines(runs, BACKFILL_BUILDS).map(b => b.session));
  const own = ticketsOnce(repo, cfg).flatMap(({ id, rounds }) => {
    const parts = spendParts(runs, id, rounds), rec = runRecord(runs, id);
    const silent = costedRounds(runs, id, rounds).filter(r => !known(r?.meta?.cost_usd)).map(r => ({ ended: r?.meta?.saved_at, cost_usd: null }));
    return [...parts, ...silent, ...(rec && !known(rec.builder?.cost_usd) && !known(rec.builder?.tokens) && !found.has(rec.session) ? [{ ended: rec.exited, cost_usd: null }] : [])];
  });
  const owners = fs.readdirSync(ownersDir(repo)).filter(f => f.endsWith('.rounds.json')).flatMap(f => readRounds(repo, f.slice(0, -'.rounds.json'.length)))
    .map(r => ({ ended: r.finished ?? r.started, cost_usd: r.cost_usd }));
  // 0811: and every run of the director for an owner's question
  const asks = fs.readdirSync(ownersDir(repo)).filter(f => f.endsWith(DIRECTOR_RUNS)).flatMap(f => readDirectorRuns(repo, f.slice(0, -DIRECTOR_RUNS.length)));
  return [...own, ...owners, ...asks].map(c => ({ ended: Date.parse(c.ended), cost_usd: known(c.cost_usd) ? c.cost_usd : null })).filter(c => Number.isFinite(c.ended));
}

// What the whole project cost in the seven days before `now`: { cost_usd, unknown, clears }, the sum of the known costs,
// whether any of the week's work has a cost speck doesn't know and, once it has reached `cap`, when it's under it again
// (ms). `repo` is the checkout with the base branch, which has every ticket, when there is one.
export function projectWeek(repo, cfg, now = Date.now(), cap = null) {
  const costs = costsOf(repo, cfg), { spent, clears } = weekOf(costs.filter(c => c.cost_usd !== null), cap, now);
  return { cost_usd: spent, unknown: costs.some(c => c.cost_usd === null && c.ended > now - WEEK_MS && c.ended <= now), clears };
}
export const weekCost = w => `${w.unknown ? 'at least ' : ''}${dollars(w.cost_usd)}`;

// What holds the project's new work at `now`, or null: { cost_usd, weekly_total, clears_at (ISO), text }, `text` saying
// all of it. Only the director being off, or no weekly_total above 0 on the committed page, means there's no total.
export function projectHold(repo, cfg, now = Date.now()) {
  if (!directorOn(cfg)) return null;
  const { weekly_total } = directorView(repo, cfg);
  if (weekly_total === null) return null;
  const week = projectWeek(repo, cfg, now, weekly_total);
  if (week.clears === null) return null;
  const why = `The project's weekly total holds all new work: the whole project has cost ${weekCost(week)} in the last seven days, and weekly_total in ${DIRECTOR_PAGE} is ${money(weekly_total)}`;
  return { cost_usd: week.cost_usd, weekly_total, clears_at: new Date(week.clears).toISOString(), text: `${why}, so work can start again at ${utc(week.clears)}` };
}

// speck run's line on it: check(), on each of its checks, says when the hold starts or what it says changes, and when it
// ends. Nothing here throws, so it never stops speck run.
export function totalWatch({ repo, readConfig, say = console.log }) {
  let told = '';
  const check = () => {
    let text = '';
    try { text = projectHold(repo, readConfig())?.text ?? ''; } catch { return; } // settings it can't read just now: the next check tries again
    if (text === told) return;
    say(text ? `speck run starts no new work for now. ${text}.` : 'New work is no longer held by the project\'s weekly total.');
    told = text;
  };
  return { check };
}
