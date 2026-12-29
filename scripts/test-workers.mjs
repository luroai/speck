// The machine's test workers. A test command with {workers} in it gets a share of one budget every project of yours on
// this machine draws on, so the test runs going at once never start more test processes than the machine has cores
// for. Without it, each run takes every core, and four runs at once each take four times as long and fail tests that
// only fail on a busy machine. A run's share is kept in ~/.config/speck/test-workers while it runs.
//
// Three kinds of run share the budget. A small run (a `speck test --files` run of a few files) takes a few workers, and
// with a budget of 5 or more some are kept back for one, so a build's quick check can start beside a whole suite. A big
// run (a suite, or many files) takes what's free of the rest once that's at least half of it, a ship's first: so one at
// a time, or two with half each. The full suite speck run runs on the base branch is a background run: it takes half a
// big run's share, leaving the other half for a ship or a build that comes while it runs, and starts only when no big
// run is waiting.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { SpeckError } from './core.mjs';
import { homeSettingsDir, machineTestWorkers } from './home-settings.mjs';

export const WORKERS = '{workers}';
export const usesWorkers = cmd => String(cmd ?? '').includes(WORKERS);
// While a run holds a share, its tests run with these: how many workers it got, and the folder its share is kept in, so
// a test run those tests start in turn takes no share of its own (it would wait for the one it runs in).
export const WORKERS_ENV = 'SPECK_TEST_WORKERS', WORKERS_DIR_ENV = 'SPECK_TEST_WORKERS_DIR';
// What a test run started inside another gets, on top of the outer run's share.
export const NESTED_WORKERS = 2;

// A `speck test --files` run of at most this many files is a small run.
export const SMALL_FILES = 40;
// A background run that has waited this long goes ahead of big runs that came after it, so a busy day can't keep the
// full suite from ever running.
export const BACKGROUND_PATIENCE_MS = 10 * 60 * 1000;

const POLL_MS = 250;
const PLACE_MS = 3 * 60 * 1000;
const sleep = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const readJson = file => { try { const v = JSON.parse(fs.readFileSync(file, 'utf8')); return v && typeof v === 'object' ? v : null; } catch { return null; } };

// The folder the shares are kept in, '' when there's no home folder: then nothing is shared and every run gets its most.
export const workersDir = () => { const d = homeSettingsDir(); return d ? path.join(d, 'test-workers') : ''; };

// How many test workers this machine's runs share: machine_test_workers when you've set it, otherwise one fewer than
// its cores, leaving one for everything else.
export function workerBudget(cores = os.availableParallelism()) {
  return machineTestWorkers() ?? Math.max(cores - 1, 1);
}

// The workers kept back for small runs, and the most the big and background runs hold between them. A fifth of the
// budget is kept back, and from a budget of 5 at least SMALL_MIN, so a small run can start on them. With fewer than 5,
// none are.
const SMALL_MIN = 2; // what a small run of two or more files needs to start
const reserveOf = budget => (budget < 5 ? 0 : Math.max(Math.floor(budget / 5), SMALL_MIN));
const bigShare = budget => Math.max(budget - reserveOf(budget), 1);

// What a run asks for: { kind, rank, min, max }. `files` is how many test files a --files run names (null for a whole
// suite), `lane` 'full' for the full suite on the base branch, `priority` 'ship' for a ship's run. A lower rank goes first.
export function workerRequest(budget, { files = null, lane = '', priority = '' } = {}) {
  const big = bigShare(budget);
  if (lane === 'full') { const n = Math.max(Math.floor(big / 2), 1); return { kind: 'background', rank: 2, min: n, max: n }; }
  if (Number.isInteger(files) && files >= 1 && files <= SMALL_FILES)
    return { kind: 'small', rank: 1, min: Math.min(files, SMALL_MIN, budget), max: Math.min(files, Math.max(SMALL_MIN, Math.ceil(budget * 0.4)), budget) };
  return { kind: 'big', rank: priority === 'ship' ? 0 : 1, min: Math.max(Math.ceil(big / 2), 1), max: big };
}

// How many workers the waiting run `me` may take now, 0 to keep waiting, given every run's entry in `entries` (me
// included), each { id, kind, rank, seq, min, max, granted }, granted being 0 while it waits.
//   - Big and background runs start in order of rank, then of who came first, and hold no more than the big share
//     between them. A big run takes what's free of it, and waits while that's under half: so two go at once only with
//     half each, as when one started beside the background run. A big run that could have its share but for small runs
//     in the way waits for them to end rather than start with less, and meanwhile small runs take only what's kept back
//     for them.
//   - Small runs go in the order they came, taking what's free.
export function grantFor(me, entries, budget, now = Date.now()) {
  const reserve = reserveOf(budget), big = bigShare(budget);
  const holders = entries.filter(e => e.granted > 0), waiters = entries.filter(e => !(e.granted > 0));
  const used = holders.reduce((n, e) => n + e.granted, 0), free = budget - used;
  const bigUsed = holders.filter(e => e.kind !== 'small').reduce((n, e) => n + e.granted, 0), smallUsed = used - bigUsed;
  const rank = e => (e.kind === 'background' && now - e.seq >= BACKGROUND_PATIENCE_MS ? 1 : e.rank);
  const before = (a, b) => rank(a) - rank(b) || a.seq - b.seq || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const ahead = waiters.filter(w => w.id !== me.id && (w.kind === 'small') === (me.kind === 'small') && before(w, me) < 0);
  if (ahead.length) return 0;
  const sized = w => Math.min(w.max, big - bigUsed);
  if (me.kind !== 'small') { const n = sized(me); return n >= me.min && free >= n ? n : 0; }
  // The first big run in line, when the big share has room for it, is waiting only for small runs to end.
  const next = waiters.filter(w => w.kind !== 'small').sort(before)[0];
  const allowed = next && sized(next) >= next.min ? Math.max(reserve - smallUsed, 0) : free;
  const n = Math.min(me.max, allowed, free);
  return n >= me.min ? n : 0;
}

const entryFile = (dir, id) => path.join(dir, `w.${id}.json`);
const placeFile = (dir, key) => path.join(dir, `place.${crypto.createHash('sha256').update(key).digest('hex').slice(0, 32)}.json`);

// Whether the share `me` has written fits beside the other runs' as they stand: within the budget, and for a big or
// background run, within the big share.
export function fits(me, others, budget) {
  const used = others.reduce((n, e) => n + Math.max(e.granted, 0), 0);
  const bigUsed = others.filter(e => e.kind !== 'small').reduce((n, e) => n + Math.max(e.granted, 0), 0);
  return used + me.granted <= budget && (me.kind === 'small' || bigUsed + me.granted <= bigShare(budget));
}

// Every run's entry in the folder. One whose run has ended without removing it is removed, when `held` says so: its
// process has died and no tests of its run are running. A waiting run's entry is asked about the same way as a running
// one's, since by now it may have taken its share and started its tests: `held` goes by the run, not by what was read.
function liveEntries(dir, held) {
  const out = [];
  for (const f of fs.readdirSync(dir)) {
    if (!/^w\.[0-9a-f-]+\.json$/.test(f)) continue;
    const file = path.join(dir, f), text = (() => { try { return fs.readFileSync(file, 'utf8'); } catch { return null; } })();
    if (text === null) continue;
    let e = null;
    try { e = JSON.parse(text); } catch { /* not an entry */ }
    const ok = e && typeof e === 'object' && typeof e.id === 'string' && Number.isFinite(e.seq) && Number.isInteger(e.min) && Number.isInteger(e.max) && Number.isInteger(e.granted);
    if (!ok || !held(text)) { fs.rmSync(file, { force: true }); continue; }
    out.push(e);
  }
  return out;
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// What a waiting run says once: what it needs, and which runs hold workers now.
function waitingSays(me, entries, budget) {
  const going = entries.filter(e => e.granted > 0).map(e => `${plural(e.granted, 'worker')} in ${e.cwd}`);
  const needs = me.min === me.max ? String(me.min) : `${me.min} to ${me.max}`;
  return `Waiting for test workers on this machine: this run needs ${needs} of its ${budget}, and ${going.length ? `${going.join('; ')} ${going.length === 1 ? 'is' : 'are'} in use` : 'another run is ahead of it'}. This run starts when enough are free.`;
}

// Takes this run's share of the machine's test workers, waiting until it can have it, and returns { workers, dir,
// release }. `want` is a workerRequest; `who` is { pid, cwd, run, runs }, what the entry records so a share is held for
// as long as its tests run (see `held`, which is given an entry's text). giveUp, when given, is { at, error, key }: at
// `at` (a time in ms) the run stops waiting and throws error(), and a run with the same key that comes within a few
// minutes takes its place in line back, so giving up and running the same command again loses no ground.
export function takeWorkers(want, who, { held, giveUp = null, say = console.log, budget = workerBudget(), dir = workersDir(), now = Date.now } = {}) {
  if (!dir) return { workers: want.max, dir: '', release: () => {} };
  try { fs.mkdirSync(dir, { recursive: true }); }
  catch (e) { throw new SpeckError(`Can't make ${dir}, where this machine's test workers are shared out (${e.message}). Make it writable, then run this again.`); }
  const id = crypto.randomUUID(), file = entryFile(dir, id);
  const place = giveUp?.key ? placeFile(dir, giveUp.key) : '';
  let seq = now();
  if (place) { const kept = readJson(place); if (kept && Number.isFinite(kept.seq) && kept.until > now()) seq = Math.min(seq, kept.seq); fs.rmSync(place, { force: true }); }
  const me = { id, ...who, kind: want.kind, rank: want.rank, min: Math.min(want.min, budget), max: Math.min(want.max, budget), seq, granted: 0 };
  const write = () => { const tmp = `${file}.tmp`; fs.writeFileSync(tmp, JSON.stringify(me)); fs.renameSync(tmp, file); };
  write();
  let said = false;
  try {
    for (;;) {
      const entries = liveEntries(dir, held);
      if (!entries.some(e => e.id === id)) { write(); entries.push({ ...me }); } // cleared by mistake: back in line
      const n = grantFor(me, entries, budget, now());
      if (n > 0) {
        // No lock is held: the share is written, then checked against every other run's as they stand now. Of runs
        // that take at once, the one that wrote last reads the others' after they wrote theirs, so shares that don't
        // fit together are never all kept: a run that finds they don't gives its own back and tries again.
        me.granted = n; write();
        if (fits(me, liveEntries(dir, held).filter(e => e.id !== id), budget)) break;
        me.granted = 0; write();
      } else if (!said) { say(waitingSays(me, entries, budget)); said = true; }
      if (giveUp && now() >= giveUp.at) {
        if (place) fs.writeFileSync(place, JSON.stringify({ seq, until: now() + PLACE_MS }));
        throw giveUp.error();
      }
      sleep(POLL_MS * (0.5 + Math.random()));
    }
  } catch (e) { fs.rmSync(file, { force: true }); throw e; }
  return { workers: me.granted, dir, release: () => fs.rmSync(file, { force: true }) };
}
