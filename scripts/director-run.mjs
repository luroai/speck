// 0807: speck run's side of the project's director. While it's on and its page has no problem, each ticket blocked on a
// question gets one run of it, one at a time, on the watch agent's agent, model and effort. The run answers the question or
// hands it over (director-answer.mjs). One that ends having done neither, or can't start, leaves it with the user.
import path from 'node:path';
import crypto from 'node:crypto';
import { knownProviders } from './custom-providers.mjs';
import { foremanAgentOf, foremanArgv, foremanCantStart, spawnAgent } from './foreman-agent.mjs';
import { buildTicket } from './build-records.mjs';
import { processesWithEnv } from './build-procs.mjs';
import { pidAlive } from './run-switch.mjs';
import { recordWatchSpend } from './spend.mjs';
import { keepUsageOfLog } from './usage-limit.mjs';
import { stripRounds } from './review.mjs';
import { DIRECTOR_PAGE, committedPage } from './director-page.mjs';
import { directorActs, dropAct, questionOf, readAct, readDirectorState, saveDirectorState } from './director-board.mjs';
import { cantAnswer, goesWithMoreRounds, optionsOf, raisesSizeLimit } from './director-answer.mjs';

const LOG = 'run.director.log'; // its output, from its latest run
const TICKET_BYTES = 60000; // one argument of a command can't be much over 128 kB, and the brief is one
export const directorSkill = agent => `${agent === 'codex' ? '.agents' : '.claude'}/skills/speck-director/SKILL.md`;

const cut = (text, file) => (Buffer.byteLength(text) <= TICKET_BYTES ? text : `${Buffer.from(text).subarray(0, TICKET_BYTES).toString('utf8').replace(/\uFFFD$/, '')}\n(cut here: read the rest in ${file})`);

// What a run starts with: the question with its options and facts, the ticket and the page as committed on the base
// branch. `cant` is why no answer would be taken, or null.
export function directorBrief({ id, q, ticket, page, base, agent = 'claude', cant = null }) {
  const cli = 'node .speck/scripts/speck.mjs director', limit = q.facts.reviewLimit === true;
  const said = o => `- ${o}${raisesSizeLimit(q.facts, o) ? '   (speck refuses this one: only the user may let a ticket past the size limit)' : limit && goesWithMoreRounds(o) ? '   (allows it 2 more review rounds)' : ''}`;
  return [
    `You are the project's director. Ticket ${id}'s build is blocked on a question, and speck run started you to answer it for the user.`,
    `Follow the speck-director skill (${directorSkill(agent)}).`, '',
    `The question, with the facts its build gave:\n${q.lines.join('\n')}`, '',
    `Its options:\n${optionsOf(q.facts).map(said).join('\n') || '(it records none)'}`, '',
    `What the user wants, from ${DIRECTOR_PAGE} as committed on ${base}:\n${page.trim()}`, '',
    `The ticket:\n${ticket.trim()}`, '',
    cant ? `speck would refuse any answer, because ${cant}. So hand it over, with --why saying what the user needs to do or decide:` : 'Then do exactly one of these, once, with --why saying why in a sentence the user can read:',
    ...(cant ? [] : [`- ${cli} answer ${id} "<the option, as it's written>" --why="..."   choose any one of the options above: speck run resumes the build with it`]),
    `- ${cli} hand-over ${id} --why="..."   leave it with the user${cant ? '' : ', only when nobody but them can do what it needs'}`,
    'Do nothing else: never set a ticket ready, approve, ship, merge, push, or change any setting, code or file.',
  ].join('\n');
}

// check(tickets), on each of speck run's checks with `speck status --json`'s tickets, sees a run that has ended through,
// then starts one for the next question that hasn't had one. `heldAgent(agent)` says whether a usage limit holds the agent,
// which it waits out, and agentLimited(agent, log) whether one stopped a run. `start`, `alive`, `withToken`, `providers` and
// `cantStart` are as foremanAgentQueue's. Nothing here throws, so it never stops speck run.
export function directorQueue({ repo, runs, readConfig, running = new Set(), say = console.log, start = spawnAgent, alive = pidAlive, withToken = token => processesWithEnv(`SPECK_DIRECTOR_RUN=${token}`),
  providers = null, cantStart = c => foremanCantStart(repo, c, providers ? { providers } : {}), heldAgent = () => false, agentLimited = () => false }) {
  let child = null, told = ''; // child: the run this speck run started. told: the last trouble said, so each is said once
  const trouble = text => { if (told !== text) say(text); told = text; };
  const save = s => { try { saveDirectorState(runs(), s); return true; } catch (e) { trouble(`speck run couldn't save its record of the director's runs (${e.message}), so it tries again on its next check.`); return false; } };
  const log = () => path.join(runs(), LOG);

  const ended = r => {
    if (child?.token === r.token) return child.exited();
    if (Number.isInteger(r.pid)) return !alive(r.pid);
    try { return withToken(r.token).length === 0; } catch { return false; } // it can't be told, so it counts as running
  };
  // Leaves question `key` of ticket `id` with the user, in `s`, and gives the line that says so.
  const leave = (s, id, key, why) => {
    s.tried[id] = key;
    s.left[id] = { key, why, at: new Date().toISOString(), handed: false };
    return `${id}: The director didn't answer its question, so it waits for you: ${why}.`;
  };
  const finish = s => {
    const r = s.running, act = readAct(runs(), r.token), limited = !!agentLimited(r.agent, log());
    try { recordWatchSpend(runs(), { id: r.id, run: r.token, command: r.command, log: log() }); } catch (e) { trouble(`${r.id}: speck run couldn't keep what the director's run cost (${e.message}).`); }
    try { keepUsageOfLog(repo, r.agent, log()); } catch { /* counted on the next one */ }
    s.running = null;
    let line;
    if (act?.done && act.action === 'answer') line = `${r.id}: The director answered its question: ${act.option} (${act.why})`;
    else if (act?.done) { s.left[r.id] = { key: r.key, why: act.why, at: act.at, handed: true }; line = `${r.id}: The director left its question to you: ${act.why}`; }
    else line = leave(s, r.id, r.key, limited ? 'the usage limit stopped it' : `its run ended without an answer. Its log: ${path.relative(repo, log())}`);
    if (!save(s)) return false; // still on record as running: seen through on the next check
    child = null;
    dropAct(runs(), r.token);
    say(line);
    return true;
  };

  const launch = (s, c, t) => {
    const id = t.id, key = t.blocked_question_key, known = providers ?? knownProviders(repo), agent = foremanAgentOf(c, known);
    if (heldAgent(agent)) return;
    const token = crypto.randomUUID(), fail = why => { s.running = null; const line = leave(s, id, key, why.replace(/\.$/, '')); if (save(s)) say(line); };
    if (t.blocked_resumable !== true) return fail('speck run can\'t resume its build');
    const cant = cantStart(c);
    if (cant) return fail(`it couldn't start: ${cant}`);
    let argv, brief;
    try {
      const { t: ticket } = buildTicket(repo, c, id), q = questionOf(ticket);
      if (q?.key !== key) return; // it has changed since this check read the board: the next one sees it
      brief = directorBrief({ id, q, ticket: cut(stripRounds(ticket.raw), path.relative(repo, ticket.file)), page: committedPage(repo, c) ?? '', base: c.base_branch, agent, cant: cantAnswer(repo, c, ticket, q, runs()) });
      argv = foremanArgv(c, brief, undefined, known);
    } catch (e) { return fail(`it couldn't start: ${e.message}`); }
    // On record before it starts, so a record that can't be saved starts nothing, and its token is there for its command.
    s.tried[id] = key;
    s.running = { id, token, pid: null, key, agent, started: new Date().toISOString(), command: argv.filter(w => w !== brief) };
    if (!save(s)) return;
    const began = start(argv, repo, log(), { ...process.env, SPECK_DIRECTOR_RUN: token });
    if (began.error || !began.pid) return fail(`it couldn't start: ${began.error || 'it has no process id'}`);
    child = { token, exited: began.exited };
    s.running.pid = began.pid;
    save(s);
    say(`${id}: The director is answering its question on ${agent}. Log: ${path.relative(repo, log())}`);
  };

  const check = tickets => {
    try {
      const s = readDirectorState(runs());
      if (child && s.running?.token !== child.token && !child.exited()) return; // its record has gone: wait for it to end
      if (s.running && (!ended(s.running) || !finish(s))) return;
      const c = readConfig();
      if (!directorActs(repo, c)) return;
      const next = tickets.find(t => t.director_will === true && t.blocked_question_key && s.tried[t.id] !== t.blocked_question_key && !running.has(t.id) && !t.build_running);
      if (next) launch(s, c, next);
      if (!next) told = '';
    } catch (e) { trouble(`speck run couldn't start the director (${e.message}), so it tries again on its next check.`); }
  };
  return { check };
}
