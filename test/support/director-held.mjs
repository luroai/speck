// 0834: a build's question whose options change a check, the project's director's answer to it, and the second agent's.
import fs from 'node:fs';
import path from 'node:path';
import { NOW, PAGE, directed } from './director.mjs';
import { directorAct } from '../../scripts/director-answer.mjs';

export const DROP = 'Drop the slow test', KEEP = 'Keep it and mend it', COLOUR = 'Use the blue button';
export const CHECKED = `The export test fails. What next?\n\nRecommended: ${DROP}\nOther options: ${KEEP}; ${COLOUR}`;
export const WHY = 'The new export test covers the same thing', AGREES = 'The new test fails on the same faults', AGAINST = 'Nothing else checks an empty export';

// directed(), with both agents set up here. `ready` and `at` can be changed as it goes.
export function heldRepo({ question = CHECKED, ready = ['claude', 'codex'], o = {}, ...more } = {}) {
  const c = { ready, at: NOW.getTime(), stopped: [], held: new Set() };
  let d = null;
  d = directed({ question, ...more, o: { readyAgents: () => c.ready, now: () => c.at, heldAgent: a => c.held.has(a), stop: run => { c.stopped.push(run.token); d.a.live.clear(); }, ...o } });
  Object.assign(d, c, { c });
  d.last = () => { const x = d.a.starts.at(-1); return { ...x, brief: x.argv.find(w => w.includes('speck.mjs director')) }; };
  d.go = (args, { token = d.a.starts.at(-1)?.token, now = NOW } = {}) => directorAct(d.r.dir, args, { token, now });
  d.choose = (option = DROP, changes = 'yes', o2) => d.go(['answer', '0001', option, `--changes-check=${changes}`, `--why=${WHY}`], o2);
  d.agree = (o2, why = AGREES) => d.go(['agree', '0001', `--why=${why}`], o2);
  d.against = o2 => d.go(['hand-over', '0001', `--why=${AGAINST}`], o2);
  d.next = (log = '') => { d.a.end(log); d.a.check(); return d; }; // sees the run through, then starts the next one due
  d.file = name => { try { return fs.readFileSync(path.join(d.r.runs, name), 'utf8'); } catch { return null; } };
  d.status = () => d.r.ticket().match(/^status: (.*)$/m)[1];
  return d;
}
// With the director's answer kept, and with the second agent's run going too.
export const kept = o => { const d = heldRepo(o); d.a.check(); d.choose(); return d; };
export const looking = o => kept(o).next();
export { PAGE };
