// 0829: the draft fix ticket speck's watch agent makes (`speck watch fix`), and the outcome and criteria it can give with
// it, which make the draft complete: it must then pass the ready check, and the project's director may set it ready
// (director-fix.mjs). Without them it's the draft it always was, with only its Problem filled in, for you to shape.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SpeckError, parseTicket, sh } from './core.mjs';
import { commitTicketOnly, replaceSection } from './close.mjs';
import { lintTicket } from './lint.mjs';

const CLI = fileURLToPath(new URL('./speck.mjs', import.meta.url));
const oneLine = v => String(v ?? '').replace(/\s+/g, ' ').trim();
// What a draft's text is known by, so one that has changed since is told apart.
export const textKey = raw => crypto.createHash('sha256').update(raw).digest('hex');

// `args` without these flags, and what they give: { left, facts }, facts being null when neither was given, otherwise
// { outcome, criteria }. A value follows its flag after = or a space.
export function takeFixFacts(args) {
  const left = [], outcomes = [], criteria = [];
  for (let i = 0; i < args.length; i++) {
    const m = String(args[i]).match(/^--(outcome|criterion)(?:=([^]*))?$/);
    if (!m) { left.push(args[i]); continue; }
    const value = oneLine(m[2] ?? (i + 1 < args.length && !String(args[i + 1]).startsWith('--') ? args[++i] : ''));
    if (!value) throw new SpeckError(`--${m[1]} needs ${m[1] === 'outcome' ? 'what is true once it\'s fixed' : 'one thing a test can check'}, so nothing was changed.`);
    if (m[1] === 'outcome') outcomes.push(value); else criteria.push(value.replace(/^\d+[.)]\s+/, '')); // speck numbers them
  }
  if (!outcomes.length && !criteria.length) return { left, facts: null };
  if (outcomes.length > 1) throw new SpeckError('Give --outcome once, so nothing was changed.');
  if (!outcomes.length || !criteria.length) throw new SpeckError(`Give ${outcomes.length ? 'at least one --criterion with --outcome' : '--outcome with --criterion'}, so nothing was changed.`);
  return { left, facts: { outcome: outcomes[0], criteria } };
}

// `text`, the draft in `file`, with the outcome and criteria of `facts`, and why it then fails the ready check: { text, errors }.
export function withFacts(file, text, facts, cfg) {
  const rel = path.basename(file);
  try {
    const full = replaceSection(replaceSection(text, 'Outcome', () => facts.outcome, rel), 'Acceptance criteria', () => facts.criteria.map((c, i) => `${i + 1}. ${c}`).join('\n'), rel);
    return { text: full, errors: lintTicket({ file, ...parseTicket(full), raw: full }, cfg).errors };
  } catch (e) { return { text, errors: [e.message] }; }
}

// Makes a draft fix ticket titled `title` in the main checkout, with `why` as its Problem and `facts` (takeFixFacts') when
// there are any, and commits only it. Its id, and with `facts` its text's key, for the watch agent's record of it.
export function makeFixTicket(main, cfg, title, why, facts = null) {
  const branch = sh('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: main }).stdout.trim();
  if (branch !== cfg.base_branch) throw new SpeckError(`The main checkout is on "${branch}", not ${cfg.base_branch}, so no fix ticket was made.`);
  const r = spawnSync(process.execPath, [CLI, 'new', title, '--type=fix'], { cwd: main, encoding: 'utf8' });
  if (r.status !== 0) throw new SpeckError(`speck new refused the fix ticket: ${(r.stderr || r.stdout).trim()}`);
  const file = path.resolve(main, r.stdout.trim().split('\n').pop()), rel = path.relative(main, file);
  const raw = fs.readFileSync(file, 'utf8');
  const id = (raw.match(/^id:\s*"?(\d+)"?/m) || [])[1];
  let text = raw;
  try { text = replaceSection(raw, 'Problem', () => why, rel); } catch { /* left as the template has it */ }
  if (facts) {
    const full = withFacts(file, text, facts, cfg), { errors } = full;
    text = full.text;
    if (errors.length) { fs.rmSync(file, { force: true }); throw new SpeckError(`With that outcome and those criteria the fix ticket fails the ready check, so none was made: ${errors.join(' ')}`); }
  }
  fs.writeFileSync(file, text);
  const commit = commitTicketOnly(main, file, raw, `speck(${id}): fix ticket`);
  if (commit.status !== 0) { fs.rmSync(file, { force: true }); throw new SpeckError(`Couldn't commit the fix ticket, so none was made:\n${(commit.stderr || commit.stdout || '').trim()}`); }
  return { id, ...(facts ? { text: textKey(text) } : {}) };
}
