// 0832: a repo whose ideas inbox has notes, with the project's director on, and speck run's queue for it.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { asking } from './director-owner.mjs';
import { fm, good } from './panel.mjs';
import { addDirectorRun } from '../../scripts/owner.mjs';
import { restoreNote } from '../../scripts/restore.mjs';

export const WHY = 'Both ask for a CSV export of the bookings';
export const at = name => `speck/ideas/${name}.md`;
// An idea note as /speck-capture writes one.
export const note = (title, { status = 'inbox', when = '2026-12-01 09:00', what = 'Something should change.' } = {}) => `# ${title}\n\nCaptured: ${when} · Status: ${status}\nFrom ticket: 0002\nRaised by: agent\n\n## What\n${what}\n\n## Why\nIt gets in the way.\n`;
export const NOTES = { csv: note('Export bookings as CSV', { what: 'Bookings should export as CSV.' }), sheet: note('Bookings in a spreadsheet', { when: '2026-12-02 09:00', what: 'Let me open bookings in a spreadsheet.' }) };

export function inbox({ notes = NOTES, ...o } = {}) {
  const d = asking({ ask: false, ...o }), file = name => path.join(d.r.dir, at(name));
  fs.mkdirSync(path.join(d.r.dir, 'speck', 'ideas', 'done'), { recursive: true });
  Object.assign(d, { file,
    read: name => fs.readFileSync(file(name), 'utf8'),
    put: (name, text, commit = true) => { fs.writeFileSync(file(name), text); if (commit) d.commit(); },
    commit: () => { d.r.g('add', '-A', '--', 'speck/ideas', 'speck/tickets'); d.r.g('commit', '-qm', 'notes'); },
    ticket: (id, status) => { d.r.write(`${id}-x.md`, fm({ id: `"${id}"`, title: `Ticket ${id}`, status }), good, status === 'draft' ? 'speck/tickets' : 'speck/tickets/done'); d.commit(); },
    drop: (name, by, why = WHY, more = {}) => d.act(['drop', at(name), `--covered-by=${by}`, `--why=${why}`], more),
    restore: (name, env = {}) => restoreNote(d.r.dir, [at(name)], env),
    costs: usd => addDirectorRun(d.r.dir, 'alpha', { run: 'old', number: 9, ended: new Date(d.at - 60000).toISOString(), agent: 'claude', cost_usd: usd, tokens: 1 }),
    later: (hours = 25) => { d.at += hours * 36e5; return d; },
    head: () => d.r.g('rev-parse', 'HEAD') });
  for (const [name, text] of Object.entries(notes)) fs.writeFileSync(file(name), text);
  if (Object.keys(notes).length) d.commit();
  return d;
}
// The same, with the sorting run started.
export function sorting(o) { const d = inbox(o); d.check(); assert.equal(d.starts.length, 1, d.said.join('\n')); return d; }
