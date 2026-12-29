// 0808: whether a ticket changes what the project's director may do, its page or turning it on: both are the user's to
// decide, so such a ticket never ships by itself.
import { SpeckError, sh, git, isAncestor, parseConfig, ticketBranches, padId } from './core.mjs';
import { DIRECTOR_PAGE, directorOn } from './director-page.mjs';

const CONFIG = 'speck/config.yml';

// The base branch's newest commit that `branch` has: what differs since is the ticket's own, as what came in with a
// merge of the base branch is in that commit. A build may have merged the remote's base branch before the local one
// caught up with it, so the remote's counts too, when it's the newer of the two.
function baseIn(repo, base, branch) {
  const local = git(['merge-base', base, branch], repo).trim();
  const theirs = sh('git', ['merge-base', `${base}@{upstream}`, branch], { cwd: repo });
  const remote = theirs.status === 0 ? theirs.stdout.trim() : '';
  return remote && isAncestor(repo, local, remote) ? remote : local;
}

const pageAt = (repo, ref) => git(['ls-tree', ref, '--', DIRECTOR_PAGE], repo);
function onAt(repo, ref) {
  const r = sh('git', ['show', `${ref}:./${CONFIG}`], { cwd: repo });
  return r.status === 0 && directorOn(parseConfig(r.stdout));
}

// Why ticket `id` waits for the user to ship it, naming the file or the setting its branch changes, or '' when it
// changes neither or has no branch.
export function directorHold(repo, cfg, id) {
  const pad = padId(id);
  try {
    const [branch] = ticketBranches(repo, cfg, pad);
    if (!branch) return '';
    const from = baseIn(repo, cfg.base_branch, branch);
    const did = [pageAt(repo, from) !== pageAt(repo, branch) && `changes ${DIRECTOR_PAGE}`,
      !onAt(repo, from) && onAt(repo, branch) && `turns director on in ${CONFIG}`].filter(Boolean);
    return did.length ? `ticket ${pad} ${did.join(' and ')}, which is yours to decide` : '';
  } catch (e) {
    if (e instanceof SpeckError) return `speck couldn't tell whether ticket ${pad} changes ${DIRECTOR_PAGE} or turns director on in ${CONFIG}`; // so it waits for the user
    throw e;
  }
}

// The review packs' line saying so, or no lines.
export function directorHoldLines(repo, cfg, id) {
  const why = directorHold(repo, cfg, id);
  return why ? ['', `⚠️ This ticket ships only when you ship it: ${why}.`] : [];
}

// For speck run's queues: says why each approved ticket held for this waits, once each time it's approved.
export function holdSayer(say) {
  const said = new Set();
  return tickets => {
    for (const t of Array.isArray(tickets) ? tickets : []) {
      if (t.status !== 'approved') { said.delete(t.id); continue; }
      if (!t.director_hold || t.auto_ship_why !== t.director_hold || said.has(t.id)) continue;
      said.add(t.id);
      say(`${t.id} is approved and waits for you to ship it: ${t.director_hold}.`);
    }
  };
}
