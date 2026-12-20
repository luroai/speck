# Count builds run by hand as busy for owner.when_idle

Captured: 2026-12-20 22:20 · Status: inbox
From ticket: 0796
Raised by: agent

## What
`owner.when_idle` holds a round back only while a build `speck run` started, or a review round, is running. A build you run by hand with `/speck-build` counts only while its review round runs.

## Why
An owner's round set to run only when the project is quiet can start in the middle of a build you're running yourself, taking usage you meant for it.

## Notes
- The builder's own note while building 0796: speck has no record that a hand build's agent is still working between review rounds. Open question: count every building or reviewing ticket instead, at the cost of a stopped build holding rounds back.
