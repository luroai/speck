# Let small test runs start beside whole suites

Captured: 2026-12-28 22:09 · Status: ticketed (0813)
From ticket: 0802
Raised by: agent

## What
A build's check of a few test files should start promptly even while whole suites are running or waiting. On an 8-core machine it can't, although speck says it keeps workers back for small runs.

## Why
Builds stall: 0802's check of 5 test files waited over an hour behind other builds' whole suites, giving up its place every 8 minutes and queueing again.

## Notes
- From the builder's own note. With 7 workers, a fifth rounded down keeps 1 back, but a small run of 2 or more files needs at least 2, and the project's quick checks are added to every run, so none is ever small enough. While another whole suite waits its turn, small runs may take only what's kept back.
- Either keep back at least 2, or let a small run start with 1.
