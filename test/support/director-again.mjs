// 0835: repos whose project's director has answered questions before: a build's, with main in a checkout of its own for the
// idea note to go to, and an owner's.
import fs from 'node:fs';
import path from 'node:path';
import { ASKED, NOW, REC, directed } from './director.mjs';
import { asking } from './director-owner.mjs';
import { heldRepo } from './director-held.mjs';
import { fm, good } from './panel.mjs';

export const SUGGEST = 'Say in AGENTS.md that pages keep the old layout', BEFORE = 'Old layout or new for the report?', BECAUSE = 'People know where things are';
export const ago = (days, from = NOW) => new Date(from.getTime() - days * 864e5);
const stamp = at => at.toISOString().slice(0, 16).replace('T', ' ');

// Gives ticket `id` the answers `list`, oldest first, as its Notes and its run record keep them.
export function past(r, id, list) {
  const all = list.map(a => ({ question: BEFORE, option: REC, why: BECAUSE, at: ago(3), ...a }));
  r.write(`${id}-x.md`, fm({ id: `"${id}"`, title: `Ticket ${id}`, status: 'done' }), `${good}\n\n## Notes\n${all.map(a => `- The director answered: ${a.option} (${stamp(a.at)} UTC). Why: ${a.why}`).join('\n')}\n`, 'speck/tickets/done');
  fs.writeFileSync(path.join(r.runs, `${id}.json`), JSON.stringify({ id, session: `s-${id}`, pid: 0, exited: NOW.toISOString(), calls: all.map(({ question, option, at, same_as, idea_note }) => ({ question, option, other_options: [], at: at.toISOString(), by: 'director', ...(same_as ? { same_as } : {}), ...(idea_note ? { idea_note } : {}) })) }));
}
// Adds what a build's test here needs to `d`, a repo from directed() or heldRepo(), whose ticket 0001 asks a question now.
function withPast(d, give) {
  d.main = `${d.r.dir}.main`;
  give(d.r);
  d.r.g('add', '-A', '--', 'speck/tickets'); d.r.g('commit', '-qm', 'done tickets');
  d.r.g('worktree', 'add', '-q', d.main, 'main');
  const git = (...a) => d.r.g('-C', d.main, ...a);
  return Object.assign(d, { git, mainHead: () => git('rev-parse', 'HEAD').trim(), notes: () => notesIn(d.main), last: () => git('show', '--name-status', '--format=%s', 'HEAD').trim().split('\n').filter(Boolean) });
}
export const notesIn = dir => { const at = path.join(dir, 'speck', 'ideas'); return fs.existsSync(at) ? fs.readdirSync(at).filter(f => f.endsWith('.md')).map(f => ({ path: `speck/ideas/${f}`, text: fs.readFileSync(path.join(at, f), 'utf8') })) : []; };
export function again({ give = r => past(r, '0003', [{}]), run = true, question = ASKED, ...o } = {}) {
  const d = withPast(directed({ question, ...o, o: { now: () => NOW.getTime(), ...o.o } }), give);
  d.brief = () => d.a.starts.at(-1).brief;
  d.go = (...flags) => d.a.act('answer', '0001', REC, '--changes-check=no', '--why=The page puts the import tool first', ...flags);
  d.same = (name = '0003', suggest = SUGGEST) => d.go(`--same-as=${name}`, `--suggest=${suggest}`);
  if (run) d.a.check();
  return d;
}
export const heldAgain = () => { const d = withPast(heldRepo(), r => past(r, '0003', [{}])); d.a.check(); return d; };
// An owner's question the director answered, and the same owner's next one, with its run started.
export function askedAgain(o) {
  const d = asking(o);
  d.check(); d.answer(); d.end().check();
  d.ask('And for the report, which format?');
  d.check();
  d.same = (name = 'alpha#1', ref = 'alpha#2', suggest = SUGGEST) => d.act(['answer', ref, 'PDF', '--why=Reports are read, not edited', `--same-as=${name}`, `--suggest=${suggest}`]);
  return d;
}
