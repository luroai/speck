// Whether a ticket's acceptance criteria are still the ones it was set ready with (0565): a ticket whose build changed
// them doesn't ship by itself, and its review pack shows what changed. 0802: unless, with watch: decide, a recorded
// decision came before every change to a low-risk ticket's.

import { SpeckError, sh, git, isAncestor, forkPoint, parseTicket, ticketBranches, padId } from './core.mjs';
import { cachedShipped } from './closed-board.mjs';
import { fixingOf } from './foreman.mjs';
import { wentWithLines } from './foreman-took.mjs';
import { letShip } from './director-ship.mjs'; // 0830

// Each acceptance criterion's full text without its number: a numbered line at the start of a line begins one, and
// the lines under it (wrapped text, nested lists) belong to it, so a multi-line criterion comes through whole.
export function criteriaText(lines = []) {
  const items = [];
  for (const line of lines.join('\n').replace(/<!--[\s\S]*?-->/g, '').split('\n')) {
    const m = line.match(/^\d+\.\s+(\S.*)$/);
    if (m) items.push([m[1]]);
    else if (items.length) items[items.length - 1].push(line);
  }
  return items.map(l => l.join('\n').replace(/\s+$/, ''));
}

// The ticket's sections as `ref` has them, or null when it has no such ticket. It's looked for by its id, so renaming
// its file doesn't hide it.
function sectionsAt(repo, ref, pad) {
  const name = git(['ls-tree', '-r', '--name-only', '--full-tree', ref, '--', 'speck/tickets/'], repo).split('\n').find(f => f.startsWith(`speck/tickets/${pad}-`) && f.endsWith('.md'));
  if (!name) return null;
  const shown = sh('git', ['show', `${ref}:${name}`], { cwd: repo });
  return shown.status === 0 ? parseTicket(shown.stdout).sections : null;
}
const criteriaIn = sections => sections && (sections['acceptance criteria'] ?? []);

// Which criteria differ. One whose words are still there is the same criterion, wherever it moved to. The rest are
// paired in order: both sides left is a changed one, and what's over was added or removed.
function changedCriteria(before, now) {
  const left = before.map((text, i) => ({ n: i + 1, text }));
  const fresh = now.map((text, i) => ({ n: i + 1, text })).filter(c => {
    const same = left.findIndex(b => b.text === c.text);
    if (same >= 0) left.splice(same, 1);
    return same < 0;
  });
  const paired = Math.min(left.length, fresh.length);
  return [
    ...fresh.slice(0, paired).map((c, i) => ({ n: c.n, change: 'changed', before: left[i].text, now: c.text })),
    ...fresh.slice(paired).map(c => ({ n: c.n, change: 'added', before: null, now: c.text })),
    ...left.slice(paired).map(c => ({ n: c.n, change: 'removed', before: c.text, now: null })),
  ];
}

// A section's lines as one text, without the spaces at the ends of lines.
const text = lines => lines.map(l => l.replace(/\s+$/, '')).join('\n');
export const criteriaNow = lines => text(lines ?? []).trim(); // 0830: a ticket's section as criteriaChange's `now` gives it

// The commit a branch started from: the parent of the oldest commit on its own line. Merging the base branch in later
// doesn't move it, as it does the merge-base. A branch with no commits of its own left has been merged: forkPoint knows.
function branchStart(repo, base, branch) {
  const own = git(['rev-list', '--first-parent', branch, '--not', base], repo).split('\n').filter(Boolean);
  return own.length ? `${own.at(-1)}^` : forkPoint(repo, base, branch);
}

// What changed in the ticket's Acceptance criteria section, between the base branch where its branch started and its
// branch, or null when nothing did or there's nothing to compare: no branch, or no copy of the ticket on either side,
// as for a ticket that isn't being built. Ends of lines aside, any difference counts, even one that leaves every
// criterion's words alone, when `items` is empty.
export function criteriaChange(repo, cfg, id) {
  const pad = padId(id);
  try {
    const [branch] = ticketBranches(repo, cfg, pad);
    if (!branch) return null;
    const was = criteriaIn(sectionsAt(repo, branchStart(repo, cfg.base_branch, branch), pad)), is = criteriaIn(sectionsAt(repo, branch, pad));
    if (!was || !is) return null;
    if (text(was) === text(is)) return null;
    const clean = lines => criteriaText(lines).map(c => text(c.split('\n')));
    return { before: text(was).trim(), now: text(is).trim(), items: changedCriteria(clean(was), clean(is)) };
  } catch (e) {
    if (e instanceof SpeckError) return null; // git can't say: ship and the pack report any real trouble themselves
    throw e;
  }
}

// 0802: whether a recorded decision covers every change to ticket `t`'s criteria, so that they don't stop it shipping by
// itself: watch is decide, it's low risk, and each commit on its branch's own line that changed the section comes after
// one that added a "Went with the recommendation" line to its Notes. What came in with a merge of the base branch isn't its
// own, neither a line nor criteria taken just as the base branch had them; criteria a merge left otherwise are.
export function criteriaDecided(repo, cfg, t) {
  if (fixingOf(cfg) !== 'decide' || t.fm.risk !== 'low') return false;
  const pad = padId(t.fm.id);
  try {
    const [branch] = ticketBranches(repo, cfg, pad);
    if (!branch) return false;
    const start = branchStart(repo, cfg.base_branch, branch);
    const commits = git(['log', '--first-parent', '--reverse', '--format=%H %P', `${start}..${branch}`, '--', `:(top,glob)speck/tickets/**/${pad}-*.md`], repo).split('\n').filter(Boolean).map(l => l.split(' '));
    const at = ref => {
      const s = sectionsAt(repo, ref, pad);
      return { criteria: s && text(criteriaIn(s)), went: (s?.notes ?? []).filter(l => wentWithLines([l]).length) };
    };
    const fromBase = (now, merged) => merged.some(p => isAncestor(repo, p, cfg.base_branch) && at(p).criteria === now.criteria);
    let before = at(start), decided = false;
    for (const [sha, ...parents] of commits) {
      const now = at(sha);
      if (now.criteria !== before.criteria && !decided && !fromBase(now, parents.slice(1))) return false;
      if (parents.length === 1 && now.went.some(l => !before.went.includes(l))) decided = true;
      before = now;
    }
    return decided;
  } catch (e) {
    if (e instanceof SpeckError) return false; // it can't be told, so it waits for the user
    throw e;
  }
}

// 0802: whether ticket `t`'s criteria changed in a way that holds it back from shipping by itself. 0830: not when the
// project's director and a second agent let it ship with them.
export function criteriaHeld(repo, cfg, t) {
  const change = criteriaChange(repo, cfg, t.fm.id);
  return change !== null && !criteriaDecided(repo, cfg, t) && !letShip(repo, cfg, t.fm.id, change);
}

// 0568: whether a shipped ticket's criteria, `now`, differ from the ones it started with. Its branch has gone, but the
// commit speck start made is in the base branch's history, so the criteria are read from just before it. false when
// there's no such commit, as for a pull request that was squashed.
// 0721: kept by the base tip and the criteria text, so an idle check starts no git for an unchanged done ticket.
export function shippedCriteriaChanged(repo, cfg, id, now = []) {
  const pad = padId(id), body = text(Array.isArray(now) ? now : []);
  return cachedShipped(repo, cfg.base_branch, pad, body,
    () => { try { return git(['rev-parse', '--verify', '-q', cfg.base_branch], repo).trim(); } catch { return ''; } },
    () => {
      try {
        const start = git(['log', '-1', '--format=%H', `--grep=^speck(${pad}): start$`, cfg.base_branch], repo).trim();
        const was = start ? criteriaIn(sectionsAt(repo, `${start}^`, pad)) : null;
        return !!was && text(was) !== body;
      } catch (e) {
        if (e instanceof SpeckError) return false;
        throw e;
      }
    });
}

// 0588: each change in `change`, as criteriaChange gives it: the criterion's number (null for one that names no criterion), the
// kind of change, and its text when set ready and now. A change that leaves every criterion's words alone is the whole
// section, before and now. Null when it's null.
export const criteriaChanges = change => (!change ? null : change.items.length ? change.items : [{ n: null, change: 'order or layout', before: change.before, now: change.now }]);

const cell = text => (text === null || text === '' ? '(none)' : text.replace(/\s*\n\s*/g, ' ').replace(/\|/g, '\\|'));

// The review pack's Criteria changed part for `change`, or no lines when it's null. 0802: `decided` when a recorded
// decision covers it (criteriaDecided), and `ships` when nothing else stops the ticket shipping by itself. 0830: `agreed` is both
// answers (letShip) when the director and a second agent let it ship.
export function criteriaChangedLines(change, { decided = false, ships = false, agreed = null } = {}) {
  if (!change) return [];
  const rows = criteriaChanges(change).map(c => [c.n ?? '', c.change, c.before, c.now]);
  return ['', '### Criteria changed', `These aren't the acceptance criteria this ticket was set ready with${agreed ? `. The project's director and a second agent${agreed.second.called ? `, ${agreed.second.called},` : ''} let it ship with them, ${ships ? "so it still ships by itself once it's approved." : "so that isn't what stops it shipping by itself: something else does."}` : !decided ? ", so it doesn't ship by itself."
    : `. They changed after a recorded decision to go with a recommendation, ${ships ? "so it still ships by itself once it's approved." : "so that isn't what stops it shipping by itself: something else does."}`}`, '',
    ...(agreed ? [`- The second agent's reason: ${agreed.second.why}`, `- The director's reason: ${agreed.director.why}`, ''] : []),
    '| # | Change | Set ready with | Now |', '|---|---|---|---|',
    ...rows.map(([n, what, before, now]) => `| ${n} | ${what} | ${cell(before)} | ${cell(now)} |`)];
}
