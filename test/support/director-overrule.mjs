// 0827: the user overruling what the project's director answered an initiative's owner.
import assert from 'node:assert/strict';
import { NOBODY, raising } from './director-raise.mjs';
import { closing } from './director-close.mjs';
import { BUILD, readying } from './director-ready.mjs';

// `speck owner answer` as the user, or as `who`, refused or not.
export const says = (d, answer, { number = 1, who = {} } = {}) => d.r.runWith({ ...NOBODY, ...who }, 'owner', 'answer', 'alpha', String(number), answer);
// The same, which must work: what it printed.
export const overrules = (d, answer, o) => { const x = says(d, answer, o); assert.equal(x.status, 0, x.stderr); return x.stdout; };
export const question = (d, number = 1) => JSON.parse(d.store()).find(q => q.number === number);

// Each change the director's answer can make, made, with the round's record of it committed as it stands.
export const raised = () => { const d = raising('owner.max_open=5'); d.answer('Raise it'); d.end(); return d; };
export const closed = () => { const d = closing(); d.close(); d.end(); return d; };
export const readied = () => { const d = readying(); d.answer(BUILD); d.end(); return d; };

// Refused in one line of plain words, with nothing changed.
export function leavesAll(d, act, why) {
  const now = () => [d.store(), d.r.g('rev-parse', 'HEAD'), d.r.g('status', '--porcelain')], before = now(), x = act();
  assert.equal(x.status, 1, x.stdout);
  assert.match(x.stderr, why);
  assert.doesNotMatch(x.stderr, /\n\s+at /);
  assert.deepEqual(now(), before, 'nothing changed');
}
