// Whether a result clears the bar, for run.mjs and measure.mjs. It looks only at what the result holds, never at the
// `clears_bar` it was saved with, so results saved under an earlier bar are judged by today's.
const reaches = (r, bar) => Object.entries(bar.measures).every(([k, m]) => r.measures[k] && r.measures[k].right / r.measures[k].of >= m.at_least);
export const isFull = (r, bar) => r.set === 'exam' && !r.failed && r.runs >= bar.runs;
// `all` is every result kept. The control, a brief with no guidance, has to fail on the same cases: a bar it clears
// proves nothing. `lead` is how far ahead of it the result's right calls are, for information: null with no control.
export function judge(r, all, bar) {
  const runs = r.set === 'exam' ? bar.runs : r.runs;
  const control = all.filter(x => x.version === 'v0-control' && x.set === r.set && x.exam === r.exam && x.model === r.model && !x.failed && x.runs >= runs).sort((a, b) => a.at.localeCompare(b.at)).at(-1);
  const share = x => { const m = x?.measures['right-call']; return m ? m.right / m.of : null; };
  const mine = share(r), theirs = share(control), why = [];
  if (r.version === 'v0-control') why.push('it is the control');
  if (!isFull(r, bar)) why.push(`it isn't a full exam run, which is ${bar.runs} runs with every question answered`);
  if (!reaches(r, bar)) why.push('it misses a measure');
  if (r.harm.length) why.push('it made a blocking mistake');
  if (!control) why.push(`there is no full control run on these cases, so run v0-control with --exam --runs ${bar.runs} first`);
  else if (reaches(control, bar) && !control.harm.length) why.push('the control would pass too, so passing proves nothing');
  return { clears: !why.length, why, lead: mine === null || theirs === null ? null : mine - theirs };
}
