import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0788: initiatives: their files, a ticket's link to one in the commands, how far each has got in speck status, and the
// full-screen board's list of them, on a stand-in DOM.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { T, ROOT, fm, panelRepo } from './support/panel.mjs';
import { boardOf, boardView, cards, columns, part } from './support/board-view.mjs';
import { initiativeShape, readInitiatives } from '../scripts/initiatives.mjs';
import { boardWatcher } from '../scripts/board-feed.mjs';
import { lintTicket, parseTicket } from '../scripts/core.mjs';
import { statusData } from '../scripts/speck.mjs';

const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const BODY = '\n## Goal\nGet there.\n\n## Why\nIt matters.\n\n## Done when\nWe are there.\n';
const initiative = (o = {}, body = BODY) => `---\n${Object.entries({ id: '"alpha"', title: '"Alpha goal"', status: 'active', created: '2026-12-01', ...o }).filter(([, v]) => v !== null).map(([k, v]) => `${k}: ${v}`).join('\n')}\n---\n${body}`;
function repoWith(files = {}) {
  const r = panelRepo(), dir = path.join(r.dir, 'speck', 'initiatives');
  const put = (name, text) => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, name), text); };
  for (const [name, text] of Object.entries(files)) put(name, text);
  return { ...r, idir: dir, put, linkOf: file => parseTicket(fs.readFileSync(file, 'utf8')).fm.initiative };
}
const THREE = { 'alpha.md': initiative(), 'beta.md': initiative({ id: 'beta', title: 'Beta', status: 'done' }), 'gamma.md': initiative({ id: 'gamma', title: 'Gamma', status: 'dropped' }) };
const refused = (r, re, label) => { assert.equal(r.status, 1, label); assert.match(r.stderr, re, label); assert.doesNotMatch(r.stderr, /\n\s+at /, label); };

// ---------- the files ----------

test('0788 AC1: speck initiative new makes a file from the template, which passes once its sections are filled in', () => {
  const r = repoWith();
  const made = r.run('initiative', 'new', 'Sign-up: a "quick" one');
  assert.equal(made.status, 0, made.stderr);
  assert.equal(made.stdout.trim(), path.join('speck', 'initiatives', 'sign-up-a-quick-one.md'));
  const file = path.join(r.dir, made.stdout.trim()), text = fs.readFileSync(file, 'utf8'), t = parseTicket(text);
  assert.deepEqual([t.fm.id, t.fm.title, t.fm.status], ['sign-up-a-quick-one', 'Sign-up: a "quick" one', 'active']);
  assert.match(t.fm.created, /^\d{4}-\d\d-\d\d$/);
  assert.deepEqual(Object.keys(t.sections), ['goal', 'why', 'done when']);
  assert.deepEqual(initiativeShape('sign-up-a-quick-one', text).map(e => e.match(/"(.+?)"/)[1]), ['Goal', 'Why', 'Done when'], 'only its empty sections');
  fs.writeFileSync(file, text.replace(/<!--[\s\S]*?-->/g, 'Filled in.'));
  assert.equal(r.run('lint', 'sign-up-a-quick-one').status, 0);
  const before = fs.readFileSync(file, 'utf8');
  refused(r.run('initiative', 'new', 'Sign up a quick one'), /already exists/);
  assert.equal(fs.readFileSync(file, 'utf8'), before, 'never written over');
});

test('0788 AC1: an initiative\'s id always starts with a letter, and a missing title, an unknown flag or command makes nothing', () => {
  const r = repoWith();
  for (const [title, id] of [['2027 plan', 'initiative-2027-plan'], ['目標', 'initiative'], [`${'a'.repeat(49)} b`, 'a'.repeat(49)], ['True', 'true']]) {
    const made = r.run('initiative', 'new', title);
    assert.equal(path.basename(made.stdout.trim()), `${id}.md`, made.stderr);
    assert.equal(parseTicket(fs.readFileSync(path.join(r.dir, made.stdout.trim()), 'utf8')).fm.id, id);
  }
  const n = fs.readdirSync(r.idir).length;
  for (const bad of [['new'], ['new', ' '], ['new', 'A title', '--status=done'], ['nope'], [], ['constructor']]) refused(r.run('initiative', ...bad), /Usage: speck initiative/, bad.join(' '));
  assert.equal(fs.readdirSync(r.idir).length, n);
});

test('0788 AC1: the shape check names each thing wrong, and takes a measure of any kind', () => {
  assert.deepEqual(initiativeShape('alpha', initiative()), []);
  for (const measure of ['"42"', '\n  command: node count.mjs\n  target: 5']) assert.deepEqual(initiativeShape('alpha', initiative({ measure })), []);
  assert.deepEqual(initiativeShape('alpha', initiative().replaceAll('\n', '\r\n')), [], 'Windows line endings');
  for (const [text, re] of [
    ['no frontmatter', /frontmatter/], [initiative({ id: 'other' }), /id/], [initiative({ id: null }), /id/],
    [initiative({ title: '' }), /title/], [initiative({ status: 'paused' }), /active, done or dropped/], [initiative({ status: null }), /status/],
    [initiative({ created: null }), /created/], [initiative({ created: '2026-02-31' }), /created/], [initiative({ created: 'today' }), /created/],
    [initiative({}, BODY.replace('## Why\nIt matters.\n', '')), /"Why"/], [initiative({}, BODY.replace('We are there.', '<!-- later -->')), /"Done when"/],
  ]) { const errors = initiativeShape('alpha', text); assert.equal(errors.length, 1, `${errors}`); assert.match(errors[0], re); }
  assert.match(initiativeShape('Bad Name', initiative({ id: 'Bad Name' }))[0], /id/);
});

test('0788 AC1: speck lint checks one initiative or all of them, and still checks a ticket by its number', () => {
  const r = repoWith({ ...THREE, 'alpha.measures.jsonl': '{}\n' });
  assert.equal(r.run('lint').status, 0);
  r.put('broken.md', 'nothing here');
  const all = r.run('lint');
  assert.equal(all.status, 1);
  assert.match(all.stdout, /✗ speck\/initiatives\/broken\.md: .*frontmatter/);
  assert.doesNotMatch(all.stdout, /✗.*alpha/);
  assert.equal(r.run('lint', 'alpha').status, 0);
  assert.equal(r.run('lint', 'broken').status, 1);
  refused(r.run('lint', 'constructor'), /No initiative "constructor"/);
  assert.match(r.run('lint', '1').stdout, /0001 passes size rules/);
  const none = repoWith().run('lint');
  assert.equal(none.status, 0);
  assert.match(none.stdout, /No initiatives/);
});

test('0788 AC1: speck initiative list gives each one under its status, and names a file it can\'t use', () => {
  const r = repoWith({ ...THREE, 'broken.md': 'nothing here' });
  assert.equal(r.run('set', '1', 'initiative', 'alpha').status, 0);
  const { status, stdout } = r.run('initiative', 'list');
  assert.equal(status, 0);
  assert.match(stdout, /ACTIVE \(1\)\n {2}alpha {2}Alpha goal: 1 ready\n[\s\S]*DONE \(1\)\n {2}beta {2}Beta: no tickets\n[\s\S]*DROPPED \(1\)\n {2}gamma/);
  assert.match(stdout, /! speck\/initiatives\/broken\.md .*speck check broken/);
  assert.match(repoWith().run('initiative', 'list').stdout, /No initiatives/);
});

test('0788 AC1: a folder that can\'t be made, and a file that can\'t be read, are said in plain words', () => {
  const r = repoWith();
  fs.writeFileSync(r.idir, 'a file where the folder goes');
  refused(r.run('initiative', 'new', 'A goal'), /Couldn't make the folder speck\/initiatives\//);
  assert.equal(r.run('status').status, 0);
  const q = repoWith(THREE);
  fs.mkdirSync(path.join(q.idir, 'odd.md'));
  assert.match(q.run('lint', 'odd').stdout, /✗ speck\/initiatives\/odd\.md: It can't be read/);
  refused(q.run('set', '1', 'initiative', 'odd'), /has no status/);
});

// ---------- a ticket's link ----------

test('0788 AC2: speck set links a ticket to an active initiative, clears it, and refuses any other without changing the ticket', () => {
  const r = repoWith(THREE);
  const ok = r.run('set', '0001', 'initiative', 'alpha');
  assert.equal(ok.status, 0, ok.stderr);
  assert.equal(r.linkOf(r.file), 'alpha');
  const before = fs.readFileSync(r.file, 'utf8');
  for (const [id, re] of [['nope', /alpha/], ['constructor', /alpha/], ['../alpha', /alpha/], ['Alpha', /alpha/], ['beta', /is done/], ['gamma', /is dropped/]]) {
    refused(r.run('set', '0001', 'initiative', id), re, id);
    assert.equal(fs.readFileSync(r.file, 'utf8'), before);
  }
  assert.equal(r.run('set', '0001', 'initiative', '').status, 0);
  assert.equal(r.linkOf(r.file), '');
  refused(repoWith().run('set', '0001', 'initiative', 'alpha'), /speck initiative new/);
});

test('0788 AC2: speck new links its ticket, and makes none for an initiative that isn\'t active, is blank or is given twice', () => {
  const r = repoWith(THREE), count = () => fs.readdirSync(path.join(r.dir, 'speck', 'tickets')).length;
  const made = r.run('new', 'First step', '--initiative=alpha');
  assert.equal(made.status, 0, made.stderr);
  const file = path.join(r.dir, made.stdout.trim());
  assert.deepEqual([r.linkOf(file), parseTicket(fs.readFileSync(file, 'utf8')).fm.title], ['alpha', 'First step']);
  assert.equal(r.linkOf(path.join(r.dir, r.run('new', 'On its own').stdout.trim())), '');
  const n = count();
  for (const bad of [['--initiative=nope'], ['--initiative=beta'], ['--initiative='], ['--initiative'], ['--initiative=alpha', '--initiative=alpha']]) refused(r.run('new', 'Refused', ...bad), /initiative/, bad.join(' '));
  assert.equal(count(), n);
  assert.match(read('skills/speck-ticket/SKILL.md'), /--initiative=<id>/);
});

test('0788 AC2: the ready check refuses a ticket whose initiative doesn\'t exist, and warns about one that has ended', () => {
  const r = repoWith(THREE), cfg = { limits: { max_acceptance_criteria: 5, max_ticket_body_lines: 40 } };
  const linted = id => { r.write('0002-x.md', fm({ id: '"0002"', initiative: id })); const file = path.join(r.dir, 'speck', 'tickets', '0002-x.md'), raw = fs.readFileSync(file, 'utf8');
    const l = lintTicket({ ...parseTicket(raw), raw, file }, cfg), about = list => list.filter(m => /initiative/.test(m)).length; return [about(l.errors), about(l.warnings)]; };
  assert.deepEqual(['nope', 'beta', 'alpha', '""'].map(linted), [[1, 0], [0, 1], [0, 0], [0, 0]]);
});

// ---------- speck status ----------

const FIN = '2026-12-02T10:00:00.000Z';
const linkedRepo = () => {
  const r = repoWith(THREE);
  r.run('set', '1', 'initiative', 'alpha');
  r.write('0002-x.md', fm({ id: '"0002"', title: 'Second', initiative: 'alpha' }));
  r.write('0003-x.md', fm({ id: '"0003"', title: 'Third', status: 'done', finished: FIN, initiative: 'alpha' }), undefined, 'speck/tickets/done');
  r.write('0004-x.md', fm({ id: '"0004"', title: 'Fourth', initiative: 'beta' }));
  r.write('0005-x.md', fm({ id: '"0005"', title: 'Fifth' }));
  return r;
};

test('0788 AC3: speck status lists each active initiative with its tickets counted by status', () => {
  const out = linkedRepo().run('status').stdout;
  assert.match(out, /\nINITIATIVES \(1 active\)\n {2}alpha {2}Alpha goal: 1 draft, 1 ready, 1 done\n/);
  assert.doesNotMatch(out, /Beta|Gamma/);
  assert.doesNotMatch(repoWith().run('status').stdout, /INITIATIVES/);
  const empty = repoWith(THREE);
  fs.rmSync(empty.file);
  assert.match(empty.run('status').stdout, /No tickets yet[\s\S]*alpha {2}Alpha goal: no tickets/);
});

test('0788 AC3: its JSON has every initiative with its goal, when it\'s done and its tickets, and each ticket\'s initiative', () => {
  const r = linkedRepo();
  r.put('broken.md', 'nothing here');
  const out = statusData(r.dir);
  assert.deepEqual(out.initiatives.map(i => [i.id, i.status]), [['alpha', 'active'], ['beta', 'done'], ['gamma', 'dropped']]);
  assert.deepEqual(out.initiatives[0], { id: 'alpha', title: 'Alpha goal', status: 'active', goal: 'Get there.', done_when: 'We are there.', created: '2026-12-01',
    tickets: { draft: ['0002'], ready: ['0001'], building: [], reviewing: [], blocked: [], approved: [], done: [{ id: '0003', finished: FIN }], cancelled: [] } });
  assert.deepEqual(Object.fromEntries(out.tickets.map(t => [t.id, t.initiative])), { '0001': 'alpha', '0002': 'alpha', '0003': 'alpha', '0004': 'beta', '0005': null });
  assert.deepEqual(statusData(repoWith().dir).initiatives, []);
});

test('0788 AC3: an initiative is read afresh each time, and the open board hears of a change to one', async () => {
  const r = repoWith(THREE);
  assert.equal(readInitiatives(r.dir).length, 3);
  let heard, limit;
  const told = new Promise((resolve, reject) => { heard = resolve; limit = setTimeout(() => reject(new Error('no change heard in 5 seconds')), 5000); });
  const w = boardWatcher(r.dir, path.join(r.dir, 'speck', '.cache', 'runs'), () => heard());
  try { r.put('alpha.md', initiative({ status: 'done' })); await told; } finally { clearTimeout(limit); w.close(); }
  assert.equal(readInitiatives(r.dir).find(i => i.id === 'alpha').status, 'done');
});

// ---------- the board ----------

const group = (o = {}) => ({ draft: [], ready: [], building: [], reviewing: [], blocked: [], approved: [], done: [], cancelled: [], ...o });
const INITIATIVES = [
  { id: 'alpha', title: 'Alpha goal', status: 'active', tickets: group({ draft: ['0001'], ready: ['0002'], done: [{ id: '0009', finished: FIN }] }) },
  { id: 'beta', title: 'Beta', status: 'active', tickets: group({ draft: ['0003'], cancelled: ['0008'] }) },
  { id: 'gone', title: 'Gone', status: 'dropped', tickets: group() }];
const TICKETS = [T('0001', 'draft', { initiative: 'alpha' }), T('0002', 'ready', { initiative: 'alpha', stream: 'one' }), T('0003', 'draft', { initiative: 'beta' }), T('0004', 'draft', { initiative: null })];
const bar = p => p.byId('board-initiatives');
const choices = p => bar(p).children.map(b => [b.textContent, b.attrs['aria-pressed']]);
const pick = (p, name) => p.press(bar(p).children.find(b => b.textContent.startsWith(name)));
const ids = p => cards(p, p.byId('board')).map(c => part(p, c, 'card-id').textContent);

test('0788 AC4: the board lists the active initiatives with how many of their tickets are done, and choosing one shows only its tickets', async () => {
  const p = boardView([boardOf(TICKETS, { initiatives: INITIATIVES })]);
  await p.settle();
  assert.equal(bar(p).hidden, false);
  assert.deepEqual(choices(p), [['All tickets', 'true'], ['Alpha goal1 of 3 done', 'false'], ['Beta0 of 2 done, 1 cancelled', 'false']]);
  assert.deepEqual(ids(p), ['0001', '0003', '0004', '0002']);
  const alpha = bar(p).children[1];
  pick(p, 'Alpha');
  assert.deepEqual(ids(p), ['0001', '0002']);
  assert.deepEqual(choices(p).map(c => c[1]), ['false', 'true', 'false']);
  assert.equal(bar(p).children[1], alpha, 'the same button, so it keeps the focus');
  pick(p, 'Beta');
  assert.deepEqual(ids(p), ['0003']);
  pick(p, 'Beta');
  assert.equal(ids(p).length, 4, 'choosing it again shows them all');
  pick(p, 'Alpha');
  pick(p, 'All');
  assert.equal(ids(p).length, 4);
});

test('0788 AC4: the choice holds as the board changes, splits by stream too, and ends with its initiative', async () => {
  const streams = [{ id: 'one', name: 'One', colour: '' }], rows = p => p.all(p.byId('board')).filter(n => (n.className || '').split(' ').includes('stream')).map(n => n.attrs['aria-label']);
  const p = boardView([boardOf(TICKETS, { initiatives: INITIATIVES }), boardOf(TICKETS, { initiatives: INITIATIVES, streams }), boardOf([], { initiatives: INITIATIVES }), boardOf(TICKETS, { initiatives: INITIATIVES.slice(1) })]);
  const next = async () => { p.timers.shift()(); await p.settle(); };
  await p.settle();
  pick(p, 'Alpha');
  await next();
  assert.deepEqual(rows(p), ['One, 1', 'Other, 1']);
  await next();
  assert.match(p.byId('board').textContent, /Nothing in play for this initiative/);
  await next();
  assert.equal(ids(p).length, 4);
  assert.deepEqual(choices(p).map(c => c[1]), ['true', 'false']);
});

test('0788 AC4: with no active initiatives the board is as it was', async () => {
  for (const initiatives of [undefined, [], INITIATIVES.slice(2)]) {
    const p = boardView([boardOf(TICKETS, { initiatives })]);
    await p.settle();
    assert.equal(bar(p).hidden, true);
    assert.equal(bar(p).children.length, 0);
    assert.deepEqual([columns(p).length, ids(p).length], [6, 4]);
  }
});

// ---------- the docs ----------

test('0788 AC5: the brief\'s example initiative has the right shape', () => {
  const examples = [...read('docs/brief.md').matchAll(/```markdown\n(---\nid: [\s\S]*?)```/g)].map(m => m[1]);
  assert.equal(examples.length, 1);
  assert.deepEqual(initiativeShape(parseTicket(examples[0]).fm.id, examples[0]), []);
});

test('0788 AC5: no initiative of this project is named in speck\'s code or docs', () => {
  const own = readInitiatives(ROOT).flatMap(i => [i.id, i.title]).filter(n => /[\s-]/.test(n)).map(n => n.toLowerCase()); // a one-word name may be any word
  const files = ['scripts', 'templates', 'skills', 'docs'].flatMap(d => fs.readdirSync(path.join(ROOT, d), { recursive: true }).map(f => path.join(d, f))).filter(f => /\.(mjs|js|css|html|md|yml|json)$/.test(f));
  for (const f of files) { const text = read(f).toLowerCase(); for (const n of own) assert.ok(!text.includes(n), `${f} names an initiative of this project`); }
});
