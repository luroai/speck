// 0829: a repo where speck's watch agent drafts a fix ticket while it looks into ticket 0001, with the project's director on.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { asking } from './director-owner.mjs';
import { findTicket } from '../../scripts/core.mjs';
import { addDirectorRun } from '../../scripts/owner.mjs';
import { foremanAction } from '../../scripts/foreman-agent.mjs';

export const TITLE = 'Mend the slow export test', PROBLEM = 'The export test takes ten minutes on main', OUTCOME = 'The export test ends within a minute';
export const CRITERIA = ['The export test ends within 60 seconds.', 'No test that passed before this change fails.'];
export const GIVEN = [`--outcome=${OUTCOME}`, ...CRITERIA.map(c => `--criterion=${c}`)], REASON = 'It slows every build, as the page wants none to be';

// asking() with no question asked. `given` is what the watch agent gives with its draft, and `draft: false` leaves it to the test.
export function fixing({ given = GIVEN, draft = true, ...o } = {}) {
  const d = asking({ ask: false, ...o });
  let runs = 0;
  fs.appendFileSync(d.r.file, '## Notes\n- A note.\n'); d.r.g('commit', '-qm', 'notes', '--', d.r.file); // for the watch agent's note
  Object.assign(d, {
    // One action of a watch agent's run looking into ticket 0001.
    watch: (args, { long = false } = {}) => {
      const token = `watch-${++runs}`, state = path.join(d.runs, 'run.foreman-agent.json');
      fs.writeFileSync(state, JSON.stringify({ running: { id: '0001', token, pid: 1, key: 'k', what: 'its build ended', log: '', ...(long ? { long: true } : {}) } }));
      try { return foremanAction(d.r.dir, args, { token }); } finally { fs.rmSync(state); }
    },
    drafts: (more = given, title = TITLE) => d.watch(['fix', '0001', title, ...more, `--why=${PROBLEM}`]).match(/fix ticket (\d+)/)[1],
    ticketOf: id => findTicket(d.r.dir, id),
    edit: (id, change, commit = true) => { const { file, raw } = d.ticketOf(id), now = change(raw); assert.notEqual(now, raw); fs.writeFileSync(file, now); if (commit) d.r.g('commit', '-qm', 'edited', '--', file); },
    textKey: id => crypto.createHash('sha256').update(d.ticketOf(id).raw).digest('hex'),
    costs: usd => addDirectorRun(d.r.dir, 'alpha', { run: 'old', number: 9, ended: new Date(d.at - 60000).toISOString(), agent: 'claude', cost_usd: usd, tokens: 1 }),
    head: () => d.r.g('rev-parse', 'HEAD'),
    status: () => d.r.run('status').stdout,
    ready: (id = d.id, why = REASON) => d.act(['ready', id, `--why=${why}`]),
    over: (id = d.id, why = 'Only you know if that test matters') => d.act(['hand-over', id, `--why=${why}`]),
  });
  if (draft) d.id = d.drafts();
  return d;
}
// The same, with the director's run for the draft started.
export function deciding(o) { const d = fixing(o); d.check(); assert.equal(d.starts.length, 1, d.said.join('\n')); return d; }
