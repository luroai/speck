// 0801: with watch: decide, speck allows a low-risk ticket blocked at the review limit 2 more rounds by itself.
import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { runIn, gIn } from './support/ship.mjs';
import { TICKET, read, verdict, mergeRepo, spawnReview } from './support/merge-rounds.mjs';
import { OPTION, QUESTION, blockedRepo } from './support/blocked.mjs';
import { CHECK, checking, settings, blocked } from './support/app-check.mjs';
import { gitEnv, ROOT } from './support/panel.mjs';
import { nextAction, extraRound, allowedRounds, allowedLine, allowedBy, ticketNext } from '../scripts/review.mjs';
import { statusData, loadConfig } from '../scripts/speck.mjs';
import { goWith } from '../scripts/go-with.mjs';
import { foremanView } from '../scripts/foreman.mjs';
import { foremanFixQueue } from '../scripts/foreman-fix.mjs';
import { foremanBoard } from '../scripts/foreman-took.mjs';
import { reviewPack, roundsLine } from '../scripts/pack.mjs';
import { findTicket } from '../scripts/core.mjs';

Object.assign(process.env, gitEnv); // goWith commits in this process

const LIMIT_Q = `${QUESTION}\nReview limit: yes`;
const NOW = new Date('2026-12-28T10:00:00Z'), WHEN = '2026-12-28 10:00 UTC';
const cfg = { limits: { max_review_rounds: 3, max_merge_rounds: 2, escalate_after_repeat_disputes: 2 } };
const finding = id => ({ id, severity: 'blocking', state: 'open', file: 'a', issue: `${id} issue` });
const round = (n, meta = {}) => ({ meta: { round: n, reviewer: 'codex', ...meta }, verdict: verdict('changes_requested', [finding(`A${n}`), finding(`B${n}`)]) });
const three = () => [1, 2, 3].map(n => round(n));
const raw = (...whos) => `---\nid: "0001"\n---\n## Notes\n- A note.\n${whos.map(w => allowedLine(w, WHEN)).join('\n')}\n## Blocked question\n`;

// A repo blocked at the review limit with `watch`, and speck run's check of it.
function limited({ watch = 'decide', question = LIMIT_Q, edit = s => s } = {}) {
  const r = blockedRepo({ question });
  settings(r, { watch, start: '' });
  const text = edit(r.ticket());
  if (text !== r.ticket()) { fs.writeFileSync(r.file, text); r.g('commit', '-qm', 'edited', r.file); }
  const said = [];
  const q = foremanFixQueue({ repo: r.dir, readConfig: () => loadConfig(r.dir), say: m => said.push(m) });
  const will = () => foremanBoard([findTicket(r.dir, '0001')], loadConfig(r.dir), r.runs)[0].foreman_will;
  return { ...r, said, will, check: () => q.check(statusData(r.dir).tickets) };
}
const taken = n => s => s.replace('- A note.', ['- A note.', ...Array.from({ length: n }, () => `- Went with the recommendation: X (chosen by speck, as watch is decide, ${WHEN}).`)].join('\n'));

test('0801 AC1: with watch: decide, speck takes a low-risk review-limit question, and the Notes say it allowed 2 more rounds', () => {
  const r = limited();
  r.check();
  assert.match(r.ticket(), /^status: building$/m);
  assert.match(r.ticket(), /^- Went with the recommendation: .+ \(chosen by speck, as watch is decide, /m);
  assert.match(r.ticket(), /^- Review limit: speck allowed 2 more review rounds \(.+ UTC\)\.$/m);
  assert.doesNotMatch(r.ticket(), /you allowed/);
  assert.equal(allowedRounds(r.ticket()), 2);
  assert.deepEqual(ticketNext(r.ticket(), three(), cfg), { action: 'fix' });
  const rec = JSON.parse(fs.readFileSync(r.record, 'utf8'));
  assert.equal(rec.go_with.option, OPTION, 'speck run resumes the build with it');
});

test('0801 AC1: any other question speck takes allows no rounds', () => {
  const r = limited({ question: QUESTION });
  r.check();
  assert.match(r.ticket(), /^status: building$/m);
  assert.equal(allowedRounds(r.ticket()), 0);
});

test('0801 AC1: a review-limit question with a check in the app is taken once speck has checked it, and allows the rounds too', () => {
  const question = `${LIMIT_Q}\nCheck in the app: ${CHECK}`, args = ['0001', OPTION, '--saw=It shows', '--why=As asked'];
  const { r, a } = checking({ question });
  a.check(blocked({ blocked_review_limit: true }));
  a.act('decide', ...args);
  assert.match(r.ticket(), /^- Review limit: speck allowed 2 more review rounds \(2026-11-11 14:00 UTC\)\.$/m);
  assert.equal(allowedRounds(r.ticket()), 2);
  assert.equal(statusData(r.dir).tickets.find(t => t.id === '0001').foreman_took.length, 1, 'still read as a call speck made');
  const fix = checking({ question, watch: 'fix' });
  fix.a.check(blocked({ blocked_review_limit: true }));
  assert.throws(() => fix.a.act('decide', ...args), /review limit/, 'AC4: not with fix');
  assert.equal(allowedRounds(fix.r.ticket()), 0);
});

test('0801 AC2: speck stops after 3 recommendations, and leaves a ticket that isn\'t low risk or has no recommendation', () => {
  const third = limited({ edit: taken(2) });
  assert.equal(third.will(), true);
  third.check();
  assert.match(third.ticket(), /^status: building$/m, 'the third is taken');
  for (const [why, o] of [['3 taken', { edit: taken(3) }], ['high risk', { edit: s => s.replace(/^risk: .*$/m, 'risk: high') }],
    ['no recommendation', { question: LIMIT_Q.replace(/^Recommended:.*\n/m, '') }]]) {
    const r = limited(o);
    assert.equal(r.will(), false, why);
    r.check(); r.check();
    assert.match(r.ticket(), /^status: blocked$/m, why);
    assert.equal(allowedRounds(r.ticket()), 0, why);
    assert.equal(goWith(r.dir, '0001', NOW, { by: 'foreman' }).status, 409, why);
    assert.ok(r.said.length <= 1, `${why}: said at most once`);
  }
});

test('0801 AC3: a review-limit ticket speck will take isn\'t counted under Needs you, and one it won\'t is', () => {
  const word = r => {
    const c = loadConfig(r.dir), run = { on: true, pid: 1 };
    return foremanView({ run, record: { lock: 1, building: [], ready: [] }, tickets: foremanBoard([findTicket(r.dir, '0001')], c, r.runs), fixing: c.watch }).word;
  };
  assert.doesNotMatch(word(limited()), /Needs you/);
  assert.equal(word(limited({ edit: taken(3) })), 'Needs you 1');
  assert.equal(word(limited({ watch: 'fix' })), 'Needs you 1');
});

test('0801 AC3: each allowed round is put down to whoever allowed it', () => {
  assert.equal(allowedBy(raw('speck'), three()), 'speck');
  assert.equal(allowedBy(raw('you'), three()), 'you');
  const s = n => round(n, { allowed: 'speck' }), y = n => round(n, { allowed: true });
  assert.equal(allowedBy(raw('speck', 'you'), [...three(), s(4)]), 'speck');
  assert.equal(allowedBy(raw('speck', 'you'), [...three(), s(4), s(5)]), 'you');
  const speckOnly = [...three(), s(4), s(5)], both = [...speckOnly, y(6), y(7)];
  assert.equal(nextAction(speckOnly, cfg, 2).reason, 'No approval after 5 review rounds, 2 of them rounds speck allowed.');
  assert.equal(nextAction(both, cfg, 4).reason, 'No approval after 7 review rounds, 2 of them rounds speck allowed and 2 of them rounds you allowed.');
  assert.throws(() => extraRound(speckOnly, cfg, false, 2), /and the 2 speck allowed\. Block the ticket/);
  assert.match(roundsLine(speckOnly), /, rounds 4 and 5 rounds speck allowed$/);
  assert.match(roundsLine(both), /, rounds 4 and 5 rounds speck allowed, rounds 6 and 7 rounds you allowed$/);
});

test('0801 AC1, AC3: speck next, review and record accept the rounds, and the pack and review log say speck allowed them', () => {
  const r = mergeRepo(), file = path.join(r.wt, TICKET);
  fs.writeFileSync(file, read(r.wt, TICKET).replace(/(^## Review rounds\n)[\s\S]*$/m, '$1'));
  gIn(r.wt, 'commit', '-qam', 'no rounds yet');
  const body = v => JSON.stringify(verdict(v, v === 'approve' ? [] : [finding('F1'), finding('F2')]));
  const review = v => spawnReview(r.wt, v, { FAKE_VERDICT: body(v) });
  r.work('round 1\n');
  assert.equal(review('changes_requested').status, 11);
  const text = read(r.wt, TICKET), line = allowedLine('speck', WHEN);
  fs.writeFileSync(file, /^## Notes$/m.test(text) ? text.replace(/^## Notes$/m, `## Notes\n${line}`) : text.replace(/^## Review log$/m, `## Notes\n${line}\n\n## Review log`));
  r.work('round 2\n');
  assert.equal(r.next(), 'fix');
  const vfile = path.join(r.bin, 'verdict-0801.json');
  fs.writeFileSync(vfile, body('changes_requested'));
  const recorded = runIn(r.wt, 'record', '1', vfile);
  assert.equal(recorded.status, 10, recorded.stderr + recorded.stdout);
  r.work('round 3\n');
  const res = review('approve');
  assert.equal(res.status, 0, res.stderr + res.stdout);
  assert.deepEqual(r.saved().map(x => x.meta.allowed), [undefined, 'speck', 'speck']);
  const pack = reviewPack(r.wt, '0001');
  assert.match(pack, /round 3 of 1, a round speck allowed/);
  assert.match(pack, /Round 2, a round speck allowed/);
  assert.doesNotMatch(pack, /rounds? you allowed/);
  const closed = runIn(r.wt, 'close', '1');
  assert.equal(closed.status, 0, closed.stderr + closed.stdout);
  const log = read(r.wt, TICKET).match(/## Review log\n([\s\S]*?)\n## /)[1];
  assert.match(log, /Round 2 \([^)]*, a round speck allowed\)/);
  assert.doesNotMatch(log, /you allowed/);
});

test('0801 AC4: with off, tell or fix, a review-limit question still waits for you', () => {
  for (const watch of ['off', 'tell', 'fix']) {
    const r = limited({ watch });
    r.check(); r.check();
    assert.match(r.ticket(), /^status: blocked$/m, watch);
    assert.equal(r.will(), false, watch);
    assert.equal(allowedRounds(r.ticket()), 0, watch);
    const refused = goWith(r.dir, '0001', NOW, { by: 'foreman' });
    assert.equal(refused.status, 409, watch);
    assert.match(refused.body.error, /review limit/, watch);
  }
});

test('0801 AC5: the brief\'s Max rounds reached line names the Notes line speck adds with watch: decide', () => {
  const max = fs.readFileSync(path.join(ROOT, 'docs', 'brief.md'), 'utf8').split('\n').find(l => l.includes('**Max rounds reached**'));
  assert.ok(max.includes('`Review limit: speck allowed 2 more review rounds`') && max.includes('`watch: decide`'));
});
