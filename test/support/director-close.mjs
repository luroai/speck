// 0820: an initiative with an owner whose round asks to close it, with the project's director on.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fm } from './panel.mjs';
import { owned } from './owner.mjs';
import { limits } from './director-raise.mjs';

export const MEASURE = 'measure:\n  command: cat number.txt\n  target: 50\n  direction: up';
// alpha's file with `lines` added to its frontmatter.
export const withLines = lines => owned().replace(/^status: .*$/m, m => `${m}   # where it is\n${lines}`.trimEnd());

export function goal({ lines = '', ...o } = {}) {
  const d = limits({ files: { 'alpha.md': withLines(lines) }, ...o });
  return Object.assign(d, {
    askClose: (...more) => d.inRound(run => run('owner', 'ask', 'Is the goal met?', '--recommended=Mark it done', '--options=Keep going; Wait a month', '--why=All of it has shipped', '--sets=status=done', ...more)),
    close: (option = 'Mark it done') => d.answer(option),
    // Commits alpha's file changed by `edit`.
    edit: change => { const was = d.text(), now = change(was); assert.notEqual(now, was); fs.writeFileSync(d.file, now); d.r.g('commit', '-qm', 'edited', '--', d.file); },
    ticket: (id, status, more = {}) => d.r.write(`${id}-x.md`, fm({ id: `"${id}"`, title: `Ticket ${id}`, status, initiative: 'alpha', ...more })),
    reading: (value, at = new Date()) => fs.appendFileSync(path.join(d.r.idir, 'alpha.measures.jsonl'), `${JSON.stringify({ at: at.toISOString(), value, commit: null, after: null })}\n`),
  });
}
// The same, with the question asked and the director's run for it started.
export function closing(o) { const d = goal(o); d.askClose(); d.check(); assert.equal(d.starts.length, 1, d.said.join('\n')); return d; }
