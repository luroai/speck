// 0828: speck director answer and hand-over about a question speck's agent asked about stuck work: the one thing the
// director's run for it does. director-answer.mjs has checked that this is the run speck run started. An answer goes
// through the same checks and claim file as yours (foreman-answer.mjs), so when both come at once only one counts.
import fs from 'node:fs';
import path from 'node:path';
import { SpeckError, sh } from './core.mjs';
import { pidAlive } from './run-switch.mjs';
import { refsOf } from './ship-queue.mjs';
import { MAX_ANSWERS, answeredLine, directorActs } from './director-board.mjs';
import { foremanOnly, foremanSubject, noteInTicket } from './foreman-agent.mjs';
import { carryOf, openAsk, settleAsk } from './foreman-answer.mjs';
import { askFactsOf, askOptionsOf } from './watch-ask.mjs';
import { givenOn } from './director-stuck.mjs';
import { raisesSizeLimit } from './director-answer.mjs';

const oneLine = v => String(v ?? '').replace(/\s+/g, ' ').trim();
const plain = v => oneLine(v).replace(/\.$/, '').toLowerCase();

// Whether an option says only to ship the ticket again, as the speck-watch skill has it written: "Ship it again". One that
// asks for anything else first, or later, doesn't, as shipping it again at once is all speck run would do with it.
export const shipsAgain = option => /^(?:please )?(?:re-?ship(?: it| the ticket| \d{4,})?|(?:try to )?ship (?:it|the ticket|\d{4,}) again|try (?:to ship it|shipping it|the ship) again|retry the ship)(?:,? (?:now|once(?: more)?))*$/.test(plain(option));

// Whether an option may let the ticket past the size limit, read beside the question and why the work stopped.
export const pastSizeLimit = (ask, option) => raisesSizeLimit({ question: [ask.text, ask.why, ask.what].map(oneLine).join(' ') }, option);

// Why the director can't answer the open question `x` (openAsk's), whatever option it takes, or null when it can.
// `tickets` are `speck status --json`'s, read afresh when null.
export function cantAnswerStuck(repo, x, tickets = null) {
  const { cfg, runs, at, t, id, ask } = x;
  if (!directorActs(repo, cfg)) return 'the director isn\'t on with a page that has no problem now';
  if (askFactsOf(ask).needs_person) return `speck's question about ${id} needs a person`;
  if (givenOn(runs, id, t.sections.notes) >= MAX_ANSWERS) return `the director has already answered ${MAX_ANSWERS} questions about ticket ${id}`;
  if (!askOptionsOf(ask).length) return `speck's question about ${id} gives no options to choose from`;
  let rec = null;
  try { rec = JSON.parse(fs.readFileSync(path.join(runs, `${id}.json`), 'utf8')); } catch { /* none, or it can't be read: carryOf says what that means */ }
  if (rec && !Object.hasOwn(rec, 'exited') && Number.isInteger(rec.pid) && rec.pid > 0 && pidAlive(rec.pid)) return `ticket ${id} has moved on: its build is running`;
  const { head } = refsOf(repo, cfg, id);
  if (!foremanOnly(repo, id, ask.head ?? '', head)) return `ticket ${id} has moved on: its branch has new work since speck asked`;
  if (head && !sh('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: at }).stdout.trim().startsWith(`${cfg.branch_prefix}${id}-`)) return `ticket ${id}'s branch isn't checked out where its build left it`;
  const { carry, cant } = carryOf(repo, x, tickets);
  if (cant) return `speck run can't resume ticket ${id}'s build (${cant})`;
  if (carry === 'resume' && rec.session !== ask.session) return `ticket ${id} has moved on: another build of it has run since speck asked`;
  return carry === 'reship' && !askOptionsOf(ask).some(shipsAgain) ? `ticket ${id} is approved, so all speck run could do with an answer is ship it again, and no option says just that` : null;
}

export function actOnStuck(repo, cfg, { id, key, action, said, why, now, usage, claim, drop, finish }) {
  const x = openAsk(repo, id, { cfg, director: true });
  if (x.key !== key) throw new SpeckError(`speck's question about ${id} isn't the one you were started for any more, so nothing changed. Stop here.`);
  if (!why) throw new SpeckError(`Say why with --why="<why, in a sentence>", so nothing changed. ${usage}`);
  if (action === 'hand-over') {
    if (said) throw new SpeckError(`speck director hand-over takes only the ticket and --why, so nothing changed. ${usage}`);
    const act = { action, why, at: now.toISOString(), done: false };
    claim(act);
    // As the watch agent's own commits are, so the note is never taken for new work on the ticket.
    try { noteInTicket(x.at, x.t, `- The director left speck's question to you (${act.at.slice(0, 16).replace('T', ' ')} UTC): ${why}`, `${foremanSubject(id)} director hand-over`); } catch (e) { drop(); throw e; }
    finish(act);
    return `Left with the user: speck's question about ${id} still waits, and speck status shows your reason with it. Stop here.`;
  }
  const over = 'Hand it over with speck director hand-over instead.', cant = cantAnswerStuck(repo, x);
  if (cant) throw new SpeckError(`${cant.startsWith('speck') ? cant : `${cant[0].toUpperCase()}${cant.slice(1)}`}, so nothing changed. ${over}`);
  if (!said) throw new SpeckError(`Say which option you choose, so nothing changed. ${usage}`);
  const options = askOptionsOf(x.ask), option = options.find(o => o === said) ?? options.find(o => plain(o) === plain(said));
  if (!option) throw new SpeckError(`"${said}" isn't one of the options of speck's question about ${id}, so nothing changed. Choose one as it's written: ${options.map(o => `"${o}"`).join(', ')}.`);
  if (pastSizeLimit(x.ask, option)) throw new SpeckError(`"${option}" may let ${id} past the size limit, which only the user may do, so nothing changed. Choose another option, or hand it over with speck director hand-over.`);
  const { carry } = carryOf(repo, x);
  if (carry === 'reship' && !shipsAgain(option)) throw new SpeckError(`Ticket ${id} is approved, so speck run would ship it again whatever you answer, and "${option}" says something else. Nothing changed. Choose the option that ships it again, or hand it over with speck director hand-over.`);
  const act = { action, option, why, at: now.toISOString(), done: false }, { recommended, options: others } = askFactsOf(x.ask);
  claim(act);
  try {
    settleAsk(repo, x, { action, text: option, now, carry, line: answeredLine(option, why, now, true), subject: `${foremanSubject(id)} director answer`, extra: { by: 'director', why, recommended, options: others } });
  } catch (e) { if (!e.noted) drop(); throw e; } // once noted, this run has answered, and what's left is the user's
  finish(act);
  return carry === 'reship' ? `Noted in ${id}'s Notes. speck run ships it again, once. Stop here.` : `Noted in ${id}'s Notes. speck run resumes its build with "${option}". Stop here.`;
}
