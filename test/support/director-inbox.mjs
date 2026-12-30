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

// 0833: what `speck director ticket` is given for a note, and the command itself. `o` changes or, with null, leaves out a value.
export const REASON = 'Exporting bookings is on the page, and nothing covers it';
export const FACTS = { title: 'Export bookings as CSV', problem: 'Bookings can\'t be taken out of the app.', outcome: 'Bookings export as CSV.', criterion: ['The Export button downloads a CSV file.', 'The file has one row for each booking.'], 'out-of-scope': ['Excel files.'], why: REASON };
export const ticketArgs = (name, o = {}) => ['ticket', at(name), ...Object.entries({ ...FACTS, ...o }).filter(([, v]) => v !== null).flatMap(([k, v]) => [v].flat().map(x => `--${k}=${x}`))];
export const make = (d, name, o = {}, more = {}) => d.act(ticketArgs(name, o), more);
export const drafts = d => d.board().tickets.filter(t => t.director_made);
// `n` notes, n1 to n<n>, oldest first.
export const many = (n, from = 1) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`n${from + i}`, note(`Note ${from + i}`, { when: `2026-12-01 09:${10 + i}` })]));
