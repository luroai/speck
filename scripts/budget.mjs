// 0795: an initiative's budget. budget.weekly_cost caps what all of its work may cost in the last seven days: every
// ticket linked to it, whoever made it or set it ready, and every round of its owner, at the cost speck records for
// each. budget.hold_above holds its new work while the weekly usage window of its owner's agent or of the builder is
// used above that share. While either holds it, its owner can't set tickets ready and speck run starts no round of it
// and no build of its tickets. A build that has started carries on.
import { listTickets, ticketRounds, ticketsElsewhere } from './core.mjs';
import { spendParts } from './spend.mjs';
import { runsOf } from './spend-view.mjs';
import { readUsage } from './agent-usage.mjs';
import { configBuilder } from './build-model.mjs';
import { readDirectorRuns, readRounds } from './owner.mjs';

export const WEEK_MS = 7 * 864e5;
const DAY_MS = 864e5;
const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const cents = n => Math.round(n * 100) / 100;
const add = (t, v) => Math.round((t + v) * 1e10) / 1e10;
export const utc = ms => `${new Date(ms).toISOString().slice(0, 16).replace('T', ' ')} UTC`;
export const dollars = n => `$${cents(n).toFixed(2)}`;
const roundsOf = t => (typeof t.raw === 'string' ? ticketRounds(t.raw).rounds : []);
const linked = (t, id) => String(t.fm?.initiative ?? '').trim() === id;
const NAMES = { five_hour: 'five-hour', seven_day: 'weekly' };

// Every ticket of `repo`, each being built in another worktree read from there, as `speck status` reads them: a review
// round is saved in its ticket's worktree until it ships, so its cost counts from there.
export function budgetTickets(repo, cfg) {
  const tickets = listTickets(repo);
  let elsewhere = [];
  try { elsewhere = ticketsElsewhere(repo, cfg); } catch { /* not a git checkout: only these */ }
  for (const t of elsewhere) {
    const i = tickets.findIndex(x => x.fm.id === t.fm.id);
    if (i >= 0) tickets[i] = t; else tickets.push(t);
  }
  return tickets;
}

// The agents whose usage holds initiative `it`'s work: its owner's agent, when it has one, and the builder.
export function budgetAgents(cfg, it) {
  const builder = configBuilder(cfg), owner = it.owner?.agent || '';
  return [...new Set([owner, builder].filter(Boolean))].map(agent => ({ agent, roles: [agent === owner ? 'owner' : '', agent === builder ? 'builder' : ''].filter(Boolean) }));
}

// Agent `agent`'s usage from `readings` (readUsage's): { agent, roles, known, read_at, windows, weekly, why }. It's
// unknown when there's no reading or the latest is over a day old, and then holds nothing. `weekly` is the weekly
// window's share used, or null when the reading has none or that window has reset since.
export function agentUsage({ agent, roles }, readings, now = Date.now()) {
  const r = readings[agent], at = r ? Date.parse(r.reported_at ?? r.read_at) : NaN;
  const windows = r && r.windows && typeof r.windows === 'object' ? Object.entries(r.windows).map(([name, w]) => ({ name, used_percent: num(w?.used_percent), resets_at: typeof w?.resets_at === 'string' ? w.resets_at : null })) : [];
  const base = { agent, roles, read_at: Number.isFinite(at) ? new Date(at).toISOString() : null, windows };
  if (!Number.isFinite(at)) return { ...base, known: false, weekly: null, resets_at: null, why: `speck has no reading of ${agent}'s usage` };
  if (now - at > DAY_MS) return { ...base, known: false, weekly: null, resets_at: null, why: `${agent}'s latest usage reading is over a day old` };
  const w = windows.find(x => x.name === 'seven_day'), reset = w?.resets_at && Date.parse(w.resets_at) <= now;
  if (!w || w.used_percent === null) return { ...base, known: false, weekly: null, resets_at: null, why: `${agent}'s reading has no weekly window` };
  return { ...base, known: true, weekly: reset ? 0 : w.used_percent, resets_at: reset ? null : w.resets_at, why: null };
}

// Every cost of initiative `id`'s work that speck has a time for: { ended (ms), cost_usd }, from the builds, review
// rounds and other runs of `own`, its tickets (parsed), kept in `runs`, its owner's rounds kept for `repo` and the
// director's runs for its owner's questions (0811).
function costsOf(repo, runs, id, own) {
  const parts = own.flatMap(t => spendParts(runs, t.fm.id, roundsOf(t))).map(p => ({ ended: Date.parse(p.ended), cost_usd: num(p.cost_usd) }));
  const rounds = readRounds(repo, id).map(r => ({ ended: Date.parse(r.finished ?? r.started), cost_usd: num(r.cost_usd) }));
  const asks = readDirectorRuns(repo, id).map(r => ({ ended: Date.parse(r.ended), cost_usd: num(r.cost_usd) }));
  return [...parts, ...rounds, ...asks].filter(c => Number.isFinite(c.ended) && c.cost_usd !== null);
}

// The average cost of `own`'s shipped tickets, over those whose cost is known: { average_usd, shipped }.
function shippedAverage(runs, own) {
  const costs = own.filter(t => t.fm.status === 'done').map(t => spendParts(runs, t.fm.id, roundsOf(t)).reduce((s, p) => (num(p.cost_usd) === null ? s : add(s ?? 0, p.cost_usd)), null)).filter(c => c !== null);
  return { average_usd: costs.length ? cents(costs.reduce(add, 0) / costs.length) : null, shipped: costs.length };
}

// What `costs` ({ ended (ms), cost_usd }) come to in the seven days before `now`, and, once that has reached `cap`, when
// enough of it is over seven days old to be under it again (ms): { spent, clears }, clears null when it hasn't, or when
// it never will by itself.
export function weekOf(costs, cap, now) {
  const recent = costs.filter(c => c.ended > now - WEEK_MS && c.ended <= now).sort((a, b) => a.ended - b.ended);
  const spent = recent.reduce((s, c) => add(s, c.cost_usd), 0);
  if (cap === null || spent < cap) return { spent, clears: null };
  let left = spent;
  for (const c of recent) { left = add(left, -c.cost_usd); if (left < cap) return { spent, clears: c.ended + WEEK_MS }; }
  return { spent, clears: null };
}

// Initiative `it`'s budget (`it` as readInitiatives gives it), with `tickets` every ticket (parsed), at `now`, as
// `speck status --json` gives it: { weekly_cost, hold_above, cost_usd, cap_usd, held, why, clears_at, usage,
// usage_unknown, average_usd, shipped }. `cost_usd` is what its work cost in the last seven days, `why` what holds it
// and `clears_at` when it clears (ISO, or null when it won't by itself).
export function budgetView(repo, cfg, it, tickets, now = Date.now(), readings = null) {
  const runs = runsOf(repo), own = tickets.filter(t => linked(t, it.id)), cap = num(it.budget?.weekly_cost), above = num(it.budget?.hold_above);
  const { spent, clears: at } = weekOf(costsOf(repo, runs, it.id, own), cap, now), why = [], clears = [];
  if (cap !== null && spent >= cap) {
    why.push(`its work has cost ${dollars(spent)} in the last seven days, and budget.weekly_cost is ${dollars(cap)}`);
    clears.push(at);
  }
  const usage = budgetAgents(cfg, it).map(a => agentUsage(a, readings ?? readUsage(repo), now));
  if (above !== null) for (const u of usage.filter(x => x.known && x.weekly > above)) {
    why.push(`${u.agent}'s weekly usage is ${u.weekly}% used, above budget.hold_above of ${above}%`);
    clears.push(u.resets_at ? Date.parse(u.resets_at) : null);
  }
  const held = why.length > 0, clearsAt = held && clears.every(c => c !== null) ? new Date(Math.max(...clears)).toISOString() : null;
  return { weekly_cost: cap, hold_above: above, cost_usd: cents(spent), cap_usd: cap, held, why: held ? why.join('; ') : null, clears_at: clearsAt, usage, usage_unknown: usage.filter(u => !u.known).map(u => u.agent), ...shippedAverage(runs, own) };
}

// When budget `b` clears, in words.
export const clearsText = b => (b.clears_at ? `it clears at ${utc(Date.parse(b.clears_at))}` : `it doesn't clear by itself: ${b.why?.includes('budget.weekly_cost') ? 'raise or clear budget.weekly_cost' : 'it clears once the weekly window resets'}`);
// What a ticket of a held initiative `id` waits for, as speck run and `speck status --json` say it.
export const budgetWaitText = (id, b) => `initiative "${id}"'s budget holds its new work: ${b.why}, so ${clearsText(b)}`;
// A ready ticket's wait for its initiative's budget, as speck run records it ({ kind, why }), or null.
export const budgetWait = t => (typeof t?.budget_wait === 'string' && t.budget_wait ? { kind: 'budget', why: t.budget_wait } : null);

// Gives each ticket entry of `entries` (`speck status --json`'s) its budget_wait: what it waits for while it's ready and
// its initiative's budget holds it, otherwise null. Returns `view`, the initiatives. 0809: `total` is what the project's
// weekly total holds all new work with (projectHold's), or null, and a ticket held by both waits for both.
export function withBudgetWaits(entries, view, total = null) {
  const held = new Map(view.filter(i => i.budget?.held).map(i => [i.id, i.budget]));
  for (const e of entries) e.budget_wait = e.status !== 'ready' ? null : [held.has(e.initiative) ? budgetWaitText(e.initiative, held.get(e.initiative)) : '', total?.text].filter(Boolean).join('. ') || null;
  return view;
}

// Budget `b` in a line, for `speck status` and `speck initiative show`.
export function budgetLine(b) {
  if (!b) return '';
  const parts = [`Budget: ${dollars(b.cost_usd)} in the last seven days${b.cap_usd === null ? ', no cap' : ` of ${dollars(b.cap_usd)}`}`];
  if (b.hold_above !== null) parts.push(`held above ${b.hold_above}% weekly usage`);
  parts.push(b.held ? `held: ${b.why}, so ${clearsText(b)}` : 'not held');
  if (b.usage_unknown.length) parts.push(`usage unknown for ${b.usage_unknown.join(' and ')}, so budget.hold_above holds nothing for ${b.usage_unknown.length === 1 ? 'it' : 'them'}`);
  return parts.join(' · ');
}

const ago = (iso, now) => { const h = Math.floor((now - Date.parse(iso)) / 36e5); return h < 1 ? 'under an hour ago' : h < 48 ? `${h} hour${h === 1 ? '' : 's'} ago` : `${Math.floor(h / 24)} days ago`; };
// What `speck owner budget` prints, and a round's brief gives, for initiative `id` with budget `b`.
export function budgetText(id, b, now = Date.now()) {
  const usage = b.usage.flatMap(u => [
    `  ${u.agent} (${u.roles.map(r => (r === 'owner' ? 'the owner\'s agent' : 'the builder')).join(' and ')}): ${u.read_at ? `read ${ago(u.read_at, now)}` : 'no reading'}${u.known ? '' : `, unknown: ${u.why}`}`,
    ...u.windows.map(w => `    ${NAMES[w.name] ?? w.name}: ${w.used_percent === null ? '?' : w.used_percent}% used, ${w.resets_at ? `resets ${utc(Date.parse(w.resets_at))}` : 'reset time unknown'}`),
  ]);
  return [
    `Budget of initiative "${id}":`,
    `  Cost in the last seven days: ${dollars(b.cost_usd)}${b.cap_usd === null ? ', with no cap (budget.weekly_cost is blank)' : ` of its cap, ${dollars(b.cap_usd)} (budget.weekly_cost)`}`,
    `  Average cost of a shipped ticket: ${b.average_usd === null ? 'not known yet' : `${dollars(b.average_usd)}, over ${b.shipped} shipped`}`,
    `  Held above: ${b.hold_above === null ? 'nothing (budget.hold_above is blank)' : `${b.hold_above}% of the weekly usage window (budget.hold_above)`}`,
    'Usage windows:', ...usage,
    b.held ? `Held: ${b.why}, so ${clearsText(b)}. Until then, speck owner ready refuses and speck run starts no round and no build of its tickets.` : 'Not held.',
  ].join('\n');
}
