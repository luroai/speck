import './support/tmp.mjs'; // first: sends every temporary folder into one per-run folder that is cleaned up
// 0804: the four real-browser tests that failed on main where no browser was found. The tests' browser is found in
// Chrome for Testing's folder too, and where there is none those four skip, as every other real-browser test does.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT, findChrome } from './support/panel.mjs';

// findChrome() with `files` as the only ones in the home folder, and SPECK_TEST_CHROME unset. Gives the path it finds
// relative to that home folder.
function foundIn(files) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'speck-0804-'));
  for (const f of files) { fs.mkdirSync(path.dirname(path.join(home, f)), { recursive: true }); fs.writeFileSync(path.join(home, f), ''); }
  const was = { HOME: process.env.HOME, SPECK_TEST_CHROME: process.env.SPECK_TEST_CHROME };
  process.env.HOME = home;
  delete process.env.SPECK_TEST_CHROME;
  try { return path.relative(home, findChrome() || home); } finally {
    for (const [k, v] of Object.entries(was)) if (v === undefined) delete process.env[k]; else process.env[k] = v;
  }
}
const SHELL = 'chrome-headless-shell-linux64/chrome-headless-shell';
const CFT = '.local/share/chrome-for-testing';

test('0804 AC1: a browser in Chrome for Testing\'s folder is found, the headless shell or the full one', () => {
  assert.equal(foundIn([`${CFT}/153.0.8010.52/${SHELL}`]), `${CFT}/153.0.8010.52/${SHELL}`);
  assert.equal(foundIn([`${CFT}/153.0.8010.52/chrome-linux64/chrome`]), `${CFT}/153.0.8010.52/chrome-linux64/chrome`);
});

test('0804 AC2: a browser Playwright installed is still found, and first', () => {
  const playwright = `.cache/ms-playwright/chromium_headless_shell-1200/${SHELL}`;
  assert.equal(foundIn([playwright]), playwright);
  assert.equal(foundIn([`${CFT}/153.0.8010.52/${SHELL}`, playwright]), playwright);
});

test('0804 AC1: with no browser, the four tests that failed on main skip rather than fail', () => {
  const env = { ...process.env, SPECK_TEST_CHROME: 'none' };
  delete env.NODE_TEST_CONTEXT; // a run of its own, not one inside this file's
  const files = ['0585', '0586', '0587', '0599'].map(id => path.join(ROOT, 'test', `panel-${id}.test.mjs`));
  const r = spawnSync(process.execPath, ['--test', '--test-reporter=tap', '--test-name-pattern=at 320 (px wide|and 1280 px)', ...files], { cwd: ROOT, env, encoding: 'utf8', timeout: 60000 });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  for (const name of ['0585 AC4', '0586 AC4', '0587 AC4', '0599 AC1, AC3, AC4']) {
    assert.match(r.stdout, new RegExp(`^ok \\d+ - ${name}: .*# SKIP no Chromium found`, 'm'), r.stdout);
  }
});
