// speck pack: the review pack, and the review totals the delivery log shares.

import { RISKY, SpeckError, sh, git, findRepoRoot, loadConfig, findTicket, parseTicket, lintTicket, changedLines, branchChangedLines, forkPoint, ticketBranches, contentLines, repoPath, roundTokenCount } from './core.mjs';
import { ticketsRounds, NO_INSPECT, mergeRun, ordinaryRounds, whoAllowed, allowedGroups } from './review.mjs';
import { picturesLines, panelPictures } from './pictures.mjs';
import { documentLines, panelDocuments } from './output.mjs';
import { criteriaChange, criteriaChangedLines, criteriaDecided } from './criteria-changed.mjs'; import { letShip } from './director-ship.mjs'; // 0830
import { autoShipBlocker } from './ship.mjs';
import { directorHoldLines } from './director-hold.mjs';
import { unreceiptedRounds } from './receipts.mjs';
import { standInWords } from './review-stand-in.mjs';
import { leftChecks } from './app-check.mjs';
import { runningApp } from './app.mjs';

// Whether a round continued the reviewer's session or started fresh. Command rounds record it. Codex rounds resume
// whenever an earlier round saved a session, so that rule gives theirs.
function sessionLabel(r, earlier) {
  if (r.meta.session) return `${r.meta.session} session`;
  if (r.meta.round === 1) return 'fresh session';
  if (r.meta.reviewer === 'codex') return earlier.some(p => p.meta.thread_id) ? 'continued session' : 'fresh session';
  return 'session not recorded';
}

// How many rounds there were, how many of them re-reviewed a merge of the base branch and which was an extra round
// past max_review_rounds (0242), and which you or speck allowed past it (0680, 0801), for the pack and the delivery log.
export function roundsLine(all) {
  const merges = all.length - ordinaryRounds(all);
  const extra = all.find(r => r.meta.extra);
  const allowed = allowedGroups(all).map(({ who: by, rounds: n }) => `, ${n.length === 1 ? `round ${n[0]} a round` : `rounds ${n.slice(0, -1).join(', ')} and ${n.at(-1)} rounds`} ${by} allowed`).join('');
  return `Review rounds: ${all.length}${merges ? `, ${merges} of them ${merges === 1 ? 'a merge round' : 'merge rounds'}` : ''}${extra ? `, round ${extra.meta.round} an extra round` : ''}${allowed}`;
}

export const who = m => `${m.reviewer}, model ${m.reviewer_model || 'default'}, effort ${m.reviewer_effort || 'default'}`;
// 0649: and, for a round that ran on a stand-in, that it did and why.
const ranOn = m => { const stood = standInWords(m); return stood ? `${who(m)}, ${stood}` : who(m); };

// The reviewer tokens and elapsed time, worded for both the review pack and the delivery log. The time runs to `end`,
// or else to the ticket's approval, so a pack read later leaves out the wait to ship it (0215), or else to now.
// 0553: each round's tokens counted as it saved them, as speck status --json and the panel count them (0546).
export function reviewTotals(t, all, end) {
  const tokens = all.reduce((n, r) => n + roundTokenCount(r), 0);
  const started = t.fm.started ? new Date(t.fm.started) : null;
  const approved = t.fm.approved ? new Date(t.fm.approved) : null;
  const until = end || (approved && !isNaN(approved) ? approved : new Date());
  return {
    tokens: tokens.toLocaleString('en-GB'),
    elapsed: started ? `Elapsed since build started: ${Math.round((until - started) / 60000)} min` : 'Elapsed: not recorded',
  };
}

// The ticket and its changes, wherever the pack is run from. On the ticket's branch: this checkout, uncommitted work
// included. Elsewhere, while the branch exists: the branch's committed changes, and its copy of the ticket, which holds
// the review rounds. Once the branch is gone: this checkout's ticket, and no changes (diff is null).
function packSource(repo, cfg, id) {
  const t = findTicket(repo, id);
  const names = ticketBranches(repo, cfg, id);
  if (names.length > 1)
    throw new SpeckError(`Found ${names.length} branches for ticket ${t.fm.id} (${names.join(', ')}). Delete the extra ones, then run this again.`);
  const branch = names[0];
  if (!branch) return { t, diff: null };
  if (git(['branch', '--show-current'], repo).trim() === branch)
    return { t, diff: changedLines(repo, cfg.base_branch, forkPoint(repo, cfg.base_branch, branch)) };
  const shown = sh('git', ['show', `${branch}:${repoPath(repo, t.file)}`], { cwd: repo });
  return { t: shown.status === 0 ? { file: t.file, ...parseTicket(shown.stdout) } : t, diff: branchChangedLines(repo, cfg.base_branch, branch) };
}

// The risk lines about the ticket's changes. Without its branch, the changed lines are the figure \`speck close\`
// recorded in the delivery log at approval, and the sensitive files can't be listed.
function changeLines(t, cfg, diff) {
  const label = 'Changed lines (excluding tests and lockfiles)';
  if (diff) {
    const risky = diff.files.map(f => f.file).filter(f => RISKY.test(f));
    return [risky.length ? `- Sensitive files touched: ${risky.map(f => `\`${f}\``).join(', ')}` : '- No sensitive file patterns touched',
      `- ${label}: ${diff.total} (limit ${cfg.limits.max_changed_lines})`];
  }
  const recorded = contentLines(t.sections['delivery log']).map(l => l.match(/^- Changed lines: (\d+)\b/)).find(Boolean);
  return ["- Sensitive files touched: can't be listed, because the ticket's branch no longer exists",
    recorded ? `- ${label}: ${recorded[1]}, as recorded at approval (limit ${cfg.limits.max_changed_lines})`
      : `- ${label}: not available, because the ticket's branch no longer exists and its delivery log has no figure`];
}

// What the reviewer was told about the tests in round `r`, as its summary of the test output said (0209): none when the
// round recorded nothing, because its test output wasn't TAP or it was recorded before speck kept this.
function testsLines(r) {
  const t = r.meta.tests;
  if (!t || !Number.isInteger(t.failing) || !Array.isArray(t.second_try)) return [];
  const again = t.second_try.length;
  return ['', '### Tests',
    `- Test output the reviewer was given in round ${r.meta.round}: ${t.failing} failing ${t.failing === 1 ? 'test' : 'tests'}${again ? `, ${again} passed on a second try` : ''}`,
    ...(again ? [`- Passed on a second try: ${t.second_try.map(n => `\`${n}\``).join(', ')}`] : [])];
}

// 0629: which rounds have no matching receipt, so `speck ship --auto` won't ship the ticket by itself on them.
function receiptLines(repo, t, all, plain) {
  const missing = unreceiptedRounds(repo, t.fm.id, all);
  if (!missing.length) return [];
  const list = missing.length === 1 ? `round ${missing[0]}` : `rounds ${missing.slice(0, -1).join(', ')} and ${missing.at(-1)}`;
  return ['', plain
    ? `Review ${list} ${missing.length === 1 ? "wasn't" : "weren't"} recorded by speck's own run of the reviewer, or ${missing.length === 1 ? 'was' : 'were'} changed since, so it won't ship by itself.`
    : `⚠️ No matching review receipt for ${list}: not recorded by speck's own run of the reviewer, or changed in the ticket since`];
}

// The Criteria changed part (0565). 0802: with whether the ticket ships by itself all the same.
function criteriaLines(repo, cfg, t) {
  const change = criteriaChange(repo, cfg, t.fm.id), decided = change !== null && criteriaDecided(repo, cfg, t), agreed = decided ? null : letShip(repo, cfg, t.fm.id, change);
  return criteriaChangedLines(change, { decided, agreed, ships: (decided || !!agreed) && autoShipBlocker(repo, cfg, t.fm.id, t) === '' });
}

// What reviewPack and plainPack refuse with for a ticket that has no review rounds, so the panel can tell it apart.
export const NO_ROUNDS = 'No review rounds recorded.';

// `pictures: false` leaves out the pictures the builder took (0294), and `documents: false` a task's files
// (0354), for the panel, which shows them itself.
export function reviewPack(repo, id, { pictures = true, documents = true } = {}) {
  const cfg = loadConfig(repo);
  const { t, diff } = packSource(repo, cfg, id);
  const all = ticketsRounds(repo, t);
  const last = all[all.length - 1];
  if (!last) throw new SpeckError(NO_ROUNDS);
  const v = last.verdict;
  const ac = lintTicket(t, cfg).acceptanceCriteria;
  const icon = { pass: '✅', fail: '❌', unclear: '⚠️' };
  const findings = all.flatMap(r => r.verdict.findings.map(f => ({ ...f, round: r.meta.round })));
  const latest = new Map(findings.map(f => [f.id, f]));
  const { tokens, elapsed } = reviewTotals(t, all);
  const blind = all.filter(r => r.meta.sandbox_ok === false);
  const lines = [
    `## ${t.fm.id} · ${t.fm.title}`,
    `**Verdict:** ${v.verdict === 'approve' ? '✅ Approved by reviewer' : `⛔ ${v.verdict}`} (${ranOn(last.meta)}, ${last.meta.merge ? `merge round ${mergeRun(all)} of ${cfg.limits.max_merge_rounds}` : `round ${ordinaryRounds(all)} of ${cfg.limits.max_review_rounds}${last.meta.extra ? ', an extra round' : ''}${last.meta.allowed ? `, a round ${whoAllowed(last.meta)} allowed` : ''}`})`,
    ...(blind.length ? ['', ...blind.map(r => `${NO_INSPECT} (round ${r.meta.round})`)] : []),
    ...receiptLines(repo, t, all, false),
    ...directorHoldLines(repo, cfg, t.fm.id), // 0808
    '', `**Summary:** ${v.summary}`,
    ...leftLines(t),
    ...documentLines(repo, t, { links: documents }), // 0359: a task's result first, before the criteria
    ...criteriaLines(repo, cfg, t), // 0565
    '', '### Acceptance criteria', '| # | Criterion | Result | Evidence |', '|---|---|---|---|',
    ...v.criteria.map(c => `| ${c.id} | ${(ac[c.id - 1] || '').replace(/^\d+\.\s+/, '').replace(/\|/g, '\\|')} | ${icon[c.status] || c.status} | ${c.evidence.replace(/\n/g, ' ').replace(/\|/g, '\\|')} |`),
    ...(pictures ? picturesLines(repo, t.fm.id) : []),
    '', '### Risk', `- Ticket risk: **${t.fm.risk}**`,
    ...changeLines(t, cfg, diff),
    ...testsLines(last),
    '', '### Review history',
    ...all.map((r, i) => {
      const f = r.verdict.findings;
      const open = f.filter(x => x.severity === 'blocking' && ['open', 'dispute_rejected'].includes(x.state)).length;
      const closed = f.filter(x => x.severity === 'blocking').length - open;
      return `- Round ${r.meta.round}${r.meta.merge ? ', merge round' : ''}${r.meta.extra ? ', extra round' : ''}${r.meta.allowed ? `, a round ${whoAllowed(r.meta)} allowed` : ''} (${ranOn(r.meta)}): **${r.verdict.verdict}**, ${open} open blocking, ${closed} resolved, ${f.filter(x => x.severity === 'minor').length} minor; ${sessionLabel(r, all.slice(0, i))}`;
    }),
    ...(latest.size ? ['', '<details><summary>Findings</summary>', '',
      ...[...latest.values()].map(f => `- **${f.id}** (${f.severity}, ${f.state}) \`${f.file}\`: ${f.issue}`), '', '</details>'] : []),
    '', '### Actuals',
    `- ${roundsLine(all)}`,
    `- Reviewer tokens: ${tokens}`,
    `- ${elapsed}`,
    '', '_Generated by speck. The merge decision is yours._',
  ];
  return lines.join('\n');
}

// 0679: each check in the app speck's agent left for you, above the ticket's changes.
const leftLines = t => {
  const left = leftChecks(t.sections.notes);
  return left.length ? ['', '### Left for you to check in the app', 'speck went with the recommendation without making these checks. Shipping it is your word that each one passes.', ...left.map(c => `- ${c}`)] : [];
};

// The text of a ticket's section, without its comments, or '' when it's missing or holds only a comment.
const sectionText = (t, name) => (t.sections[name] || []).join('\n').replace(/<!--[\s\S]*?-->/g, '').trim();

// The review pack for someone who doesn't read code: no file paths, finding ids, models, tokens or sessions,
// apart from what the ticket's own text quotes.
export function plainPack(repo, id) {
  const cfg = loadConfig(repo);
  const { t, diff } = packSource(repo, cfg, id);
  const all = ticketsRounds(repo, t);
  const last = all.at(-1);
  if (!last) throw new SpeckError(NO_ROUNDS);
  const v = last.verdict;
  const label = { pass: '✅ passed', fail: '❌ failed', unclear: '⚠️ unclear' };
  // Each numbered criterion, with any lines that continue it.
  const ac = sectionText(t, 'acceptance criteria').split('\n').map(l => l.trim()).filter(Boolean)
    .reduce((all, l) => (/^\d+\.\s/.test(l) || !all.length ? all.push(l) : all[all.length - 1] += ` ${l}`, all), []);
  const why = [t.fm.risk === 'high' && 'is marked high risk',
    diff?.files.some(f => RISKY.test(f.file)) && 'touches sensitive parts of the project, such as sign-in, secrets, payments or deployment'].filter(Boolean);
  return [
    `## ${t.fm.id} · ${t.fm.title}`, '',
    v.verdict === 'approve' ? 'The reviewer approved this change.' : "The reviewer hasn't approved this change yet.",
    ...(why.length ? ['', `This change ${why.join(' and ')}, so it's worth a closer look before you ship it.`] : []),
    // Any round the full pack marks with NO_INSPECT (0222).
    ...(all.some(r => r.meta.sandbox_ok === false) ? ['', 'In at least one review round, the reviewer could only see the change itself, not the rest of the code.'] : []),
    ...receiptLines(repo, t, all, true),
    ...directorHoldLines(repo, cfg, t.fm.id),
    ...leftLines(t),
    '', '### What it should do', sectionText(t, 'outcome') || "The ticket doesn't say.",
    '', '### In plain words', sectionText(t, 'in plain words') || "The builder didn't write this change up in plain words.",
    '', '### Did it do what was asked?',
    ...ac.map((c, i) => `${i + 1}. ${label[v.criteria.find(x => x.id === i + 1)?.status] || label.unclear}: ${c.replace(/^\d+\.\s+/, '')}`),
    ...criteriaLines(repo, cfg, t), // 0565: after the list, which stays in the order 0131 gives it
  ].join('\n');
}

export function cmdPack(args) {
  if (args.includes('--plain')) console.log(plainPack(findRepoRoot(), args.find(a => a !== '--plain')));
  else console.log(reviewPack(findRepoRoot(), args[0]));
}

// A ticket's review pack for the panel's Review pack button: the text `speck pack <id>` prints from this checkout now,
// or null when the ticket has no review rounds, which isn't an error. Reads only, writing nothing. With any pictures
// the builder took (0294), the text leaves them out and `pictures` lists them, for the panel to show. So with a
// task's files (0354): `documents` lists them, for the panel to link to.
export function panelPack(repo, id) {
  let t;
  try { t = findTicket(repo, id); } catch (e) { if (e instanceof SpeckError) return { status: 404, body: { error: e.message } }; throw e; }
  const withApp = body => { const app = runningApp(repo, id); return { ...body, ...(app ? { app } : {}) }; }; // 0725
  try {
    const pack = reviewPack(repo, id, { pictures: false, documents: false }), pictures = panelPictures(repo, id), documents = panelDocuments(repo, t);
    return { status: 200, body: withApp({ pack, ...(documents.length ? { documents } : {}), ...(pictures.length ? { pictures } : {}) }) };
  }
  catch (e) {
    if (!(e instanceof SpeckError)) throw e;
    return e.message === NO_ROUNDS ? { status: 200, body: withApp({ pack: null }) } : { status: 409, body: { error: e.message } };
  }
}
