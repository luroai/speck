// 0796: keeping an owner's rounds to set hours. owner.hours (such as 22:00-06:00, in the machine's local time, and it
// may cross midnight), owner.days (such as mon-fri or sat,sun) and owner.when_idle (only while no build or review is
// running). Blank hours or days allow any time or day. Hours that cross midnight belong to the day they start on, so
// 22:00-06:00 on fri runs from Friday 22:00 to Saturday 06:00.
import { padId } from './core.mjs';

export const DAY_NAMES = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const clock = '([01]?\\d|2[0-3]):([0-5]\\d)';
const HOURS = new RegExp(`^${clock}\\s*-\\s*${clock}$`);

// owner.hours as { start, end } in minutes since midnight, or null when it isn't a span of hours such as 22:00-06:00.
// A span that starts and ends at the same time isn't one.
export function parseHours(v) {
  const m = HOURS.exec(String(v ?? '').trim());
  if (!m) return null;
  const start = Number(m[1]) * 60 + Number(m[2]), end = Number(m[3]) * 60 + Number(m[4]);
  return start === end ? null : { start, end };
}

// owner.days as a set of day numbers (0 Sunday), or null when it isn't a list of days and spans of days such as
// mon-fri, sat,sun or mon,wed-fri. A span may wrap round the week, such as fri-mon.
export function parseDays(v) {
  const parts = String(v ?? '').toLowerCase().split(',').map(p => p.trim());
  const days = new Set(), day = d => DAY_NAMES.indexOf(d);
  for (const p of parts) {
    const [a, b, ...more] = p.split('-').map(x => x.trim());
    if (more.length || day(a) < 0 || (b !== undefined && day(b) < 0)) return null;
    for (let d = day(a); ; d = (d + 1) % 7) { days.add(d); if (b === undefined || d === day(b)) break; }
  }
  return days;
}

const blank = v => !String(v ?? '').trim();
// Whether owner settings `owner` let a round start at `ms`. A value put in by hand that can't be read limits nothing.
export function hoursAllow(owner, ms) {
  const hours = blank(owner?.hours) ? null : parseHours(owner.hours), days = blank(owner?.days) ? null : parseDays(owner.days);
  if (!hours && !days) return true;
  const t = new Date(ms), m = t.getHours() * 60 + t.getMinutes(), today = t.getDay(), dayOk = d => !days || days.has(d);
  if (!hours) return dayOk(today);
  if (hours.start < hours.end) return m >= hours.start && m < hours.end && dayOk(today);
  if (m >= hours.start) return dayOk(today);
  return m < hours.end && dayOk((today + 6) % 7); // the small hours of a span that started yesterday
}

// 0800: when the span of `hours`, such as 22:00-06:00, that `ms` falls in started (ms): the day before for the small hours
// of one that crosses midnight.
export function spanStart(hours, ms) {
  const { start } = parseHours(hours), d = new Date(ms);
  d.setHours(Math.floor(start / 60), start % 60, 0, 0);
  if (d.getTime() > ms) { d.setDate(d.getDate() - 1); d.setHours(Math.floor(start / 60), start % 60, 0, 0); }
  return d.getTime();
}

// The first time from `ms` on that `owner` lets a round start: `ms` itself when it may start then, otherwise the start
// of a minute. Null when none comes in the next eight days.
export function nextAllowed(owner, ms) {
  if (hoursAllow(owner, ms)) return ms;
  let t = Math.ceil(ms / 60000) * 60000;
  for (let i = 0; i <= 8 * 1440; i++, t += 60000) if (hoursAllow(owner, t)) return t;
  return null;
}

// Whether `owner` keeps its rounds to set hours or days at all.
export const keptToHours = owner => (!blank(owner?.hours) && !!parseHours(owner.hours)) || (!blank(owner?.days) && !!parseDays(owner.days));
// The hours and days `owner` keeps to, in words, such as "22:00-06:00 on mon-fri".
export function hoursText(owner) {
  const h = !blank(owner?.hours) && parseHours(owner.hours) ? String(owner.hours).replace(/\s+/g, '') : '', d = !blank(owner?.days) && parseDays(owner.days) ? String(owner.days).replace(/\s+/g, '') : '';
  return [h, d && `on ${d}`].filter(Boolean).join(' ') || 'any time';
}
// `ms` in the machine's local time, as YYYY-MM-DD HH:MM.
export function localTime(ms) {
  const d = new Date(ms), two = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
}

// The ids of the tickets among `tickets` (`speck status --json`'s) whose build or review round is running now.
export const busyOf = tickets => tickets.filter(t => t.build_running || (t.review_running !== null && t.review_running !== undefined)).map(t => padId(t.id));

// Why `owner` holds back a round at `now` that's otherwise due, with `busy` the tickets being built or reviewed:
// { at, waiting }, or null when nothing holds it back. `at` is when it may start (ms).
export function heldBack(owner, now, busy = []) {
  if (!hoursAllow(owner, now)) {
    const at = nextAllowed(owner, now);
    return { at, waiting: `it's kept to ${hoursText(owner)} (local time), so it starts ${at === null ? 'when they next allow' : `at ${localTime(at)}`}` };
  }
  if (owner?.when_idle && busy.length) return { at: now, waiting: `owner.when_idle is on and ${busy.join(', ')} ${busy.length === 1 ? 'is' : 'are'} being built or reviewed, so it starts once none is` };
  return null;
}
