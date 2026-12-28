// 0781: for speck status, the approved tickets speck run is carrying on after an auto-ship that didn't finish, from the
// records in `runs` (the main checkout's speck/.cache/runs/): a Map of each one's id to what speck run is doing about it.
import { carriedOn } from './carried-on.mjs';
import { shipState } from './ship.mjs';
import { handedBack } from './hand-back.mjs';
import { buildRunning } from './build-records.mjs';
import { runState } from './run-switch.mjs';

// `tickets` are parsed ones, every ticket on the board, and `leads` is groupLeader()'s.
export function carriedTickets(runs, tickets, leads) {
  const on = runState(runs).on, all = tickets.map(t => ({ id: t.fm.id, status: t.fm.status, approved: t.fm.approved }));
  return new Map(all.filter(t => t.status === 'approved')
    .map(t => [t.id, carriedOn({ ...t, ship: shipState(runs, t.id), handed_back: handedBack(runs, t.id), build_running: buildRunning(runs, t.id, leads) }, all, on)])
    .filter(([, words]) => words));
}
