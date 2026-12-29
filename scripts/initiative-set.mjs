// 0791: speck initiative set, which changes one setting of an initiative: its line in the file's frontmatter, and
// nothing else in the file. The settings themselves are in initiative-settings.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { SpeckError, loadConfig, parseTicket, sh, stripComment, yamlValue } from './core.mjs';
import { commitTicketOnly } from './close.mjs';
import { FOLDER, USAGE, initiativeShape, readInitiatives } from './initiatives.mjs';
import { SETTINGS, refusalOf, settingValue } from './initiative-settings.mjs';
import { refuseInRound } from './owner.mjs'; // 0793
import { agentRefusal } from './owner-round.mjs';
import { checkWidening } from './owner-ready.mjs'; // 0794

// A number is written bare: a measure's target, and a limit that isn't blank (0794).
const bareNumber = (s, value) => s.type === 'number' || (['count', 'money', 'percent'].includes(s.type) && value !== ''); // 0795: and a budget's

// What a block is given when setting one of its fields makes it, for a field that has a usual value.
const NEW_BLOCK = { measure: { direction: 'up' } };

const fmOf = raw => { try { return parseTicket(raw.replace(/\r\n/g, '\n')).fm; } catch { return null; } };
const bare = line => stripComment(line).trim();
const indentOf = line => line.length - line.trimStart().length;

// `line` with `written` as its value, keeping its indent, any comment after the value and its line ending.
function withValue(line, written) {
  const at = line.indexOf(':') + 1, old = line.slice(at);
  return `${line.slice(0, at)}${written && ` ${written}`}${old.slice(stripComment(old).length)}`;
}

// The lines of `raw` up to the --- that ends its frontmatter, and where that is.
function linesOf(raw) {
  const lines = raw.split('\n');
  return { lines, end: lines.findIndex((l, i) => i && l.startsWith('---')), cr: raw.startsWith('---\r\n') ? '\r' : '' };
}
// The last line between `from` and `to` that sets `name`, as the last one is the one speck reads, or -1.
const lineOf = (lines, name, from, to, nested) => lines.slice(0, to).findLastIndex((l, i) => i >= from && bare(l).startsWith(`${name}:`) && (indentOf(l) > 0) === nested);
// The line after the last one that sets something inside the block that starts at `top`.
function blockEnd(lines, top, end) {
  let last = top;
  for (let i = top + 1; i < end; i++) {
    if (!bare(lines[i])) continue;
    if (!indentOf(lines[i])) break;
    last = i;
  }
  return last + 1;
}

// `raw` without the block `name`.
function without(raw, name) {
  const { lines, end } = linesOf(raw), top = lineOf(lines, name, 1, end, false);
  if (top < 0) return raw;
  lines.splice(top, blockEnd(lines, top, end) - top);
  return without(lines.join('\n'), name);
}

// `raw` with the setting `key` written as `written`, adding its line, and its block, when there's none.
function withSetting(raw, key, written) {
  const { lines, end, cr } = linesOf(raw), [name, field] = key.split('.');
  const top = lineOf(lines, name, 1, end, false);
  let atEnd = end; // above any blank line before the ---
  while (atEnd > 1 && !lines[atEnd - 1].trim()) atEnd--;
  if (!field) {
    if (top < 0) lines.splice(atEnd, 0, `${name}: ${written}${cr}`);
    else lines[top] = withValue(lines[top], written);
    return lines.join('\n');
  }
  const stop = top < 0 ? -1 : blockEnd(lines, top, end);
  if (stop > top + 1) {
    const at = lineOf(lines, field, top + 1, stop, true);
    if (at >= 0) lines[at] = withValue(lines[at], written);
    else lines.splice(stop, 0, `${lines.slice(top + 1, stop).find(bare).match(/^\s*/)[0]}${field}: ${written}${cr}`);
    return lines.join('\n');
  }
  const fields = Object.entries({ [field]: written, ...(field in (NEW_BLOCK[name] ?? {}) ? {} : NEW_BLOCK[name]) }).map(([k, v]) => `  ${k}: ${v}${cr}`);
  if (top < 0) lines.splice(atEnd, 0, `${name}:${cr}`, ...fields);
  else lines.splice(top, 1, withValue(lines[top], ''), ...fields);
  return lines.join('\n');
}

// speck initiative set <id> <key> <value>
export function setInitiative(repo, [id, key, ...rest]) {
  refuseInRound('change an initiative\'s settings'); // 0793
  if (!id || !key || !rest.length) throw new SpeckError(USAGE);
  const value = key === 'title' ? rest.join(' ').replace(/\s+/g, ' ').trim() : rest.join(' ').trim();
  const s = SETTINGS.find(x => x.key === key), rel = `${FOLDER}/${id}.md`;
  if (!readInitiatives(repo).some(i => i.id === id)) throw new SpeckError(`No initiative "${id}" in ${FOLDER}/. \`speck initiative list\` lists them.`);
  if (!s) throw new SpeckError(`An initiative has no setting "${key}", so nothing changed. Use one of ${SETTINGS.map(x => x.key).join(', ')}.`);
  const why = refusalOf(s, value);
  if (why) throw new SpeckError(`${why} Nothing changed.`);
  const agentWhy = key === 'owner.agent' && value !== '' ? agentRefusal(repo, value) : null; // 0793
  if (agentWhy) throw new SpeckError(agentWhy);
  const { raw, text, now } = writeSetting(repo, id, s, value, { check: was => checkWidening(was, key, value) }); // 0794: only you turn a standing approval on or widen its limits. 0820: or end an initiative
  const [name, field] = key.split('.');
  console.log(text === raw ? `${id} ${key} is already ${value === '' ? 'blank' : value}` : value === '' ? `${id} ${key} is now blank` : `${id} ${key} → ${value}`);
  // 0792: such as the Done when that a standing initiative made a goal hasn't got.
  const had = key === 'type' ? initiativeShape(id, raw) : [], needs = key === 'type' ? initiativeShape(id, text).filter(e => !had.includes(e)) : [];
  if (needs.length) console.log(`It needs fixing in ${rel} now: ${needs.join(' ')}`);
  const missing = field && settingValue(now, { key: name, type: 'remove' }) ? SETTINGS.filter(x => x.key.startsWith(`${name}.`) && !x.blank && settingValue(now, x) === '').map(x => x.key) : [];
  if (missing.length) console.log(`Its ${name} still needs ${missing.join(' and ')} before speck can use it: speck initiative set ${id} ${missing[0]} <value>`);
}

// Writes setting `s` of initiative `id` as `value`, already allowed for it, and commits the file: { raw, text, now }, the
// file before and after and its frontmatter now. `check(was)`, given the frontmatter as it was, throws to refuse the
// change, and it's all that decides who may make it: speck initiative set gives checkWidening, and the director's answer
// to an owner's question its own bounds (0816, director-raise.mjs). Throws with nothing changed when it can't be made.
export function writeSetting(repo, id, s, value, { check, message = `speck: initiative ${id}: ${s.key} ${value === '' ? 'cleared' : 'changed'}` }) {
  const key = s.key, rel = `${FOLDER}/${id}.md`, file = path.join(repo, FOLDER, `${id}.md`);
  // As with setting a ticket ready: the change is committed, and builds and speck run read the base branch.
  const base = loadConfig(repo).base_branch, branch = sh('git', ['symbolic-ref', '--short', '-q', 'HEAD'], { cwd: repo }).stdout?.trim();
  if (branch !== base) throw new SpeckError(`This checkout is ${branch ? `on "${branch}"` : 'not on a branch'}, not ${base}, so the change would be committed to the wrong branch and nothing changed. Switch to ${base}, then run this again.`);

  let raw = '';
  try { raw = fs.readFileSync(file, 'utf8'); } catch { /* said below, with a file that has no frontmatter */ }
  const was = fmOf(raw), [name, field] = key.split('.');
  if (!was) throw new SpeckError(`${rel} can't be read as an initiative, so nothing changed. Run speck check ${id} to see why.`);
  check(was);
  const block = field && settingValue(was, { key: name, type: 'remove' });
  if (block && (typeof block !== 'object' || Array.isArray(block))) throw new SpeckError(`${name} in ${rel} isn't a block with ${field} on a line of its own below it, so nothing changed. Remove it with \`speck initiative set ${id} ${name} ""\`, then run this again.`);

  // A list, which no setting takes, can look the same as the text given.
  const isList = Array.isArray(field ? was[name]?.[field] : was[name]);
  let text = raw;
  if (s.type === 'remove') text = without(raw, name);
  else if (field && !block && value === '') { /* a blank field adds no block */ }
  else if (isList || String(settingValue(was, s)) !== value) text = withSetting(raw, key, bareNumber(s, value) ? value : value === '' ? '""' : yamlValue(value));
  const now = fmOf(text);
  // Read back before it's written: a file laid out in a way this doesn't expect is left for a person to change.
  const others = fm => {
    const rest = structuredClone(fm);
    if (block) delete rest[name][field]; else delete rest[name];
    return rest;
  };
  const read = now && settingValue(now, s);
  if (!now || (bareNumber(s, value) ? read !== Number(value) : read !== value) || !isDeepStrictEqual(others(now), others(was)))
    throw new SpeckError(`Couldn't change ${key} in ${rel} without changing something else, so nothing changed. Change it in the file, then run speck check ${id}.`);

  if (text !== raw) try { fs.writeFileSync(file, text); } catch (e) { throw new SpeckError(`Couldn't write ${rel} (${e.code || e.message}), so nothing changed. Check that you can write there, then run this again.`); }
  if (sh('git', ['status', '--porcelain', '--', rel], { cwd: repo }).stdout.trim()) {
    const commit = commitTicketOnly(repo, file, raw, message);
    if (commit.status !== 0) throw new SpeckError(`Couldn't commit ${rel}, so nothing changed:\n${(commit.stderr || commit.stdout || '').trim().split('\n').slice(-5).join('\n')}\nFix that, then run this again.`);
  }
  return { raw, text, now };
}
