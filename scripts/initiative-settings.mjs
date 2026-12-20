// 0791: the settings of an initiative that `speck initiative set` changes and `speck status --json` lists.
import { numberOf } from './measures.mjs';

export const INITIATIVE_STATUSES = ['active', 'done', 'dropped'];
export const INITIATIVE_TYPES = ['goal', 'standing']; // 0792: standing work goes on with no end

// One entry per key, in the order they're listed. `key` is the field's name in the frontmatter, with a dot for one inside
// a block. `type` is text, number, choice (one of `choices`) or remove (a whole block, which can only be cleared),
// `blank` says whether "" is allowed, and `refusal` is what a value that isn't allowed is told.
export const SETTINGS = [
  { key: 'title', type: 'text', about: 'The goal, or the standing work, in a few words.', refusal: 'title can\'t be blank: give the goal in a few words.' },
  { key: 'status', type: 'choice', choices: INITIATIVE_STATUSES, about: 'Whether it\'s being worked on, is finished or was given up.' },
  { key: 'type', type: 'choice', choices: INITIATIVE_TYPES, blank: true, about: 'goal when it has an end, standing when it\'s work that goes on with no end. Blank is goal.' },
  { key: 'measure', type: 'remove', blank: true, about: 'The number the goal is judged by. Set it to "" to remove the whole measure.', refusal: 'measure can only be removed, with "". To change it, set measure.command, measure.target, measure.direction or measure.unit.' },
  { key: 'measure.command', type: 'text', about: 'A shell command that prints the number on its last line.', refusal: 'A measure needs a command, so measure.command can\'t be blank. To remove the whole measure, set measure "".' },
  { key: 'measure.target', type: 'number', about: 'The number to reach or, for standing work, to keep to.', refusal: 'A measure needs a target, so measure.target must be a number, such as 50 or 0.95. To remove the whole measure, set measure "".' },
  { key: 'measure.direction', type: 'choice', choices: ['up', 'down'], about: 'up when a higher number is better, down when a lower one is.' },
  { key: 'measure.unit', type: 'text', blank: true, about: 'What the number counts, such as ms or %, shown after it.' },
];

// Why `value`, as typed, isn't allowed for setting `s`, or null when it is.
export function refusalOf(s, value) {
  if (value === '' ? s.blank : s.type === 'text' || (s.type === 'number' && numberOf(value) !== null) || (s.type === 'choice' && s.choices.includes(value))) return null;
  return s.refusal ?? `${s.key} must be ${s.choices.slice(0, -1).join(', ')} or ${s.choices.at(-1)} (got "${value}").`;
}

const isBlock = v => !!v && typeof v === 'object' && !Array.isArray(v);
// What frontmatter `fm` holds for a setting: '' when it's missing or blank, a number where one is wanted, and a value
// put in by hand that isn't allowed as it is.
export function settingValue(fm, { key, type }) {
  let v = fm;
  for (const part of key.split('.')) v = isBlock(v) && Object.hasOwn(v, part) ? v[part] : '';
  if (type === 'number') return numberOf(v) ?? settingValue(fm, { key });
  if (type === 'remove') return isBlock(v) && !Object.keys(v).length ? '' : v;
  return isBlock(v) ? '' : typeof v === 'string' ? v.trim() : String(v);
}

// The type `fm` gives, or goal when it gives none (0792). A list or a block put in by hand is given as JSON, which is
// neither type, so the check names it.
export function typeOf(fm) {
  const v = Object.hasOwn(fm, 'type') ? fm.type : '';
  if (typeof v === 'string') return v.trim() || 'goal';
  return isBlock(v) && !Object.keys(v).length ? 'goal' : JSON.stringify(v);
}

// Every setting with its current value, what it allows and what it is, as `speck status --json` gives them.
export const settingsOf = fm => SETTINGS.map(s => ({ key: s.key, value: settingValue(fm, s), type: s.type, choices: s.choices ?? null, blank: !!s.blank, about: s.about }));
