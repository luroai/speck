// 0810: the commands on the questions an initiative's owner asks the user (owner-questions.mjs): `speck owner ask` and
// `speck owner withdraw`, only in its round, and `speck owner answer`, only the user's.
import { SpeckError, loadConfig } from './core.mjs';
import { baseCheckout, readInitiatives } from './initiatives.mjs';
import { inAnyRound, thisRound } from './owner.mjs';
import { notTheUser } from './owner-ready.mjs';
import { optionList } from './question-facts.mjs';
import { changeWaiting, update, waitingQuestions } from './owner-questions.mjs';
import { canOverrule, overrule } from './director-overrule.mjs'; // 0827
import { withDirector } from './director-asks.mjs'; // 0811
import { runsOf } from './spend-view.mjs';
import { setsArg } from './director-close.mjs'; // 0816, 0820

// How many of an initiative's questions may wait for an answer at once.
export const MAX_WAITING = 3;
const USAGE = {
  ask: 'Usage: speck owner ask "<question>" --recommended="<option>" --options="<another>; <another>" --why="<why>" [--sets="<setting>=<value>"] [--needs-person]   (in an owner\'s round)',
  withdraw: 'Usage: speck owner withdraw <number>   (in an owner\'s round)',
  answer: 'Usage: speck owner answer <initiative> <number> "<answer>"',
};
const oneLine = v => String(v ?? '').replace(/\s+/g, ' ').trim();
const plain = v => oneLine(v).replace(/\.$/, '').toLowerCase();

// The questions active initiatives' owners wait for an answer to, for `speck status`. 0811: each saying whether it's the
// director's.
export function questionsNow(repo, cfg) {
  const at = baseCheckout(repo, cfg) ?? repo;
  return readInitiatives(repo).filter(i => i.status === 'active').flatMap(i => withDirector(at, cfg, runsOf(repo), i, waitingQuestions(at, i)));
}

// `args` as { words, flags }: each of `names` takes a value, as --name=value or --name value, and each of `marks` none.
function parse(args, names, marks, usage) {
  const words = [], flags = {};
  for (let i = 0; i < args.length; i++) {
    const m = String(args[i]).match(/^--([^=\s]+)(?:=([^]*))?$/);
    if (!m) words.push(args[i]);
    else if (marks.includes(m[1]) && m[2] === undefined) flags[m[1]] = true;
    else if (!names.includes(m[1])) throw new SpeckError(`speck owner ask doesn't take ${args[i]}, so nothing was saved. ${usage}`);
    else flags[m[1]] = oneLine(m[2] ?? (i + 1 < args.length && !String(args[i + 1]).startsWith('--') ? args[++i] : ''));
  }
  return { words, flags };
}

// The round this command runs in, or a refusal.
function roundHere(repo, sub, env) {
  if (!inAnyRound(env)) throw new SpeckError(`speck owner ${sub} works only in an owner's round, so nothing changed.${sub === 'withdraw' ? ' To deal with a question yourself, answer it with speck owner answer <initiative> <number> "<answer>".' : ''}`);
  const r = thisRound(repo, { env });
  if (!r) throw new SpeckError('This isn\'t the round running now, so nothing changed.');
  return r;
}
const numberOf = v => (/^\d{1,9}$/.test(String(v ?? '')) ? Number(v) : null);

function ask(repo, args, env, now) {
  const r = roundHere(repo, 'ask', env), { words, flags } = parse(args, ['recommended', 'options', 'why', 'sets'], ['needs-person'], USAGE.ask), question = oneLine(words.join(' '));
  if (!question) throw new SpeckError(USAGE.ask);
  if (!flags.recommended) throw new SpeckError(`Say which option you recommend with --recommended="<option>", so nothing was saved. ${USAGE.ask}`);
  if (!flags.why) throw new SpeckError(`Say why you recommend it with --why="<why>", so nothing was saved. ${USAGE.ask}`);
  const others = (optionList(flags.options ?? '') ?? []).filter(o => plain(o) !== plain(flags.recommended));
  if (!others.length) throw new SpeckError(`Give at least one other option with --options="<another>; <another>", so nothing was saved. ${USAGE.ask}`);
  // 0816: the limit the recommended option raises. 0820: or that it marks the initiative done. 0821: or the draft it sets ready
  if (args.filter(a => /^--sets(?:=|$)/.test(String(a))).length > 1) throw new SpeckError(`Give --sets once, as a question can make one change, so nothing was saved. ${USAGE.ask}`);
  const cfg = loadConfig(repo), named = flags.sets === undefined ? null : setsArg(baseCheckout(repo, cfg) ?? repo, cfg, r.initiative, flags.sets);
  const q = update(repo, r.initiative, all => {
    const waiting = all.filter(x => x.state === 'waiting');
    if (waiting.length >= MAX_WAITING) throw new SpeckError(`Initiative "${r.initiative}" already has three questions waiting for an answer (${waiting.map(x => x.number).join(', ')}), so nothing was saved. Take one back with speck owner withdraw <number>, or ask in a later round.`);
    const out = { number: Math.max(0, ...all.map(x => x.number)) + 1, question, recommendation: flags.recommended, other_options: others, why: flags.why, needs_person: flags['needs-person'] === true, ...(named ? { sets: named.sets, ...(named.text ? { sets_text: named.text } : { sets_commit: named.commit }) } : {}), asked_at: now.toISOString(), round: r.token, state: 'waiting' };
    return { all: [...all, out], out };
  });
  console.log(`Saved as question ${q.number}. The user is asked it now, and your first round after they answer starts with the answer. Carry on with what doesn't wait on it.`);
}

function withdraw(repo, args, env) {
  const r = roundHere(repo, 'withdraw', env), n = numberOf(args[0]);
  if (n === null || args.length > 1) throw new SpeckError(USAGE.withdraw);
  update(repo, r.initiative, all => changeWaiting(all, r.initiative, n, () => ({ state: 'withdrawn', withdrawn_round: r.token })));
  console.log(`Question ${n} is taken back, and the user is no longer asked it.`);
}

function answer(repo, [id, number, ...rest], env, now) {
  const who = notTheUser(env), n = numberOf(number), said = oneLine(rest.join(' '));
  if (who) throw new SpeckError(`Only you can answer an owner's question, and this is ${who}, so nothing changed.`);
  if (!id || n === null || !said) throw new SpeckError(USAGE.answer);
  const cfg = loadConfig(repo), at = baseCheckout(repo, cfg) ?? repo, initiativeNow = () => readInitiatives(at).find(i => i.id === id);
  let it = initiativeNow();
  if (!it) throw new SpeckError(`No initiative "${id}" in speck/initiatives/, so nothing changed. \`speck initiative list\` lists them.`);
  const chosen = x => [x.recommendation, ...x.other_options].find(o => plain(o) === plain(said)) ?? said, did = {}; // 0827: `did`, what overruling the director's answer did
  let q;
  try {
    q = update(at, id, all => {
      const was = all.find(x => x.number === n);
      if (!canOverrule(was)) return changeWaiting(all, id, n, x => ({ state: 'answered', answer: chosen(x), answered_at: now.toISOString() }));
      if (plain(chosen(was)) === plain(was.answer)) throw new SpeckError(`The director already answered question ${n} of initiative "${id}" with that, "${was.answer}", so there's nothing to overrule and nothing changed.`);
      return overrule(at, cfg, id, was, chosen(was), now, did);
    });
  } catch (e) {
    const stuck = did.undo?.();
    throw stuck ? new SpeckError(`${e.message}\nWhat the director's answer changed was already put back, and that couldn't be undone (${stuck}). Run this again to save your answer.`) : e;
  }
  const o = q.overruled, over = o ? `\nThat overrules the director's answer, "${o.answer}".${o.put_back ? ` Put back, and committed: ${o.put_back}.` : o.left ? ` Not put back: ${o.left}.${did.todo && ` ${did.todo}.`}` : ''}${q.readied === true ? ` Only you can set ticket ${q.sets.ticket} ready now.` : ''}` : '';
  it = initiativeNow(); // its closing may have been put back
  const next = it.status !== 'active' ? 'The initiative isn\'t active, so no round starts until it is' : !it.owner?.agent ? 'The initiative has no owner now, so no round starts until it has one' : 'Its owner\'s next round is due, and starts with your answer';
  console.log(`Answered question ${n} of initiative "${id}": ${q.answer}${over}\n${next}. The round's entry in speck/initiatives/${id}.md, which is committed, will say your answer. If it goes with an option that changes a setting or a ticket, that's still yours to do.`);
}

// speck owner ask, withdraw and answer.
export function ownerQuestion(repo, sub, args, { env = process.env, now = new Date() } = {}) {
  return sub === 'ask' ? ask(repo, args, env, now) : sub === 'withdraw' ? withdraw(repo, args, env) : answer(repo, args, env, now);
}
