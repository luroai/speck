// Keeps the tests' temporary repos and folders out of the system temporary folder.
// Import this first in every test file. It gives the run its own folder, points
// os.tmpdir() (and every child process) at it, empties it after each test, once no other test of the file is still running (apart
// from any folder named speck-keep-*) and removes it when the process exits. Once its tests are done, and when the process
// exits or is stopped with SIGINT, SIGTERM or SIGHUP, it ends every process the file
// started (see reap.mjs). A run that is killed outright leaves at most this folder
// with the files of the test that was running, and the test helpers that wait on a
// file in it end by themselves once it's removed.
// 0740: before anything else, git-env.mjs takes the variables that point git at a repository, such as GIT_DIR, out
// of the process's environment, so every git command a test runs goes to the folder it's run in.
import './git-env.mjs';
import { after, afterEach, beforeEach } from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { reaper, WATCH_MS } from './reap.mjs';

export const RUN_TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'speck-test-'));
for (const k of ['TMPDIR', 'TMP', 'TEMP']) process.env[k] = RUN_TMP;
// 0516: the records of the panels the file starts, so they don't join the project menus of the panels you're running.
process.env.SPECK_PANELS_DIR = path.join(RUN_TMP, 'speck-keep-panels');
// 0619: and those of the panels a build started, which speck run stops once the build ends.
process.env.SPECK_BUILD_PANELS_DIR = path.join(RUN_TMP, 'speck-keep-build-panels');
// 0678: and your own settings for every project on this machine, with its test turns, so the tests never read or write yours.
process.env.SPECK_HOME_SETTINGS_DIR = path.join(RUN_TMP, 'speck-keep-home-settings');

// 0821: and without the marks of a build speck run started, the watch agent's or the director's run or an owner's round, which
// speck refuses some changes to, such as setting a ticket ready, so the tests run the same inside a build as outside one.
for (const k of ['SPECK_BUILD_SESSION', 'SPECK_FOREMAN_RUN', 'SPECK_DIRECTOR_RUN', 'SPECK_OWNER_ROUND']) delete process.env[k];

const remove = p => { try { fs.rmSync(p, { recursive: true, force: true, maxRetries: 3 }); } catch {} };
export const emptyRunTmp = () => {
  let entries = [];
  try { entries = fs.readdirSync(RUN_TMP); } catch { return; }
  // A speck-keep-* folder stays until the process exits: the file's shared Chromium has its profile in one (0182).
  for (const f of entries) if (!f.startsWith('speck-keep-')) remove(path.join(RUN_TMP, f));
};

// Every process this file starts inherits these, even one in a session or process group of its own.
const MARKS = ['TMPDIR', 'TMP', 'TEMP'].map(k => `${k}=${RUN_TMP}`);
const run = reaper({ env: MARKS, folder: RUN_TMP });
export const reapRun = () => run.reap();
// Keeps track of what the file has started, so a process whose parent has exited is still found.
setInterval(() => { try { run.remember(); } catch { /* try again next time */ } }, WATCH_MS).unref();

// Tests a file runs at the same time share the folder, so it's emptied once none of them is still running (0198).
let runningTests = 0;
beforeEach(() => { runningTests++; });
afterEach(() => { if (--runningTests <= 0) { runningTests = 0; emptyRunTmp(); } });
after(reapRun);
process.on('exit', () => { reapRun(); remove(RUN_TMP); });
for (const [sig, n] of [['SIGINT', 2], ['SIGTERM', 15], ['SIGHUP', 1]]) {
  process.once(sig, () => process.exit(128 + n));
}
