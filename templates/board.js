'use strict';
// 0783: the full-screen board, for a wall display or a tablet beside a desk: a column for each status with a card for
// every ticket in play, kept up to date and the screen kept awake with nobody touching it. It only shows: nothing here
// changes a ticket, apart from an initiative's view (0797), which changes the initiative's settings. It follows the panel's event stream and board as the panel's own page does (panel.js), and loads
// after the panel's model (panel-model.js), which says what each ticket is doing and whether it needs you. Everything is
// inside this function, so none of its names can clash with the model's.
(() => {
  const LOST_MS = 10000, WAIT_MS = 15000, RETRY_MS = 1000; // as the panel's page has them
  const QUIET_MS = 30000; // a stream with nothing on it for this long, not even a keep-alive, has died unnoticed
  const CHECK_MS = 5000, TOOLS_MS = 4000;
  const COLUMNS = PLAY_COLUMNS;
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
  // The cards of `tickets`, by status: what needs you first, then in the panel's order.
  function cardsOf(state, tickets) {
    const f = state.foreman && typeof state.foreman === 'object' ? state.foreman : {};
    const name = typeof f.name === 'string' && f.name.trim() ? f.name.trim() : 'speck';
    const asks = new Set(list(f.agent && f.agent.asks).filter(a => a && typeof a.question === 'string' && a.question).map(a => String(a.id)));
    const out = Object.fromEntries(COLUMNS.map(([status]) => [status, []]));
    for (const t of tickets) {
      const status = columnOf(t), d = t.inFlight ? doing(t, t.shipping === true, name) : null, asked = asks.has(String(t.id));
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
  // 0788: the active initiatives, above the columns: choosing one shows only its tickets, until it's chosen again, All
  // tickets is, or it ends. The buttons are made again only when the initiatives change, so one in use keeps the focus.
  let chosen = '', bar = null;
  const choose = id => { chosen = chosen === id ? '' : id; draw(); };
  // 0797: and opens its view (initiative-view.js) beside the board, which shows and changes its settings with the key
  // the panel gave this page, until it's chosen again, All tickets is, the view is closed or the initiative ends.
  let view = null;
  async function send(where, body) {
    const key = $('speck-token').content;
    const res = await fetch(where, { method: 'POST', cache: 'no-store', headers: { 'X-Speck-Token': key || '' }, body });
    let got = null;
    try { got = await res.json(); } catch { /* said as a failure */ }
    return { ok: !!res.ok, body: got };
  }
  function drawInitiatives() {
    const rows = initiativeRows(state), box = $('board-initiatives'), key = JSON.stringify(rows.map(r => r.id));
    if (!rows.some(r => r.id === chosen)) chosen = '';
    box.hidden = !rows.length;
    if (!bar || bar.key !== key) {
      const choice = id => {
        const name = el('span', 'initiative-name'), count = el('span', 'initiative-n'), measure = el('span', 'initiative-n initiative-measure'), node = el('button', null, null, name, count, measure); // 0789: measure
        node.type = 'button';
        node.addEventListener('click', () => choose(id));
        return { id, name, count, measure, node };
      };
      bar = { key, choices: rows.length ? [choice(''), ...rows.map(r => choice(r.id))] : [] };
      box.replaceChildren(...bar.choices.map(c => c.node));
    }
    bar.choices.forEach((c, i) => {
      const r = i ? rows[i - 1] : null;
      c.name.textContent = r ? r.title : 'All tickets';
      c.count.textContent = !r ? '' : r.shipped !== null ? `${r.shipped} shipped this week` : `${r.done} of ${r.of} done${r.cancelled ? `, ${r.cancelled} cancelled` : ''}`;
      c.measure.textContent = r ? r.measure : '';
      c.node.setAttribute('aria-pressed', String(c.id === chosen));
    });
  }
  function draw() {
    if (!state) return;
    drawInitiatives();
    if (!view) view = initiativeViewOf($('initiative-view'), { send, close: () => choose(chosen) });
    view.show(chosen ? list(state.initiatives).find(i => i && i.id === chosen) || null : null);
    const m = panelModel(state), tickets = [...m.drafts, ...m.queue].filter(t => !chosen || t.initiative === chosen), rows = streamRows(state, tickets), box = $('board');
    box.className = rows.length ? 'by-stream' : '';
    if (rows.length) { columns = null; return drawRows(rows, box); }
    grid = null;
    const cards = cardsOf(state, tickets);
    if (!Object.values(cards).some(c => c.length)) { columns = null; return void box.replaceChildren(el('p', 'none', chosen ? 'Nothing in play for this initiative' : 'Nothing in play')); }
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
  // 0784: with work streams, the columns' names are across the top and each stream is a row under them, with its name, how
  // many tickets it has and a cell for each status. Its parts are made again only when the streams themselves change, so
  // a scrolled cell stays put too. A column with no tickets in any stream narrows in every row, so the columns line up.
  let grid = null;
  function drawRows(rows, box) {
    const key = JSON.stringify(rows.map(r => [r.id, r.name, r.colour]));
    if (!grid || grid.key !== key) {
      const heads = COLUMNS.map(([, label]) => el('div', 'stream-col', label));
      grid = { key, heads, rows: rows.map(r => {
        const n = el('span', 'col-n'), cells = COLUMNS.map(([status, label]) => {
          const count = el('span', 'cell-n'), items = el('ol', 'col-list');
          items.tabIndex = 0;
          items.setAttribute('aria-label', `${r.name}, ${label}`);
          return { status, count, items, drawn: null, node: el('div', 'cell', null, count, items) };
        });
        return { n, cells, node: el('section', 'stream', null, el('div', `stream-head${r.colour ? ` stream-${r.colour}` : ''}`, null, el('h2', null, r.name), n), ...cells.map(c => c.node)) };
      }) };
      box.replaceChildren(el('div', 'stream-cols', null, el('div', 'stream-corner'), ...heads), ...grid.rows.map(r => r.node));
    }
    const empty = COLUMNS.map(([status]) => !rows.some(r => r.tickets.some(t => columnOf(t) === status)));
    grid.heads.forEach((h, i) => { h.className = empty[i] ? 'stream-col empty' : 'stream-col'; });
    rows.forEach((r, i) => {
      const own = cardsOf(state, r.tickets), g = grid.rows[i];
      g.node.className = r.tickets.length ? 'stream' : 'stream empty';
      g.node.setAttribute('aria-label', `${r.name}, ${r.tickets.length}`);
      g.n.textContent = String(r.tickets.length);
      g.cells.forEach((c, j) => {
        const cards = own[c.status], drawn = JSON.stringify(cards);
        c.node.className = empty[j] ? 'cell empty' : cards.length ? 'cell' : 'cell none-here';
        if (c.drawn === drawn) return;
        c.drawn = drawn;
        c.count.textContent = String(cards.length);
        c.items.replaceChildren(...cards.map(cardOf));
      });
    });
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
