# Stop the 0721 board check test failing as time passes

Captured: 2026-12-18 19:21 · Status: ticketed (0786)
From ticket: 0783
Raised by: agent

## What
"0721 AC1: a second board check with nothing changed…" in `test/run-reads-0721.test.mjs` should pass whatever the date. It fails on main every time now.

## Why
A test that always fails on main can hold up every ship whose test run includes it, and hides a real fault in what it checks.

## Notes
- Found by 0783's build, and reproduced on main without its change on 18 December 2026.
- Likely cause: its ticket's Foreman choice is dated 2026-11-24, and the board asks git only about choices from the last 7 days. A date worked out from today would keep it inside them.
