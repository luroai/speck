'use strict';
// 0797: an initiative's view on the full-screen board (board.js), which opens when you choose the initiative: what it
// is, its owner and rounds, its standing approval and its budget, and a control for each of its settings, as
// `speck status --json` lists them under `settings`, so one a later ticket adds shows up here unchanged. Changing a
// setting runs `speck initiative set` (POST /api/initiatives/<id>/settings/<key>), and a refusal shows beside the
// control, which goes back to the setting as it is. The look follows the panel's Settings view.
// initiativeViewOf(box, { send, close }) returns { show(initiative or null) }. send(path, body) posts to the panel and
// resolves with { ok, body }. close() is called by its Close button.
function initiativeViewOf(box, { send, close }) {
  const list = v => (Array.isArray(v) ? v : []);
  const str = v => (typeof v === 'string' ? v : v === null || v === undefined ? '' : String(v));
  function el(tag, cls, text, ...kids) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = String(text);
    for (const k of kids) if (k) node.appendChild(k);
    return node;
  }
  const two = n => String(n).padStart(2, '0');
  // A time in this browser's own time zone, to the minute, or '' when it isn't one.
  const at = iso => {
    const ms = typeof iso === 'string' ? Date.parse(iso) : NaN;
    if (!Number.isFinite(ms)) return '';
    const d = new Date(ms);
    return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
  };
  const dollars = n => `$${(Math.round(n * 100) / 100).toFixed(2)}`;
  const RESULTS = { ok: 'done', failed: 'failed', timeout: 'timed out', limit: 'stopped by the usage limit' };
  const valueOf = (i, key) => { const s = list(i.settings).find(x => x && x.key === key); return s ? str(s.value) : ''; };

  // ---------- what it shows ----------

  function aboutFacts(i) {
    const facts = [['Type', i.type === 'standing' ? 'Standing work, with no end' : 'A goal, with an end'], ['Goal', str(i.goal) || 'None written yet']];
    if (i.type !== 'standing' && str(i.done_when)) facts.push(['Done when', str(i.done_when)]);
    facts.push(['Measure', measureLine(i) || 'None']);
    return facts;
  }
  function schedule(o) {
    const when = [o.after_ship ? 'after each of its tickets ships' : '', o.every ? `every ${o.every}` : ''].filter(Boolean);
    const parts = [when.length ? when.join(' and ') : 'only when you start a round'];
    if (o.hours) parts.push(`between ${o.hours}`);
    if (o.days) parts.push(`on ${o.days}`);
    if (o.when_idle) parts.push('only while no build or review is running');
    return parts.join(', ');
  }
  function nextRound(o) {
    if (o.running) return `Running since ${at(o.running_since)}`;
    if (o.waiting) return `Waiting: ${o.waiting}`;
    if (o.due_now) return 'Due now';
    const when = [o.next_due ? at(o.next_due) : '', o.after_ship ? 'after its next ticket ships' : ''].filter(Boolean);
    return when.length ? `${when.join(' or ')}` : 'Only when you start one';
  }
  function ownerFacts(i) {
    const o = i.owner;
    if (!o || !o.agent) return [['Owner', 'None. Choose an agent in owner.agent below to give it one, which works towards it in rounds.']];
    const on = [o.model, o.effort].filter(Boolean).join(', ');
    return [['Agent', `${o.agent}${on ? ` (${on})` : ''}`], ['Schedule', schedule(o)],
      ['Last round', o.last ? `${at(o.last.started)}, ${RESULTS[o.last.result] || str(o.last.result)}${o.last.why ? `: ${o.last.why}` : ''}` : 'None yet'], ['Next round', nextRound(o)]];
  }
  function approvalFacts(i) {
    const on = valueOf(i, 'owner.ready') === 'on', use = i.approval && typeof i.approval === 'object' ? i.approval : {};
    const open = Number(use.open) || 0, week = Number(use.set_ready_this_week) || 0, maxOpen = valueOf(i, 'owner.max_open'), maxWeek = valueOf(i, 'owner.max_per_week');
    return [['Standing approval', on ? 'On: its owner sets the tickets it writes for this initiative ready itself' : 'Off: every ticket its owner writes waits for you to set it ready'],
      ['Ready or being built', maxOpen ? `${open} of at most ${maxOpen}` : `${open}, with no limit`],
      ['Set ready by its owner', maxWeek ? `${week} of at most ${maxWeek} in the last seven days` : `${week} in the last seven days, with no limit`]];
  }
  function budgetFacts(i) {
    const b = i.budget && typeof i.budget === 'object' ? i.budget : {}, cost = typeof b.cost_usd === 'number' ? b.cost_usd : 0;
    return [['Cost so far', `${dollars(cost)} in the last seven days`], ['Cap', typeof b.cap_usd === 'number' ? `${dollars(b.cap_usd)} a week` : 'None'],
      ['Hold above', typeof b.hold_above === 'number' ? `${b.hold_above}% of the weekly usage window` : 'None'],
      ['Held', b.held ? `Yes: ${str(b.why)}${b.clears_at ? `, until ${at(b.clears_at)}` : ''}` : 'No']];
  }
  const factsList = (label, facts) => el('section', 'iv-group', null, el('h3', null, label),
    el('dl', 'iv-block', null, ...facts.map(([k, v]) => el('div', 'iv-fact', null, el('dt', null, k), el('dd', null, v)))));

  // A ticket's link, which opens it in the panel: kept in this tab's sessionStorage for the panel's page, which opens
  // it once its board is there (panel-header.js, openAskedTicket).
  function ticketLink(id) {
    const a = el('a', 'iv-ticket', id);
    a.href = './';
    a.addEventListener('click', () => { try { sessionStorage.setItem('speck-open-ticket', JSON.stringify({ id, from: 'board' })); } catch { /* opens the panel only */ } });
    return a;
  }
  function roundItem(r) {
    const tickets = list(r.tickets).map(String);
    return el('li', 'iv-round', null,
      el('div', 'iv-round-head', `${at(r.started)} · ${RESULTS[r.result] || str(r.result) || 'unknown'}`),
      r.why ? el('p', 'iv-why', r.why) : null,
      el('p', null, `Decided: ${str(r.decided) || 'it left no note of what it decided'}`),
      el('p', 'iv-tickets', tickets.length ? 'Tickets: ' : 'Tickets: none', ...tickets.flatMap((id, n) => [n ? document.createTextNode(', ') : null, ticketLink(id)])));
  }

  // ---------- its settings ----------

  // The control that fits setting `s`: a switch for one that's on or off, a list for one of a few values or an agent, a
  // button for a block that can only be removed, and a box for the rest.
  const switchOf = s => s.type === 'choice' && list(s.choices).length === 2 && (s.choices.includes('on') || s.choices.includes('true'));
  function controlOf(s, i, row) {
    const save = value => change(i.id, s.key, value, row);
    if (switchOf(s)) {
      const yes = s.choices.includes('on') ? 'on' : 'true', no = s.choices.find(c => c !== yes);
      const state = el('span', 'state'), node = el('button', null, null, el('span', 'track', null, el('span', 'knob')), state);
      node.type = 'button';
      node.setAttribute('role', 'switch');
      node.setAttribute('aria-label', s.key);
      let isOn = false;
      node.addEventListener('click', () => {
        if (!isOn && s.key === 'owner.ready') return ask(i, row);
        save(isOn ? no : yes);
      });
      row.set = v => { isOn = v === yes; node.setAttribute('aria-checked', String(isOn)); state.textContent = isOn ? 'On' : 'Off'; };
      row.lock = b => { node.disabled = b; };
      return node;
    }
    if (s.type === 'choice' || s.type === 'agent') {
      const node = el('select');
      node.setAttribute('aria-label', s.key);
      const fill = v => {
        const values = [...(s.blank ? [''] : []), ...(s.type === 'agent' ? list(i.agents).map(String) : list(s.choices).map(String))];
        if (!values.includes(v)) values.push(v);
        node.replaceChildren(...values.map(x => { const o = el('option', null, x || (s.type === 'agent' ? 'No owner' : 'Blank')); o.value = x; return o; }));
        node.value = v;
      };
      node.addEventListener('change', () => save(str(node.value)));
      row.set = v => fill(v);
      row.lock = b => { node.disabled = b; };
      return node;
    }
    if (s.type === 'remove') {
      const node = el('button', 'iv-button', 'Remove');
      node.type = 'button';
      node.setAttribute('aria-label', `Remove ${s.key}`);
      node.addEventListener('click', () => save(''));
      row.set = v => { node.hidden = !v; row.none.hidden = !!v; };
      row.lock = b => { node.disabled = b; };
      row.none = el('span', 'iv-none', 'None');
      return el('span', 'iv-pair', null, row.none, node);
    }
    const input = el('input', 'edit'), button = el('button', 'iv-button', 'Save');
    input.type = 'text';
    input.setAttribute('aria-label', s.key);
    if (['number', 'count', 'money', 'percent'].includes(s.type)) input.setAttribute('inputmode', s.type === 'count' ? 'numeric' : 'decimal');
    button.type = 'button';
    button.addEventListener('click', () => save(str(input.value).trim()));
    input.addEventListener('keydown', e => { if (e.key === 'Enter') save(str(input.value).trim()); });
    // A value being typed isn't replaced by the board's: only one still as it was last shown.
    row.set = v => { if (row.shown === undefined || str(input.value) === row.shown) { input.value = v; row.shown = v; } };
    row.reset = v => { input.value = v; row.shown = v; };
    row.lock = b => { input.disabled = b; button.disabled = b; };
    return el('span', 'iv-pair', null, input, button);
  }

  // Turning the standing approval on is asked first, beside its switch.
  function ask(i, row) {
    row.asking.hidden = false;
    row.asking.replaceChildren(
      el('p', null, `Turn the standing approval on? ${i.title || i.id}'s owner will then set the tickets it writes for it ready itself, without asking you, of any kind and risk, so they're built and, where auto_ship allows, shipped. owner.max_open and owner.max_per_week limit how many.`),
      (() => { const b = el('button', 'iv-button iv-primary', 'Turn it on'); b.type = 'button'; b.addEventListener('click', () => { row.asking.hidden = true; change(i.id, 'owner.ready', 'on', row); }); return b; })(),
      (() => { const b = el('button', 'iv-button', 'Cancel'); b.type = 'button'; b.addEventListener('click', () => { row.asking.hidden = true; }); return b; })());
  }

  async function change(id, key, value, row) {
    row.pending = true;
    row.lock(true);
    row.bad.hidden = true;
    let out = null;
    try { out = await send(`/api/initiatives/${encodeURIComponent(id)}/settings/${encodeURIComponent(key)}`, value); } catch { out = null; }
    row.pending = false;
    row.lock(false);
    if (out && out.ok) return;
    row.bad.textContent = out && out.body && typeof out.body.error === 'string' && out.body.error ? out.body.error : "Couldn't reach speck panel, so nothing changed.";
    row.bad.hidden = false;
    (row.reset || row.set)(row.value); // back to the setting as it is
  }

  function settingRow(s, i) {
    const row = { key: s.key, value: str(s.value) }, name = el('span', 'name', s.key), about = el('span', 'desc', str(s.about));
    row.bad = el('p', 'bad');
    row.bad.hidden = true;
    row.bad.setAttribute('role', 'alert');
    row.asking = el('div', 'iv-ask');
    row.asking.hidden = true;
    const control = controlOf(s, i, row);
    row.set(row.value);
    row.node = el('div', 'setting', null, el('div', 'row', null, el('span', 'label', null, name, about), el('span', 'control', null, control)), row.asking, row.bad);
    return row;
  }

  // ---------- drawing ----------

  let shown = null; // { id, keys, rows, parts }
  const draws = {};
  function part(name, make, data) {
    const key = JSON.stringify(data);
    if (draws[name] && draws[name].key === key) return draws[name].node;
    draws[name] = { key, node: make() };
    return draws[name].node;
  }
  let roundSaid = '', roundBusy = false;
  async function startRound(id) {
    roundBusy = true; roundSaid = ''; redraw();
    let out = null;
    try { out = await send(`/api/initiatives/${encodeURIComponent(id)}/round`, ''); } catch { out = null; }
    roundBusy = false;
    roundSaid = out && out.body && typeof (out.ok ? out.body.message : out.body.error) === 'string' ? (out.ok ? out.body.message : out.body.error) : "Couldn't reach speck panel, so no round was started.";
    redraw();
  }
  let last = null;
  const redraw = () => show(last);

  function show(i) {
    last = i && typeof i === 'object' && typeof i.id === 'string' ? i : null;
    if (!last) { box.hidden = true; box.replaceChildren(); shown = null; roundSaid = ''; for (const k of Object.keys(draws)) delete draws[k]; return; }
    i = last;
    const keys = list(i.settings).filter(s => s && typeof s.key === 'string').map(s => `${s.key}:${s.type}:${JSON.stringify(s.choices)}:${list(i.agents).join(',')}`).join('|');
    if (!shown || shown.id !== i.id || shown.keys !== keys) {
      if (shown && shown.id !== i.id) { roundSaid = ''; for (const k of Object.keys(draws)) delete draws[k]; }
      const rows = list(i.settings).filter(s => s && typeof s.key === 'string').map(s => settingRow(s, i));
      const closer = el('button', 'iv-button iv-close', 'Close');
      closer.type = 'button';
      closer.addEventListener('click', () => close());
      const title = el('h2', 'iv-title'), start = el('button', 'iv-button iv-primary', 'Start a round now'), said = el('p', 'iv-said');
      start.type = 'button';
      start.addEventListener('click', () => startRound(i.id));
      said.setAttribute('role', 'status');
      const facts = el('div', 'iv-facts'), rounds = el('section', 'iv-group');
      shown = { id: i.id, keys, rows, title, start, said, facts, rounds };
      box.replaceChildren(el('div', 'iv-top', null, title, closer), facts, rounds,
        el('section', 'iv-group iv-settings', null, el('h3', null, 'Settings'), el('div', 'iv-block', null, ...rows.map(r => r.node))));
    }
    box.hidden = false;
    box.setAttribute('aria-label', `Initiative ${i.title || i.id}`);
    shown.title.textContent = str(i.title) || i.id;
    shown.facts.replaceChildren(
      part('about', () => factsList('About', aboutFacts(i)), aboutFacts(i)),
      part('owner', () => factsList('Owner', ownerFacts(i)), ownerFacts(i)),
      part('approval', () => factsList('Standing approval', approvalFacts(i)), approvalFacts(i)),
      part('budget', () => factsList('Budget', budgetFacts(i)), budgetFacts(i)));
    const rounds = list(i.rounds).filter(r => r && typeof r.started === 'string');
    const canStart = i.status === 'active' && !!(i.owner && i.owner.agent) && !(i.owner && i.owner.running);
    shown.start.disabled = !canStart || roundBusy;
    shown.said.textContent = roundSaid || (canStart ? '' : i.status !== 'active' ? 'Only an active initiative has rounds.' : !(i.owner && i.owner.agent) ? 'It has no owner to run a round: choose one in owner.agent.' : 'A round is running.');
    shown.rounds.replaceChildren(el('h3', null, 'Rounds'), el('div', 'iv-block', null, el('div', 'iv-start', null, shown.start, shown.said),
      part('rounds', () => (rounds.length ? el('ol', 'iv-rounds', null, ...rounds.slice(0, 10).map(roundItem)) : el('p', 'iv-none', 'No rounds yet.')), rounds.slice(0, 10))));
    for (const row of shown.rows) {
      const s = list(i.settings).find(x => x && x.key === row.key);
      row.value = str(s && s.value);
      if (!row.pending) row.set(row.value);
    }
  }
  return { show };
}
