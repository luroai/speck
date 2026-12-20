// 0791: the settings of an initiative that `speck initiative set` changes and `speck status --json` lists.
import { numberOf } from './measures.mjs';
import { parseDays, parseHours } from './owner-hours.mjs'; // 0796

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
  // 0793: the owner, an agent speck starts in rounds to read what shipped and write the next tickets as drafts.
  { key: 'owner.agent', type: 'agent', blank: true, about: 'The agent that owns it and works towards it in rounds, such as claude or codex. Blank: no owner.' },
  { key: 'owner.model', type: 'text', blank: true, about: 'The model the owner runs on. Blank: its agent\'s default.' },
  { key: 'owner.effort', type: 'choice', choices: ['low', 'medium', 'high', 'xhigh', 'max'], blank: true, about: 'How hard the owner thinks. Blank: its agent\'s default.' },
  { key: 'owner.after_ship', type: 'choice', choices: ['true', 'false'], blank: true, about: 'true: a round follows each of its tickets shipping.' },
  { key: 'owner.every', type: 'interval', blank: true, about: 'How long after its last round started the next one is due, such as 6h, 1d or 7d. Blank: none on a timer.', refusal: 'owner.every must be a whole number of hours or days, such as 6h, 1d or 7d, or "" for none on a timer.' },
  // 0796: the hours, days and quiet its rounds are kept to.
  { key: 'owner.hours', type: 'hours', blank: true, about: 'The hours its rounds may start in, in this machine\'s local time, such as 22:00-06:00, which crosses midnight. Blank: any time.', refusal: 'owner.hours must be a start and an end in 24-hour time, such as 22:00-06:00 or 09:00-17:30, or "" for any time.' },
  { key: 'owner.days', type: 'days', blank: true, about: 'The days its rounds may start on, such as mon-fri or sat,sun. Hours that cross midnight count as the day they start on. Blank: every day.', refusal: 'owner.days must be days or spans of days, as mon, tue, wed, thu, fri, sat and sun, such as mon-fri or sat,sun, or "" for every day.' },
  { key: 'owner.when_idle', type: 'choice', choices: ['true', 'false'], blank: true, about: 'true: its rounds start only while no build or review is running.' },
  // 0794: the standing approval, which lets the owner set its own tickets ready, and its limits. Only you widen them.
  { key: 'owner.ready', type: 'choice', choices: ['off', 'on'], blank: true, about: 'on: a standing approval, so the owner sets the tickets it writes ready itself, of any kind and risk. Blank is off.' },
  { key: 'owner.max_open', type: 'count', blank: true, about: 'How many of its tickets may be ready or being built at once while the owner sets them ready. Blank: no limit.', refusal: 'owner.max_open must be a whole number, such as 3, or "" for no limit.' },
  { key: 'owner.max_per_week', type: 'count', blank: true, about: 'How many tickets the owner may set ready in a week, the last seven days. Blank: no limit.', refusal: 'owner.max_per_week must be a whole number, such as 10, or "" for no limit.' },
  // 0795: its budget, which holds its new work while it's used up.
  { key: 'budget.weekly_cost', type: 'money', blank: true, about: 'The most its work may cost in the last seven days, in US dollars: every ticket linked to it and every round. Blank: no cap.', refusal: 'budget.weekly_cost must be an amount in US dollars, such as 20 or 12.50, or "" for no cap.' },
  { key: 'budget.hold_above', type: 'percent', blank: true, about: 'A share of the weekly usage window, such as 80: while its owner\'s agent or the builder has used more, it starts no new work. Blank: no hold.', refusal: 'budget.hold_above must be a percentage from 0 to 100, such as 80, or "" for no hold.' },
];

// 0795: an amount in dollars, or a percentage, as a number, or null when it isn't one.
export const moneyOf = v => (n => (n !== null && n >= 0 && n <= 1e9 ? n : null))(numberOf(typeof v === 'string' ? v.trim() : v));
export const percentOf = v => (n => (n !== null && n <= 100 ? n : null))(moneyOf(v));
const AMOUNTS = { money: moneyOf, percent: percentOf };

// 0794: a limit such as owner.max_open as a whole number, or null when it isn't one (blank: no limit).
export function countOf(v) {
  if (typeof v === 'number') return Number.isInteger(v) && v >= 0 && v <= 9999 ? v : null;
  return /^\d{1,4}$/.test(String(v ?? '').trim()) ? Number(String(v).trim()) : null;
}

// 0793: an interval such as 6h or 7d in ms, or null when it isn't one.
export function everyMs(v) {
  const m = /^([1-9]\d{0,3})([hd])$/.exec(String(v ?? '').trim());
  return m ? Number(m[1]) * (m[2] === 'h' ? 36e5 : 864e5) : null;
}

// Why `value`, as typed, isn't allowed for setting `s`, or null when it is.
export function refusalOf(s, value) {
  if (value === '' ? s.blank : s.type === 'text' || s.type === 'agent' || (s.type === 'interval' && everyMs(value) !== null) || (s.type === 'hours' && parseHours(value) !== null) || (s.type === 'days' && parseDays(value) !== null) || (s.type === 'number' && numberOf(value) !== null) || (s.type === 'count' && countOf(value) !== null) || (AMOUNTS[s.type] && AMOUNTS[s.type](value) !== null) || (s.type === 'choice' && s.choices.includes(value))) return null;
  return s.refusal ?? `${s.key} must be ${s.choices.slice(0, -1).join(', ')} or ${s.choices.at(-1)} (got "${value}").`;
}

const isBlock = v => !!v && typeof v === 'object' && !Array.isArray(v);
// What frontmatter `fm` holds for a setting: '' when it's missing or blank, a number where one is wanted, and a value
// put in by hand that isn't allowed as it is.
export function settingValue(fm, { key, type }) {
  let v = fm;
  for (const part of key.split('.')) v = isBlock(v) && Object.hasOwn(v, part) ? v[part] : '';
  if (type === 'number') return numberOf(v) ?? settingValue(fm, { key });
  if (type === 'count') return countOf(v) ?? settingValue(fm, { key }); // 0794
  if (AMOUNTS[type]) return AMOUNTS[type](v) ?? settingValue(fm, { key }); // 0795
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

// 0793: the owner `fm` names: { agent, model, effort, after_ship, every }, agent '' when it has none. 0796: and hours,
// days and when_idle. 0794: and its standing approval, ready, with its limits, max_open and max_per_week, each null for none.
export function ownerOf(fm) {
  const v = key => settingValue(fm, { key: `owner.${key}` });
  return { agent: v('agent'), model: v('model'), effort: v('effort'), after_ship: v('after_ship') === 'true', every: v('every'), hours: v('hours'), days: v('days'), when_idle: v('when_idle') === 'true', ready: v('ready') === 'on', max_open: countOf(v('max_open')), max_per_week: countOf(v('max_per_week')) };
}

// 0795: its budget: { weekly_cost, hold_above }, each null for none, or for a value put in by hand that can't be read.
export const budgetOf = fm => ({ weekly_cost: moneyOf(settingValue(fm, { key: 'budget.weekly_cost' })), hold_above: percentOf(settingValue(fm, { key: 'budget.hold_above' })) });
