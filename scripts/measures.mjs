// 0789: an initiative's measure: what its frontmatter says of it, and the readings kept beside the initiative's file in
// speck/initiatives/<id>.measures.jsonl, one JSON object per line: { at, value, commit, after }.
import fs from 'node:fs';
import path from 'node:path';
import { SpeckError } from './core.mjs';

// The readings change as tickets ship, without a commit, so a check that a checkout is clean leaves them out: these
// follow `git status --porcelain`, and READINGS matches a path.
export const NOT_READINGS = ['--', ':(top)', ':(top,exclude,glob)speck/initiatives/*.measures.jsonl'];
export const READINGS = /^speck\/initiatives\/[^/]+\.measures\.jsonl$/;

const NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;
// The number `v` is or is written as, or null.
export function numberOf(v) {
  const n = typeof v === 'number' ? v : typeof v === 'string' && NUMBER.test(v.trim()) ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
}
const text = v => (['string', 'number', 'boolean'].includes(typeof v) ? String(v).trim() : '');

// An initiative's measure from its frontmatter, as { measure: { command, target, direction, unit }, errors }: null with
// no errors when it has none, and null with what's wrong when it can't be used.
export function measureOf(fm) {
  const m = Object.hasOwn(fm, 'measure') ? fm.measure : '', none = { measure: null, errors: [] };
  if (m === '' || (m && typeof m === 'object' && !Array.isArray(m) && !Object.keys(m).length)) return none;
  if (!m || typeof m !== 'object' || Array.isArray(m)) return { ...none, errors: ['measure must have command, target and direction on indented lines of their own below it, or be left out.'] };
  const of = k => (Object.hasOwn(m, k) ? m[k] : ''), errors = [];
  const command = text(of('command')), target = numberOf(of('target')), direction = text(of('direction')), unit = text(of('unit'));
  if (!command) errors.push('measure\'s command must be a shell command that prints a number. Put it in quotes if it starts with [ or has a # in it.');
  if (target === null) errors.push(`measure's target must be a number (got "${text(of('target'))}").`);
  if (direction !== 'up' && direction !== 'down') errors.push(`measure's direction must be up or down: up when a higher number is better (got "${direction}").`);
  if (!unit && Array.isArray(of('unit'))) errors.push('measure\'s unit must be text, such as ms or "%".');
  return errors.length ? { ...none, errors } : { measure: { command, target, direction, unit }, errors };
}

// The number on the last line of `out` that isn't blank: the line itself, or a JSON object's `value`. Null for neither.
export function numberIn(out) {
  const last = out.trim().split('\n').pop().trim();
  if (NUMBER.test(last)) return numberOf(last);
  let v;
  try { v = JSON.parse(last); } catch { return null; }
  return v && typeof v === 'object' && Object.hasOwn(v, 'value') && typeof v.value === 'number' ? numberOf(v.value) : null;
}

export const readingsFile = (at, id) => path.join(at, 'speck', 'initiatives', `${id}.measures.jsonl`);

// Every reading of initiative `id` in the checkout `at`, in the order they were taken. A line that isn't one is left out.
export function readReadings(at, id) {
  let lines;
  try { lines = fs.readFileSync(readingsFile(at, id), 'utf8').split('\n'); } catch { return []; } // none yet
  return lines.flatMap(l => {
    let x;
    try { x = JSON.parse(l); } catch { return []; }
    if (!x || typeof x.value !== 'number' || !Number.isFinite(x.value) || typeof x.at !== 'string' || !Number.isFinite(Date.parse(x.at))) return [];
    return [{ at: x.at, value: x.value, commit: text(x.commit) || null, after: text(x.after) || null }];
  });
}

export function addReading(at, id, reading) {
  const file = readingsFile(at, id);
  try {
    const was = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
    fs.appendFileSync(file, `${was && !was.endsWith('\n') ? '\n' : ''}${JSON.stringify(reading)}\n`);
  } catch (e) { throw new SpeckError(`Couldn't write the reading to speck/initiatives/${id}.measures.jsonl (${e.code || e.message}). Check that you can write there, then run this again.`); }
}

// Whether `reading` meets the measure's target in its direction.
export const reachedBy = (m, reading) => (m.direction === 'up' ? reading.value >= m.target : reading.value <= m.target);

// What the `latest` reading (or null) says: whether it has `reached` the target or, for a standing initiative, which
// never does, whether it's `on_target`, null with no reading (0792).
export function metBy(m, latest, standing) {
  const met = !!latest && reachedBy(m, latest);
  return standing ? { reached: false, on_target: latest ? met : null } : { reached: met };
}

// How far initiative `id`'s measure `m` (or null) has got, as `speck status --json` gives it.
const SHOWN = 50;
export function measureView(at, id, m, standing = false) {
  const measures = m ? readReadings(at, id).slice(-SHOWN) : [], latest = measures.at(-1) ?? null;
  return { measure: m, measures, latest, ...metBy(m, latest, standing) };
}

const amount = (n, unit) => `${n}${unit && unit !== '%' ? ' ' : ''}${unit}`;
// The latest reading against the target, in words.
export function againstTarget({ measure: m, latest, reached, on_target: on }) {
  const says = typeof on === 'boolean' ? `: ${on ? 'on' : 'off'} target` : reached ? ': reached' : '';
  return `${latest ? amount(latest.value, m.unit) : 'No reading yet'}, target ${m.direction === 'up' ? 'at least' : 'at most'} ${amount(m.target, m.unit)}${says}`;
}
