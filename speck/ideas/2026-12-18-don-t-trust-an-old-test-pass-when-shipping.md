# Don't trust an old test pass when shipping

Captured: 2026-12-18 22:38 · Status: inbox
From ticket: 0786
Raised by: agent

## What
When a ship's tests fail, speck says whether the base branch's own tests pass. It should not rely on a pass recorded weeks ago for that answer.

## Why
A test can start failing as time passes with no change to the code. speck then tells the user that main's tests pass when they don't, and hands the failure to a ticket that didn't cause it.

## Notes
- On 18 December 2026 the ship of 0783 was refused this way: speck reused main's pass from 27 November 2026, but the 0721 board check test had since gone out of date.
- 0786 fixes that test and leaves the reuse of results as it is.
- Open question: limit how old a reused pass may be, or run only the failing tests on the base branch afresh?
