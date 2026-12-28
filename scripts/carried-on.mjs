// Whether speck run is carrying on an approved ticket whose auto-ship didn't finish, for speck status (0781) and the
// bridge (0595). templates/panel-model.js has the same rule and words (0338, carried_by), as the page can't import this.
const time = v => { const n = typeof v === 'string' ? Date.parse(v) : NaN; return Number.isFinite(n) ? n : null; };
const shipOf = t => (t.ship && typeof t.ship === 'object' ? t.ship : null);
const shipEnd = s => time(s.ended) ?? time(s.started);
const ON_ITS_WAY = ['ready', 'building', 'reviewing', 'approved'];

// Whether approved ticket `t`'s last auto-ship ended without shipping it, since its last approval. `t` has the fields
// speck status --json gives it: id, status, approved, ship, handed_back and build_running.
export function autoShipFailed(t) {
  const s = shipOf(t), approved = time(t.approved);
  if (t.status !== 'approved' || !s || s.running !== false || s.auto !== true) return false;
  return approved === null || (shipEnd(s) !== null && shipEnd(s) >= approved);
}

// What speck run is doing about it, in words, or null when nothing carries it on. It was handed back to its build after
// that ship, and the build is running, or another of `tickets` is on its way, whose ship has the queue try this one again.
export function carriedOn(t, tickets, runOn) {
  if (!runOn || !autoShipFailed(t)) return null;
  const handed = time(t.handed_back), ended = shipEnd(shipOf(t));
  if (handed === null || (ended !== null && handed < ended)) return null;
  if (t.build_running === true) return 'Handed back to its build, which is working on it';
  return tickets.some(o => String(o.id) !== String(t.id) && ON_ITS_WAY.includes(o.status)) ? 'It will be shipped again when main or its branch has a new commit' : null;
}
