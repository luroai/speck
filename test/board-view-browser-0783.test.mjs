import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0783: the full-screen board in a real browser, for what only one shows: how it fills a screen, what scrolls, the size
// of its text, and a change reaching it by itself. Its page is served in this process, with a stand-in board.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { T, findChrome, browserPage } from './support/panel.mjs';
import { ago, boardOf, everyStatus, standIn } from './support/board-view.mjs';

const skip = { skip: findChrome() ? false : 'no Chromium found: set SPECK_TEST_CHROME to run it' };
// Width, height and pixel ratio: a small laptop or tablet, a common monitor, a wall screen and an 11-inch tablet's own scaling.
const SCREENS = [[1280, 800, 1], [1920, 1080, 1], [2560, 1600, 1], [1280, 800, 2]];

async function open(t, board) {
  const s = await standIn(t, board), b = await browserPage(s.url);
  t.after(() => b.close());
  await b.loaded();
  await b.until(`document.querySelectorAll('#board .col').length === 6`, 'the columns');
  const size = async ([width, height, deviceScaleFactor]) => {
    await b.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: false });
    await b.until(`innerWidth === ${width} && innerHeight === ${height} && devicePixelRatio === ${deviceScaleFactor}`, `a ${width}×${height} screen`);
  };
  return { s, b, size };
}
const LAYOUT = `(() => {
  const r = n => n.getBoundingClientRect(), board = document.getElementById('board'), cols = [...document.querySelectorAll('#board .col')], root = document.documentElement;
  const texts = [...board.querySelectorAll('*')].filter(n => [...n.childNodes].some(c => c.nodeType === 3 && c.data.trim()));
  return { fills: r(board).left === 0 && r(board).top === 0 && Math.round(r(board).right) === innerWidth && Math.round(r(board).bottom) === innerHeight,
    still: root.scrollWidth <= innerWidth && root.scrollHeight <= innerHeight && board.scrollWidth <= board.clientWidth && board.scrollHeight <= board.clientHeight,
    inside: cols.every(c => r(c).left >= 0 && r(c).right <= innerWidth + .5 && r(c).bottom <= innerHeight + .5),
    uncut: [...document.querySelectorAll('.card')].every(c => c.scrollWidth <= c.clientWidth),
    scrolls: cols.filter(c => { const l = c.querySelector('.col-list'); return l && l.scrollHeight > l.clientHeight; }).map(c => c.querySelector('h2').textContent),
    widths: cols.map(c => Math.round(r(c).width)),
    smallest: Math.min(...texts.map(n => parseFloat(getComputedStyle(n).fontSize))) };
})()`;

test('0783 AC1, AC2, AC3: in a real browser, from 1280×800 to 2560×1600, the board fills the screen with every column in view, only a full column scrolls, and no text is under 16 px', skip, async t => {
  const { b, size } = await open(t, boardOf(everyStatus(40)));
  for (const screen of SCREENS) {
    await size(screen);
    const { widths, smallest, ...l } = await b.js(LAYOUT);
    assert.deepEqual(l, { fills: true, still: true, inside: true, uncut: true, scrolls: ['Draft'] }, screen.join('×'));
    assert.ok(smallest >= 16 * Math.min(screen[0] / 1280, screen[1] / 800) - .01, `the smallest text is ${smallest} px at ${screen.join('×')}`);
    assert.ok(Math.max(...widths) - Math.min(...widths) <= 1, `columns share the width: ${widths}`);
  }
});

test('0783 AC2, AC4: in a real browser, empty columns collapse, a change shows by itself with no reload, and a scrolled column stays where it was', skip, async t => {
  const { s, b, size } = await open(t, boardOf(everyStatus(40)));
  await size([1280, 800, 1]);
  await b.js(`(window.kept = true)`);
  const fewer = everyStatus(40).filter(x => !['ready', 'blocked'].includes(x.status));
  s.set(boardOf(fewer));
  await b.until(`document.querySelectorAll('.col.empty').length === 2`, 'two columns to collapse', 5000);
  await b.js(`(document.querySelector('.col-list').scrollTop = 200, true)`);
  // A draft changes too, so the scrolled column's own cards are drawn again.
  s.set(boardOf([...fewer.map(x => (x.id === '0139' ? { ...x, title: `${x.title}, reworded` } : x)), T('0301', 'building', { title: 'One more', started: ago(1), status_since: ago(1) })]));
  await b.until(`document.getElementById('board').textContent.includes('One more')`, 'the new ticket', 5000);
  const l = await b.js(LAYOUT);
  assert.ok(l.widths[1] < 60 && l.widths[4] < 60 && l.widths[0] > 200, `Ready and Blocked collapse: ${l.widths}`);
  assert.equal(l.still, true);
  assert.deepEqual(await b.js(`[window.kept, document.querySelector('.col-list').scrollTop]`), [true, 200]);
  // A stream that drops comes back by itself, with the board as it is then.
  s.drop();
  s.set(boardOf([T('0302', 'building', { title: 'After the drop', started: ago(1) })]));
  await b.until(`document.getElementById('board').textContent.includes('After the drop')`, 'the board after the stream dropped', 10000);
});

test('0783 AC1: in a real browser, its two controls fade out of the way until the screen is touched', skip, async t => {
  const { b } = await open(t, boardOf(everyStatus()));
  const shown = `getComputedStyle(document.getElementById('board-tools')).opacity`;
  await b.until(`${shown} === '0'`, 'the controls to fade', 10000);
  await b.move([400, 400]);
  await b.move([420, 420]);
  await b.until(`${shown} === '1'`, 'the controls to come back', 3000);
});
