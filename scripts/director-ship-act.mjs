// 0830: speck director let-ship and hand-over about an approved ticket whose criteria changed: the one answer of the second
// agent's run, or of the director's after it. director-answer.mjs has checked that this is the run speck run started.
import { SpeckError } from './core.mjs';
import { buildTicket } from './build-records.mjs';
import { criteriaChange, criteriaNow } from './criteria-changed.mjs';
import { directorActs } from './director-board.mjs';
import { answersOn, criteriaKey, readShips, saveShip, shipWho } from './director-ship.mjs';
import { noteInTicket } from './foreman-agent.mjs';

export function actOnShip(repo, cfg, { id, stage, run, runs, action, said, why, now, usage, claim, drop, finish }) {
  if (!['let-ship', 'hand-over'].includes(action)) throw new SpeckError(`This run is only asked whether ticket ${id} ships with its changed criteria, so nothing changed. ${usage}`);
  const { at, t } = buildTicket(repo, cfg, id);
  if (t.fm.status !== 'approved') throw new SpeckError(`Ticket ${id} is ${t.fm.status} now, no longer approved, so nothing changed. Stop here.`);
  // Its file too, as the note's commit would take in criteria nobody has committed.
  const change = criteriaChange(repo, cfg, id);
  if (!change || criteriaKey(change) !== run.key || criteriaNow(t.sections['acceptance criteria']) !== change.now) throw new SpeckError(`Ticket ${id}'s acceptance criteria aren't the ones you were given any more, so nothing changed. Stop here: speck run asks again about new ones.`);
  if (said) throw new SpeckError(`speck director ${action} takes only the ticket and --why, so nothing changed. ${usage}`);
  if (!why) throw new SpeckError(`Say why with --why="<why, in a sentence>", so nothing changed. ${usage}`);
  const lets = action === 'let-ship';
  if (lets && !directorActs(repo, cfg)) throw new SpeckError('The director isn\'t on with a page that has no problem now, so nothing changed. Stop here.');
  if (stage === 'director' && answersOn(readShips(runs), id, change)?.second?.answer !== 'let-ship') throw new SpeckError(`No second agent has let ticket ${id} ship with these criteria, so nothing changed. Stop here.`);

  const who = shipWho(stage, run.called), when = `${now.toISOString().slice(0, 16).replace('T', ' ')} UTC`, act = { action, why, at: now.toISOString(), done: false };
  claim(act);
  try { noteInTicket(at, t, `- The ${who} ${lets ? 'let this ship with its changed criteria' : 'left shipping this to you, as its criteria changed'} (${when}): ${why}`, `speck(${id}): director: ${action}`); }
  catch (e) { drop(); throw e; }
  // Last, as it's what lets the ship queue take the ticket.
  try { saveShip(runs, id, change, stage, { answer: action, why, at: act.at, agent: run.agent, called: run.called ?? '', make: run.make ?? null }); }
  catch (e) { throw new SpeckError(`Your answer is in ${id}'s Notes, but speck couldn't keep its record of it (${e.message}), so the ticket waits for the user. Stop here.`); }
  finish(act);
  if (!lets) return `Left with the user: ${id} stays approved, and speck status shows your reason. Stop here.`;
  return stage === 'second' ? `Noted in ${id}'s Notes. The director decides next, with your reason. Stop here.` : `Noted in ${id}'s Notes. The change of criteria no longer holds it, so speck run ships it unless something else does. Stop here.`;
}
