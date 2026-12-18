'use strict';
// 0783: the full-screen board, for a wall display or a tablet beside a desk: a column for each status with a card for
// every ticket in play, kept up to date and the screen kept awake with nobody touching it. It only shows: nothing here
// changes a ticket. It follows the panel's event stream and board as the panel's own page does (panel.js), and loads
// after the panel's model (panel-model.js), which says what each ticket is doing and whether it needs you. Everything is
// inside this function, so none of its names can clash with the model's.
(() => {
  const LOST_MS = 10000, WAIT_MS = 15000, RETRY_MS = 1000; // as the panel's page has them
  const QUIET_MS = 30000; // a stream with nothing on it for this long, not even a keep-alive, has died unnoticed
  const CHECK_MS = 5000, TOOLS_MS = 4000;
  const COLUMNS = [['draft', 'Draft'], ['ready', 'Ready'], ['building', 'Building'], ['reviewing', 'Reviewing'], ['blocked', 'Blocked'], ['approved', 'Approved']];
  const $ = id => document.getElementById(id);
  const list = v => (Array.isArray(v) ? v : []);
  const time = v => { const n = typeof v === 'string' ? Date.parse(v) : NaN; return Number.isFinite(n) ? n : null; };
  function el(tag, cls, text, ...kids) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = String(text);
    for (const k of kids) if (k) node.appendChild(k);
    return node;
  }

  // ---------- what it shows ----------

  // How long since `at`, in ms, in its two largest parts, or a dash when that isn't known.
  function howLong(at) {
    if (at === null) return '–';
    const m = Math.floor(Math.max(0, Date.now() - at) / 60000), h = Math.floor(m / 60), d = Math.floor(h / 24);
    const two = (n, unit, rest, small) => `${n} ${unit}${rest ? ` ${rest} ${small}` : ''}`;
    return m < 1 ? '<1 min' : m < 60 ? `${m} min` : h < 24 ? two(h, 'h', m % 60, 'min') : two(d, 'd', h % 24, 'h');
  }
  // When a ticket got the status the board gives it, or null: a time for another status, as it has just changed, isn't its.
  let times = {};
  function sinceOf(t) {
    const at = Object.hasOwn(times, String(t.id)) ? times[String(t.id)] : null;
    return at && at.status === t.status ? time(at.since) : null;
  }
  // Each column's cards, by status: what needs you first, then in the panel's order. A ticket being shipped is already
  // marked done, and stays in Approved until its ship ends.
  function cardsOf(state) {
    const m = panelModel(state), f = state.foreman && typeof state.foreman === 'object' ? state.foreman : {};
    const name = typeof f.name === 'string' && f.name.trim() ? f.name.trim() : 'speck';
    const asks = new Set(list(f.agent && f.agent.asks).filter(a => a && typeof a.question === 'string' && a.question).map(a => String(a.id)));
    const out = Object.fromEntries(COLUMNS.map(([status]) => [status, []]));
    for (const t of [...m.drafts, ...m.queue]) {
      const status = t.status === 'done' ? 'approved' : t.status, d = t.inFlight ? doing(t, t.shipping === true, name) : null, asked = asks.has(String(t.id));
      const needs = t.status !== 'draft' && buildGroup(t, d, asked) === 'needs', word = COLUMNS.find(([s]) => s === status)[1];
      const waits = list(t.waiting_on).map(String);
      const says = asked ? `${name} has a question` : d ? String(d.short || d.sentence).replace(/^(Approved|Blocked) · /, '') : waits.length ? `After ${waits.join(', ')}` : '';
      out[status].push({ id: String(t.id), title: String(t.title || ''), needs, moving: !!d && d.moving, status: t.shipping ? 'Shipping' : word,
        time: howLong(t.shipping ? t.ship_since : sinceOf(t)), says: says === word || says === 'Shipping' ? '' : says.charAt(0).toUpperCase() + says.slice(1) });
    }
    for (const cards of Object.values(out)) cards.sort((a, b) => b.needs - a.needs);
    return out;
  }
  function cardOf(c) {
    return el('li', `card${c.needs ? ' needs' : c.moving ? ' moving' : ''}`, null,
      el('div', 'card-top', null, el('span', 'card-id', c.id), c.needs ? el('span', 'card-needs', 'Needs you') : null),
      el('div', 'card-title', c.title),
      el('div', 'card-state', null, el('span', 'card-status', c.status), el('span', 'card-time', c.time)),
      c.says ? el('p', 'card-detail', c.says) : null);
  }

  // The columns are made once and only their cards are replaced, and only when they change, so a scrolled one stays put.
  let state = null, columns = null;
  function draw() {
    if (!state) return;
    const cards = cardsOf(state), box = $('board');
    if (!Object.values(cards).some(c => c.length)) { columns = null; return void box.replaceChildren(el('p', 'none', 'Nothing in play')); }
    if (!columns) {
      columns = COLUMNS.map(([status, label]) => {
        const n = el('span', 'col-n'), items = el('ol', 'col-list');
        items.tabIndex = 0; // the arrow keys scroll it
        items.setAttribute('aria-label', label);
        return { status, label, n, items, drawn: null, node: el('section', 'col', null, el('div', 'col-head', null, el('h2', null, label), n), items) };
      });
      box.replaceChildren(...columns.map(c => c.node));
    }
    for (const c of columns) {
      const own = cards[c.status], drawn = JSON.stringify(own);
      if (c.drawn === drawn) continue;
      c.drawn = drawn;
      c.node.className = own.length ? 'col' : 'col empty';
      c.node.setAttribute('aria-label', `${c.label}, ${own.length}`);
      c.n.textContent = String(own.length);
      c.items.replaceChildren(...own.map(cardOf));
    }
  }
  function notice(text) {
    $('board-notice').hidden = !text;
    $('board-notice').textContent = text || '';
  }

  // ---------- keeping it up to date ----------

  let source = null, heardAt = Date.now(), lost = null, retry = null; // retry: the board a failed request asked for
  let pending = false, have = null, want = null, slow = null, problem = null, page = null; // want: the latest board announced while a request waited
  const saysLost = why => notice(why ? `Couldn't read the tickets: ${why} Showing the last board received.` : "Can't reach speck panel. Showing the last board received. Reconnecting…");
  async function load(version) {
    if (pending) { want = version; return; }
    pending = true; retry = null; want = null;
    const stop = new AbortController(), giveUp = setTimeout(() => stop.abort(), WAIT_MS);
    if (slow === null) slow = setTimeout(() => { slow = 0; saysLost(problem); }, LOST_MS);
    let again = null;
    try {
      const res = await fetch('/api/state', { cache: 'no-store', signal: stop.signal, headers: { 'X-Speck-Board': String(version), ...(have ? { 'X-Speck-Have': have } : {}) } });
      const head = name => (res.headers && typeof res.headers.get === 'function' ? res.headers.get(name) : null), own = $('speck-panel').content;
      // Another tab at this address has chosen another project: the page opens again as that project's.
      if (own && head('X-Speck-Panel') && head('X-Speck-Panel') !== own) return void location.reload();
      let body = null, now = head('X-Speck-Board');
      try { body = await res.json(); } catch { /* said below */ }
      if (res.ok && body && body.delta) {
        now = body.delta.to;
        body = applyDelta(state, body.delta, have);
        if (!body) { have = null; again = version; return; }
      }
      if (!res.ok || !body || !Array.isArray(body.tickets)) {
        problem = body && typeof body.error === 'string' && body.error ? body.error : `the server answered ${res.status}.`;
        if (slow === 0) saysLost(problem);
        retry = version;
        return;
      }
      // The panel runs other code than when this page opened, so the page may be out of date too.
      if (page !== null && typeof body.page === 'string' && body.page !== page) return void location.reload();
      if (page === null && typeof body.page === 'string') page = body.page;
      state = body; have = now; problem = null;
      // Its tickets' times come with it. Without them, the board still shows, and the next one asks again.
      try {
        const got = await fetch('/api/status-times', { cache: 'no-store', signal: stop.signal }), all = got.ok ? await got.json() : null;
        if (all && typeof all === 'object') times = all;
      } catch { /* the last ones stay */ }
      if (slow) clearTimeout(slow);
      slow = null;
      notice(null);
      draw();
    } catch {
      problem = null;
      if (slow === 0) saysLost(null);
      retry = version;
    } finally {
      clearTimeout(giveUp);
      pending = false;
      if (want !== null) load(want); else if (again !== null) load(again);
    }
  }
  function heard() {
    heardAt = Date.now();
    if (lost !== null) { clearTimeout(lost); lost = null; }
  }
  function connect() {
    if (source) source.close();
    have = null; // it may have missed boards while it had no stream, so the next one comes whole
    heardAt = Date.now();
    const s = source = new EventSource('/api/events');
    const on = (type, fn) => s.addEventListener(type, e => { if (source === s) fn(e); });
    on('open', () => { have = null; });
    on('message', e => { heard(); load(e.data); });
    on('ping', () => { heard(); if (retry !== null) load(retry); else draw(); });
    on('gone', () => { heard(); notice("This project's panel has stopped. Showing the last board received until it's back."); });
    on('error', () => {
      if (lost === null) lost = setTimeout(() => { lost = null; saysLost(null); }, LOST_MS);
      // A stream the browser won't try again by itself, the page starts again.
      if (s.readyState === 2) setTimeout(() => { if (source === s) connect(); }, RETRY_MS);
    });
  }

  // ---------- the screen ----------

  let lock = null, asking = false;
  async function stayAwake() {
    const wake = globalThis.navigator && navigator.wakeLock;
    if (!wake || asking || document.visibilityState === 'hidden' || (lock && !lock.released)) return;
    asking = true;
    try { lock = await wake.request('screen'); } catch { lock = null; /* refused, such as on a low battery: asked again later */ }
    asking = false;
  }
  let idle = null;
  function used() {
    const root = document.documentElement;
    root.classList.add('used');
    clearTimeout(idle);
    idle = setTimeout(() => root.classList.remove('used'), TOOLS_MS);
  }

  document.addEventListener('DOMContentLoaded', () => {
    const root = document.documentElement, full = $('board-full');
    if (root && root.classList) {
      for (const type of ['pointermove', 'pointerdown', 'keydown']) document.addEventListener(type, () => { used(); if (type !== 'pointermove') stayAwake(); }); // some browsers give the lock only after a press
      full.hidden = !(document.fullscreenEnabled && root.requestFullscreen);
      full.addEventListener('click', () => (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen()).catch(() => {}));
      document.addEventListener('fullscreenchange', () => { full.textContent = document.fullscreenElement ? 'Leave full screen' : 'Full screen'; });
      used();
    }
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { stayAwake(); connect(); } });
    setInterval(() => {
      stayAwake();
      draw(); // its times count on, even with no stream
      if (Date.now() - heardAt > QUIET_MS) { saysLost(null); connect(); }
    }, CHECK_MS);
    stayAwake();
    connect();
  });
})();
