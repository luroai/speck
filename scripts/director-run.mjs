// 0807: speck run's side of the project's director. While it's on and its page has no problem, each ticket blocked on a
// question gets one run of it, one at a time, on the watch agent's agent, model and effort. The run answers the question or
// hands it over (director-answer.mjs). One that ends having done neither, or can't start, leaves it with the user.
// 0811: and so does each question an initiative's owner asked, once no blocked build's question waits for a run. Such a
// run has a time limit, as a round has, and none starts while the weekly total holds the round that would act on it.
// 0834: an answer to a build's question that changes how the work is checked gets a run of a second agent, of another
// make, straight after builds' questions, before it's taken (director-held-run.mjs).
// 0829: and, after every question, each complete fix ticket speck's watch agent wrote, to set ready or leave a draft (director-fix.mjs).
// 0830: and, after those, an approved ticket held back only because its criteria changed gets a run of a second
// agent, of another make, and then one of the director, each with the same time limit (director-ship-run.mjs).
// 0832: and, when nothing else waits for it, at most once a day, a run to sort the ideas inbox (director-inbox-run.mjs).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { knownProviders } from './custom-providers.mjs';
import { foremanAgentOf, foremanArgv, foremanCantStart, spawnAgent } from './foreman-agent.mjs';
import { buildTicket } from './build-records.mjs';
import { processesWithEnv } from './build-procs.mjs';
import { pidAlive } from './run-switch.mjs';
import { builderSpend, recordWatchSpend } from './spend.mjs';
import { keepUsageOfLog } from './usage-limit.mjs';
import { stripRounds } from './review.mjs';
import { DIRECTOR_PAGE, committedPage, directorView, money } from './director-page.mjs';
import { FOLDER, baseCheckout, readInitiatives } from './initiatives.mjs'; // 0811
import { allQuestions, closes, readies, setsSays, waitingQuestions } from './owner-questions.mjs';
import { cantChange } from './director-close.mjs'; // 0816, 0820
import { draftOf } from './director-ready.mjs'; // 0821
import { askKeyOf, askName, askOptions, askRef, refOf, roundGoing, withDirector } from './director-asks.mjs';
import { budgetText, budgetTickets, budgetView } from './budget.mjs';
import { projectHold, projectWeek, weekCost } from './weekly-total.mjs';
import { addDirectorRun } from './owner.mjs';
import { stuckOf } from './director-stuck.mjs'; import { stillOpen, stuckRun } from './director-stuck-run.mjs'; // 0828
import { directorActs, dropAct, questionOf, readAct, readDirectorState, saveDirectorState } from './director-board.mjs';
import { cantAnswer, cantAnswerAsk, goesWithMoreRounds, optionsOf, raisesSizeLimit } from './director-answer.mjs';
import { fixOf } from './director-fix.mjs'; import { fixRun, stillDraft } from './director-fix-run.mjs'; // 0829
import { agreeOf, heldFor, secondCalled } from './director-held.mjs'; import { agreeRun, stillBlocked } from './director-held-run.mjs'; // 0834
import { INBOX, INBOX_COSTS } from './director-inbox.mjs'; import { inboxRun, sortedAfter, sortedSays, sortingSays } from './director-inbox-run.mjs'; // 0832
import { AGAIN_LINE, listedAs, settledBefore, settledText } from './director-again.mjs'; // 0835
import { agentCalled, directorMake } from './agent-make.mjs';
import { shipName, shipOf, shipWho } from './director-ship.mjs'; import { shipRun, stillAsked } from './director-ship-run.mjs'; // 0830

const LOG = 'run.director.log'; // its output, from its latest run
const TICKET_BYTES = 60000; // one argument of a command can't be much over 128 kB, and the brief is one
export const directorSkill = agent => `${agent === 'codex' ? '.agents' : '.claude'}/skills/speck-director/SKILL.md`;

const cut = (text, file, most = TICKET_BYTES) => (Buffer.byteLength(text) <= most ? text : `${Buffer.from(text).subarray(0, most).toString('utf8').replace(/\uFFFD$/, '')}\n(cut here: read the rest in ${file})`);

// What a run starts with: the question with its options and facts, the ticket and the page as committed on the base
// branch. `cant` is why no answer would be taken, or null. 0835: `earlier` is the answers it gave before (settledBefore).
export function directorBrief({ id, q, ticket, page, base, agent = 'claude', cant = null, earlier = [] }) {
  const cli = 'node .speck/scripts/speck.mjs director', limit = q.facts.reviewLimit === true;
  const said = o => `- ${o}${raisesSizeLimit(q.facts, o) ? '   (speck refuses this one: only the user may let a ticket past the size limit)' : limit && goesWithMoreRounds(o) ? '   (allows it 2 more review rounds)' : ''}`;
  return [
    `You are the project's director. Ticket ${id}'s build is blocked on a question, and speck run started you to answer it for the user.`,
    `Follow the speck-director skill (${directorSkill(agent)}).`, '',
    `The question, with the facts its build gave:\n${q.lines.join('\n')}`, '',
    `Its options:\n${optionsOf(q.facts).map(said).join('\n') || '(it records none)'}`, '',
    `What the user wants, from ${DIRECTOR_PAGE} as committed on ${base}:\n${page.trim()}`, '',
    `The ticket:\n${ticket.trim()}`, '',
    ...(earlier.length ? [settledText(earlier), ''] : []), // 0835
    cant ? `speck would refuse any answer, because ${cant}. So hand it over, with --why saying what the user needs to do or decide:` : 'Then do exactly one of these, once, with --why saying why in a sentence the user can read:',
    ...(cant ? [] : [`- ${cli} answer ${id} "<the option, as it's written>" --changes-check=<yes or no> --why="..."   choose any one of the options above: speck run resumes the build with it`,
      '  Give --changes-check=yes when the option changes, skips or removes a test, a check, a limit, an acceptance criterion or a review, and no when it does none of those. After a yes, the answer is only taken once a second agent, asked to argue against it, agrees.', ...(earlier.length ? [AGAIN_LINE] : [])]), // 0834, 0835
    `- ${cli} hand-over ${id} --why="..."   leave it with the user${cant ? '' : ', only when nobody but them can do what it needs'}`,
    'Do nothing else: never set a ticket ready, approve, ship, merge, push, or change any setting, code or file.',
  ].join('\n');
}

// 0811: a run for an owner's question ends at this limit, as a round does.
export const ASK_LIMIT_MS = 30 * 60000;

// Ends run `r` and every process it started, found by the token in their environment, never by a process id that may
// have gone to another program since.
export function stopRun(r) {
  for (const pid of processesWithEnv(`SPECK_DIRECTOR_RUN=${r.token}`)) try { process.kill(pid, 'SIGKILL'); } catch { /* gone */ }
}

// 0811: what a run for question `q` of initiative `it`'s owner starts with, from the checkout `at`: the question, the
// initiative's file, its budget and limits, and the page as committed on the base branch. 0821: and the draft it asks to have set ready. `cant` as directorBrief's.
export function askBrief(at, cfg, it, q, { agent = 'claude', cant = null, now = Date.now(), earlier = [] } = {}) {
  const cli = 'node .speck/scripts/speck.mjs director', ref = askRef(q), file = `${FOLDER}/${it.id}.md`, page = committedPage(at, cfg) ?? '', total = directorView(at, cfg).weekly_total;
  let text = '';
  try { text = fs.readFileSync(path.join(at, file), 'utf8').trim(); } catch { /* said below */ }
  const refusesIt = q.sets ? cantChange(at, cfg, it.id, allQuestions(at, it.id).find(x => x.number === q.number) ?? q, now) : null; // 0816
  const draft = readies(q) ? draftOf(at, q) : null, all = TICKET_BYTES - Buffer.byteLength(settledText(earlier)), room = readies(q) ? Math.floor(all / 2) : all; // 0821: the two share the room one has, 0835: less what the earlier answers take
  const says = o => `- ${o}${q.sets && o === q.recommendation ? `   (${setsSays(q)}${refusesIt ? `; speck refuses this one now: ${refusesIt}` : ''})` : ''}`;
  const limit = (key, v) => `${key} is ${v ?? 'blank, so there is no limit'}`;
  return [
    `You are the project's director. The owner of initiative "${it.id}" (${it.title}) has asked a question its work waits on, and speck run started you to answer it for the user.`,
    `Follow the speck-director skill (${directorSkill(agent)}).`, '',
    `Question ${q.number}: ${q.question}`, `The owner recommends: ${q.recommendation}`, `Its reason: ${q.why}`, '',
    `Its options:\n${askOptions(q).map(says).join('\n')}`, '',
    `What the user wants, from ${DIRECTOR_PAGE} as committed on ${cfg.base_branch}:\n${page.trim()}`, '',
    budgetText(it.id, budgetView(at, cfg, it, budgetTickets(at, cfg), now), now),
    `Its limits: ${limit('owner.max_open', it.owner.max_open)}; ${limit('owner.max_per_week', it.owner.max_per_week)}; its standing approval, owner.ready, is ${it.owner.ready ? 'on' : 'off'}.`,
    ...(total === null ? [] : [`The whole project has cost ${weekCost(projectWeek(at, cfg, now))} in the last seven days, of its weekly total of ${money(total)}.`]), '',
    `The initiative's file, ${file}:\n${cut(text, file, room) || '(it can\'t be read)'}`, '',
    ...(readies(q) ? [`The draft the recommended option sets ready${draft ? `, ${draft.rel}` : ''}:\n${draft ? cut(draft.raw.trim(), draft.rel, room) : '(it can\'t be read)'}`, ''] : []), // 0821
    ...(earlier.length ? [settledText(earlier), ''] : []), // 0835
    cant ? `speck would refuse any answer, because ${cant}. So hand it over, with --why saying what the user needs to do or decide:` : 'Then do exactly one of these, once, with --why saying why in a sentence the user can read:',
    ...(cant ? [] : [`- ${cli} answer ${ref} "<the option, as it's written>" --why="..."   choose any one of the options above: the owner's next round starts with it and your reason${closes(q) ? ', apart from the recommended one, after which it has no more rounds' : ''}`, ...(earlier.length ? [AGAIN_LINE] : [])]),
    `- ${cli} hand-over ${ref} --why="..."   leave it with the user${cant ? '' : ', only when nobody but them can do what it needs'}`,
    `An answer only tells the owner what to go by${q.sets ? `, apart from the recommended one here, which also ${closes(q) ? 'marks the initiative done' : readies(q) ? `sets ticket ${q.sets.ticket} ready` : `raises ${q.sets.setting} to ${q.sets.to}`}` : ''}: it changes no ${q.sets ? 'other ' : ''}setting, limit, ticket or initiative. Put nothing private in your reason.`,
    `Do nothing else: never set a ticket ready${readies(q) ? ' any other way' : ''}, approve, ship, merge, push, or change any setting, code or file.`,
  ].join('\n');
}

// check(tickets), on each of speck run's checks with `speck status --json`'s tickets, sees a run that has ended through,
// then starts one for the next question that hasn't had one. `heldAgent(agent)` says whether a usage limit holds the agent,
// which it waits out, and agentLimited(agent, log) whether one stopped a run. `start`, `alive`, `withToken`, `providers` and
// `cantStart` are as foremanAgentQueue's. Nothing here throws, so it never stops speck run.
export function directorQueue({ repo, runs, readConfig, running = new Set(), say = console.log, start = spawnAgent, alive = pidAlive, withToken = token => processesWithEnv(`SPECK_DIRECTOR_RUN=${token}`),
  providers = null, cantStart = c => foremanCantStart(repo, c, providers ? { providers } : {}), heldAgent = () => false, agentLimited = () => false, readyAgents = () => [], stop = stopRun, now = Date.now }) { // 0811: stop(run) ends a run past its limit. 0830: readyAgents() lists your agents that are set up here
  let child = null, told = ''; // child: the run this speck run started. told: the last trouble said, so each is said once
  const trouble = text => { if (told !== text) say(text); told = text; };
  const save = s => { try { saveDirectorState(runs(), s); return true; } catch (e) { trouble(`speck run couldn't save its record of the director's runs (${e.message}), so it tries again on its next check.`); return false; } };
  const log = () => path.join(runs(), LOG);

  const ended = r => {
    if (child?.token === r.token) return child.exited();
    if (Number.isInteger(r.pid)) return !alive(r.pid);
    try { return withToken(r.token).length === 0; } catch { return false; } // it can't be told, so it counts as running
  };
  // 0811: what a line calls question `id`'s subject, and the question itself.
  const named = id => { const ask = refOf(id), name = ask ? askName(ask) : ''; return agreeOf(id) ? [agreeOf(id), 'the director\'s choice'] : fixOf(id) ? [fixOf(id), 'setting it ready'] : stuckOf(id) ? [stuckOf(id), 'speck\'s question'] : ask ? [`${name[0].toUpperCase()}${name.slice(1)}`, 'it'] : [id, 'its question']; };
  // Leaves question `key` of ticket `id` with the user, in `s`, and gives the line that says so.
  const leave = (s, id, key, why) => {
    const ship = shipOf(id); // 0830
    s.tried[id] = key;
    s.left[id] = { key, why, at: new Date().toISOString(), handed: false };
    if (ship) return `${ship.id}: The ${shipWho(ship.stage)} didn't say whether it ships with its changed criteria, so it waits for you: ${why}.`;
    if (agreeOf(id)) return `${agreeOf(id)}: No second agent has agreed with the director's choice, so its question waits for you: ${why}.`; // 0834
    if (fixOf(id)) return `${fixOf(id)}: The director didn't decide whether to set it ready, so it waits for you: ${why}.`; // 0829
    return `${named(id)[0]}: The director didn't answer ${named(id)[1]}, so it waits for you: ${why}.`;
  };
  // 0811: keeps what a run for an owner's question cost beside its rounds' costs, for its budget and the weekly total.
  const recordAsk = (r, ask) => {
    let text = '', ended = new Date().toISOString();
    try { text = fs.readFileSync(log(), 'utf8'); ended = fs.statSync(log()).mtime.toISOString(); } catch { /* it wrote nothing */ }
    const spent = builderSpend(text, { command: r.command });
    addDirectorRun(repo, ask.initiative, { run: r.token, number: ask.number, ended, agent: r.agent, cost_usd: spent?.cost_usd ?? null, tokens: spent?.tokens ?? null });
  };
  // 0811: `late` when its run was stopped at the time limit.
  const finish = (s, late = false) => {
    const r = s.running, act = readAct(runs(), r.token), limited = !!agentLimited(r.agent, log()), ask = refOf(r.id), ship = shipOf(r.id), stuck = stuckOf(r.id), fix = fixOf(r.id), second = agreeOf(r.id), kept = heldFor(runs(), second ?? r.id, r.key), [lead, it] = named(r.id); // 0834: kept, the director's answer a second agent is to look at
    const asked = ask ? allQuestions(repo, ask.initiative).find(q => q.number === ask.number) : null;
    const sorts = r.id === INBOX; // 0832
    try { if (ask || sorts) recordAsk(r, ask ?? { initiative: INBOX_COSTS, number: null }); else recordWatchSpend(runs(), { id: ship?.id ?? stuck ?? fix ?? second ?? r.id, run: r.token, command: r.command, log: log() }); } catch (e) { trouble(`${r.id}: speck run couldn't keep what the director's run cost (${e.message}).`); }
    try { keepUsageOfLog(repo, r.agent, log()); } catch { /* counted on the next one */ }
    s.running = null;
    if (sorts) s.sorted = sortedAfter(s.sorted, act); // 0833
    if ((ship || kept) && !late) stop(r); // 0830: nothing it left running may read what the next run is
    let line;
    if (sorts) line = sortedSays(Array.isArray(r.notes) ? r.notes : [], act, late ? `it reached the time limit of ${ASK_LIMIT_MS / 60000} minutes and was stopped` : limited ? 'the usage limit stopped it' : ''); // 0832
    else if (second && act?.done) line = act.action === 'agree' ? `${second}: The ${secondCalled(r.called)} agreed with the director's answer: ${act.option} (${act.why})` : `${second}: The ${secondCalled(r.called)} argued against the director's choice, so its question waits for you: ${act.why}`; // 0834
    else if (second && !stillBlocked(repo, readConfig(), second, r.key)) line = `${second}: Its question was answered or changed before the second agent had settled the director's choice.`;
    else if (!second && kept) line = `${lead}: The director chose: ${kept.option} (${kept.why}). It changes how the work is checked, so a second agent looks at it before it's taken.`;
    else if (ship && act?.done) line = `${ship.id}: The ${shipWho(ship.stage, r.called)} ${act.action !== 'let-ship' ? 'left shipping it to you' : ship.stage === 'second' ? 'would let it ship with its changed criteria, so the director decides next' : 'and a second agent let it ship with its changed criteria'}: ${act.why}`;
    else if (ship && !stillAsked(repo, readConfig(), ship.id, r.key)) { delete s.tried[r.id]; line = `${ship.id}: It moved on before the ${shipWho(ship.stage)} had said whether it ships with its changed criteria.`; }
    else if (fix && act?.done && act.action === 'ready') line = `${fix}: The director set it ready: ${act.why}`; // 0829
    else if (fix && !act?.done && !stillDraft(repo, readConfig(), fix, r.key)) line = `${fix}: It changed or was no longer a draft before the director had decided whether to set it ready.`;
    else if (act?.done && act.action === 'answer') line = `${lead}: The director answered ${it}: ${act.option} (${act.why})${act.raised ? `, raising ${act.raised}` : act.closed === true ? ', which marked the initiative done' : act.readied ? `, which set ticket ${act.readied} ready` : ''}`;
    else if (ask && (!asked || asked.state !== 'waiting' || askKeyOf(asked) !== r.key)) line = `${lead}: It was ${asked?.state === 'answered' ? 'answered' : 'withdrawn'} before the director had settled it.`; // 0811
    else if (stuck && !stillOpen(repo, readConfig(), stuck, r.key)) line = `${lead}: Speck's question was settled or its ticket moved on before the director had answered it.`; // 0828
    else if (act?.done) { s.left[r.id] = { key: r.key, why: act.why, at: act.at, handed: true }; line = `${lead}: The director left ${it} to you: ${act.why}`; }
    else line = leave(s, r.id, r.key, late ? `it was still running at the time limit of ${ASK_LIMIT_MS / 60000} minutes, so it was stopped` : limited ? 'the usage limit stopped it' : `its run ended without an answer. Its log: ${path.relative(repo, log())}`);
    if (!save(s)) return false; // still on record as running: seen through on the next check
    child = null;
    dropAct(runs(), r.token);
    say(line);
    return true;
  };

  // Starts a run for question `key` of `id`, a ticket's or an owner's (0811): `cannot` is why none can start, or '', and
  // briefOf(agent) gives its brief, or null when the question has changed since this check read it.
  const launch = (s, c, { id, key, cannot = '', briefOf, about = {} }) => {
    const known = providers ?? knownProviders(repo), agent = foremanAgentOf(c, known);
    if (heldAgent(agent)) return;
    const token = crypto.randomUUID(), sorts = id === INBOX, { given, waits } = s.sorted;
    const fail = why => {
      s.running = null;
      if (sorts) s.sorted = { at: new Date(now()).toISOString(), given, waits }; // 0832: no run was given them, so they're tried again in a day
      const line = sorts ? `The director couldn't sort the ideas inbox, so it tries again in a day: ${why.replace(/\.$/, '')}.` : leave(s, id, key, why.replace(/\.$/, ''));
      if (save(s)) say(line);
    };
    if (cannot) return fail(cannot);
    const cant = cantStart(c);
    if (cant) return fail(`it couldn't start: ${cant}`);
    let argv, brief;
    try {
      brief = briefOf(agent);
      if (brief === null) return; // the next check sees it as it is now
      argv = foremanArgv(c, brief, undefined, known);
    } catch (e) { return fail(`it couldn't start: ${e.message}`); }
    // On record before it starts, so a record that can't be saved starts nothing, and its token is there for its command.
    if (shipOf(id)?.stage === 'second') { const after = shipName(shipOf(id).id, 'director'); delete s.tried[after]; delete s.left[after]; } // 0830: what came of an earlier one
    if (sorts) { const keys = about.notes.map(n => n.key); s.sorted = { at: new Date(now()).toISOString(), given: [...given, ...keys], waits: waits.filter(k => !keys.includes(k)) }; } else s.tried[id] = key;
    s.running = { ...about, id, token, pid: null, key, agent, started: new Date(now()).toISOString(), command: argv.filter(w => w !== brief) };
    if (!save(s)) return;
    const began = start(argv, repo, log(), { ...process.env, SPECK_DIRECTOR_RUN: token });
    if (began.error || !began.pid) return fail(`it couldn't start: ${began.error || 'it has no process id'}`);
    child = { token, exited: began.exited };
    s.running.pid = began.pid;
    save(s);
    if (shipOf(id)) return say(`${shipOf(id).id}: ${shipOf(id).stage === 'second' ? 'A second agent is arguing against shipping it' : 'The director is deciding whether it ships'} with its changed criteria, on ${agent}. Log: ${path.relative(repo, log())}`);
    if (agreeOf(id)) return say(`${agreeOf(id)}: A second agent is arguing against the director's choice on ${agent}. Log: ${path.relative(repo, log())}`); // 0834
    if (fixOf(id)) return say(`${fixOf(id)}: The director is deciding whether to set it ready on ${agent}. Log: ${path.relative(repo, log())}`); // 0829
    if (sorts) return say(sortingSays(about.notes, agent, path.relative(repo, log()))); // 0832
    say(`${named(id)[0]}: The director is answering ${named(id)[1]} on ${agent}. Log: ${path.relative(repo, log())}`);
  };

  // 0834: which make the director runs on now, for an answer of its that needs a second agent of another.
  const whose = c => { const known = providers ?? knownProviders(repo); return { make: directorMake(c, known), called: agentCalled(foremanAgentOf(c, known), known) }; };
  // 0835: `about` keeps which earlier answers the brief lists, for the run's command to go by, once the brief is written.
  const ofTicket = (c, t, about = whose(c)) => ({ id: t.id, key: t.blocked_question_key, cannot: t.blocked_resumable === true ? '' : 'speck run can\'t resume its build', about, briefOf: agent => {
    const { t: ticket } = buildTicket(repo, c, t.id), q = questionOf(ticket);
    if (q?.key !== t.blocked_question_key) return null;
    const earlier = settledBefore(repo, c, runs(), now());
    about.earlier = listedAs(earlier);
    return directorBrief({ id: t.id, q, earlier, ticket: cut(stripRounds(ticket.raw), path.relative(repo, ticket.file), TICKET_BYTES - Buffer.byteLength(settledText(earlier))), page: committedPage(repo, c) ?? '', base: c.base_branch, agent, cant: cantAnswer(repo, c, ticket, q, runs()) });
  } });
  // 0811: the longest waiting question of an active initiative's owner that's the director's and hasn't had a run, or null.
  const nextAsk = (c, s) => {
    const at = baseCheckout(repo, c) ?? repo;
    const mine = readInitiatives(at).filter(i => i.status === 'active').flatMap(it => withDirector(at, c, runs(), it, waitingQuestions(at, it)).filter(q => q.director_will === true && s.tried[askRef(q)] !== askKeyOf(q) && !(readies(q) && roundGoing(at, allQuestions(at, it.id).find(x => x.number === q.number) ?? q))).map(q => ({ it, q }))); // 0821: nor while the round that asked about a draft is running
    const { it, q } = mine.sort((a, b) => Date.parse(a.q.asked_at) - Date.parse(b.q.asked_at))[0] ?? {};
    if (!q || projectHold(at, c, now())) return null;
    const about = {};
    return { id: askRef(q), key: askKeyOf(q), about, briefOf: agent => {
      const earlier = settledBefore(repo, c, runs(), now());
      about.earlier = listedAs(earlier);
      return askBrief(at, c, it, q, { agent, cant: cantAnswerAsk(at, c, it, allQuestions(at, it.id), q), earlier });
    } };
  };

  // 0830: the first approved ticket whose changed criteria are the second agent's or the director's to decide on, or null.
  // `tickets` were read before this check saw the last run through, so its record says whether one has had its run.
  const nextShip = (c, s, tickets) => {
    const t = tickets.find(x => x.director_ship?.will === true && s.tried[shipName(x.id, x.director_ship.stage)] !== x.director_ship.key && !running.has(x.id) && !x.build_running);
    return t ? shipRun(repo, c, runs(), t, { providers: providers ?? knownProviders(repo), ready: readyAgents, cant: cantStart, skillOf: directorSkill, cut }) : null;
  };

  // 0834: the first of its answers kept for a second agent that hasn't had its run, or null.
  const nextAgree = (c, s, tickets) => agreeRun(repo, c, runs(), s, tickets, { busy: t => running.has(t.id) || !!t.build_running, limited: heldAgent, providers: providers ?? knownProviders(repo), ready: readyAgents, cant: cantStart, skillOf: directorSkill, cut });

  // 0828: speck's longest waiting question about stuck work that's the director's and hasn't had a run, or null.
  const nextStuck = (c, s, tickets) => stuckRun(repo, c, runs(), s, tickets, { busy: t => running.has(t.id) || !!t.build_running, skillOf: directorSkill, cut });

  // 0829: the oldest complete fix ticket speck's watch agent wrote that hasn't had a run, or null.
  const nextFix = (c, s) => fixRun(repo, c, runs(), s, { now: now(), skillOf: directorSkill, cut });

  // 0832: the run to sort the ideas inbox, when one is due, or null.
  const nextInbox = (c, s) => inboxRun(repo, c, runs(), s, { now: now(), skillOf: directorSkill, cut });

  const check = tickets => {
    try {
      const s = readDirectorState(runs()), saw = !!s.running;
      if (child && s.running?.token !== child.token && !child.exited()) return; // its record has gone: wait for it to end
      if (s.running) {
        const over = ended(s.running), late = !over && (refOf(s.running.id) ?? shipOf(s.running.id) ?? stuckOf(s.running.id) ?? fixOf(s.running.id) ?? agreeOf(s.running.id) ?? (s.running.id === INBOX ? INBOX : null)) !== null && now() - Date.parse(s.running.started) > ASK_LIMIT_MS;
        if (late) stop(s.running); // 0811: its token goes with its record, so whatever is left of it can do nothing more
        if (!(over || late) || !finish(s, late)) return;
      }
      const c = readConfig();
      if (!directorActs(repo, c)) return;
      const due = tickets.filter(t => t.director_will === true && t.blocked_question_key && s.tried[t.id] !== t.blocked_question_key), free = due.find(t => !running.has(t.id) && !t.build_running);
      const next = free ? ofTicket(c, free) : due.length ? null : nextAgree(c, s, tickets) ?? nextStuck(c, s, tickets) ?? nextAsk(c, s) ?? nextFix(c, s) ?? nextShip(c, s, tickets) ?? (saw ? null : nextInbox(c, s)); // 0811: an owner's question waits for every build's, one still ending included. 0832: `tickets` were read before a run this check saw through had ended, so whether anything else waits isn't known until the next
      if (next) launch(s, next.cfg ?? c, next);
      if (!next) told = '';
    } catch (e) { trouble(`speck run couldn't start the director (${e.message}), so it tries again on its next check.`); }
  };
  return { check };
}
