// A ticket's lint: the errors that stop it being set ready, and the warnings worth a look.

import path from 'node:path';
import { STATUSES, EFFORTS, TYPES, KINDS, OLD_TASKS, blank, contentLines, ticketType, ticketKind, kindFromTask, ticketOutput, ticketPriority, validPriority, ticketHeader, splitHeader, fmEnd, ticketRounds } from './core.mjs';
import { knownEffort } from './codex-models.mjs';
import { ticketSameModelProblem } from './same-model.mjs';
import { levelProblem, levelsOf, ticketLevel } from './levels.mjs';
import { streamLint } from './streams.mjs';
import { repoOf, ticketInitiativeLint } from './initiatives.mjs';
import { homeFolder, homePathPattern, privateWords } from './private-words.mjs';

// `initiatives`, the project's as readInitiatives gives them, saves reading them for each of many tickets (0788).
export function lintTicket(ticket, cfg, initiatives = null) {
  const errors = [], warnings = [];
  const { fm, sections } = ticket;
  const L = cfg.limits;
  if (!fm.title) errors.push('Title is empty.');
  else if (/\band\b|&|\+/i.test(fm.title)) warnings.push(`Title "${fm.title}" may join two outcomes. Split it unless it's genuinely one outcome.`);
  if (!['S', 'M', 'L'].includes(fm.size)) errors.push(`size must be S or M (got "${fm.size}").`);
  if (fm.size === 'L') errors.push('size L can never be ready: split it into sibling tickets.');
  if (!['low', 'high'].includes(fm.risk)) errors.push(`risk must be low or high (got "${fm.risk}").`);
  if (ticketType(ticket) !== null && !TYPES.includes(fm.type)) errors.push(`type must be blank, bug or fix (got "${fm.type}").`);
  const kind = ticketKind(ticket);
  if (!KINDS.includes(kind)) errors.push(kindFromTask(ticket)
    ? `task must be blank, ${OLD_TASKS.join(' or ')}, the old way of writing kind (got ${JSON.stringify(fm.task)}). Write kind: code or kind: task instead.`
    : `kind must be code or task (got ${JSON.stringify(fm.kind)}).`);
  if (kind === 'task') { const o = outputProblem(ticketOutput(ticket)); if (o) errors.push(o); }
  if (!validPriority(ticketPriority(ticket), fm.type))
    errors.push(fm.priority === 0
      ? 'priority must be blank or a whole number from 1 to 5 (got 0): priority 0 is only for a fix ticket.'
      : `priority must be blank or a whole number from 1 to 5, or 0 on a fix ticket (got ${JSON.stringify(fm.priority)}).`);
  if (!STATUSES.includes(fm.status)) errors.push(`status must be one of ${STATUSES.join(', ')}.`);
  const sameModel = cfg.allow_same_model_review ? null : ticketSameModelProblem(fm, cfg); // 0280: by model, not only by agent
  if (sameModel) errors.push(sameModel);
  const top = splitHeader(ticket.raw.slice(fmEnd(ticket.raw)));
  const [wantHeading, , wantStatus] = ticketHeader(fm).split('\n');
  if (!top.heading) warnings.push(`No \`${wantHeading}\` heading at the top. Run \`speck init\` again to add it.`);
  else if (top.heading !== wantHeading) warnings.push(`The heading "${top.heading}" doesn't match the frontmatter title. Run \`speck init\` again to fix it.`);
  if (!top.status) warnings.push(`No \`${wantStatus}\` status line under the heading. Run \`speck init\` again to add it.`);
  else if (top.status !== wantStatus) warnings.push(`The status line "${top.status}" doesn't match the frontmatter status. Run \`speck init\` again to fix it.`);
  for (const [where, v] of [['ticket', fm.reviewer_effort], ['config', cfg.reviewer_effort]])
    if (!blank(v) && !knownEffort(String(v).trim())) errors.push(`reviewer_effort "${v}" in ${where} must be blank or one of ${EFFORTS.join(', ')}, or an effort Codex lists for one of its models.`);
  if (!blank(fm.builder_effort) && !knownEffort(String(fm.builder_effort).trim())) // 0659: as the settings' builder_effort is checked
    errors.push(`builder_effort "${fm.builder_effort}" in ticket must be blank or one of ${EFFORTS.join(', ')}, or an effort Codex lists for one of its models.`);
  const level = levelProblem(fm, cfg), levelEffort = level ? null : levelsOf(cfg)[ticketLevel(fm)]?.builder_effort; // 0660: as written, true or a list included
  if (level) errors.push(level);
  else if (!blank(levelEffort) && (typeof levelEffort !== 'string' || !knownEffort(levelEffort.trim())))
    errors.push(`builder_effort ${JSON.stringify(levelEffort)} in level "${ticketLevel(fm)}" in speck/config.yml must be blank or one of ${EFFORTS.join(', ')}, or an effort Codex lists for one of its models.`);
  const stream = streamLint(fm, cfg); // 0784
  errors.push(...stream.errors);
  warnings.push(...stream.warnings);
  const initiative = ticketInitiativeLint(ticket, initiatives); // 0788
  errors.push(...initiative.errors);
  warnings.push(...initiative.warnings);
  errors.push(...ticketRounds(ticket.raw).errors);
  for (const s of ['problem', 'outcome']) if (!contentLines(sections[s]).length) errors.push(`"${s}" section is empty.`);
  const ac = contentLines(sections['acceptance criteria']).filter(l => /^\d+\.\s+\S/.test(l));
  if (ac.length === 0) errors.push('No numbered acceptance criteria.');
  if (ac.length > L.max_acceptance_criteria) errors.push(`${ac.length} acceptance criteria (max ${L.max_acceptance_criteria}). Split the ticket.`);
  wholeCriteria(sections['acceptance criteria']).forEach((c, i) => { if (asksWholeSuite(c)) warnings.push(`Criterion ${i + 1} asks for the whole test suite to pass ("${c}"). That can't be met when the base branch is already broken. Write "no test that passed before this change fails" instead.`); });
  if (!contentLines(sections['out of scope']).filter(l => l !== '-').length) warnings.push('"Out of scope" is empty. Say what this ticket will not do.');
  const body = ['problem', 'outcome', 'acceptance criteria', 'out of scope', 'notes']
    .reduce((n, s) => n + contentLines(sections[s]).length, 0);
  if (body > L.max_ticket_body_lines) errors.push(`Ticket body is ${body} lines (max ${L.max_ticket_body_lines}). It's too big for one agent: split it.`);
  warnings.push(...homePathWarnings(ticket.raw));
  const priv = privateWordProblems(ticket.raw, ticket.file ? repoOf(ticket.file) : null);
  errors.push(...priv.errors);
  warnings.push(...priv.warnings);
  return { errors, warnings, acceptanceCriteria: ac };
}

// 0351: what's wrong with a task ticket's output, or null. It names a folder inside outputs/ at the project root.
export function outputProblem(v) {
  if (v === null) return 'A task ticket needs an output: the folder its result goes in, inside outputs/ (for example `output: emails`).';
  if (typeof v !== 'string') return `output must be a folder inside outputs/, such as emails or strategy-2027/pricing/ (got ${JSON.stringify(v)}).`;
  const p = v.trim().replace(/\\/g, '/');
  if (p.startsWith('/') || /^[a-z]:/i.test(p)) return `output "${v}" must be relative to outputs/ at the project root, not an absolute path.`;
  const inside = path.posix.normalize(p);
  if (inside === '.' || inside === './' || inside === '..' || inside.startsWith('../')) return `output "${v}" must name a folder inside outputs/, not outputs/ itself or a place outside it.`;
  return null;
}

// Each numbered acceptance criterion with the lines it wraps onto, without its number.
function wholeCriteria(lines) {
  const out = [];
  for (const l of contentLines(lines)) {
    const m = l.match(/^\d+\.\s+(\S.*)$/);
    if (m) out.push(m[1]);
    else if (out.length) out[out.length - 1] += ' ' + l;
  }
  return out;
}

// A criterion asks for the whole suite to pass when it names the full, whole or entire (test) suite, or all tests,
// and says they pass. Quoted text only talks about such wording, so it doesn't count.
const WILL_PASS = String.raw`\s+(?:(?:still|must|should|will|shall|do|does|can|also|now|then|continues?\s+to|keeps?|are|is)\s+)*(?:pass|passes|passed|passing|green)\b`;
const WHOLE_SUITE = new RegExp(String.raw`\b(?:full|whole|entire)\s+(?:test\s+)?suite` + WILL_PASS, 'i');
const ALL_TESTS = new RegExp(String.raw`\ball\s+(?:of\s+)?(?:the\s+)?(?:existing\s+)?tests` + WILL_PASS, 'i');
function asksWholeSuite(criterion) {
  criterion = criterion.replace(/"[^"]*"|“[^”]*”|`[^`]*`/g, '');
  return WHOLE_SUITE.test(criterion) || ALL_TESTS.test(criterion);
}

// Tickets are committed and often published, so warn about each line holding the user's home folder path, which
// usually contains their username. A home folder that can't be found, isn't absolute or is the root checks nothing.
function homePathWarnings(text) {
  const home = homeFolder();
  if (!home) return [];
  const re = homePathPattern(home);
  return text.split('\n').flatMap((l, i) => re.test(l)
    ? [`Line ${i + 1} contains your home folder's path (${home}). Write it as a \`~/\` path instead, so it doesn't publish your username.`]
    : []);
}

// Words the user keeps out of the repo, such as their real name, one per line in ~/.config/speck/private-words
// (blank lines and # lines skipped). Each line of the ticket holding one, in any case and matched literally, is an
// error that names the line but not the word. A missing file checks nothing; one that can't be read is a warning.
// 0782: a word limited to projects other than `repo`'s doesn't count.
function privateWordProblems(text, repo) {
  const { words, error } = privateWords(repo);
  if (error) return { errors: [], warnings: [`Can't read ~/.config/speck/private-words (${error}), so this ticket wasn't checked for your private words. Make it a readable file, or remove it to skip the check.`] };
  if (!words.length) return { errors: [], warnings: [] };
  const errors = text.split('\n').flatMap((l, i) => words.some(w => l.toLowerCase().includes(w))
    ? [`Line ${i + 1} contains one of your private words (from ~/.config/speck/private-words). Take it out before setting the ticket ready.`]
    : []);
  return { errors, warnings: [] };
}
