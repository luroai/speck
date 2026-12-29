# Let small test runs pass a paused build in the queue

Captured: 2026-12-29 16:55 · Status: inbox
From ticket: 0822
Raised by: agent

## What
When a build is paused while its test run is waiting for a turn, that run keeps its place at the front of the line. No other small test run on the computer, in any project, can start until the build is resumed. A paused run that is only waiting should let the others go ahead.

## Why
Every other build's quick checks wait 8 minutes, give up and wait again, with the computer idle. The message says only that another run is ahead, so nobody can tell that a paused build is the cause.

## Notes
- Seen while building 0822: another project's paused build had been first in line for over an hour, holding no test workers, on a computer with almost nothing running.
- 0813 is about full suites leaving too few workers for small runs. This is a different cause, and happens with every worker free.
- Open question: whether the waiting message should also name the run that's ahead.
