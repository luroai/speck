// 0816: an initiative with an owner and all its limits, whose owner asks for a higher one, with the project's director on.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { env } from './panel.mjs';
import { owned } from './owner.mjs';
import { asking } from './director-owner.mjs';
import { ownersDir } from '../../scripts/owner.mjs';
import { readInitiatives } from '../../scripts/initiatives.mjs';

const DAY = 864e5;
export const REL = 'speck/initiatives/alpha.md';
const FILE = owned({ ready: 'on', max_open: '3       # at once', max_per_week: 10 }).replace(/^status: .*$/m, m => `${m}\nbudget:\n  weekly_cost: 20\n  hold_above: 80`);
export const NOBODY = { SPECK_DIRECTOR_RUN: undefined, SPECK_FOREMAN_RUN: undefined, SPECK_BUILD_SESSION: undefined, SPECK_OWNER_ROUND: undefined };

// Runs git in `d`'s repo as if at `ms`.
export function gitAt(d, ms, ...args) {
  const at = new Date(ms).toISOString();
  execFileSync('git', args, { cwd: d.r.dir, env: { ...env, GIT_COMMITTER_DATE: at, GIT_AUTHOR_DATE: at } });
}

// alpha with those limits, committed `days` ago, and what a test does with it.
export function limits(o = {}) {
  const d = asking({ files: { 'alpha.md': FILE }, ask: false, ...o }), file = path.join(d.r.dir, REL);
  Object.assign(d, { file, text: () => fs.readFileSync(file, 'utf8'), head: () => d.r.g('rev-parse', 'HEAD'),
    alpha: () => readInitiatives(d.r.dir).find(i => i.id === 'alpha'),
    // Commits the setting's line with `value`, `days` ago.
    commit: (field, value, days = 0) => {
      fs.writeFileSync(file, d.text().replace(new RegExp(`^(  ${field}:) *[^ #\\n]*`, 'm'), `$1 ${value}`));
      gitAt(d, Date.now() - days * DAY, 'commit', '-qm', `${field} ${value}`, '--', REL);
    },
    raise: (sets, ...more) => d.inRound(run => run('owner', 'ask', 'May I have more room?', '--recommended=Raise it', '--options=Keep it; Stop', '--why=Work waits on it', `--sets=${sets}`, ...more)) });
  return d;
}
// The same, with a question that sets `sets` and the director's run for it started.
export function raising(sets, o) { const d = limits(o); d.raise(sets); d.check(); assert.equal(d.starts.length, 1, d.said.join('\n')); return d; }

// `speck owner ask` in a round, whether or not it's refused.
export function asked(d, more) {
  let out = null;
  const dir = ownersDir(d.r.dir);
  fs.writeFileSync(path.join(dir, 'running.json'), JSON.stringify({ initiative: 'alpha', token: 'tok', pid: process.pid, started: new Date().toISOString(), tickets: [] }));
  try { out = d.r.runWith({ SPECK_OWNER_ROUND: 'tok' }, 'owner', 'ask', 'More?', '--recommended=Yes', '--options=No', '--why=x', ...more); } finally { fs.rmSync(path.join(dir, 'running.json')); }
  return out;
}
