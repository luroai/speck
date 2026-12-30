// 0807: speck director answer and hand-over, the two things the project's director may do about a build's blocked
// question. Only the run speck run started for that ticket may use either, once, while the question is still the one it was
// started for. An answer takes one of the options the question records, notes it in the ticket's Notes and sets the
// ticket building, for speck run to resume its build with. What it may never do is refused here, whatever it was told.
// 0834: an answer that changes how the work is checked is kept, not taken, until a second agent's run agrees with it.
// 0811: and about a question an initiative's owner asked, named <initiative>#<number>, for the run started for that one.
import fs from 'node:fs';
import path from 'node:path';
import { SpeckError, findRepoRoot, listTickets, loadConfig, padId, setField, sh, syncHeader, waitFields, worktreeList } from './core.mjs';
import { buildTicket, saveRecord } from './build-records.mjs';
import { callOf, cantResume, limitLine, withCall } from './go-with.mjs';
import { noteInTicket } from './foreman-agent.mjs';
import { recommendsSplit } from './foreman.mjs';
import { pidAlive } from './run-switch.mjs';
import { spaced } from './resume-at.mjs';
import { baseCheckout, readInitiatives } from './initiatives.mjs'; // 0811
import { allQuestions, changeWaiting, closes, readies, setsText, update } from './owner-questions.mjs';
import { askKeyOf, askName, askOptions, fullUp, refOf } from './director-asks.mjs';
import { sentence } from './director-raise.mjs'; // 0816
import { cantChange, makeChange } from './director-close.mjs'; // 0820
import { givenOn, stuckOf } from './director-stuck.mjs'; import { actOnStuck } from './director-stuck-act.mjs'; // 0828
import { actOnFix, fixOf } from './director-fix.mjs'; import { INBOX, dropNote } from './director-inbox.mjs'; import { ticketNote } from './director-ticket.mjs'; // 0829, 0832, 0833
import { shipOf } from './director-ship.mjs'; import { actOnShip } from './director-ship-act.mjs'; // 0830
import { agreeOf, heldFor, namesCheck, saveHeld, secondCalled, stopped } from './director-held.mjs'; // 0834
import { AGAIN_FLAGS, againKept, againOf, hasAgain, noteAgain, noteAgainAsk, sameOf } from './director-again.mjs'; // 0835
import { MAX_ANSWERS, answeredLine, claimAct, directorActs, dropAct, finishAct, questionOf, readAct, readDirectorState } from './director-board.mjs';

const USAGE = 'Usage: speck director answer <id> "<option>" --why="<why>", or speck director hand-over <id> --why="<why>", <id> being a ticket\'s, or <initiative>#<number> for an owner\'s question. An answer to a build\'s question also takes --changes-check=yes or --changes-check=no. Either answer takes --same-as=<an earlier answer your brief lists> with --suggest="<the rule or change>". Only the director speck run starts for a question may run these.';
const SHIP_USAGE = 'Usage: speck director let-ship <id> --why="<why>", or speck director hand-over <id> --why="<why>". Only the run speck run starts for a ticket whose criteria changed may run these.'; // 0830
const FIX_USAGE = 'Usage: speck director ready <id> --why="<why>", or speck director hand-over <id> --why="<why>". Only the run speck run starts for a fix ticket speck wrote may run these.'; // 0829
const AGREE_USAGE = 'Usage: speck director agree <id> --why="<why>", or speck director hand-over <id> --why="<why>". Only the second agent speck run starts for an answer of the director\'s may run these.'; // 0834
const oneLine = v => String(v ?? '').replace(/\s+/g, ' ').trim();
const plain = v => oneLine(v).replace(/\.$/, '').toLowerCase();

// The options a question records: the recommended one first, then the others.
export const optionsOf = facts => [...new Set([...(facts.recommendation ? [facts.recommendation] : []), ...(facts.otherOptions ?? [])])];

// Whether an option of a question at the review limit goes with more rounds, by its words, as the speck-build skill has a
// build write it: "allow 2 more review rounds". One that says there should be none doesn't.
export const goesWithMoreRounds = option => /\b(?:more|another|further|extra|additional)\b[^,;:.]*\brounds?\b/i.test(option)
  && !/\b(?:no|not|never|without|don['’]t|rather than|instead of)\b[^,;:.]*\brounds?\b/i.test(option);

// Whether an option may let a ticket past the size limit. It errs towards yes, as a refusal only leaves the question with
// the user. On a block by the size guard, only a split that says nothing of the limit or of going past it is sure not to.
// On any other question, one that names the limit may, whatever it says of it, and so may one that sounds like allowing
// more when the question names it.
const LIMIT = /max[_ ]changed[_ ]lines|\b(?:size|lines?|diff|ticket)[- ](?:limit|cap|guard|allowance)|\b(?:limit|cap|maximum|max|allowance)\b[^.;]*\b(?:size|lines)\b|\bchanged lines\b|\b\d[\d,. ]{3,}(?:changed )?lines\b/i;
const PAST = /\b(?:rais|increas|lift|bump|extend|expand|exceed|doubl|tripl|relax|loosen|remov|disabl|waiv|ignor|overrid|adjust|chang|allow|permit|accept|continu)\w*|\b(?:set|up|higher|bigger|larger|more|over|past|beyond|carry on|keep going|go on|as it is|as is|anyway|in one)\b|\d{4}/i;
export const raisesSizeLimit = (facts, option) => (facts.sizeGuard === true ? !recommendsSplit(option) || LIMIT.test(option) || /\blimits?\b|\bcap\b/i.test(option) || PAST.test(option)
  : LIMIT.test(option) || (LIMIT.test(facts.question ?? '') && PAST.test(option)));

// Why the director can't answer question `q` of ticket `t`, whatever option it takes, or null when it can. 0834: `but` is
// the question whose kept answer is being taken, which isn't counted against itself.
export function cantAnswer(repo, cfg, t, q, runs, but = null) {
  const id = t.fm.id, given = givenOn(runs, id, t.sections.notes, but); // 0828: those to speck's own questions about it too
  if (!directorActs(repo, cfg)) return 'the director isn\'t on with a page that has no problem now';
  if (q.facts.needsPerson === true) return `ticket ${id}'s question needs a person`;
  if (given >= MAX_ANSWERS) return `the director has already answered ${MAX_ANSWERS} of ticket ${id}'s questions`;
  return optionsOf(q.facts).length ? null : `ticket ${id}'s question records no options to choose from`;
}

// 0834: answer `said` to question `q` of ticket `id`, checked: { option, at, t, q, id, runs, rec, file }, or a SpeckError saying
// why it's refused. `but` as cantAnswer's.
function checkAnswer(repo, cfg, { id, at, t, q, runs, said, but = null }) {
  const over = 'Hand it over with speck director hand-over instead.', options = optionsOf(q.facts), cant = cantAnswer(repo, cfg, t, q, runs, but);
  if (cant) throw new SpeckError(`${cant[0].toUpperCase()}${cant.slice(1)}, so nothing changed. ${over}`);
  if (!said) throw new SpeckError(`Say which option you choose, so nothing changed. ${USAGE}`);
  const option = options.find(o => oneLine(o) === said) ?? options.find(o => plain(o) === plain(said));
  if (!option) throw new SpeckError(`"${said}" isn't one of the options ${id}'s question records, so nothing changed. Choose one as it's written: ${options.map(o => `"${o}"`).join(', ')}.`);
  if (raisesSizeLimit(q.facts, option)) throw new SpeckError(`"${option}" would let ${id} past the size limit, which only the user may do, so nothing changed. Choose another option, or hand it over with speck director hand-over.`);
  const file = path.join(runs, `${id}.json`);
  let rec = null;
  try { rec = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* none, or it can't be read: said below */ }
  const stuck = cantResume(cfg, id, rec) ?? (!Object.hasOwn(rec, 'exited') && Number.isInteger(rec.pid) && rec.pid > 0 && pidAlive(rec.pid) ? 'its build is still running' : null)
    ?? (sh('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: at }).stdout.trim().startsWith(`${cfg.branch_prefix}${id}-`) ? null : 'its branch isn\'t checked out where its build left it');
  if (stuck) throw new SpeckError(`Ticket ${id}'s build can't be resumed by speck run: ${stuck}, so nothing changed. ${over}`);
  return { option, at, t, q, id, runs, rec, file };
}
// 0834: why answer `said` would be refused, as the end of a sentence, or null when it would be taken.
export function answerRefused(repo, cfg, x) {
  try { checkAnswer(repo, cfg, x); return null; }
  catch (e) { if (e instanceof SpeckError) return e.message.replace(/,? so nothing changed\.[\s\S]*$/, '').replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase()); throw e; }
}

// Takes the checked answer `x` (checkAnswer's): notes it in the ticket's Notes, sets the ticket building and leaves speck
// run the choice to resume its build with. 0834: `second` is the second agent's agreement, when the answer needed one.
// 0835: `again` is the earlier answer it's the same as, with the suggestion the note gives (againOf), or null.
function takeAnswer(repo, cfg, { option, at, t, q, id, runs, rec, file }, { why, now, second = null, again = null, claim, drop, finish }) {
  const when = `${now.toISOString().slice(0, 16).replace('T', ' ')} UTC`, split = q.facts.sizeGuard === true; // only a split gets this far
  const act = { action: second ? 'agree' : 'answer', option, why: second?.why ?? why, at: now.toISOString(), done: false };
  noted(at, t, act, `${answeredLine(option, why, now)}${second ? `\n- The ${secondCalled(second.called)} agreed with the director's answer (${when}): ${second.why}` : ''}${goesWithMoreRounds(option) ? limitLine(t, 'speck', when) : ''}`, { claim, drop },
    raw => syncHeader(waitFields(setField(raw, 'status', 'building'), 'blocked', 'building', now.getTime())));
  if (second) try { saveHeld(runs, id, { ...heldFor(runs, id, q.key), second }); } catch { /* it's in the Notes: it only counts twice towards the most the director may give */ }
  finish(act);
  const call = callOf(q.facts, option, now), led = again ? noteAgain(repo, cfg, runs, again, { ref: id, at: call.at, question: call.question ?? q.lines.join(' '), option, why }, now) : null; // 0835: before the record, which speck run may change once it has the answer
  const head = sh('git', ['rev-parse', 'HEAD'], { cwd: at }).stdout.trim();
  try { saveRecord(file, { ...withCall(runs, id, rec, { ...call, by: 'director', why, ...(second ? { second } : {}), ...(again ? { same_as: sameOf(again) } : {}), ...(led?.note ? { idea_note: led.note } : {}) }), go_with: { option, at: now.toISOString(), head, by: 'director', why, ...(split ? { split } : {}) } }); }
  catch (e) { throw new SpeckError(`Your answer is in ${id}'s Notes and it's set building, but its run record couldn't be saved (${e.message}), so speck run won't resume it. The user can carry on with /speck-build ${id}.`); }
  return `Noted in ${id}'s Notes. speck run resumes its build with "${option}".${led ? ` ${led.says}` : ''} Stop here.`;
}

// Notes `line` about ticket `t` with what the run did, `act`, claimed first so that nothing else in the run can act.
function noted(at, t, act, line, { claim, drop }, then) {
  if (fs.readFileSync(t.file, 'utf8') !== t.raw) throw new SpeckError(`Ticket ${t.fm.id} changed while this was being checked, so nothing changed. Look at it again.`); // 0834: an answer the user gave meanwhile stands
  claim(act);
  try { noteInTicket(at, t, line, `speck(${t.fm.id}): director: ${act.action}`, then); } catch (e) { drop(); throw e; }
}

// 0834: the second agent's one command about the director's kept answer to ticket `id`'s question. The caller has checked
// that this is the run started for it. An agreement goes through every check of an answer again before it's taken.
function actOnHeld(repo, cfg, { id, run, runs, action, said, why, now, claim, drop, finish }) {
  if (!['agree', 'hand-over'].includes(action)) throw new SpeckError(`This run is only asked whether the director's answer to ticket ${id}'s question is taken, so nothing changed. ${AGREE_USAGE}`);
  const { at, t } = buildTicket(repo, cfg, id), q = openQuestion(t, run.key), held = heldFor(runs, id, run.key);
  if (!held || held.second) throw new SpeckError(`No answer of the director's to ticket ${id}'s question is waiting for a second agent, so nothing changed. Stop here.`);
  if (said) throw new SpeckError(`speck director ${action} takes only the ticket and --why, so nothing changed. ${AGREE_USAGE}`);
  if (!why) throw new SpeckError(`Say why with --why="<why, in a sentence>", so nothing changed. ${AGREE_USAGE}`);
  const second = { answer: action, why, at: now.toISOString(), agent: run.agent, called: run.called ?? '', make: run.make ?? null };
  if (action === 'agree') {
    if (!second.make || second.make === held.make) throw new SpeckError(`This run isn't on another make than the director's was, so it can't agree with its answer, and nothing changed. Hand it over with speck director hand-over instead.`);
    return takeAnswer(repo, cfg, checkAnswer(repo, cfg, { id, at, t, q, runs, said: held.option, but: held.key }), { why: held.why, now, second, again: againKept(held.again), claim, drop, finish });
  }
  const act = { action, why, at: second.at, done: false };
  noted(at, t, act, `- The ${secondCalled(second.called)} argued against the director's choice, so this question waits for you (${second.at.slice(0, 16).replace('T', ' ')} UTC): ${stopped(why)} The director had chosen: ${stopped(held.option)} Its reason: ${held.why}`, { claim, drop });
  try { saveHeld(runs, id, { ...held, second }); }
  catch (e) { throw new SpeckError(`Your answer is in ${id}'s Notes, but speck couldn't keep its record of it (${e.message}). The question waits for the user. Stop here.`); }
  finish(act);
  return `Left with the user: ${id} stays blocked, and speck status shows the director's choice and your reason. Stop here.`;
}

// The question ticket `t` is blocked on, which the run was started for as `key`, or a SpeckError when it's no longer that.
function openQuestion(t, key) {
  const id = t.fm.id, q = questionOf(t);
  if (!q) throw new SpeckError(`Ticket ${id} is ${t.fm.status} now, no longer blocked on the question you were started for, so nothing changed. Stop here.`);
  if (q.key !== key) throw new SpeckError(`Ticket ${id}'s question has changed since you were started for it, so nothing changed. Stop here: speck run starts a new run for a new question.`);
  return q;
}

// Runs `speck director <args>` for the run `token`, and returns what it says. Every refusal comes before the first write.
export function directorAct(repo, args, { token = process.env.SPECK_DIRECTOR_RUN, now = new Date() } = {}) {
  const all = spaced(args, ['--saw', '--why', '--changes-check', ...AGAIN_FLAGS]), [action, rawId, ...rest] = all.filter(a => !a.startsWith('--'));
  const why = oneLine((all.find(a => a.startsWith('--why=')) || '').slice('--why='.length)), said = oneLine(rest.join(' '));
  const flags = [...new Set(all.filter(a => /^--changes-check(?:=|$)/.test(a)).map(a => oneLine(a.slice('--changes-check='.length)).toLowerCase()))], changes = flags.length === 1 ? flags[0] : ''; // 0834: two that differ say nothing
  const sort = { drop: dropNote, ticket: ticketNote }[['drop', 'ticket'].includes(action) ? action : '']; // 0832, 0833: a sorting run's
  if (!sort && (!['answer', 'agree', 'let-ship', 'ready', 'hand-over'].includes(action) || !rawId)) throw new SpeckError(action === 'agree' ? AGREE_USAGE : action === 'let-ship' ? SHIP_USAGE : action === 'ready' ? FIX_USAGE : USAGE);
  const cfg = loadConfig(repo);
  let main = repo;
  try { main = worktreeList(repo)[0]?.path || repo; } catch { /* not a git checkout: this one */ }
  const runs = path.join(main, 'speck', '.cache', 'runs'), run = readDirectorState(runs).running;
  if (sort) return sort(baseCheckout(repo, cfg) ?? repo, cfg, { args: args.slice(args.indexOf(action) + 1), run: token && run?.token === token ? run : null, runs, now });
  if (!token || !run || run.token !== token) throw new SpeckError(action === 'agree' ? `Only the second agent speck run starts for an answer of the director's may agree with it, and none is running as this one, so nothing changed. ${AGREE_USAGE}` : action === 'let-ship' ? `Only a run speck run started for that ticket may let it ship, and none is running as this one, so nothing changed. ${SHIP_USAGE}` : action === 'ready' ? `Only the director speck run starts for a fix ticket speck wrote may set it ready, and none is running as this one, so nothing changed. ${FIX_USAGE}` : `Only the director speck run starts for a question may answer it or hand it over, and none is running as this one, so nothing changed. ${USAGE}`);
  if (run.id === INBOX) throw new SpeckError('This run only sorts the ideas inbox, with speck director drop and speck director ticket, so nothing changed.'); // 0832
  const target = rawId.includes('#') ? rawId : padId(rawId), ask = refOf(run.id), ship = shipOf(run.id), halted = stuckOf(run.id), fix = fixOf(run.id), held = agreeOf(run.id), about = ship?.id ?? halted ?? fix ?? held ?? run.id;
  if (target !== about) throw new SpeckError(`This run is for ${ask ? askName(ask) : `ticket ${about}`}, not ${target}, so nothing changed.`);
  if (action === 'agree' && !held) throw new SpeckError(`This run isn't the second agent's for an answer of the director's, so nothing changed. ${AGREE_USAGE}`); // 0834
  if (flags.length && (action !== 'answer' || ask || halted || ship || fix || held)) throw new SpeckError('--changes-check is only for an answer to a question a build is blocked on, so nothing changed. Run this again without it.');
  if (hasAgain(all) && (action !== 'answer' || halted || ship || fix || held)) throw new SpeckError('--same-as and --suggest are only for an answer to a question a build or an initiative\'s owner asked, so nothing changed. Run this again without them.'); // 0835
  const already = () => new SpeckError(`This run has already dealt with ${ship || fix ? `ticket ${about}` : held ? `the director's answer to ${held}'s question` : halted ? `speck's question about ${halted}` : `${run.id}'s question`}, so nothing changed. Stop here.`);
  if (readAct(runs, token)) throw already();
  const claim = act => { try { claimAct(runs, token, act); } catch (e) { throw e.code === 'EEXIST' ? already() : new SpeckError(`Couldn't write in ${path.relative(main, runs)} (${e.message}), so nothing changed.`); } };
  if (held) return actOnHeld(repo, cfg, { id: held, run, runs, action, said, why, now, claim, drop: () => dropAct(runs, token), finish: act => finishAct(runs, token, act) }); // 0834
  if (ship) return actOnShip(repo, cfg, { ...ship, run, runs, action, said, why, now, usage: SHIP_USAGE, claim, drop: () => dropAct(runs, token), finish: act => finishAct(runs, token, act) }); // 0830
  if (fix) { const at = baseCheckout(repo, cfg) ?? repo; return actOnFix(at, cfg, { id: fix, key: run.key, action, said, why, now, tickets: () => listTickets(at), usage: FIX_USAGE, claim, drop: () => dropAct(runs, token), finish: act => finishAct(runs, token, act) }); } // 0829
  if (action === 'let-ship' || action === 'ready') throw new SpeckError(`This run is for a question, not for whether a ticket ${action === 'ready' ? 'is set ready' : 'ships'}, so nothing changed. ${USAGE}`);
  if (halted) return actOnStuck(repo, cfg, { id: halted, key: run.key, action, said, why, now, usage: USAGE, claim, drop: () => dropAct(runs, token), finish: act => finishAct(runs, token, act) }); // 0828
  const again = againOf(baseCheckout(repo, cfg) ?? repo, all, run); // 0835
  if (ask) return actOnAsk(repo, cfg, { ...ask, key: run.key, action, said, why, now, again, runs, claim, drop: () => dropAct(runs, token), finish: act => finishAct(runs, token, act) }); // 0811
  const { at, t } = buildTicket(repo, cfg, run.id), id = run.id, q = openQuestion(t, run.key);
  if (!why) throw new SpeckError(`Say why with --why="<why, in a sentence>", so nothing changed. ${USAGE}`);
  if (action === 'hand-over') {
    if (said) throw new SpeckError(`speck director hand-over takes only the ticket and --why, so nothing changed. ${USAGE}`);
    const act = { action, why, at: now.toISOString(), done: false };
    noted(at, t, act, `- The director left this question to you (${now.toISOString().slice(0, 16).replace('T', ' ')} UTC): ${why}`, { claim, drop: () => dropAct(runs, token) });
    finishAct(runs, token, act);
    return `Left with the user: ${id} stays blocked, and speck status shows your reason with its question. Stop here.`;
  }
  const x = checkAnswer(repo, cfg, { id, at, t, q, runs, said }), named = namesCheck(x.option, goesWithMoreRounds(x.option));
  if (!['yes', 'no'].includes(changes)) throw new SpeckError(`Say whether "${x.option}" changes, skips or removes a test, a check, a limit, an acceptance criterion or a review, with --changes-check=yes or --changes-check=no, so nothing changed. ${USAGE}`); // 0834
  if (changes === 'no' && !named) return takeAnswer(repo, cfg, x, { why, now, again, claim, drop: () => dropAct(runs, token), finish: act => finishAct(runs, token, act) });
  const act = { action, option: x.option, why, at: now.toISOString(), done: false, held: true };
  claim(act);
  try { saveHeld(runs, id, { key: q.key, option: x.option, why, at: act.at, agent: run.agent, called: run.called ?? '', make: run.make ?? null, second: null, ...(again ? { again } : {}) }); }
  catch (e) { dropAct(runs, token); throw new SpeckError(`Your answer couldn't be kept for a second agent to look at (${e.message}), so nothing changed. Try again, or hand it over with speck director hand-over.`); }
  finishAct(runs, token, act);
  return `Kept, but not taken yet${changes === 'no' ? `, as the option names "${named}" and so counts as changing how the work is checked` : ''}: ${id} stays blocked until a second agent has looked at "${x.option}". Stop here.`;
}

// 0811: why the director can't answer the waiting question `q` of initiative `it`, whose questions are `all`, whatever
// option it takes, or null when it can.
export function cantAnswerAsk(repo, cfg, it, all, q, now = Date.now()) {
  if (!directorActs(repo, cfg)) return 'the director isn\'t on with a page that has no problem now';
  if (it?.status !== 'active' || !it.owner?.agent) return 'the initiative isn\'t active with an owner now';
  return q.needs_person === true ? 'the question needs a person' : fullUp(it.id, all, now);
}

// 0811: does `action` about question `number` of `initiative`, which the run was started for as `key`. An answer is saved
// with the questions, checked again under their lock, so one the user gave first always stands. 0816: the recommended
// option of a question that names a limit raises it too, or changes nothing at all. 0820: and one that names the
// initiative's closing marks it done. 0821: and one that names a draft of its owner's sets it ready.
function actOnAsk(repo, cfg, { initiative, number, key, action, said, why, now, again = null, runs, claim, drop, finish }) {
  const at = baseCheckout(repo, cfg) ?? repo, name = askName({ initiative, number }), Name = `${name[0].toUpperCase()}${name.slice(1)}`, over = 'Hand it over with speck director hand-over instead.';
  const waiting = all => {
    const q = all.find(x => x.number === number);
    if (!q || askKeyOf(q) !== key) throw new SpeckError(`${Name} isn't the one you were started for any more, so nothing changed. Stop here.`);
    if (q.state !== 'waiting') throw new SpeckError(`${Name} has been ${q.state === 'answered' ? 'answered' : 'withdrawn'} since you were started for it, so nothing changed. Stop here.`);
    return q;
  };
  const able = (all, q) => {
    const cant = cantAnswerAsk(at, cfg, readInitiatives(at).find(i => i.id === initiative), all, q, now.getTime());
    if (cant) throw new SpeckError(`${cant[0].toUpperCase()}${cant.slice(1)}, so nothing changed. ${over}`);
  };
  const all = allQuestions(at, initiative), q = waiting(all);
  if (!why) throw new SpeckError(`Say why with --why="<why, in a sentence>", so nothing changed. ${USAGE}`);
  if (action === 'hand-over') {
    if (said) throw new SpeckError(`speck director hand-over takes only the question and --why, so nothing changed. ${USAGE}`);
    const act = { action, why, at: now.toISOString(), done: false };
    claim(act);
    finish(act);
    return `Left with the user: ${name} still waits, and speck status shows your reason with it. Stop here.`;
  }
  able(all, q);
  if (!said) throw new SpeckError(`Say which option you choose, so nothing changed. ${USAGE}`);
  const options = askOptions(q), option = options.find(o => oneLine(o) === said) ?? options.find(o => plain(o) === plain(said));
  if (!option) throw new SpeckError(`"${said}" isn't one of the options of ${name}, so nothing changed. Choose one as it's written: ${options.map(o => `"${o}"`).join(', ')}.`);
  const sets = option === q.recommendation && !!q.sets, shuts = sets && closes(q), builds = sets && readies(q), raises = sets && !shuts && !builds, file = `speck/initiatives/${initiative}.md`;
  const cant = sets ? cantChange(at, cfg, initiative, q, now.getTime()) : null; // 0816
  if (cant) throw new SpeckError(`${sentence(cant)}, so nothing changed. Choose another option, or hand it over with speck director hand-over.`);
  const act = { action, option, why, at: now.toISOString(), done: false, ...(raises ? { raised: setsText(q.sets) } : {}), ...(shuts ? { closed: true } : {}), ...(builds ? { readied: q.sets.ticket } : {}) };
  claim(act);
  let undo = null;
  try {
    update(at, initiative, latest => {
      able(latest, waiting(latest));
      if (sets) {
        undo = makeChange(at, cfg, initiative, q, now.getTime(), why);
        latest = allQuestions(at, initiative); // a commit can outlast the lock, when the project has slow hooks
        waiting(latest);
      }
      return changeWaiting(latest, initiative, number, () => ({ state: 'answered', answer: option, answered_at: act.at, answered_by: 'director', answer_why: why, ...(raises ? { raised: true } : {}), ...(shuts ? { closed: true } : {}), ...(builds ? { readied: true } : {}), ...(again ? { same_as: sameOf(again) } : {}) }));
    });
  } catch (e) {
    const stuck = undo?.();
    drop();
    throw stuck ? new SpeckError(`${e.message}\n${builds ? `Ticket ${q.sets.ticket} was already set ready` : `${shuts ? 'The initiative was already marked done' : `${setsText(q.sets)} was already raised`} in ${file}`}, and it couldn't be put back (${stuck}). Hand the question over, saying so.`) : e;
  }
  finish(act);
  const led = again ? ` ${noteAgainAsk(repo, cfg, runs, again, { initiative, number, at: act.at, question: q.question, option, why }, now)}` : ''; // 0835
  if (shuts) return `Answered ${name} with "${option}". Marked the initiative done in ${file}, and committed it, so no more of its owner's rounds start.${led} Stop here.`;
  return `Answered ${name} with "${option}".${raises ? ` Raised ${setsText(q.sets)} in ${file}, and committed it.` : builds ? ` Set ticket ${q.sets.ticket} ready, and committed it.` : ''} Its owner's next round is due, and starts with your answer and your reason.${led} Stop here.`;
}

export function cmdDirectorAct(args) { console.log(directorAct(findRepoRoot(), args)); }
