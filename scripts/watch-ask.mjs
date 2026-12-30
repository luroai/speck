// 0828: what speck's agent gives with a question it asks about stuck work (`speck watch ask`): the option it recommends,
// the others, and whether any needs a person, as `speck owner ask` takes them. They're optional: a question without them
// still waits for you. This keeps and shows them, importing little, as the agent's module and the board both do.
import { SpeckError } from './core.mjs';
import { optionList } from './question-facts.mjs';

const oneLine = v => String(v ?? '').replace(/\s+/g, ' ').trim();
const plain = v => oneLine(v).replace(/\.$/, '').toLowerCase();
const VALUED = ['recommended', 'options'], NAMES = [...VALUED, 'needs-person'];

// `args` without these flags, and what they give: { left, facts }, facts being null when none was given, otherwise
// { recommended, options, needs_person }, `options` being the others. A value follows its flag after = or a space.
export function takeAskFacts(args) {
  const left = [], given = {};
  for (let i = 0; i < args.length; i++) {
    const m = String(args[i]).match(/^--([a-z-]+)(?:=([^]*))?$/);
    if (!m || !NAMES.includes(m[1])) { left.push(args[i]); continue; }
    if (Object.hasOwn(given, m[1])) throw new SpeckError(`Give --${m[1]} once, so nothing was changed.`);
    // Anything but a plain no counts as yes, so a slip never lets the director answer it.
    if (!VALUED.includes(m[1])) { given[m[1]] = oneLine(m[2]).toLowerCase() !== 'no'; continue; }
    given[m[1]] = oneLine(m[2] ?? (i + 1 < args.length && !String(args[i + 1]).startsWith('--') ? args[++i] : ''));
    if (!given[m[1]]) throw new SpeckError(`--${m[1]} needs ${m[1] === 'options' ? 'the other options, separated by semicolons' : 'the option you recommend'}, so nothing was changed.`);
  }
  if (!Object.keys(given).length) return { left, facts: null };
  const recommended = given.recommended ?? null;
  return { left, facts: { recommended, options: (optionList(given.options ?? '') ?? []).filter(o => !recommended || plain(o) !== plain(recommended)), needs_person: given['needs-person'] === true } };
}

const text = v => (typeof v === 'string' ? oneLine(v) : '');
// The same, from a saved question, whatever is in its record.
export const askFactsOf = a => ({ recommended: text(a?.recommended) || null, options: (Array.isArray(a?.options) ? a.options : []).map(text).filter(Boolean), needs_person: a?.needs_person === true });
// Every option it gives, the recommended one first.
export const askOptionsOf = a => { const f = askFactsOf(a); return [...new Set([...(f.recommended ? [f.recommended] : []), ...f.options])]; };

// What a question's line in the ticket's Notes says of them, or ''.
export function askNoted(a) {
  const f = askFactsOf(a), said = v => v.replace(/\.$/, '');
  return `${f.recommended ? ` Recommended: ${said(f.recommended)}.` : ''}${f.options.length ? ` Other options: ${said(f.options.join('; '))}.` : ''}${f.needs_person ? ' It needs a person.' : ''}`;
}
// Why the director left it with you, or ''.
export const askLeft = q => (q?.director_left ? `The director ${q.director_left.handed ? 'left it to you' : 'didn\'t answer it, so it waits for you'}: ${q.director_left.why}` : '');
// What `speck status` says under one.
export function askLines(q) {
  const f = askFactsOf(q);
  return [f.recommended ? `Recommended: ${f.recommended}` : '', f.options.length ? `Other options: ${f.options.join('; ')}` : '', f.needs_person ? 'It needs a person: paying, a password or signing in as you' : '', askLeft(q)].filter(Boolean);
}
// Whether the director is to answer a question about ticket `id`, or is answering it, from such a view.
export const isDirectorsAsk = (agent, id) => (Array.isArray(agent?.director_asks) ? agent.director_asks : []).some(q => q && String(q.id) === String(id));
