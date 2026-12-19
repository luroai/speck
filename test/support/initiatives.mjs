// 0788, 0789: shared by the initiatives' tests: an initiative's file, and a repo with some.
import fs from 'node:fs';
import path from 'node:path';
import { env, fm, panelRepo } from './panel.mjs';
import { speck } from './cli.mjs';
import { parseTicket } from '../../scripts/core.mjs';

export const BODY = '\n## Goal\nGet there.\n\n## Why\nIt matters.\n\n## Done when\nWe are there.\n';
export const initiative = (o = {}, body = BODY) => `---\n${Object.entries({ id: '"alpha"', title: '"Alpha goal"', status: 'active', created: '2026-12-01', ...o }).filter(([, v]) => v !== null).map(([k, v]) => `${k}: ${v}`).join('\n')}\n---\n${body}`;
// A measure as an initiative's frontmatter has it.
export const measure = (o = {}) => `\n${Object.entries({ command: 'cat number.txt', target: 50, direction: 'up', ...o }).filter(([, v]) => v !== null).map(([k, v]) => `  ${k}: ${v}`).join('\n')}`;
export function repoWith(files = {}, o = {}) {
  const r = panelRepo(o), dir = path.join(r.dir, 'speck', 'initiatives');
  const put = (name, text) => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, name), text); };
  for (const [name, text] of Object.entries(files)) put(name, text);
  // A shipped ticket, in speck/tickets/done/.
  const shipped = (id, finished, f = {}) => r.write(`${id}-x.md`, fm({ id: `"${id}"`, title: `Ticket ${id}`, status: 'done', finished, initiative: 'alpha', ...f }), undefined, 'speck/tickets/done');
  return { ...r, runIn: (at, ...a) => speck(at, env, ...a), runWith: (more, ...a) => speck(r.dir, { ...env, ...more }, ...a), idir: dir, put, shipped, linkOf: file => parseTicket(fs.readFileSync(file, 'utf8')).fm.initiative };
}
