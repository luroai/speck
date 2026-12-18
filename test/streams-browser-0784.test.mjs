import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0784: the full-screen board split by stream in a real browser, for what only one shows: that its rows fit each screen
// with nothing to scroll sideways, its columns line up, only a full cell scrolls, and no text is under 16 px.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findChrome, browserPage } from './support/panel.mjs';
import { boardOf, everyStatus, standIn } from './support/board-view.mjs';

const skip = { skip: findChrome() ? false : 'no Chromium found: set SPECK_TEST_CHROME to run it' };
const SCREENS = [[1280, 800, 1], [1920, 1080, 1], [2560, 1600, 1], [1280, 800, 2]];
const STREAMS = [{ id: 'product', name: 'Product', colour: 'blue' }, { id: 'data', name: 'Data_runs_with_a_long_unbroken_name', colour: 'green' }, { id: 'tests', name: 'Test runs', colour: 'purple' }];
// Every status in the first two streams, many drafts in the first, nothing in the third and one ticket with no stream.
const board = () => boardOf([...everyStatus(30).map(t => ({ ...t, stream: 'product' })),
  ...everyStatus(1).map(t => ({ ...t, id: `1${t.id.slice(1)}`, stream: 'data' })),
  { ...everyStatus(1)[0], id: '2000', stream: null }], { streams: STREAMS });
const LAYOUT = `(() => {
  const r = n => n.getBoundingClientRect(), board = document.getElementById('board'), root = document.documentElement, rows = [...board.querySelectorAll('.stream')];
  const texts = [...board.querySelectorAll('*')].filter(n => [...n.childNodes].some(c => c.nodeType === 3 && c.data.trim()));
  const lefts = n => [...n.children].slice(1).map(c => Math.round(r(c).left)).join();
  return { still: root.scrollWidth <= innerWidth && root.scrollHeight <= innerHeight && board.scrollWidth <= board.clientWidth && board.scrollHeight <= board.clientHeight,
    inside: [...board.querySelectorAll('.cell, .stream-head, .stream-col')].every(c => r(c).left >= 0 && r(c).right <= innerWidth + .5 && r(c).bottom <= innerHeight + .5),
    uncut: [...board.querySelectorAll('.card, .stream-head, .stream-col')].every(c => c.scrollWidth <= c.clientWidth),
    lined: rows.every(x => lefts(x) === lefts(board.querySelector('.stream-cols'))),
    drafts: (l => l.scrollHeight > l.clientHeight)(rows[0].querySelector('.col-list')),
    smallest: Math.min(...texts.map(n => parseFloat(getComputedStyle(n).fontSize))) };
})()`;

test('0784 AC4: in a real browser, from 1280×800 to 2560×1600, every stream\'s row fits the screen, its columns line up and a full cell scrolls on its own', skip, async t => {
  const s = await standIn(t, board()), b = await browserPage(s.url);
  t.after(() => b.close());
  await b.loaded();
  const size = async ([width, height, deviceScaleFactor]) => {
    await b.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: false });
    await b.until(`innerWidth === ${width} && innerHeight === ${height} && devicePixelRatio === ${deviceScaleFactor}`, `a ${width}×${height} screen`);
  };
  await b.until(`document.querySelectorAll('#board .stream').length === 4`, 'the rows');
  const fits = { still: true, inside: true, uncut: true, lined: true, drafts: true };
  for (const screen of SCREENS) {
    await size(screen);
    const { smallest, ...l } = await b.js(LAYOUT);
    assert.deepEqual(l, fits, screen.join('×'));
    assert.ok(smallest >= 16 * Math.min(screen[0] / 1280, screen[1] / 800) - .01, `the smallest text is ${smallest} px at ${screen.join('×')}`);
  }
  // With only drafts, the other columns narrow in every row, and a scrolled cell stays where it was as another changes.
  await size([1280, 800, 1]);
  await b.js(`(document.querySelector('.stream .col-list').scrollTop = 120, true)`);
  s.set({ ...board(), tickets: board().tickets.filter(x => x.status === 'draft') });
  await b.until(`document.querySelectorAll('.stream-col.empty').length === 5`, 'five columns to narrow', 5000);
  const { smallest, ...l } = await b.js(LAYOUT);
  assert.deepEqual(l, fits);
  assert.equal(await b.js(`document.querySelector('.stream .col-list').scrollTop`), 120);
});
