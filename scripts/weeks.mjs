// 0792: the days and weeks speck counts by, in the machine's local time, where a week starts on Monday. On its own, as
// both the initiatives and what they cost (spend-view.mjs) count by it.
const two = n => String(n).padStart(2, '0');
const day = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
// The local day `iso` ended on, its week's Monday and its month, or nulls when it isn't known.
export const when = iso => {
  if (!iso) return { day: null, week: null, month: null };
  const d = new Date(iso), monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
  return { day: day(d), week: day(monday), month: day(d).slice(0, 7) };
};
// The Mondays the last `n` weeks started on, the one `now` is in last, as YYYY-MM-DD.
export const lastWeeks = (n, now = new Date()) => Array.from({ length: n }, (_, i) => when(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7 * (n - 1 - i), 12)).week);
