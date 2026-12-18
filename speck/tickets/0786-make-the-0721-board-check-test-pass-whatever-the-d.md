---
id: "0786"
title: "Make the 0721 board check test pass whatever the date"                # one outcome, no "and"
status: building            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 0              # 1 (highest) to 5, or 0 on a fix ticket
size: S                  # S | M  (L is never ready; split it)
risk: low                # low | high (auth, payments, data deletion, migrations, infra, secrets)
kind: code               # code | task (what the build does: changes the project's code, or does a task and leaves its result in outputs/)
type: fix                 # blank | bug (a ticket that fixes a defect) | fix (fixes a broken base branch, at priority 0)
level: ""                # blank: no level, so the settings decide. Otherwise one of the levels in speck/config.yml, such as quick, balanced or deep
builder: ""              # blank: the builder your settings give when the build starts
builder_model: ""        # blank: your settings' builder_model, given only to the builder they name
builder_effort: ""       # blank: your settings' builder_effort. Otherwise low | medium | high | xhigh | max
reviewer: ""             # blank: the reviewer your settings give when each review round starts
reviewer_model: ""       # blank: your settings' reviewer_model (blank there too: the reviewer's default)
reviewer_effort: ""      # blank: your settings' reviewer_effort. Otherwise low | medium | high | xhigh | max
source: ""               # e.g. speck/ideas/2026-10-08-csv-export.md
after: []                # ticket ids that must be done first
created: 2026-12-18
started: "2026-12-18T22:35:30.539Z"

---
# 0786 · Make the 0721 board check test pass whatever the date

**Status:** 🔨 building

## Problem
On main, the test "0721 AC1: a second board check with nothing changed reads no done or cancelled ticket's build log and starts no git for them" (test/run-reads-0721.test.mjs) fails every time, with "the first check asks git about the done ticket with a Foreman choice". It's in the tests each ship waits for, so no ticket can ship. The first one stopped was 0783, whose change has nothing to do with it.

## Outcome
The test passes on main whatever the date, so tickets can ship again.

## Acceptance criteria
1. "0721 AC1" passes on main today, and with the clock set a year ahead.
2. It still fails if a second board check with nothing changed starts git for a done ticket or reads its build log again.
3. Every other test in test/run-reads-0721.test.mjs still passes.

## Out of scope
- The unsteady 0476 swipe tests, which have a note in the inbox.
- What speck does: only the test changes.

## Notes
- Shown on 18 December 2026: it fails on main at 5efe0001, and passes there with the clock set to 27 November 2026. Its ticket's Foreman choice is dated 2026-11-24, and the board asks git only about choices from the last 7 days.
- `speck ship` told 0783 that main's tests pass, though this one fails there when run: it reused the pass recorded for the same code on 27 November 2026, when the date still fitted. Changing that reuse isn't part of this ticket.
- 0783 also carries an inbox note about this test, which this ticket covers.
- Failing before this build: none (the recorded result is the full suite's pass on 27 November 2026; run today, 0721 AC1 fails, as this ticket says).
- Self-check: the copy of the code the AC2 tests break on purpose was missing `skills/`, so they failed for the wrong reason; each now checks for its own failure message.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
