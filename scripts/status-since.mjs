// 0783: since when each ticket in play has had its status, for the full-screen board at /board. speck records when a
// ticket was blocked, approved or began its review rounds; any other status runs from the commit that gave it, or, until
// that's committed, from when its file changed. The panel gives them at /api/status-times, only when that page asks, so the
// board every page gets, and speck status, cost nothing more.
import fs from 'node:fs';
import path from 'node:path';
import { sh, worktreeList, ticketRounds } from './core.mjs';

const IN_PLAY = ['draft', 'ready', 'building', 'reviewing', 'blocked', 'approved'];
const time = v => { const n = typeof v === 'string' ? Date.parse(v) : NaN; return Number.isFinite(n) ? n : null; };

// The commits that changed the status line of each of `files` in the checkout `dir`, newest first: file → [{ status, at }].
// One whose status is the one before it, such as a change to the comment beside it, isn't a change of status.
function statusCommits(dir, files) {
  const r = sh('git', ['-c', 'core.quotePath=false', 'log', '--no-show-signature', '--format=%x00%cI', '-G^status:', '-p', '-U0', '--relative', '--no-renames',
    '--no-color', '--no-ext-diff', '--no-textconv', '--src-prefix=a/', '--dst-prefix=b/', 'HEAD', '--', ...files], { cwd: dir });
  const found = new Map();
  if (r.status !== 0) return found;
  for (const commit of r.stdout.split('\0').slice(1)) {
    const at = time(commit.slice(0, commit.indexOf('\n')));
    for (const diff of commit.split(/^diff --git /m).slice(1)) {
      const file = diff.match(/^\+\+\+ b\/(.*?)\t?$/m)?.[1], status = diff.match(/^\+status:[ \t]*["']?([a-z]+)/m)?.[1];
      if (!file || !status || at === null) continue;
      const all = found.get(file) ?? [];
      if (all.at(-1)?.status === status) all.at(-1).at = at; else all.push({ status, at });
      found.set(file, all);
    }
  }
  return found;
}

// Each checkout's last answer, by its folder, kept while its commit and the files asked about stay the same, so a board
// read for anything else, such as a build's log growing, starts no git for it.
const commits = new Map();
// When a status not committed yet was first seen, by the ticket's file, so editing the file again doesn't start it afresh.
const uncommitted = new Map();

function sinceOf(t, dir, history) {
  if (t.status === 'blocked' && time(t.blocked_at) !== null) return time(t.blocked_at);
  if (t.status === 'approved' && time(t.approved) !== null) return time(t.approved);
  const file = path.join(dir, t.path), committed = history[0]?.status === t.status, before = history[committed ? 1 : 0];
  if (t.status === 'reviewing') {
    // speck review sets it as its round is saved, and the builder commits it later.
    const saved = ticketRounds(fs.readFileSync(file, 'utf8')).rounds.map(r => time(r?.meta?.saved_at)).filter(at => at !== null && (!before || at >= before.at));
    if (saved.length) return Math.min(...saved, ...(committed ? [history[0].at] : []));
  }
  if (committed) return history[0].at;
  const key = `${t.status} ${before?.at}`, had = uncommitted.get(file);
  if (had?.key === key) return had.at;
  const at = Math.floor(fs.statSync(file).mtimeMs);
  uncommitted.set(file, { key, at });
  return at;
}

// When each of the board's `tickets` (statusData's) in play got its status: id → { status, since }, since being null when
// that can't be read. The status is there so the page never shows a time for another one.
export function statusTimes(repo, tickets) {
  const inPlay = t => !!t && IN_PLAY.includes(t.status) && typeof t.path === 'string', dirOf = t => t.worktree || repo;
  const asked = new Map(); // checkout → its tickets' files
  for (const t of tickets) if (inPlay(t)) asked.set(dirOf(t), [...(asked.get(dirOf(t)) ?? []), t.path]);
  let heads = new Map();
  try { heads = new Map(worktreeList(repo).map(w => [w.path, w.head])); } catch { /* not a git checkout: no commits */ }
  for (const dir of commits.keys()) if (!asked.has(dir)) commits.delete(dir);
  for (const [dir, files] of asked) {
    let real = dir;
    try { real = fs.realpathSync(dir); } catch { /* gone: no commits */ }
    const head = heads.get(real) ?? null, key = head && `${head}\0${files.join('\0')}`;
    if (key && commits.get(dir)?.key === key) continue;
    let found = new Map();
    try { found = statusCommits(dir, files); } catch { /* no git, or the checkout has gone */ }
    commits.set(dir, { key, found });
  }
  return Object.fromEntries(tickets.filter(inPlay).map(t => {
    let at = null;
    try { at = sinceOf(t, dirOf(t), commits.get(dirOf(t)).found.get(t.path) ?? []); } catch { /* its file has just gone */ }
    return [String(t.id), { status: t.status, since: at === null ? null : new Date(at).toISOString() }];
  }));
}
