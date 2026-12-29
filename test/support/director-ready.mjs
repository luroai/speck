// 0821: an initiative with an owner whose round writes a draft and asks for it to be built, with the project's director on.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fm, good } from './panel.mjs';
import { roundOf } from './owner.mjs';
import { limits } from './director-raise.mjs';
import { addRound } from '../../scripts/owner.mjs';
import { findTicket } from '../../scripts/core.mjs';

export const BUILD = 'Build it now', LEAVE = 'Leave it a draft';
export const askReady = (id, ...more) => ['owner', 'ask', 'May the export be built?', `--recommended=${BUILD}`, `--options=${LEAVE}; Drop it`, '--why=The rest waits on it', `--sets=ready=${id}`, ...more];

// limits() with what a test does with a draft of alpha's owner.
export function drafts(o = {}) {
  const d = limits(o);
  return Object.assign(d, {
    // A round of alpha's: fn({ run, draft }) in it, then, as speck does at its end, its tickets committed (unless
    // `commit` is false) and its record kept. `run` runs a speck command in it, refused or not.
    round: (fn, { commit = true } = {}) => {
      const { env, end } = roundOf(d.r), started = new Date().toISOString(), made = [];
      const run = (...a) => d.r.runWith(env, ...a);
      const draft = (title = 'Export as CSV', body = good) => {
        const x = run('new', title, '--initiative=alpha');
        assert.equal(x.status, 0, x.stderr);
        const file = path.join(d.r.dir, x.stdout.trim()), raw = fs.readFileSync(file, 'utf8'), id = path.basename(file).slice(0, 4);
        fs.writeFileSync(file, `${raw.slice(0, raw.indexOf('\n## '))}\n${body}\n## Notes\n- Made by the owner.\n`);
        made.push(id);
        return id;
      };
      try { return fn({ run, draft }); } finally {
        if (commit) d.save();
        addRound(d.r.dir, 'alpha', { started, finished: new Date().toISOString(), agent: 'claude', tickets: made, result: 'ok' });
        end();
      }
    },
    save: () => { d.r.g('add', '-A', '--', 'speck'); d.r.g('commit', '-qm', 'round'); },
    ticketOf: id => findTicket(d.r.dir, id),
    edit: (id, change, commit = true) => { const { file, raw } = d.ticketOf(id), now = change(raw); assert.notEqual(now, raw); fs.writeFileSync(file, now); if (commit) d.r.g('commit', '-qm', 'edited', '--', file); },
    other: (id, status, body = good) => d.r.write(`${id}-x.md`, fm({ id: `"${id}"`, title: `Ticket ${id}`, status, initiative: 'alpha' }), body),
  });
}
// The same, with a draft written and asked about in a round that has ended: d.id is the draft's.
export function wanting(o) {
  const d = drafts(o);
  d.id = d.round(({ run, draft }) => { const id = draft(), x = run(...askReady(id)); assert.equal(x.status, 0, x.stderr); return id; }, o);
  return d;
}
// And with the director's run for it started.
export function readying(o) { const d = wanting(o); d.check(); assert.equal(d.starts.length, 1, d.said.join('\n')); return d; }
