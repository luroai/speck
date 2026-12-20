import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0796: keeping an initiative owner's rounds to set hours, days and quiet times.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './support/panel.mjs';
import { initiative, repoWith } from './support/initiatives.mjs';
import { owned, round } from './support/owner.mjs';
import { readInitiatives } from '../scripts/initiatives.mjs';
import { statusData } from '../scripts/speck.mjs';
import { ownerDue, readRounds } from '../scripts/owner.mjs';
import { ownerQueue } from '../scripts/owner-round.mjs';
import { busyOf, hoursAllow, nextAllowed, parseDays, parseHours } from '../scripts/owner-hours.mjs';

const refused = (x, re, label) => { assert.equal(x.status, 1, `${label ?? ''} ${x.stdout}`); assert.match(x.stderr, re, label); assert.doesNotMatch(x.stderr, /\n\s+at /, label); };
const ok = (x, label) => assert.equal(x.status, 0, `${label ?? ''} ${x.stderr}`);
const H = 36e5, D = 864e5, iso = ms => new Date(ms).toISOString();
// Local times: 21 December 2026 is a Monday.
const at = (day, h, m = 0) => new Date(2026, 11, day, h, m).getTime();
const two = n => String(n).padStart(2, '0'), hhmm = ms => { const d = new Date(ms); return `${two(d.getHours())}:${two(d.getMinutes())}`; };

function repo(text = initiative()) {
  const r = repoWith({ 'alpha.md': text });
  r.g('add', '-A'); r.g('commit', '-qm', 'alpha');
  return { ...r, alpha: () => readInitiatives(r.dir).find(i => i.id === 'alpha'), text: () => fs.readFileSync(path.join(r.idir, 'alpha.md'), 'utf8') };
}
const it = owner => ({ id: 'alpha', status: 'active', owner: { agent: 'claude', model: '', effort: '', after_ship: false, every: '', hours: '', days: '', when_idle: false, ...owner } });

test('0796 AC1: owner.hours, owner.days and owner.when_idle are changed with speck initiative set and listed in settings', () => {
  const r = repo(owned());
  for (const [key, value] of [['owner.hours', '22:00-06:00'], ['owner.days', 'mon-fri'], ['owner.days', 'sat,sun'], ['owner.when_idle', 'true'], ['owner.hours', '9:30-17:00']]) ok(r.run('initiative', 'set', 'alpha', key, value), `${key} ${value}`);
  const o = r.alpha().owner;
  assert.equal(o.hours, '9:30-17:00');
  assert.equal(o.days, 'sat,sun');
  assert.equal(o.when_idle, true);
  assert.deepEqual(r.alpha().errors, []);
  const settings = statusData(r.dir).initiatives[0].settings, of = k => settings.find(s => s.key === k);
  for (const k of ['owner.hours', 'owner.days', 'owner.when_idle']) assert.equal(of(k).blank, true, k);
  assert.equal(of('owner.hours').value, '9:30-17:00');
  assert.equal(of('owner.hours').type, 'hours');
  assert.equal(of('owner.days').type, 'days');
  assert.deepEqual(of('owner.when_idle').choices, ['true', 'false']);
  for (const k of ['owner.hours', 'owner.days', 'owner.when_idle']) ok(r.run('initiative', 'set', 'alpha', k, ''), `${k} blank`);
  assert.deepEqual([r.alpha().owner.hours, r.alpha().owner.days, r.alpha().owner.when_idle], ['', '', false]);
});

test('0796 AC1: a value it can\'t read is refused, changing nothing', () => {
  const r = repo(owned()), before = r.text();
  for (const [key, value, re] of [['owner.hours', '22-06', /22:00-06:00/], ['owner.hours', '25:00-01:00', /22:00-06:00/], ['owner.hours', '10:00-10:00', /22:00-06:00/], ['owner.hours', '10:60-11:00', /22:00-06:00/], ['owner.hours', 'constructor', /22:00-06:00/],
    ['owner.days', 'monday', /mon-fri or sat,sun/], ['owner.days', 'mon-', /mon-fri/], ['owner.days', 'mon,,fri', /mon-fri/], ['owner.days', '__proto__', /mon-fri/], ['owner.when_idle', 'yes', /true or false/]])
    refused(r.run('initiative', 'set', 'alpha', key, value), re, `${key} ${value}`);
  assert.equal(r.text(), before);
  assert.deepEqual(parseHours('22:00-06:00'), { start: 1320, end: 360 });
  assert.equal(parseHours(''), null);
  assert.deepEqual([...parseDays('fri-mon')].sort(), [0, 1, 5, 6], 'a span may wrap round the week');
  assert.deepEqual([...parseDays('Mon, wed-fri')].sort(), [1, 3, 4, 5]);
});

test('0796 AC2: a round due outside its hours or days waits, and starts when they next allow', () => {
  const night = it({ every: '1d', hours: '22:00-06:00' }), last = { started: iso(at(20, 14)), result: 'ok' };
  const d = ownerDue(night, [last], [], at(21, 14));
  assert.equal(d.due, false, 'due on its timer, but outside its hours');
  assert.equal(d.at, at(21, 22));
  assert.match(d.waiting, /kept to 22:00-06:00 \(local time\), so it starts at 2026-12-21 22:00/);
  assert.equal(ownerDue(night, [last], [], at(21, 23)).due, true, 'in its hours');
  assert.equal(ownerDue(night, [last], [], at(22, 3)).due, true, 'past midnight');
  assert.equal(ownerDue(night, [last], [], at(22, 6)).due, false, 'its end is outside');
  assert.equal(ownerDue(it({ every: '1d', hours: '22:00-06:00' }), [{ started: iso(at(21, 10)), result: 'ok' }], [], at(21, 12)).at, at(22, 22), 'not yet due: next due once its timer has passed, in its hours');
  // Hours that cross midnight count as the day they start on.
  const weekdays = it({ every: '1d', hours: '22:00-06:00', days: 'mon-fri' });
  assert.equal(hoursAllow(weekdays.owner, at(26, 2)), true, 'Saturday 02:00 is Friday night');
  assert.equal(hoursAllow(weekdays.owner, at(26, 23)), false, 'Saturday 23:00 is not');
  assert.equal(nextAllowed(weekdays.owner, at(27, 2)), at(28, 22), 'from Sunday night it waits for Monday night');
  const dayOnly = it({ after_ship: true, days: 'sat,sun' });
  const shipped = [{ id: '0005', finished: iso(at(21, 9)) }];
  const w = ownerDue(dayOnly, [last], shipped, at(21, 10));
  assert.equal(w.due, false);
  assert.equal(w.at, at(26, 0), 'after a ship on a Monday, it waits for Saturday');
  assert.equal(ownerDue(dayOnly, [last], shipped, at(26, 0, 5)).due, true, 'and then starts');
  const limited = { ...last, result: 'limit', retry_at: iso(at(21, 15)) };
  assert.equal(ownerDue(night, [limited], [], at(21, 14)).at, at(21, 22), 'a usage limit that resets outside its hours waits for them');
  assert.equal(ownerDue(it({ every: '1d', hours: 'nonsense' }), [last], [], at(21, 14)).due, true, 'hours put in by hand that can\'t be read hold nothing back');
});

test('0796 AC2: with owner.when_idle on, a due round waits while a build or review is running', () => {
  const quiet = it({ every: '1d', when_idle: true }), last = { started: iso(at(20, 14)), result: 'ok' };
  const w = ownerDue(quiet, [last], [], at(21, 14), ['0005']);
  assert.equal(w.due, false);
  assert.match(w.waiting, /owner\.when_idle is on and 0005 is being built or reviewed/);
  assert.equal(ownerDue(quiet, [last], [], at(21, 14), []).due, true, 'idle');
  assert.equal(ownerDue(it({ every: '1d' }), [last], [], at(21, 14), ['0005']).due, true, 'off: busy or not');
  assert.deepEqual(busyOf([{ id: '0005', build_running: true, review_running: null }, { id: '0006', build_running: false, review_running: 2 }, { id: '0007', build_running: false, review_running: null }]), ['0005', '0006']);
});

test('0796 AC2: speck run holds a round back outside its hours and while busy, and status --json says when it is next due and why', () => {
  const now = Date.now(), from = hhmm(now + 2 * H), to = hhmm(now + 3 * H);
  const r = repo(owned({ every: '1d', hours: `"${from}-${to}"` }));
  const started = [], cfg = () => ({ base_branch: 'main' }), launch = (repoDir, id) => started.push(id);
  ownerQueue({ repo: r.dir, readConfig: cfg, launch, now: () => now }).check([]);
  assert.deepEqual(started, [], 'outside its hours');
  const o = statusData(r.dir).initiatives[0].owner;
  assert.equal(o.due_now, false);
  assert.equal(hhmm(Date.parse(o.next_due)), from, 'next due when its hours start');
  assert.ok(Date.parse(o.next_due) > now + H && Date.parse(o.next_due) <= now + 2 * H + 60000);
  assert.match(o.waiting, new RegExp(`kept to ${from}-${to}`));
  assert.ok(r.run('status').stdout.includes(`waiting: it's kept to ${from}-${to}`), 'speck status says it in its line');
  const q = repo(owned({ every: '1d', when_idle: 'true' }));
  ownerQueue({ repo: q.dir, readConfig: cfg, launch }).check([{ id: '0005', build_running: true, review_running: null }]);
  assert.deepEqual(started, [], 'while a build is running');
  ownerQueue({ repo: q.dir, readConfig: cfg, launch }).check([{ id: '0005', build_running: false, review_running: null }]);
  assert.deepEqual(started, ['alpha'], 'once none is');
});

test('0796 AC3: speck initiative round, run by the user, starts a round whatever the hours, and says so', () => {
  const now = Date.now(), r = repo(owned({ every: '1d', hours: `"${hhmm(now + 2 * H)}-${hhmm(now + 3 * H)}"` }));
  const x = round(r, 'ok');
  ok(x);
  assert.match(x.stdout, /Starting it now, as you started it yourself, though it's kept to \d\d:\d\d-\d\d:\d\d \(local time\)\./);
  assert.equal(readRounds(r.dir, 'alpha')[0].result, 'ok');
  const plain = repo(owned({ every: '1d' }));
  assert.doesNotMatch(round(plain, 'ok').stdout, /Starting it now/, 'nothing to say when its hours allow it');
});

test('0796 AC4: a round that triages commits the notes it changed and filed, and leaves ones changed before it began', () => {
  const r = repo(owned());
  const note = name => path.join(r.dir, 'speck', 'ideas', name), put = (name, status = 'inbox') => { fs.mkdirSync(path.dirname(note(name)), { recursive: true }); fs.writeFileSync(note(name), `# ${name}\n\nCaptured: 2026-12-19 10:00 · Status: ${status}\n\n## What\nSomething.\n`); };
  put('2026-12-19-covered.md'); put('2026-12-19-worth-it.md'); put('2026-12-19-yours.md');
  r.g('add', '-A'); r.g('commit', '-qm', 'notes');
  fs.appendFileSync(note('2026-12-19-yours.md'), 'An edit of your own.\n');
  ok(round(r, 'triage', { OWNER_DROP: note('2026-12-19-covered.md'), OWNER_SOURCE: 'speck/ideas/2026-12-19-worth-it.md' }));
  const files = r.g('show', '--name-status', '--no-renames', '--format=', 'HEAD');
  assert.match(files, /^M\s+speck\/ideas\/2026-12-19-covered\.md$/m, 'the note it dropped');
  assert.match(files, /^D\s+speck\/ideas\/2026-12-19-worth-it\.md$/m, 'the note it ticketed, from where it was');
  assert.match(files, /^A\s+speck\/ideas\/done\/2026-12-19-worth-it\.md$/m, 'and where it went');
  assert.doesNotMatch(files, /yours/, 'not your own edit');
  assert.equal(r.g('status', '--porcelain', '--', 'speck').trim(), 'M speck/ideas/2026-12-19-yours.md', 'your own edit is left as it was');
});

test('0796 AC4: the docs\' example is a standing initiative, kept to night hours, that triages the inbox', () => {
  const brief = fs.readFileSync(path.join(ROOT, 'docs', 'brief.md'), 'utf8');
  for (const name of ['`owner.hours`', '`owner.days`', '`owner.when_idle`', '`22:00-06:00`', '`mon-fri`', '`sat,sun`']) assert.ok(brief.includes(name), name);
  const example = brief.match(/```yaml\n(---\nid: "ideas-inbox"[\s\S]*?---)\n```\n\n```markdown\n(## How to work towards it\n[\s\S]*?)```/);
  assert.ok(example, 'the example');
  const r = repoWith({ 'ideas-inbox.md': `${example[1]}\n\n## Goal\nA clear inbox.\n\n## Why\nIt grows.\n\n${example[2]}` }), [i] = readInitiatives(r.dir);
  assert.deepEqual(i.errors, []);
  assert.equal(i.type, 'standing');
  assert.equal(i.owner.hours, '22:00-06:00');
  assert.equal(i.owner.every, '1d');
  assert.match(example[2], /speck-ticket/);
  const skill = fs.readFileSync(path.join(ROOT, 'skills', 'speck-ticket', 'SKILL.md'), 'utf8');
  assert.ok(skill.includes('--initiative=<its id>'), 'the owner\'s tickets are linked to its initiative');
});
