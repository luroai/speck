'use strict';
// 0473: the panel's pop-ups, which the page loads from /panel-popups.js after its own script and before Settings: the full
// ticket in the side pane, with a review pack, a task's file in a pop-up and the Pipeline log. They open, draw, update and
// close using the page's helpers, such as el and $, and the page's render draws them (renderFull, renderForeman).
// What the pop-ups show, and the requests they make, kept between redraws.
let fullId = null; // the id of the ticket in the side pane, or null
let fullFrom = null; // 0326: { id, list } of the Full ticket button that opened the pane, or null when something else did
let focusBack = false; // 0326: the pane has closed, so the next render puts the focus back
let foremanOpen = false; // 0285: whether the Foreman's detail is open
let fullSuiteOpen = false, fullSuiteBuilt = null, fullSuiteRowKept = null; // 0655: whether the failing full suite's view is open, what it was last drawn from, and its Build row as last made
const ownerRowsKept = new Map(); // 0810: each owner's question's Build row as last made
let bareMainRowKept = null; // 0749: the bare main checkout's Build row as last made
let decidedOpen = false, decidedBuilt = null, decidedLineSaid = null; // 0568: whether the Decided for you list is open, and what it was last drawn from. 0590: and what the line under the bar last said
let runLog = null, runLogFor = null, runLogAsking = false, runLogShown, runLogDrawn = null; // 0415: runLogShown: the log's lines as drawn (runLogDrawn), joined, undefined when not drawn
let runLogFilter = 'all', logFilters = [], logFace = null, logMood = null, logSaid = null, logScheduled = null; // 0592: the filter chosen in the Pipeline log, its buttons, and speck's face and line in it
let buildLogOf = null; // 0548: the id of the ticket whose build log the Pipeline log's pop-up shows instead, or null
let buildLogShown, buildLogDrawn = null, buildLogBuild = null; // 0548: as runLogShown and runLogDrawn, and the build they're from
let packOf = null; // while the side pane shows a review pack instead: { id, state: 'loading' | 'ok' | 'none' | 'error', text }
let shippingId = null; // the id whose Ship request hasn't been answered yet: one ship at a time
const shipped = new Map(); // id → what speck ship printed when the panel shipped it
const shipRefused = new Map(); // id → why speck ship refused it, until the next click on its Ship button or the pack is opened again
const changesNotes = new Map(); // 0357: id → the note in its pack's box, kept while the pane is redrawn and after a refusal
let changesSending = null; // the id whose Ask for changes request hasn't been answered yet
const changesSaid = new Map(); // id → what speck changes printed when the panel sent its note
const changesRefused = new Map(); // id → why speck changes refused it, until its next Ask for changes
const changesOpen = new Set(); // 0583: ids whose note box is unfolded in the full view's bar
let packFromFull = false; // 0583: the review pack showing was opened from the full view, so closing it goes back there
let liveBox = null, liveBuilt = null, liveSub = null; // 0584: the full view's live section, the signature of what it shows, and its counter
let liveLogOf = null; // 0584: the id of the ticket whose log the full view is following, or null
let logFromRow = false; // 0584: the build log's pop-up was opened by the full view's Build log row
// 0725: Try it / Stop for an approved code ticket's app in its review pack.
let appBusy = null; // id whose start or stop hasn't been answered yet
let appBusyKind = null; // 'start' | 'stop'
const appUrls = new Map(); // id → running app address
const appRefused = new Map(); // id → why start/stop refused, until the next try or the pack is opened again
// Shows the whole ticket in the side pane, leaving the ticket open in the list. `list` is the id of the list it's in.
function fullButton(t, list) {
  const b = el('button', 'full-open', 'Full ticket');
  b.type = 'button';
  b.fullOf = String(t.id); // 0326: so the focus can come back to it, or to the button drawn in its place
  b.addEventListener('click', e => {
    e.stopPropagation();
    openFull(t, { id: String(t.id), list });
  });
  return b;
}
function openFull(t, from = null) {
  fullId = String(t.id);
  packOf = null;
  fullFrom = from;
  clearSaid(fullId); // 0583: its bar starts afresh, as the pack does
  changesOpen.delete(fullId);
  render();
  const pane = $('full-ticket');
  if (pane.focus) pane.focus({ preventScroll: true }); // so the keys scroll the pane, and none reach the page behind
}
// 0132: shows the ticket's review pack in the side pane, as `speck pack <id>` prints it from the panel's checkout now.
function openPack(id) {
  fullId = String(id);
  fullFrom = null;
  packOf = { id: fullId, state: 'loading' };
  packFromFull = false;
  clearSaid(fullId);
  for (const k of packFolders) if (k.startsWith(`${fullId}/`)) packFolders.delete(k); // 0562: its folders fold again
  render();
  const pane = $('full-ticket');
  if (pane.focus) pane.focus({ preventScroll: true }); // so the keys scroll the pane, and none reach the page behind
  loadPack(fullId);
}
// What speck ship or speck changes last said about it. 0357: the box comes back, holding any note that wasn't sent.
// 0725: app refusals clear; a running app's address stays until the pack says it has stopped.
function clearSaid(id) { shipRefused.delete(id); shipped.delete(id); changesSaid.delete(id); changesRefused.delete(id); appRefused.delete(id); }
// Fetches the pack once, when it's opened. An answer for a pack that's been closed, or replaced since, is dropped.
let packSeq = 0;
async function loadPack(id) {
  const mine = ++packSeq;
  let next;
  try {
    const res = await fetch(`/api/tickets/${encodeURIComponent(id)}/pack`, { cache: 'no-store' });
    let body = null;
    try { body = await res.json(); } catch { /* no JSON: say what we know */ }
    if (res.ok && body && body.pack === null) next = { state: 'none', app: null };
    else if (res.ok && body && typeof body.pack === 'string') next = { state: 'ok', text: body.pack, pictures: packPictures(body.pictures), documents: packDocuments(body.documents),
      app: body.app && typeof body.app.url === 'string' && /^https?:\/\//.test(body.app.url) ? body.app.url : null };
    else next = { state: 'error', text: body && typeof body.error === 'string' && body.error ? body.error : `The server couldn't make the review pack (${res.status}).`, app: null };
  } catch {
    next = { state: 'error', text: "Couldn't reach the panel server, so the review pack can't be shown.", app: null };
  }
  if (mine !== packSeq || !packOf || packOf.id !== id) return;
  if (next.app) appUrls.set(id, next.app);
  else if (appBusy !== id) appUrls.delete(id); // 0725: keep the address while a start is in flight
  packOf = { id, ...next };
  render();
}
// 0294: the pictures of a visual change the server listed with the pack, each with its caption, served by the panel.
const packPictures = list => (Array.isArray(list) ? list : []).filter(p => p && typeof p.caption === 'string' && typeof p.url === 'string' && /^\/api\/tickets\/\d+\/pictures\/\d+$/.test(p.url));
// Each picture, small, with its caption under it. Pressing it opens it full size in a new tab.
function picturesPart(pictures) {
  return [el('h6', 'md-h3', 'Pictures'), el('div', 'pack-pictures', null, ...pictures.map(p => {
    const img = el('img');
    img.src = p.url;
    img.alt = p.caption;
    img.loading = 'lazy';
    const a = el('a', null, null, img);
    a.href = p.url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.title = 'Open full size';
    return el('figure', null, null, a, el('figcaption', null, p.caption));
  }))];
}
// 0354: a task's files the server listed with the pack, each with its path from the project root, served by the panel.
const packDocuments = list => (Array.isArray(list) ? list : []).filter(d => d && typeof d.path === 'string' && typeof d.url === 'string' && /^\/api\/tickets\/\d+\/output\/./.test(d.url));
const isMarkdown = d => /\.(md|markdown)$/i.test(d.path);
// 0359: each file as a button at the top of the pack. A button has no address, so a browser that opens links itself has
// nothing to open: pressing a Markdown file shows it formatted in a pop-up over the whole panel (0362), and any other
// opens in a new tab, served by the panel.
// 0561: the task's summary, marked by the server, is labelled Start here.
// 0562: each file is named from inside the output folder, with its path from the project root as its tooltip, and each
// folder directly inside it is one row, folded at first, unfolding to a button for each file it holds however deep.
const packFolders = new Set(); // 0562: `<id>/<folder>` for each folder unfolded in a review pack, until the pack is opened again
// A file's path inside the output folder, from the address the panel serves it at.
function insidePath(d) {
  const rel = d.url.replace(/^\/api\/tickets\/\d+\/output\//, '');
  try { return rel.split('/').map(decodeURIComponent).join('/'); } catch { return rel; }
}
function documentButton(d, label) {
  const b = el('button', 'pack-document', d.summary === true ? 'Start here' : label);
  b.type = 'button';
  b.title = d.path;
  b.docOf = d.path; // 0362: so the focus can come back to it, or to the button drawn in its place
  b.addEventListener('click', e => { e.stopPropagation(); if (isMarkdown(d)) openDocument(d); else window.open(d.url, '_blank', 'noopener'); });
  return b;
}
function documentsPart(documents) {
  const rows = [], folders = new Map();
  for (const d of documents) {
    const rel = insidePath(d), cut = d.summary === true ? -1 : rel.indexOf('/');
    if (cut < 0) { rows.push(documentButton(d, rel)); continue; }
    const name = rel.slice(0, cut);
    if (!folders.has(name)) { const f = []; folders.set(name, f); rows.push(f); }
    folders.get(name).push([d, rel.slice(cut + 1)]);
  }
  for (const [name, files] of folders) rows[rows.indexOf(files)] = folderRow(name, files);
  return [el('div', 'pack-documents', null, ...rows)];
}
// A folder's row: a button saying how many files it holds, and under it, while it's unfolded, a button for each. Pressing
// it folds or unfolds it in place, so the pack around it keeps its nodes, and the focus stays on it.
function folderRow(name, files) {
  const key = `${packOf?.id}/${name}`;
  const b = el('button', 'pack-folder', `${name}/ · ${files.length} ${files.length === 1 ? 'file' : 'files'}`);
  b.type = 'button';
  const row = el('div', 'pack-folder-row', null, b);
  const show = open => {
    b.setAttribute('aria-expanded', String(open));
    if (row.children.length > 1) row.removeChild(row.children[1]);
    if (open) row.appendChild(el('div', 'pack-folder-files', null, ...files.map(([d, inside]) => documentButton(d, inside))));
  };
  b.addEventListener('click', e => {
    e.stopPropagation();
    const open = !packFolders.has(key);
    if (open) packFolders.add(key); else packFolders.delete(key);
    show(open);
  });
  show(packFolders.has(key));
  return row;
}
// 0362: the Markdown file shown in the pop-up, or null while it's closed: { id, path, state: 'loading' | 'error' | 'ok',
// text }. It's kept apart from the pack, so the side pane behind it keeps its nodes as they were.
let docOpen = null, docSeq = 0;
// 0363: the ticket the side pane shows, kept by renderFull, and the signature of what the pop-up's Ship and Ask for
// changes show, so they're redrawn only when it changes, and the document under them keeps its nodes.
let paneTicket = null, docActsBuilt = null;
// Fetches a Markdown file once, when it's pressed. An answer for a file that's been closed, or replaced since, is dropped.
async function openDocument(d) {
  if (!packOf) return;
  const id = packOf.id, mine = ++docSeq;
  docOpen = { id, path: d.path, state: 'loading' };
  drawDoc();
  let next;
  try {
    const res = await fetch(d.url, { cache: 'no-store' });
    next = res.ok ? { state: 'ok', text: await res.text() } : { state: 'error', text: `Couldn't open ${d.path}: the panel didn't find it (${res.status}).` };
  } catch {
    next = { state: 'error', text: `Couldn't reach the panel server, so ${d.path} can't be shown.` };
  }
  if (mine !== docSeq || !docOpen || docOpen.id !== id || docOpen.path !== d.path) return;
  docOpen = { ...docOpen, ...next };
  drawDoc();
}
// Closes the pop-up and puts the focus back on the file's button, or the one drawn in its place since.
function closeDoc() {
  if (!docOpen) return;
  const path = docOpen.path, pane = $('full-ticket');
  docSeq++;
  docOpen = null;
  drawDoc();
  const find = n => { if (n.docOf === path) return n; for (const c of n.children || []) { const f = find(c); if (f) return f; } return null; };
  const to = find(pane) || pane;
  if (to.focus) to.focus();
}
// The pop-up, over the whole panel: the file's path, Close, and the file formatted as the pack is, tables included.
// While it's open, the side pane and its backdrop are inert as well as the page (holdPage), so only the pop-up can be
// clicked, scrolled or reached with Tab.
function drawDoc() {
  const view = $('doc-view'), was = !view.hidden && view.children.length > 0, had = within(document.activeElement, view);
  view.hidden = !docOpen;
  holdPane();
  if (!docOpen) { view.replaceChildren(); return; }
  const close = el('button', 'close', 'Close');
  close.type = 'button';
  close.addEventListener('click', e => { e.stopPropagation(); closeDoc(); });
  const body = el('div', 'md');
  if (docOpen.state === 'loading') body.appendChild(el('p', null, `Loading ${docOpen.path}…`));
  else if (docOpen.state === 'error') body.appendChild(el('p', 'bad', docOpen.text));
  else {
    for (const n of mdBlocks(markdown(docOpen.text, { tables: true }))) body.appendChild(n);
    const title = [...body.children].find(n => /^h[56]$/i.test(n.tagName)); // 0445: its first heading is its title
    if (title) title.className += ' doc-title';
  }
  view.setAttribute('aria-label', docOpen.path);
  docActsBuilt = null;
  view.replaceChildren(el('div', 'top', null, el('span', 'title', docOpen.path), close), el('div', 'doc-actions'), body);
  drawDocActs();
  if (!was) view.scrollTop = 0;
  if ((!was || had) && view.focus) view.focus({ preventScroll: true }); // into it, or back into it when Close was redrawn
}
// 0363: above the document, the review pack's Ship and Ask for changes, from shipPart as the pack draws them, so they
// ship it or send it back exactly as the pack's do. Redrawn when what they show changes, with the focus kept in the pop-up.
const docActsSig = t => signature([t.status, t.shipping === true, t.pull_request ?? null, shippingId, shipped.get(String(t.id)) ?? null,
  shipRefused.get(String(t.id)) ?? null, changesSending, changesSaid.get(String(t.id)) ?? null, changesRefused.get(String(t.id)) ?? null,
  appBusy, appUrls.get(String(t.id)) ?? null, appRefused.get(String(t.id)) ?? null]); // 0725
function drawDocActs() {
  const view = $('doc-view'), acts = docOpen && [...view.children].find(n => n.className === 'doc-actions');

  const t = acts && paneTicket && String(paneTicket.id) === String(docOpen.id) ? paneTicket : null;
  if (!t) return;
  const sig = docActsSig(t);
  if (sig === docActsBuilt) return;
  docActsBuilt = sig;
  const had = within(document.activeElement, acts);
  acts.replaceChildren(...shipPart(t));
  if (had && view.focus) view.focus({ preventScroll: true });
}
// The side pane with a review pack: its Markdown formatted, tables included, and the findings in a <details> element
// that folds away, as the pack's own <details> does where Markdown is shown with HTML.
// 0603: it opens with a back link to its ticket's full view, as a build log's does.
function packPane(t) {
  const back = el('span', 'back', String(t.id));
  back.tabIndex = 0;
  back.setAttribute('role', 'link');
  back.setAttribute('aria-label', `Back to ${t.id}`);
  back.addEventListener('click', e => { e.stopPropagation(); backToTicket(); });
  back.addEventListener('keydown', pressWithKeys);
  const body = el('div', 'md');
  if (packOf.state === 'loading') body.appendChild(el('p', null, 'Loading the review pack…'));
  else if (packOf.state === 'none') body.appendChild(el('p', null, `There's no review pack for ${t.id}: it has no review rounds recorded.`));
  else if (packOf.state === 'error') body.appendChild(el('p', 'bad', packOf.text));
  else {
    const blocks = packBlocks(packOf.text, packMarks);
    // The pictures go under the acceptance criteria, or at the end of a pack without them.
    if (packOf.pictures.length) { const at = blocks.findIndex(n => n.className === 'ac-table'); blocks.splice(at < 0 ? blocks.length : at + 1, 0, ...picturesPart(packOf.pictures)); }
    for (const n of blocks) body.appendChild(n);
  }
  // 0359: a task's files go at the top, above Ship. 0561: when it has a summary, only the summary goes above Ship, and
  // the other files straight after it.
  const docs = packOf.state === 'ok' ? packOf.documents : [], summary = docs[0]?.summary === true ? docs.slice(0, 1) : [];
  const rest = docs.slice(summary.length), files = rest.length ? documentsPart(rest) : [];
  const top = el('div', 'top', null, back, el('span', 'title', 'Review pack'));
  return summary.length ? [top, ...documentsPart(summary), ...shipPart(t), ...files, body] : [top, ...files, ...shipPart(t), body];
}
// 0133: an approved ticket's pack has a Ship button, above the pack. Clicking it is the user shipping (Gate 2), as
// /speck-ship is: the server runs speck ship for it. Under it, that it's shipping, what speck ship said, or why it refused.
// That it's shipping, and what speck ship said, show whatever the ticket's status: speck ship sets it done before it
// pushes, so an update can show it done while the push is still going, or after a push that failed.
function shipPart(t, inBar = false) { // 0583: inBar: for the full view's bar, which opens no pack first and folds the note's box
  const id = String(t.id), pending = shippingId === id || t.shipping === true, out = [];
  if (shipped.has(id)) return [el('div', 'ship-said', shipped.get(id))];
  out.push(...prPart(t)); // 0295
  if (pending || (t.status === 'approved' && (inBar || packOf.state === 'ok'))) {
    const b = el('button', 'ship', pending ? 'Shipping…' : 'Ship');
    b.type = 'button';
    b.disabled = shippingId !== null || t.shipping === true || changesSending === id; // one ship at a time, and none while one runs from elsewhere (0153)
    b.title = 'Merge this ticket into the base branch and push it, as /speck-ship does';
    b.addEventListener('click', e => { e.stopPropagation(); if (!b.disabled) shipTicket(id); });
    // 0357: and, until it's shipping or its note has gone, a box for a note and an Ask for changes button beside Ship.
    const asking = !pending && t.status === 'approved' && !changesSaid.has(id);
    out.push(asking ? el('div', 'pack-actions', null, ...changesPart(id, b, inBar)) : b);
  }
  if (pending) out.push(el('div', 'ship-said', `Shipping ${id}: running the tests, then merging and pushing. This can take a few minutes.`));
  if (shipRefused.has(id)) out.push(el('div', 'ship-said bad', shipRefused.get(id)));
  if (changesSaid.has(id)) out.push(el('div', 'ship-said', changesSaid.get(id)));
  if (changesRefused.has(id)) out.push(el('div', 'ship-said bad', changesRefused.get(id)));
  out.push(...tryAppPart(t, inBar)); // 0725
  return out;
}
// 0725: Try it starts the ticket's app as speck app does; while it runs, the address is a link and Stop stops it.
// Only in the review pack (not the full-view bar or a document's pop-up), and only for an approved code ticket.
function tryAppPart(t, inBar) {
  if (inBar || docOpen || t.kind === 'task') return [];
  const id = String(t.id), url = appUrls.get(id);
  const starting = appBusy === id && appBusyKind === 'start', stopping = appBusy === id && appBusyKind === 'stop';
  const out = [];
  if (starting) {
    const b = el('button', 'try-app', 'Starting…');
    b.type = 'button';
    b.disabled = true;
    out.push(b);
  } else if (url || stopping) {
    if (url) {
      const a = el('a', 'app-url', url);
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener';
      out.push(a);
    }
    const b = el('button', 'try-app', stopping ? 'Stopping…' : 'Stop');
    b.type = 'button';
    b.disabled = stopping || appBusy !== null;
    b.title = 'Stop this ticket\'s app, as speck app --stop does';
    b.addEventListener('click', e => { e.stopPropagation(); if (!b.disabled) stopTicketApp(id); });
    out.push(b);
  } else if (t.status === 'approved' && packOf && packOf.state === 'ok') {
    const b = el('button', 'try-app', 'Try it');
    b.type = 'button';
    b.disabled = appBusy !== null;
    b.title = 'Start this ticket\'s app from its copy of the code, as speck app does';
    b.addEventListener('click', e => { e.stopPropagation(); if (!b.disabled) startTicketApp(id); });
    out.push(b);
  }
  if (appRefused.has(id)) out.push(el('div', 'ship-said bad', appRefused.get(id)));
  return out;
}
async function startTicketApp(id) {
  if (appBusy !== null) return;
  appRefused.delete(id);
  appBusy = id;
  appBusyKind = 'start';
  render();
  try {
    const res = await fetch(`/api/tickets/${encodeURIComponent(id)}/app`, { method: 'POST', headers: { 'X-Speck-Token': TOKEN } });
    let body = null;
    try { body = await res.json(); } catch { /* no JSON: say what we know */ }
    if (res.ok && body && typeof body.url === 'string' && /^https?:\/\//.test(body.url)) appUrls.set(id, body.url);
    else appRefused.set(id, body && typeof body.error === 'string' && body.error ? body.error : `The server refused (${res.status}).`);
  } catch {
    appRefused.set(id, "Couldn't reach the panel server, so the app wasn't started. Try again.");
  }
  appBusy = null;
  appBusyKind = null;
  render();
}
async function stopTicketApp(id) {
  if (appBusy !== null) return;
  appRefused.delete(id);
  appBusy = id;
  appBusyKind = 'stop';
  render();
  try {
    const res = await fetch(`/api/tickets/${encodeURIComponent(id)}/app/stop`, { method: 'POST', headers: { 'X-Speck-Token': TOKEN } });
    let body = null;
    try { body = await res.json(); } catch { /* no JSON: say what we know */ }
    if (res.ok) appUrls.delete(id);
    else appRefused.set(id, body && typeof body.error === 'string' && body.error ? body.error : `The server refused (${res.status}).`);
  } catch {
    appRefused.set(id, "Couldn't reach the panel server, so the app may still be running. Try Stop again.");
  }
  appBusy = null;
  appBusyKind = null;
  render();
}
// 0357: the note's box, and a row of the Ship button `ship` and Ask for changes, which can't be pressed while the box is
// empty or only spaces. Typing changes only the button, so the pane isn't redrawn under it.
// 0583: `fold`: in the full view's bar the box starts folded, Ask for changes comes first and Ship last in the accent,
// and pressing Ask for changes with no note unfolds or folds the box.
function changesPart(id, ship, fold = false) {
  const box = el('textarea', 'changes-note'), sending = changesSending === id;
  box.value = changesNotes.get(id) || '';
  box.placeholder = 'What you want changed';
  box.rows = 2;
  box.disabled = sending;
  box.setAttribute('aria-label', `What you want changed in ${id}`);
  const b = el('button', 'ask-changes', sending ? 'Sending…' : 'Ask for changes');
  b.type = 'button';
  b.title = 'Send your note back to the build, as speck changes does: the ticket is built and reviewed again before it ships';
  const noted = () => String(box.value ?? '').trim() !== '';
  const can = () => !sending && changesSending === null && shippingId === null && (fold || noted());
  b.disabled = !can();
  box.hidden = fold && !changesOpen.has(id);
  // 0363: the pack and the document's pop-up each have a box for the note: typing in one puts the same note in the other.
  box.noteOf = id;
  box.sync = () => { box.value = changesNotes.get(id) || ''; b.disabled = !can(); };
  box.addEventListener('input', () => {
    changesNotes.set(id, String(box.value ?? ''));
    b.disabled = !can();
    const each = n => { if (n !== box && n.noteOf === id && n.sync) n.sync(); for (const c of n.children || []) each(c); };
    for (const at of ['full-ticket', 'doc-view']) each($(at));
  });
  box.addEventListener('click', e => e.stopPropagation());
  b.addEventListener('click', e => {
    e.stopPropagation();
    if (!can()) return;
    if (!fold || (changesOpen.has(id) && noted())) { askForChanges(id); return; }
    if (changesOpen.has(id)) changesOpen.delete(id); else changesOpen.add(id);
    box.hidden = !changesOpen.has(id);
    if (!box.hidden && box.focus) box.focus();
  });
  return [box, el('div', 'pack-buttons', null, ...(fold ? [b, ship] : [ship, b]))];
}
async function askForChanges(id) {
  const note = String(changesNotes.get(id) || '').trim();
  if (changesSending !== null || !note) return;
  changesRefused.delete(id);
  changesSending = id;
  render();
  try {
    const res = await fetch(`/api/tickets/${encodeURIComponent(id)}/changes`, { method: 'POST', headers: { 'X-Speck-Token': TOKEN, 'Content-Type': 'application/json' }, body: JSON.stringify({ note }) });
    let body = null;
    try { body = await res.json(); } catch { /* no JSON: say what we know */ }
    if (res.ok) { changesNotes.delete(id); changesOpen.delete(id); changesSaid.set(id, body && typeof body.message === 'string' && body.message ? body.message : `Your note was sent back to ${id}'s build.`); }
    else changesRefused.set(id, body && typeof body.error === 'string' && body.error ? body.error : `The server refused (${res.status}).`);
  } catch {
    changesRefused.set(id, "Couldn't reach the panel server, so your note wasn't sent. Try again.");
  }
  changesSending = null;
  render();
}
// 0295: in pull request mode, the ticket's pull request, opening on GitHub when pressed, or why it couldn't be opened.
function prPart(t) {
  const pr = t.pull_request && typeof t.pull_request === 'object' ? t.pull_request : null;
  if (pr && typeof pr.url === 'string' && /^https?:\/\//.test(pr.url)) {
    const a = el('a', null, pr.url);
    a.href = pr.url;
    a.target = '_blank';
    a.rel = 'noopener';
    return [el('div', 'ship-said pr', null, el('span', null, 'Pull request: '), a)];
  }
  return pr && typeof pr.error === 'string' && pr.error ? [el('div', 'ship-said bad', `No pull request yet: ${pr.error}`)] : [];
}
// Asks first; cancelling changes nothing. The next update shows the ticket in the Shipped table once it has shipped.
async function shipTicket(id) {
  if (shippingId !== null) return;
  if (typeof confirm !== 'function' || !confirm(`Ship ${id}? This runs speck ship, as /speck-ship does: it runs the tests, merges the ticket into the base branch, pushes it and deletes its branch.`)) return;
  shipRefused.delete(id);
  shippingId = id;
  render();
  try {
    const res = await fetch(`/api/tickets/${encodeURIComponent(id)}/ship`, { method: 'POST', headers: { 'X-Speck-Token': TOKEN } });
    let body = null;
    try { body = await res.json(); } catch { /* no JSON: say what we know */ }
    if (res.ok) shipped.set(id, body && typeof body.message === 'string' && body.message ? body.message : `Shipped ${id}.`);
    else shipRefused.set(id, body && typeof body.error === 'string' && body.error ? body.error : `The server refused (${res.status}).`);
  } catch {
    shipRefused.set(id, "Couldn't reach the panel server, so the ticket wasn't shipped. It may still be shipping: check the Shipped table before trying again.");
  }
  shippingId = null;
  render();
}
// 0603: the pack's verdict and each criterion's result marked with the panel's own tick and cross, not the emoji
// speck pack writes: a tick for approved or passed, a cross for what it marks ⛔ or ❌, and "Unclear" for ⚠️. Done on
// the Markdown's inline runs, before they're made into nodes.
const PACK_MARKS = [['✅', () => tick('Passed')], ['❌', () => cross('Failed')], ['⛔', () => cross('Not approved')], ['⚠️', () => el('span', 'unclear', 'Unclear')]];
function packMark(inline, at) {
  const n = inline[at], lead = n && n.type === 'text' ? n.text.replace(/^\s+/, '') : '', hit = PACK_MARKS.find(([e]) => lead.startsWith(e));
  if (!hit) return inline;
  const rest = lead.slice(hit[0].length).replace(/^\s+/, '');
  return [...inline.slice(0, at), ...at ? [{ type: 'text', text: ' ' }] : [], { type: 'node', node: hit[1]() }, ...rest ? [{ type: 'text', text: ` ${rest}` }] : [], ...inline.slice(at + 1)];
}
function packMarks(blocks) {
  return blocks.map(b => {
    const first = b.type === 'paragraph' && b.inline[0];
    if (first && first.type === 'strong' && first.inline.length === 1 && first.inline[0].text === 'Verdict:') return { ...b, inline: packMark(b.inline, 1) };
    if (b.type === 'table' && b.head.map(plainText).join('|') === '#|Criterion|Result|Evidence') return { ...b, rows: b.rows.map(r => r.map((c, i) => (i === 2 ? packMark(c, 0) : c))) };
    return b;
  });
}
function packBlocks(text, marks = b => b) {
  const out = [], md = s => mdBlocks(marks(markdown(s, { tables: true })));
  let at = 0;
  for (const m of text.matchAll(/^<details><summary>(.*)<\/summary>[ \t]*$([\s\S]*?)^<\/details>[ \t]*$/gm)) {
    out.push(...md(text.slice(at, m.index)), el('details', null, null, el('summary', null, m[1]), ...md(m[2])));
    at = m.index + m[0].length;
  }
  return [...out, ...md(text.slice(at))];
}
// The side pane (0583): a back link to the lane it came from, its id, a status pill and its title; then its step track and
// facts; then, for a draft, its readiness list; then its outcome, its criteria with a tick on each one the reviewer
// passed, rows that open its review pack and build log, and its other sections that have something in them, their
// Markdown formatted; then, for an approved ticket, the bar with its actions, and for a draft (0617) the bar with Set ready.
// 0584: a ticket in the Build lane has its live section under its track and facts.
function fullTicket(t, draft, steps, barShown) {
  const toFloor = floorBack === String(t.id); // 0769: opened from speck serve's factory floor, so its back link goes there
  const lane = LANE_OF[backList()], back = el('span', 'close', toFloor ? 'Factory floor' : lane);
  back.tabIndex = 0;
  back.setAttribute('role', 'link');
  back.setAttribute('aria-label', toFloor ? 'Back to the factory floor' : `Back to ${lane}`);
  back.addEventListener('click', toFloor ? () => location.assign('../floor') : closeFull);
  back.addEventListener('keydown', pressWithKeys);
  const body = el('div', null, null, draft ? paneReadiness(t) : null, madeNote(t)); // 0833: madeNote, after the list renderFull draws again
  liveBox = liveShows(t) ? liveSection(t) : null;
  if (liveBox) steps.appendChild(liveBox); // 0584
  mdPart(body, 'Outcome', t.outcome);
  const criteria = list(t.acceptance_criteria), passed = new Set(list(t.criteria_passed));
  const marks = new Map(changesOf(t).filter(c => c.change === 'changed' || c.change === 'added').map(c => [c.n, c.change])); // 0588
  if (criteria.length) {
    const ol = el('ol', 'criteria');
    criteria.forEach((c, i) => {
      const [first, ...rest] = markdown(c);
      // A criterion's first paragraph sits in its numbered item, not in a paragraph of its own.
      const lead = first && first.type === 'paragraph' ? mdInline(first.inline) : first ? mdBlocks([first]) : [];
      ol.appendChild(el('li', null, null, passed.has(i + 1) ? tick() : null, ...lead, marks.has(i + 1) ? el('span', 'criterion-mark', marks.get(i + 1)) : null, ...mdBlocks(rest)));
    });
    body.appendChild(el('h4', null, 'Acceptance criteria'));
    body.appendChild(ol);
  }
  const rows = paneRows(t);
  if (rows) body.appendChild(rows);
  mdPart(body, 'Problem', t.problem);
  mdPart(body, 'Out of scope', t.out_of_scope);
  mdPart(body, 'Notes', t.notes);
  // 0424: its id and status beside its title. They're laid out by the stylesheet.
  const pill = el('span', 'state', String(t.status ?? ''));
  setTone(pill, paneTone(t));
  return [el('div', 'top', null, el('span', 'id', t.id), pill, back, el('span', 'title', t.title)), steps, body, barShown ? shipBar(t) : draft ? readyBar(t) : null].filter(Boolean);
}
const LANE_OF = { shaping: 'Plan', queue: 'Build', shipped: 'Shipped' };
// The list the back link returns to: the one its Full ticket button is in, or the one the ticket is in now.
const backList = () => (fullFrom && LANE_OF[fullFrom.list] ? fullFrom.list : paneFrom === 'draft' ? 'shaping' : paneFrom);
function tick(label = 'Passed by the reviewer') {
  const n = el('span', 'tick');
  n.setAttribute('role', 'img');
  n.setAttribute('aria-label', label);
  return n;
}
function cross(label) { // 0603: drawn as the tick is, in the bad colour
  const n = el('span', 'cross');
  n.setAttribute('role', 'img');
  n.setAttribute('aria-label', label);
  return n;
}
const setTone = (pill, tone) => pill.setAttribute('data-tone', tone);
// 0583: the pill's colour: 'waits' when it waits for you, 'working' while it's being worked on, otherwise nothing.
function paneTone(t) {
  if (paneFrom === 'draft') return 'waits';
  if (paneFrom === 'shipped' || !t.inFlight) return '';
  const d = doing(t, t.shipping || shippingId === String(t.id), speckCalled());
  if (d.moving) return 'working';
  return d.tone === 'to-ship' || (d.tone === 'bad' && t.foreman_will !== true && t.app_checking !== true && t.director_will !== true) ? 'waits' : ''; // 0713
}
// 0583: its four bars, each 'done', 'now' (filled, where it is), 'waits' (filled in orange: it waits for you there) or empty.
const PANE_STEPS = ['Ready', 'Built', 'Reviewed', 'Ship'];
function paneTrack(t, tone) {
  const now = t.inFlight ? (Array.isArray(t.steps) ? t.steps : []).findIndex(s => s.state === 'now') : -1;
  const at = paneFrom === 'shipped' ? 4 : paneFrom === 'draft' ? 0 : !t.inFlight ? -1 : now < 2 ? 1 : now === 2 ? 2 : 3;
  const reached = at === -1 ? 1 : at; // queued: Ready is done, and nothing is current
  return el('div', 'track', null, ...PANE_STEPS.map((label, i) => {
    const state = i < reached ? 'done' : i === at ? (tone === 'waits' ? 'waits' : 'now') : '';
    const n = el('span', `step${state ? ` ${state}` : ''}`, label);
    n.title = state === 'waits' ? `${label}: waiting for you` : label;
    return n;
  }));
}
// 0583: its facts. A value that's too long wraps, so nothing is cut short on a phone. 0624: each a tile. 0669: its Builder
// fact says what its next build would use, and opens a menu to change it.
function paneFacts(t) {
  const priority = t.priority !== undefined && t.priority !== null && t.priority !== '' ? `P${t.priority}` : '–';
  const why = typeof t.auto_ship_why === 'string' ? t.auto_ship_why.trim() : '';
  const ships = t.auto_ship === true ? (t.run_waiting ? 'No · Auto-build is off' : 'Yes') : t.auto_ship === false ? (why ? `No · ${why}` : 'No') : '–';
  const named = s => (typeof s === 'string' && s.trim() ? `${s.trim()[0].toUpperCase()}${s.trim().slice(1)}` : '');
  const name = named(t.reviewer), model = typeof t.review_model === 'string' && t.review_model.trim() ? t.review_model.trim() : typeof t.reviewer_model === 'string' ? t.reviewer_model.trim() : '';
  return el('dl', 'facts', null, factCell('Priority', priority, null), levelFact(t), factCell('Size', t.size ? String(t.size) : '–', null), factCell('Risk', t.risk ? String(t.risk) : '–', null),
    factCell('Ships by itself', ships, null), builderFact(t), factCell('Reviewer', name ? `${name}${model ? ` · ${model}` : ''}` : '–', null),
    ...paneFrom === 'queue' ? queueFacts(t) : paneFrom === 'shipped' ? shippedFacts(t) : []);
}
// 0585: what a Build row can't show: its type, and, on one that hasn't started, its ready check.
function queueFacts(t) {
  const kind = kindOf(t);
  return [factCell('Type', kind, kind === 'code' ? null : kind, Object.hasOwn(KIND_TIPS, kind) ? KIND_TIPS[kind] : kind), t.inFlight ? null : lintCell(t)].filter(Boolean);
}
// 0583: the rows that open what it has so far: a review pack once a round has run or it waits to ship, and a build log once its build has started.
const hasPack = t => list(t.rounds).length > 0 || t.roundCount > 0 || t.status === 'approved' || t.shipping === true || t.doc_finished === true;
const hasLog = t => paneFrom === 'shipped' || t.inFlight === true;
function paneRows(t) {
  const row = (label, go) => { const b = el('button', 'pane-row', label); b.type = 'button'; b.addEventListener('click', e => { e.stopPropagation(); go(); }); return b; };
  const pack = hasPack(t) ? row('Review pack', () => { const from = fullFrom; openPack(t.id); fullFrom = from; packFromFull = true; }) : null;
  const log = hasLog(t) ? row('Build log', () => openLogFromPane(String(t.id))) : null;
  if (log) log.buildLogOf = String(t.id); // so the focus can come back to it
  return pack || log ? el('div', 'pane-rows', null, pack, log) : null;
}
// Opens its build log's pop-up, loading its log when the full view isn't following it.
function openLogFromPane(id) {
  buildLogOf = id;
  logFromRow = true;
  if (liveLogOf !== id) loadLog(id);
  render();
}
// 0584: the full view's live section, for a ticket in the Build lane: what it says about a running or stopped build.
// 0585: and, on one that hasn't started, the Foreman's question and Back to Plan. It has class q for those styles. Its
// log is kept while the rest is drawn again.
const liveShows = t => paneFrom === 'queue' && !packOf;
function liveSig(t) {
  if (!t || !liveShows(t)) return null;
  const id = String(t.id), { counter, ship_counter, ...own } = ownData(t);
  return signature([id, own, t.counter !== null, stopping.has(id), stopRefused.get(id) ?? null, goingWith.has(id), goWithRefused.get(id) ?? null, foremanAskOf(id), directorAskOf(id),
    askPending.get(id) ?? null, askRefused.get(id) ?? null, speckCalled(), shippingId === id, unreadying.has(id), planRefused.get(id) ?? null]);
}
// Where it is, in the sentence its card says it in, its step's name, and how long it has been going.
function liveNow(t, d) {
  const tone = d.tone ? ` ${d.tone}` : '', now = t.steps.find(s => s.state === 'now'), counter = queueCounter(t);
  const line = detailsLine('live-now', [el('span', `say${tone}`, d.sentence),
    d.sentence === 'Shipping' ? null : d.round !== null && d.round !== undefined ? el('span', `stage${tone}`, `Review ${d.round}`) : now ? el('span', `stage${tone}`, now.label) : null,
    counter ? el('span', 'sub', counter) : null]);
  return line;
}
function liveParts(t) {
  const id = String(t.id);
  if (!t.inFlight) {
    const ask = foremanAskOf(id), theirs = directorAskOf(id); // 0828: theirs, the director's
    const on = startsOn(t), clash = startClash(t); // 0698. 0737
    return [ask ? foremanAskBox(id, ask) : null, theirs ? directorAskBox(theirs) : null, on ? el('div', 'act starts-on', `Can start on ${on}'s approved work, and ships once ${on} has.`) : null,
      clash ? el('div', 'act start-clash', `Waits for ${clash.id} to ship, as its approved work clashes with ${clash.base}. It starts from ${clash.base} once ${clash.id} has shipped.`) : null, backToPlanButton(t), planRefused.has(id) ? el('div', 'plan-refused', planRefused.get(id)) : null].filter(Boolean);
  }
  return [liveNow(t, doing(t, t.shipping || shippingId === id, speckCalled())), ...buildNotes(t),
    el('div', 'live-buttons', null, buildLogButton(id), t.pausable ? stopButton(t) : null),
    t.pausable && stopRefused.has(id) ? el('div', 'stop-refused', stopRefused.get(id)) : null].filter(Boolean);
}
const liveCounterIn = parts => (parts[0] && parts[0].className === 'live-now' ? child(parts[0], 'sub') || null : null);
function liveSection(t) {
  const parts = liveParts(t);
  liveSub = liveCounterIn(parts);
  return el('div', 'q live', null, el('div', 'live-state', null, ...parts), t.inFlight ? logBox(String(t.id)) : null);
}
// Draws it again in place, leaving its log box as it is unless the ticket no longer has a log or has just got one.
function drawLive(t) {
  const state = liveBox.children[0], parts = liveParts(t), pane = $('full-ticket');
  const focused = within(document.activeElement, state);
  state.replaceChildren(...parts);
  liveSub = liveCounterIn(parts);
  const log = child(liveBox, 'log');
  if (t.inFlight && !log) liveBox.appendChild(logBox(String(t.id)));
  if (!t.inFlight && log) { liveBox.removeChild(log); logBoxes.delete(String(t.id)); }
  if (focused && pane.focus) pane.focus({ preventScroll: true }); // so the keys still scroll the pane
}
// The track and facts have been drawn again, so it moves under the new ones, with its log's place and the focus kept.
function moveLive(steps) {
  const log = child(liveBox, 'log'), active = document.activeElement, inside = within(active, liveBox);
  if (log) logScroll.set(log, atBottom(log) ? null : log.scrollTop);
  steps.appendChild(liveBox);
  if (inside && active.focus) active.focus({ preventScroll: true });
}
// Follows the log of the ticket the live section shows, and stops following one it no longer shows.
function followLive(t) {
  const id = t && liveShows(t) && t.inFlight ? String(t.id) : null;
  if (id === liveLogOf) return;
  const was = liveLogOf;
  liveLogOf = id;
  if (was !== null) { logBoxes.delete(was); if (!logWanted(was)) closeLog(was); }
  if (id !== null && buildLogOf !== id) loadLog(id);
}
// The live section's counter, for the page's clock, as a card's is.
const liveCounters = () => (liveSub && paneTicket && paneTicket.counter !== null && paneTicket.held_at === null ? [[liveSub, paneTicket.since, !!paneTicket.paused]] : []);
// 0583: the bar fixed to the bottom of an approved ticket's full view: Ask for changes and Ship, then what they said.
const barShows = t => t.status === 'approved' || t.shipping === true || shippingId === String(t.id) || shipped.has(String(t.id));
const shipBar = t => el('div', 'ship-bar', null, ...shipPart(t, true));
// 0617: the bar fixed to the bottom of a draft's full view: in one line, why it can't be set ready yet or why the server
// refused, then Set ready, which the stylesheet puts in the accent.
function readyBar(t) {
  const n = lintErrorsOf(t), errors = list((t.lint_messages || {}).errors);
  const said = refused.has(t.id) ? refused.get(t.id) : n > 0 && !settingReady.has(t.id)
    ? errors.length === 1 ? `Fix the ready check error first: ${errors[0]}` : errors.length ? `Fix the ${plural(errors.length, 'ready check error')} above first.` : 'Fix the ready check first: a ticket that fails it can\'t be ready.' : null;
  const why = said === null ? null : el('div', refused.has(t.id) ? 'bad refused why' : 'why', said);
  if (why) why.title = said; // the whole of it, when one line cuts it short
  return el('div', 'ready-bar', null, why, setReadyButton(t, n));
}
// 0588: what status says changed in its criteria, without anything that isn't one of its changes.
const changesOf = t => list(t.criteria_changes).filter(c => c && typeof c === 'object' && typeof c.change === 'string');
const joined = xs => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : xs[0]);
function criteriaSaid(items) {
  const said = ['changed', 'added', 'removed'].map(word => {
    const ns = items.filter(c => c.change === word && Number.isInteger(c.n)).map(c => c.n);
    return ns.length ? `${word} ${ns.length > 1 ? 'criteria' : 'criterion'} ${joined(ns)}` : null;
  }).filter(Boolean);
  return said.length ? joined(said) : items.length ? 'changed the order or layout of the criteria' : 'changed its criteria';
}
const calloutHead = items => `I ${criteriaSaid(items)} while building`;
const wasNow = (label, text) => el('div', 'was-now', null, el('span', 'label', label),
  typeof text === 'string' && text !== '' ? el('div', 'md', null, ...mdBlocks(markdown(text))) : el('div', 'md', '(none)'));
// 0830: what the project's director and a second agent made of an approved ticket's changed criteria, or null.
const asSentence = why => (/[.!?]$/.test(why) ? why : `${why}.`);
const whoShips = left => (left.by === 'second' ? `second agent${left.called ? ` (${left.called})` : ''}` : 'director');
function criteriaShips(t) {
  const d = t.director_ship && typeof t.director_ship === 'object' ? t.director_ship : null;
  if (t.criteria_let === true && d?.let) return `The director and a second agent let it ship with them${t.auto_ship === true ? ', so it still ships by itself.' : '.'} The second agent: ${asSentence(d.let.second.why)} The director: ${asSentence(d.let.director.why)}`;
  if (d?.will === true) return 'The director and a second agent will decide whether it ships with them.';
  return d?.left ? `It waits for you to ship it. The ${whoShips(d.left)} ${d.left.handed ? 'left that to you' : "didn't say whether it ships"}: ${d.left.why}` : null;
}
// 0588: above its facts, on a ticket whose criteria changed: speck's face, sheepish, what changed and that it won't ship by itself.
// 0802: or, when a recorded decision covers the change, that it still does, if nothing else stops it.
function criteriaCallout(t) {
  if (t.criteria_changed !== true) return null;
  const items = changesOf(t);
  const face = globalThis.SpeckFace ? SpeckFace.draw({ mood: SpeckMood.beside(t, 'watching'), size: 40, label: `${speckCalled()}, sheepish` }) : null;
  return el('div', 'criteria-callout', null, face, el('div', 'callout-body', null, el('div', 'callout-head', calloutHead(items)),
    ...items.map(c => el('div', 'callout-change', null, Number.isInteger(c.n) ? el('div', 'callout-n', `Criterion ${c.n}${c.change === 'changed' ? '' : ` · ${c.change}`}`) : null, wasNow('Was', c.before), wasNow('Now', c.now))),
    el('div', 'callout-line', t.criteria_decided !== true ? criteriaShips(t) ?? "It won't ship by itself: it waits for you to ship it because a criterion changed since it was set ready."
      : `It changed after a recorded decision to go with a recommendation${t.auto_ship === true ? ", so it still ships by itself once it's approved." : '.'}`)));
}
// 0465, 0583: the track and facts, by the list the ticket is in, and (0467) its dependency box. 0588: the callout between them.
function paneSteps(t) {
  return el('div', 'steps', null, paneTrack(t, paneTone(t)), criteriaCallout(t), paneFacts(t), paneFrom === 'shipped' ? null : withDeps(t, true), paneFrom === 'shipped' ? null : goneNote(t)); // 0704
}
// What the pane's track and table show. The callout is compared by what it's drawn from, in renderFull.
const stepsShown = n => {
  const [track, facts, deps] = [...n.children].filter(c => c.className !== 'criteria-callout');
  return signature([[...track.children].map(s => [s.className, s.textContent]),
    ...[...facts.children].map(c => [c.children[0].textContent, c.children[1].title, c.children[1].textContent]), deps ? deps.sig : null]);
};
// A heading and its Markdown, formatted, or nothing when the text is empty.
function mdPart(body, heading, text) {
  if (text === null || text === undefined || text === '') return;
  body.appendChild(el('h4', null, heading));
  body.appendChild(el('div', 'md', null, ...mdBlocks(markdown(text))));
}
const paneReadiness = t => readiness(t, list(t.acceptance_criteria), false); // 0617: its Set ready is in the bar
// What the pane shows apart from its readiness list and its track and table, and what that list shows, with the view
// state it depends on.
const fullText = t => [t.id, t.title, t.problem, t.outcome, t.acceptance_criteria, t.out_of_scope, t.notes, t.criteria_passed ?? null, t.criteria_changes ?? null, t.director_made ?? null, hasPack(t), hasLog(t), backList()];
const readyData = t => [ownData(t), settingReady.has(t.id), refused.get(t.id) ?? null];
// Shows the ticket whose id is in fullId wherever it shows: in the Tickets list, the queue or the Shipped list, the
// first one in that order when ids repeat. It closes the pane when the ticket shows in none of them. The pane keeps
// its nodes while what they show is unchanged, so text selected in it survives the refresh. When only a draft's
// readiness list data or its Set ready state changes, a new list replaces the old and the rest stays. The same goes
// for the track and table under the title (0465), whose counter is put right in place, as a card's is.
let fullBuilt = null, readyBuilt = null, stepsBuilt = null, barBuilt = null; // the signatures of what the pane, its readiness list and its track and table show
let paneFrom = null; // 0465: which list the pane's ticket is in: 'draft', 'queue' or 'shipped'
function renderFull(m) {
  const pane = $('full-ticket'), find = ts => ts.find(d => String(d.id) === fullId);
  const draft = fullId === null ? null : find(m.drafts), t = fullId === null ? null : draft || find(m.queue) || find(m.shipped) || null;
  if (!t && fullId !== null && within(document.activeElement, pane)) focusBack = true; // 0326: it closed with the focus in it
  if (!t) { fullId = null; packOf = null; }
  if (docOpen && (!packOf || String(packOf.id) !== String(docOpen.id))) { if (within(document.activeElement, $('doc-view'))) focusBack = true; docSeq++; docOpen = null; drawDoc(); } // 0362: its pack has gone
  paneTicket = t;
  paneFrom = !t ? null : draft ? 'draft' : find(m.queue) ? 'queue' : 'shipped';
  drawDocActs(); // 0363
  const sig = t ? signature([fullId, !!draft, packOf ? ['pack', packOf, t.status, t.shipping === true, shippingId, shipped.get(fullId) ?? null, shipRefused.get(fullId) ?? null, changesSending, changesSaid.get(fullId) ?? null, changesRefused.get(fullId) ?? null, appBusy, appUrls.get(fullId) ?? null, appRefused.get(fullId) ?? null] : fullText(t)]) : null, readySig = draft && !packOf ? signature([fullId, readyData(draft)]) : null;
  const tone = t && !packOf ? paneTone(t) : '', steps = t && !packOf ? paneSteps(t) : null, stepsSig = steps ? signature([fullId, t.status, tone, stepsShown(steps), t.criteria_changed === true, t.criteria_changes ?? null, speckCalled()]) : null;
  const barSig = t && !packOf && barShows(t) ? docActsSig(t) : null; // 0583
  const liveNew = liveSig(t); // 0584
  followLive(t);
  pane.hidden = !t;
  $('full-backdrop').hidden = !t;
  holdPage(pageHeld());
  if (sig !== fullBuilt) {
    fullBuilt = sig;
    liveBuilt = liveNew;
    liveBox = null; liveSub = null;
    readyBuilt = readySig;
    stepsBuilt = stepsSig;
    barBuilt = barSig;
    pane.replaceChildren(...(t ? (packOf ? packPane(t) : fullTicket(t, !!draft, steps, barSig !== null)) : []));
    return;
  }
  if (readySig !== readyBuilt) { // the readiness list and (0617) the bar with Set ready
    readyBuilt = readySig;
    const body = pane.children[2], old = body.children[0], oldBar = pane.children[3] || null;
    const focused = within(document.activeElement, old) || (!!oldBar && within(document.activeElement, oldBar)); // its Set ready, just clicked
    body.insertBefore(paneReadiness(t), old);
    body.removeChild(old);
    if (oldBar) pane.removeChild(oldBar);
    pane.appendChild(readyBar(t));
    if (focused && pane.focus) pane.focus({ preventScroll: true }); // so the keys still scroll the pane
  }
  if (stepsSig !== stepsBuilt) {
    stepsBuilt = stepsSig;
    const state = [...pane.children[0].children].find(n => n.className === 'state');
    if (state) { state.textContent = String(t.status ?? ''); setTone(state, tone); } // 0424
    pane.insertBefore(steps, pane.children[1]);
    pane.removeChild(pane.children[2]);
    if (liveBox) moveLive(steps); // 0584
  }
  if (liveNew !== liveBuilt) { // 0584: the live section, in place
    liveBuilt = liveNew;
    const holder = pane.children[1];
    if (liveNew === null) { if (liveBox) holder.removeChild(liveBox); liveBox = null; liveSub = null; }
    else if (liveBox) drawLive(t);
    else { liveBox = liveSection(t); holder.appendChild(liveBox); }
  }
  if (liveSub) putCounter(liveSub, queueCounter(t)); // the counter comes from the clock, as on a kept card
  if (barSig !== barBuilt) { // 0583: the bar, drawn again when what it shows changes, with the focus kept in the pane
    barBuilt = barSig;
    const old = pane.children[3] || null, had = !!old && within(document.activeElement, old);
    if (old) pane.removeChild(old);
    if (barSig !== null) pane.appendChild(shipBar(t));
    if (had && pane.focus) pane.focus({ preventScroll: true });
  }
}
// 0603: the review pack's back link: the ticket's full view, wherever the pack was opened from.
function backToTicket() {
  packOf = null; packFromFull = false;
  render();
  const pane = $('full-ticket');
  if (pane.focus) pane.focus({ preventScroll: true });
}
function closeFull() {
  if (packOf && packFromFull) { packOf = null; packFromFull = false; render(); const pane = $('full-ticket'); if (pane.focus) pane.focus({ preventScroll: true }); return; } // 0583: back to the full view
  fullId = null; packOf = null; focusBack = true; floorBack = null; render(); // 0362: the pop-up goes with it (renderFull)
}
// 0326: once the pane has closed and the board is drawn, the focus goes back to the Full ticket button that opened it,
// the one drawn in its place since, or, when its ticket has none on the board now, to the top of the list it was in.
// 0466: a shipped one's, or the Shipped lane.
function returnFocus() {
  const from = fullFrom;
  focusBack = false;
  fullFrom = null;
  if (!from) return;
  const find = n => { if (n.fullOf === from.id) return n; for (const c of n.children || []) { const f = find(c); if (f) return f; } return null; };
  const to = from.list === 'shipped' ? find($('shipped')) || $('shipped-section') // 0466
    : find($(from.list)) || find($(from.list === 'queue' ? 'shaping' : 'queue')) || $(from.list === 'queue' ? 'build-section' : 'shaping-section');
  openTab(laneOf(to)); // 0410: the tab holding it opens first
  if (to.focus) to.focus({ preventScroll: true }); // 0441: the list stays where it was, as 0060 asks, even with the button out of view
}
// 0362, 0368: while a document's pop-up or Settings covers the panel, the side pane and its backdrop can't be reached either.
function holdPane() { for (const id of ['full-ticket', 'full-backdrop']) $(id).inert = !!docOpen || settingsView !== null || buildLogOf !== null; } // 0583: and a build log opened from it
// A click on the backdrop closes the pane and nothing else. A drag from the pane to the backdrop clicks a node above both.
$('full-backdrop').addEventListener('click', e => { if (e.target === $('full-backdrop')) closeFull(); });
// 0415: a click beside the Pipeline pop-up's column is a click outside it, as with Settings (0368).
let foremanDownBeside = false;
$('foreman').addEventListener('pointerdown', e => { foremanDownBeside = e.target === $('foreman') && besideColumn(e, $('foreman')); });
$('foreman').addEventListener('click', e => {
  if ((foremanOpen || buildLogOf !== null) && foremanDownBeside && e.target === $('foreman') && besideColumn(e, $('foreman'))) { if (foremanOpen) closeForeman(); else closeBuildLog(); }
});
$('run').addEventListener('click', e => {
  e.stopPropagation();
  if (foremanOpen) { closeForeman(); return; }
  foremanOpen = true;
  render();
});
// 0568: the Decided for you list, in a pop-up over the whole panel, opened from the line under the bar (0590: speck's report). A
// decision whose ticket has a review pack with Ask for changes (approved and not shipping) has a Change button, which
// opens that pack. It's drawn again only when what it shows changes, so a refresh doesn't take the focus or the scroll.
$('decided-open').addEventListener('click', e => {
  e.stopPropagation();
  decidedOpen = true;
  render();
});
function closeDecided() {
  decidedOpen = false;
  render();
  const line = $('decided-open');
  if (line.focus) line.focus();
}
// 0590: speck's face beside its own words, in this mood.
const decidedFace = (mood, size) => (globalThis.SpeckFace ? SpeckFace.draw({ mood, size, label: `${speckCalled()}, ${mood}` }) : null);
// 0817: who made a call, from the entry's `by`. speck's own has none, and one the panel doesn't know is never shown as speck's.
const decidedOwn = d => d.by === undefined || d.by === null || d.by === '';
const decidedInitiative = d => (typeof d.initiative === 'string' && d.initiative ? `initiative "${d.initiative}"` : 'an initiative');
const decidedWho = d => (decidedOwn(d) ? speckCalled() : d.by === 'director' ? 'the director' : d.by === 'owner' ? `the owner of ${decidedInitiative(d)}`
  : `someone this panel doesn't know${typeof d.by === 'string' ? ` ("${d.by}")` : ''}`);
// A director's entry that names an initiative answers its owner's question (directorAsksDecided).
const decidedBy = d => `Decided by ${decidedWho(d)}${d.by === 'director' && d.initiative ? `, answering the owner of ${decidedInitiative(d)}` : ''}`;
// 0590: what is said on a call that changed the ticket's criteria, or null. A shipped or cancelled ticket isn't waiting any more.
function decidedChanged(d) {
  if (d.criteria_changed !== true) return null;
  const t = list(state.tickets).find(x => x && String(x.id) === String(d.id));
  if (d.let_ship === true) return 'Its criteria changed while it was built.'; // 0830
  const who = decidedOwn(d) ? 'I' : decidedWho(d).replace(/^./, c => c.toUpperCase()); // 0817
  // 0802: a decided change doesn't make it wait, and a shipped one's status (null) can't say whether it did.
  if (t?.criteria_decided === true) return `${who} ${criteriaSaid(changesOf(t))} after a recorded decision${t.auto_ship === true ? ', so this one still ships by itself.' : '.'}`;
  if (t?.criteria_let === true) return `${who} ${criteriaSaid(changesOf(t))}, and the director and a second agent let it ship with that.`; // 0830
  if (t?.criteria_decided === null) return `${who} ${criteriaSaid(changesOf(t))}.`;
  const end = t?.status === 'done' ? ', so this one waited for you at Ship.' : t?.status === 'cancelled' ? '.' : ', so this one waits for you at Ship.';
  return `${who} ${criteriaSaid(changesOf(t || {}))}${end}`;
}
// 0816: the limit an owner's question asks to raise. 0820: or whether it marks the initiative done.
const setsCloses = s => s.setting === 'status';
const setsReady = s => s.setting === 'ready'; // 0821: an owner's draft set ready
const setsSaid = s => `${s.setting} from ${s.from} to ${s.to}`;
// 0827: the command that overrules a director's answer to an owner, or, once you have, your answer and what became of its change.
function overruleFacts(d) {
  const o = d.overruled, said = v => typeof v === 'string' && v;
  if (d.by === 'director' && said(d.ticket)) return [['Ticket', `${d.ticket} · ${String(d.ticket_title ?? '')}`]]; // 0833: the draft it made from a note
  if (d.by === 'director' && said(d.note)) return said(d.command) ? [['Bring back', d.command]] : []; // 0832: an inbox note it dropped
  if (d.by !== 'director' || !d.initiative) return [];
  if (o && typeof o === 'object') return [['You said', String(o.answer ?? '')], said(o.put_back) ? ['Put back', o.put_back] : said(o.left) ? ['Not put back', o.left] : null].filter(Boolean);
  return said(d.command) ? [['To overrule', d.command]] : [];
}
function decidedRow(d, can) {
  const id = String(d.id), said = decidedChanged(d), why = typeof d.why === 'string' ? d.why.trim() : '', others = list(d.other_options).filter(o => typeof o === 'string' && o);
  const fact = (label, text) => el('div', 'decided-fact', null, el('span', 'label', label), el('span', 'decided-value', text));
  const row = el('div', 'decided-row', null, el('div', 'decided-head', null, el('span', 'id', typeof d.note === 'string' ? 'Inbox note' : id), el('span', 'decided-title', String(d.title ?? ''))),
    el('div', 'decided-who', decidedBy(d)),
    typeof d.question === 'string' && d.question ? el('div', 'decided-question', d.question) : null,
    fact(d.by === 'owner' ? 'Decision' : 'Went with', String(d.option ?? '')), others.length ? fact('Not chosen', others.join(' · ')) : null, // 0817: an owner chose between no options
    why ? fact('Why', why) : null,
    d.second && typeof d.second.why === 'string' ? fact('2nd agent', `${d.second.called ? `${d.second.called}: ` : ''}${d.second.why}`) : null, // 0830, 0834
    d.by === 'director' && typeof d.idea_note === 'string' && d.idea_note ? fact('Idea note', d.idea_note) : null, // 0835: what it suggests, as the question had come up before
    d.sets && typeof d.sets === 'object' ? (setsCloses(d.sets) ? fact('Closing', `${d.sets.made === true ? 'Marked' : "Didn't mark"} the initiative done`) : setsReady(d.sets) ? fact(d.sets.made === true ? 'Set ready' : 'Not set ready', `Ticket ${d.sets.ticket}`) : fact(d.sets.made === true ? 'Raised' : 'Not raised', setsSaid(d.sets))) : null,
    ...overruleFacts(d).map(([label, text]) => fact(label, text)), // 0827
    el('div', 'decided-when', tookAt(d.at)),
    said ? el('div', 'decided-changed', null, decidedOwn(d) ? decidedFace('sheepish', 28) : null, el('span', 'decided-says', said)) : null);
  if (can) {
    const b = el('button', 'full-open decided-change', 'Change');
    b.type = 'button';
    b.setAttribute('aria-label', `Change ${id}`);
    b.addEventListener('click', e => { e.stopPropagation(); decidedOpen = false; openPack(id); });
    row.appendChild(b);
  }
  return row;
}
// 0590: the calls under Today and Earlier, by the day where you are, leaving out a heading with none.
function decidedDays(list, can) {
  const now = new Date(), today = d => sameDay(new Date(d.at), now);
  return [['Today', list.filter(today)], ['Earlier', list.filter(d => !today(d))]].filter(([, ds]) => ds.length)
    .flatMap(([day, ds]) => [el('h2', 'decided-day', day), ...ds.map(d => decidedRow(d, can(d)))]);
}
// 0590: the line under the bar, drawn again only when what it says changes, so a refresh doesn't restart the face's animation.
// 0817: it says "I" only when every call is speck's own, as the words at the top of the list do.
function drawDecidedLine(line, calls) {
  const n = calls.length, own = calls.every(decidedOwn), sig = signature([n, own, speckCalled()]);
  if (sig === decidedLineSaid) return;
  decidedLineSaid = sig;
  line.replaceChildren(...(n ? [decidedFace('pleased', 24), el('span', 'decided-say', own ? `I made ${plural(n, 'call')} for you this week` : `${plural(n, 'call')} made for you this week`), el('span', 'decided-review', 'Review')].filter(Boolean) : []));
}
function decidedIntro(calls, can) {
  if (calls.every(decidedOwn)) return "I went with my recommendation. You can change any you'd have called differently.";
  return ['Each call says who made it.', calls.some(decidedOwn) ? 'On mine, I went with my recommendation.' : '', calls.some(can) ? 'You can change any that has a Change button.' : ''].filter(Boolean).join(' ');
}
function renderDecided(m) {
  const list = (Array.isArray(state.decided) ? state.decided : []).filter(d => d && typeof d === 'object');
  const line = $('decided-open'), box = $('decided'), was = !box.hidden;
  line.hidden = !list.length;
  drawDecidedLine(line, list);
  const can = d => m.queue.some(t => String(t.id) === String(d.id) && t.status === 'approved' && t.shipping !== true) && shippingId !== String(d.id);
  box.hidden = !decidedOpen;
  holdPage(pageHeld());
  if (!decidedOpen) { box.replaceChildren(); decidedBuilt = null; return; }
  const sig = signature([list.map(d => [d, can(d), decidedChanged(d)]), speckCalled(), new Date().toDateString(), openLane]);
  if (sig === decidedBuilt) return;
  decidedBuilt = sig;
  // 0611: its back link names the lane it goes back to, as the Pipeline log's does (pipelineFrame)
  const lane = openLane[0].toUpperCase() + openLane.slice(1);
  const had = within(document.activeElement, box), shut = el('button', 'close', lane);
  shut.type = 'button';
  shut.setAttribute('aria-label', `Back to ${lane}`);
  shut.addEventListener('click', e => { e.stopPropagation(); closeDecided(); });
  const intro = el('div', 'decided-intro', null, decidedFace('pleased', 44), el('div', 'decided-bubble', decidedIntro(list, can)));
  box.replaceChildren(el('div', 'top', null, el('span', 'title', 'Decided for you'), shut),
    ...(list.length ? [intro, el('div', 'decided-list', null, ...decidedDays(list, can))] : [el('p', 'decided-none', 'Nothing decided in the last 7 days.')]));
  if (!was) box.scrollTop = 0;
  if ((!was || had) && box.focus) box.focus({ preventScroll: true });
}
// 0655: the latest full run on the base branch, while it failed and counts under Needs you (scripts/foreman.mjs gives it
// only then), or null.
function fullFailing(st) {
  const f = st && st.foreman && typeof st.foreman === 'object' && st.foreman.full && typeof st.foreman.full === 'object' ? st.foreman.full : null;
  if (!f || typeof f.commit !== 'string' || !f.commit) return null;
  const str = v => (typeof v === 'string' ? v : '');
  return { base: str(f.base) || str(st.foreman.base) || 'the base branch', commit: f.commit, status: Number.isInteger(f.status) ? f.status : 1,
    tests: list(f.tests).filter(t => typeof t === 'string' && t), at: str(f.at), log: str(f.log), fixing: /^\d+$/.test(str(f.fixing)) ? f.fixing : '' }; // 0658: the fix ticket on its way
}
// 0655: how many tests fail, or its exit code when its output names none.
const fullFails = f => (f.tests.length ? `${plural(f.tests.length, 'test')} fail${f.tests.length === 1 ? 's' : ''}` : `exit code ${f.status}`);
// 0655: the failing full suite's row under Build's Needs you, with the orange dot. Pressing it opens its view. It's kept
// while what it says is the same, so a refresh doesn't take its focus. 0658: while its fix ticket is on its way, it says
// so in plain words, under Building, without the dot.
function fullSuiteRow(f) {
  const sig = signature([f.base, f.commit, f.status, f.tests.length, f.fixing]);
  if (fullSuiteRowKept && fullSuiteRowKept.sig === sig) return fullSuiteRowKept.node;
  const short = f.commit.slice(0, 7), said = `${f.fixing ? `I'm fixing it in ${f.fixing} · ` : ''}${short} · ${fullFails(f)}`;
  const title = f.fixing ? `Some of the tests broke on ${f.base}` : `Full suite fails on ${f.base}`;
  const top = el('div', 'top', null, el('div', 'line', null, titled(el('span', 'title', title))), wholeTip(detailsLine(f.fixing ? 'where' : 'where needs', [el('span', 'said', said)])));
  top.tabIndex = 0;
  top.setAttribute('role', 'button');
  top.setAttribute('aria-haspopup', 'dialog');
  top.setAttribute('aria-controls', 'full-suite');
  top.addEventListener('click', () => { if (typeof getSelection !== 'function' || getSelection().isCollapsed !== false) { fullSuiteOpen = true; render(); } });
  top.addEventListener('keydown', pressWithKeys);
  const node = el('div', 'q row full-suite-row', null, top);
  fullSuiteRowKept = { sig, node };
  return node;
}
// 0749: the main checkout while it isn't a work tree, as scripts/foreman.mjs gives it (bare_main), or null.
function bareMainOf(st) {
  const b = st && st.foreman && typeof st.foreman === 'object' && st.foreman.bare_main && typeof st.foreman.bare_main === 'object' ? st.foreman.bare_main : null;
  return b && typeof b.command === 'string' && b.command ? { command: b.command, says: typeof b.says === 'string' ? b.says : '' } : null;
}
// 0749: its row, first under Build's Needs you, with the orange dot and the command that sets it back, which wraps
// rather than being cut off. There's nothing more to open, so it isn't a button, and its tooltip says why it needs you.
function bareMainRow(b) {
  const sig = signature([b.command, b.says]);
  if (bareMainRowKept && bareMainRowKept.sig === sig) return bareMainRowKept.node;
  const top = el('div', 'top', null, el('div', 'line', null, titled(el('span', 'title', 'Main checkout isn\'t a work tree'))),
    wholeTip(detailsLine('where needs', [el('span', 'said', 'Set it back with ', el('code', 'cmd', b.command))]), null, b.says || `Set it back with ${b.command}`));
  const node = el('div', 'q row bare-main-row', null, top);
  bareMainRowKept = { sig, node };
  return node;
}
// 0810: the questions initiatives' owners ask you, as scripts/foreman.mjs gives them (owner_questions).
function ownerQuestionsOf(st) {
  return list(st && st.foreman && typeof st.foreman === 'object' ? st.foreman.owner_questions : null).filter(q => q && typeof q === 'object' && typeof q.question === 'string' && typeof q.command === 'string');
}
// 0810: a row for each, under Build's Needs you, with all there is to it and the command that answers it. Like the bare
// main checkout's there's nothing more to open, so it wraps rather than being cut off, and it isn't a button. Each is kept
// while what it says is the same, so a refresh doesn't drop text selected in it.
function ownerQuestionRows(st) {
  const kept = new Map(), rows = ownerQuestionsOf(st).map(q => {
    const key = `${q.initiative} ${q.number}`, sig = signature([q.question, q.initiative_title, q.recommendation, q.other_options, q.why, q.needs_person, q.command, q.director_left, q.sets]), was = ownerRowsKept.get(key);
    const said = (label, value) => el('div', 'owner-said', `${label}: ${value}`);
    const node = was && was.sig === sig ? was.node : el('div', 'q row owner-question-row', null, el('div', 'top', null,
      el('div', 'line', null, el('span', 'title', q.question)),
      detailsLine('where needs', [el('span', 'said', `${q.initiative_title} (${q.initiative})`), el('span', 'said', `question ${q.number} from its owner`), q.needs_person ? el('span', 'said', 'needs a person') : null]),
      said('Recommended', `${q.recommendation}${q.sets ? ` (${setsCloses(q.sets) ? 'marks the initiative done' : setsReady(q.sets) ? `sets ticket ${q.sets.ticket} ready` : `raises ${setsSaid(q.sets)}`} when the director chooses it)` : ''}`), said('Other options', list(q.other_options).join('; ')), said('Why', q.why),
      q.director_left ? el('div', 'owner-said', `The director ${q.director_left.handed ? 'left it to you' : "didn't answer it, so it waits for you"}: ${q.director_left.why}`) : null, // 0811
      el('div', 'owner-said', 'Answer with ', el('code', 'cmd', q.command))));
    kept.set(key, { sig, node });
    return node;
  });
  ownerRowsKept.clear();
  for (const [k, v] of kept) ownerRowsKept.set(k, v);
  return rows;
}
function closeFullSuite() {
  fullSuiteOpen = false;
  render();
  const row = fullSuiteRowKept && fullSuiteRowKept.node.children[0];
  if (row && row.isConnected !== false && row.focus) row.focus();
}
// 0655: the failing full suite's view, over the whole panel as the Decided for you list is: the failing tests, when its
// output is TAP, the commit, when it ran and where its log is, with a back link. It closes once the run no longer fails.
function renderFullSuite(f) {
  const box = $('full-suite'), was = !box.hidden;
  if (!f) fullSuiteOpen = false;
  box.hidden = !fullSuiteOpen;
  holdPage(pageHeld());
  if (!fullSuiteOpen) { box.replaceChildren(); fullSuiteBuilt = null; return; }
  const sig = signature([f, openLane]);
  if (sig === fullSuiteBuilt) return;
  fullSuiteBuilt = sig;
  const lane = openLane[0].toUpperCase() + openLane.slice(1);
  const had = within(document.activeElement, box), shut = el('button', 'close', lane);
  shut.type = 'button';
  shut.setAttribute('aria-label', `Back to ${lane}`);
  shut.addEventListener('click', e => { e.stopPropagation(); closeFullSuite(); });
  const fact = (label, text, tip = text) => { const v = el('span', 'full-suite-value', text); v.title = tip; return el('div', 'full-suite-fact', null, el('span', 'label', label), v); };
  const ran = Number.isFinite(Date.parse(f.at)) ? shippedAt(Date.parse(f.at), Date.now()) : '–';
  box.replaceChildren(el('div', 'top', null, el('span', 'title', `Full suite fails on ${f.base}`), shut),
    el('div', 'full-suite-body', null,
      el('p', 'full-suite-says', `The latest full run (commands.test_full) on ${f.base} failed. ${f.fixing ? `I'm fixing it in fix ticket ${f.fixing}. It counts under Needs you again if that ticket is blocked or cancelled, or the suite still fails once it has shipped.` : 'It counts under Needs you until a full run on a newer commit passes.'}`), // 0658
      fact('Commit', f.commit.slice(0, 7), f.commit), fact('Ran', ran, f.at || ran), fact('Log', f.log || '–'),
      el('h2', 'full-suite-head', null, document.createTextNode('Failing tests '), el('span', 'group-n', f.tests.length)),
      f.tests.length ? el('ul', 'full-suite-tests', null, ...f.tests.map(t => el('li', null, t)))
        : el('p', 'full-suite-none', `Its output names no failing tests: it ended with exit code ${f.status}. Its log says more.`)));
  if (!was) box.scrollTop = 0;
  if ((!was || had) && box.focus) box.focus({ preventScroll: true });
}
// 0366: closes the Foreman's pop-up, with the focus back on the bar, which opened it.
function closeForeman() {
  foremanOpen = false;
  render();
  const run = $('run');
  if (run.focus) run.focus();
}
// 0366: the detail, in the pop-up over the whole panel that a document opens in (0362). Its top, with Close, is kept
// while it's open and only the detail under it is drawn again, so the focus stays in the pop-up through a refresh.
// While it's open the page behind is held (holdPage), so only the pop-up can be clicked, scrolled or reached with Tab.
// 0415: the Pipeline pop-up, with speck run's output as its Log section. 0458: the log is all it shows, apart from a
// stale page's Reload page button above it. 0470: titled Pipeline log, with no Log heading over the log box.
// 0548: or, while buildLogOf is set, a ticket's build log in its place (renderBuildLog). 0592: the Pipeline log is a full view
// (pipelineFrame, class log-view). 0602: and so is a build log (buildLogFrame).
function renderForeman(stale) {
  const box = $('foreman'), shows = foremanOpen ? 'run' : buildLogOf !== null ? `build ${buildLogOf}` : null;
  const was = !box.hidden && box.children.length > 0 && box.shows === shows;
  box.hidden = shows === null;
  box.shows = shows;
  box.className = shows === null ? 'foreman' : 'foreman log-view';
  holdPage(pageHeld());
  holdPane(); // 0583
  if (shows === null) { box.replaceChildren(); return; }
  if (!foremanOpen) { renderBuildLog(was); return; }
  let body = was ? box.children[1] : null;
  if (!body) {
    body = pipelineFrame();
    runLogShown = undefined; runLogDrawn = null;
  }
  drawLogStatus();
  const top = body.children[0];
  const lost = !stale && within(document.activeElement, top); // the Reload page button had the focus and goes
  top.hidden = !stale;
  if (!stale) top.replaceChildren();
  else if (!top.children.length) {
    const reload = el('button', 'reload', 'Reload page');
    reload.type = 'button';
    reload.id = 'foreman-reload';
    reload.addEventListener('click', () => location.reload());
    top.replaceChildren(el('p', 'stale', 'The panel is running newer code than this page shows. ', reload));
  }
  wantRunLog();
  drawRunLog();
  if (!was) box.scrollTop = 0;
  if ((!was || lost) && box.focus) box.focus({ preventScroll: true }); // into it, or back into it when what had it goes
}
// 0415: speck run's output, from run.log (0459: the newest line at the bottom). The board's run_log changes with each write to it, and
// while the pop-up is open the page asks for the log again (GET /api/run-log) each time it does, one request at a time.
// A board without run_log has no run.log. runLog is the last answer, for the run_log it was asked for (runLogFor),
// declared with foremanOpen.
function wantRunLog() {
  const stamp = state && typeof state.run_log === 'string' && state.run_log ? state.run_log : null;
  if (!foremanOpen || stamp === null || runLogAsking || stamp === runLogFor) return;
  runLogAsking = true;
  let got = false;
  fetch('/api/run-log', { cache: 'no-store' })
    .then(res => (res.ok ? res.json() : null))
    .then(body => { if (body && (body.lines === null || Array.isArray(body.lines))) { runLog = body.lines; runLogFor = stamp; got = true; } })
    .catch(() => { /* asked again at the next board or ping */ })
    // Once it has the log, it asks again at once if run_log changed meanwhile. One that failed waits for the next redraw.
    .finally(() => { runLogAsking = false; if (foremanOpen) { drawRunLog(); if (got) wantRunLog(); } });
}
function drawRunLog() {
  const box = $('foreman'), sec = !box.hidden && box.children[1] ? box.children[1].children[1] : null;
  if (!sec) return;
  const stamp = state && typeof state.run_log === 'string' && state.run_log ? state.run_log : null;
  const given = stamp === null ? null : runLogFor === null ? [] : runLog;
  const key = given === null ? null : given.join('\n');
  if (key === runLogShown) return;
  runLogShown = key;
  // 0459: the oldest line at the top and the newest at the bottom, in a box of its own that scrolls. The server gives
  // them newest first. 0592: only those of the filter chosen.
  const all = given && given.slice().reverse().map(String), lines = all && runLogFiltered(all, runLogFilter);
  if (!lines || !lines.length) {
    runLogDrawn = null;
    const filtered = all && all.length && runLogFilter !== 'all' ? `No ${runLogFilter} in this log yet.` : null;
    sec.replaceChildren(el('div', 'run-log', null, el('p', 'none', all && runLogFor === null ? 'Reading speck run\'s log…' : filtered || 'speck run hasn\'t written anything yet.')));
    return;
  }
  fillLog(sec, runLogDrawn, lines, runLogRow);
  runLogDrawn = lines;
}
// 0548: puts a pop-up's log lines (oldest first) in its log box (sec): in the list drawn there, whose lines are `drawn`,
// or, when there's none or `fresh`, a new one, each line made by `row`. `dropped` says how many lines dropped out at
// the top (runLogDropped).
function fillLog(sec, drawn, lines, row, fresh = false, dropped = runLogDropped) {
  const was = sec.children[0];
  const list = !fresh && was && /^ol$/i.test(was.tagName || '') && Array.isArray(drawn) ? was : el('ol', 'run-log');
  // A box at its bottom, or just drawn, shows the new lines. A reader scrolled up stays where they are: the first line
  // they can see is found again, past the lines that dropped out at the top, and the box scrolled so it's where it was.
  const follow = list !== was || atBottom(list), rect = n => (n && typeof n.getBoundingClientRect === 'function' ? n.getBoundingClientRect() : null);
  let anchor = null;
  if (!follow && rect(list)) {
    const seen = Array.from(list.children).findIndex(li => rect(li) && rect(li).bottom > rect(list).top);
    const d = seen < 0 ? null : dropped(drawn, lines);
    if (d !== null && seen - d >= 0 && seen - d < lines.length) anchor = { at: seen - d, top: rect(list.children[seen]).top };
  }
  list.replaceChildren(...lines.map(row));
  if (list !== was) sec.replaceChildren(list);
  const again = anchor && rect(list.children[anchor.at]);
  if (follow) list.scrollTop = list.scrollHeight;
  else if (again) list.scrollTop += again.top - anchor.top;
}
// 0592: a line of the log as a row: its time, speck's face when it's the engineering manager's own, then its summary
// (runLogLine) with its details under it (runLogDetails).
function runLogRow(line) {
  const p = runLogLine(line), more = runLogDetails(line);
  return el('li', `log-row ${p.kind}`, null, p.at ? el('span', 'at', p.at.trim()) : null, p.speck ? decidedFace('watching', 20) : null,
    el('div', 'log-main', null, el('div', 'log-text', p.text), more.length ? el('div', 'log-more', more.join(' · ')) : null));
}
// How many lines dropped out at the top of the log as drawn (was) to make it now: the fewest d for which was, from line
// d on, is how now starts, or null when it isn't at any d, as when speck run's log was started afresh.
function runLogDropped(was, now) {
  for (let d = 0; d < was.length; d++) {
    if (was.length - d > now.length) continue;
    let same = true;
    for (let j = 0; same && d + j < was.length; j++) same = now[j] === was[d + j];
    if (same) return d;
  }
  return null;
}
// 0592: the Pipeline log's frame: on top a back link to the lane it covers, its heading, speck's line and the filters, then its
// body as a pop-up's has. Opening it always starts on Everything. Returns the body.
function pipelineFrame() {
  const box = $('foreman'), lane = openLane[0].toUpperCase() + openLane.slice(1), back = el('span', 'back', lane);
  back.tabIndex = 0;
  back.setAttribute('role', 'link');
  back.setAttribute('aria-label', `Back to ${lane}`);
  back.addEventListener('click', e => { e.stopPropagation(); closeForeman(); });
  back.addEventListener('keydown', pressWithKeys);
  runLogFilter = 'all';
  logFilters = RUN_LOG_FILTERS.map(([key, label]) => {
    const b = el('button', 'log-filter', label);
    b.type = 'button';
    b.setAttribute('aria-pressed', String(key === runLogFilter));
    b.addEventListener('click', e => { e.stopPropagation(); chooseLogFilter(key); });
    return b;
  });
  logFace = globalThis.SpeckFace ? SpeckFace.draw({ mood: state && state.foreman && state.foreman.mood, size: 36 }) : null; // unlabelled, as its mood changes
  logMood = logFace && globalThis.SpeckMood ? SpeckMood.watcher(mood => SpeckMood.change(logFace, mood)) : null;
  const body = el('div', 'fm-body', null, el('div', 'fm-stale'), el('div', 'fm-log'));
  box.setAttribute('aria-label', 'Pipeline log');
  logSaid = el('span', 'log-said');
  logScheduled = el('ul', 'log-scheduled'); // 0625
  box.replaceChildren(el('div', 'top', null, back, el('span', 'title', 'Pipeline log'),
    el('div', 'log-status', null, logFace, logSaid, logScheduled), el('div', 'log-filters', null, ...logFilters)), body);
  return body;
}
// 0592: shows only the lines of this filter (RUN_LOG_FILTERS), scrolled to the newest.
function chooseLogFilter(key) {
  runLogFilter = key;
  RUN_LOG_FILTERS.forEach(([k], i) => logFilters[i].setAttribute('aria-pressed', String(k === key)));
  runLogShown = undefined; runLogDrawn = null;
  drawRunLog();
}
// 0592: speck's line at the top of the Pipeline log, in the pipeline's mood: whether speck run is on, since when, and the build
// slots in use.
function drawLogStatus() {
  if (logMood) logMood(state);
  const f = foremanOf(state), n = f.building.length, since = Date.parse(f.since);
  const slots = f.max === null ? plural(n, 'build slot') : `${n} of ${plural(f.max, 'build slot')}`;
  setText(logSaid, !f.on ? 'speck run is off, so no build slots are in use.'
    : `speck run ${Number.isFinite(since) ? `has been on since ${shippedAt(since, Date.now())}` : 'is on'}, with ${slots} in use.`);
  const scheduled = scheduledLines(f.agent); // 0625: until each has run or been dropped
  logScheduled.hidden = !scheduled.length;
  logScheduled.replaceChildren(...scheduled.map(line => el('li', null, line)));
}
// 0602: a build log's frame, as the Pipeline log's: on top a back link to its ticket and its heading, then its body,
// with room for a stale page's line and the log box. Returns the body.
function buildLogFrame(id) {
  const box = $('foreman'), back = el('span', 'back', id), title = `${id} build log`;
  back.tabIndex = 0;
  back.setAttribute('role', 'link');
  back.setAttribute('aria-label', `Back to ${id}`);
  back.addEventListener('click', e => { e.stopPropagation(); closeBuildLog(); });
  back.addEventListener('keydown', pressWithKeys);
  const body = el('div', 'fm-body', null, el('div', 'fm-stale'), el('div', 'fm-log'));
  box.setAttribute('aria-label', title);
  box.replaceChildren(el('div', 'top', null, back, el('span', 'title', title)), body);
  return body;
}
// 0548: opens an open Build card's build log in the Pipeline log's pop-up, leaving the card as it is.
function buildLogButton(id) {
  const b = el('button', 'full-open', 'Full log');
  b.type = 'button';
  b.setAttribute('aria-haspopup', 'dialog');
  b.buildLogOf = id; // so the focus can come back to it, or to the one drawn in its place
  b.addEventListener('click', e => {
    e.stopPropagation();
    buildLogOf = id;
    render();
  });
  return b;
}
// 0548: closes it, with the focus back on the Full log button that opened it, or on the one drawn in its place since,
// or, when its card has gone, on the Build lane.
function closeBuildLog() {
  const id = buildLogOf, row = logFromRow;
  buildLogOf = null;
  logFromRow = false;
  if (!logWanted(id)) closeLog(id); // 0583: opened from the full view
  render();
  const find = (n, cls) => { if (n.buildLogOf === id && (!cls || n.className === cls)) return n; for (const c of n.children || []) { const f = find(c, cls); if (f) return f; } return null; };
  const to = (row && find($('full-ticket'), 'pane-row')) || find($('full-ticket')) || find($('queue')) || $('build-section'); // 0583: its row in the full view first
  if (to.focus) to.focus({ preventScroll: true });
}
// 0548: the ticket's build log in the pop-up, titled "<id> build log", in place of the Pipeline log, which has no stale
// page's line. Its frame is kept while it's open and only the log under it is drawn again. 0602: a full view, as the
// Pipeline log is.
function renderBuildLog(was) {
  const box = $('foreman');
  if (!was) {
    const body = buildLogFrame(buildLogOf);
    body.children[0].hidden = true;
    buildLogShown = undefined; buildLogDrawn = null; buildLogBuild = null;
  }
  drawBuildLog();
  if (!was) box.scrollTop = 0;
  if (!was && box.focus) box.focus({ preventScroll: true });
}
// 0548: the lines its card's log box shows (logShown), each laid out as the Pipeline log's are, the newest at the
// bottom. The page calls it with each new log (showLog). A log not loaded yet, or one that couldn't be, or an empty one,
// says so in the card's words. A new build's log is drawn afresh, scrolled to its newest line.
function drawBuildLog() {
  const box = $('foreman'), sec = buildLogOf !== null && !foremanOpen && !box.hidden && box.children[1] ? box.children[1].children[1] : null;
  if (!sec) return;
  const log = logs.get(buildLogOf), text = logShown(log), build = log && !log.failed ? log.build : null;
  const key = `${build}\n${text}`;
  if (key === buildLogShown) return;
  buildLogShown = key;
  if (LOG_PLAIN.has(text)) {
    buildLogDrawn = null;
    sec.replaceChildren(el('div', 'run-log', null, el('p', 'none', text)));
    return;
  }
  const lines = text.split('\n');
  fillLog(sec, buildLogDrawn, lines, buildLogRow, build !== buildLogBuild, buildLogDropped);
  buildLogDrawn = lines;
  buildLogBuild = build;
}
// 0548: a build log's line, as the Pipeline log's (runLogRow): its time, then its text, coloured by its kind (logParts).
function buildLogRow(line) {
  const p = logParts(line, false);
  return el('li', p.cls, null, p.at ? el('span', 'at', p.at) : null, document.createTextNode(p.text));
}
// 0548: as runLogDropped, for a build log, which may start with the note that earlier lines aren't shown, and whose last
// line may have been written further since (logUpdate's drop), as the card's box allows (setLogText).
function buildLogDropped(was, now) {
  const w = was[0] === TRUNCATED ? 1 : 0, n = now[0] === TRUNCATED ? 1 : 0, a = was.slice(w), b = now.slice(n);
  for (let d = 0; d < a.length; d++) {
    if (a.length - d > b.length) continue;
    let same = true;
    for (let j = 0; same && d + j < a.length; j++) same = d + j === a.length - 1 ? b[j].startsWith(a[d + j]) : b[j] === a[d + j];
    if (same) return d + w - n;
  }
  return null;
}
