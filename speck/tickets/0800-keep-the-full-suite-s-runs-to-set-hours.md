---
id: "0800"
title: "Keep the full suite's runs to set hours"                # one outcome, no "and"
status: building            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 2              # 1 (highest) to 5, or 0 on a fix ticket
size: S                  # S | M  (L is never ready; split it)
risk: low                # low | high (auth, payments, data deletion, migrations, infra, secrets)
kind: code               # code | task (what the build does: changes the project's code, or does a task and leaves its result in outputs/)
type: ""                 # blank | bug (a ticket that fixes a defect) | fix (fixes a broken base branch, at priority 0)
level: ""                # blank: no level, so the settings decide. Otherwise one of the levels in speck/config.yml, such as quick, balanced or deep
stream: ""               # blank: no work stream. Otherwise the id of one listed under streams: in speck/config.yml
initiative: ""           # blank: no initiative. Otherwise the id of an active one in speck/initiatives/
builder: ""              # blank: the builder your settings give when the build starts
builder_model: ""        # blank: your settings' builder_model, given only to the builder they name
builder_effort: ""       # blank: your settings' builder_effort. Otherwise low | medium | high | xhigh | max
reviewer: ""             # blank: the reviewer your settings give when each review round starts
reviewer_model: ""       # blank: your settings' reviewer_model (blank there too: the reviewer's default)
reviewer_effort: ""      # blank: your settings' reviewer_effort. Otherwise low | medium | high | xhigh | max
source: ""               # e.g. speck/ideas/2026-10-08-csv-export.md
after: []                # ticket ids that must be done first
created: 2026-12-28
started: "2026-12-28T21:43:44.093Z"

---
# 0800 · Keep the full suite's runs to set hours

**Status:** 🔨 building

## Problem
While `speck run` is on, it runs `commands.test_full` on the base branch after ships. On a machine with few cores that run takes half the test workers big runs share, so a ship that comes while it runs takes about twice as long. A project that ships many tickets a day can't put these runs off to a quiet time without turning the full suite off.

## Outcome
A project can keep the full suite's runs to set hours, such as overnight, so daytime ships don't share the machine with it and a failure still gets its fix ticket.

## Acceptance criteria
1. With a new setting `full_suite_hours` set to a span such as `01:00-06:00` (the machine's local time, and it may cross midnight), `speck run` starts a full run only within those hours. A run already going when they end carries on to its end.
2. Within one span of hours, `speck run` starts no further full run once one has recorded a result, passed or failed, even when newer commits land. A run that ended without a result is tried again within the hours, as today. Restarting `speck run` doesn't allow a second one.
3. When the base branch's newest commit already has a recorded result, or only speck's notes have changed since the last one, no run starts in those hours, as today.
4. With `full_suite_hours` blank or missing, full runs start as they do today. `speck config set full_suite_hours` refuses a value that isn't a span of hours, naming a valid example, and `speck config show` explains the setting.
5. The brief describes `full_suite_hours`, and no test that passed before this change fails.

## Out of scope
- A command that runs the full suite on demand, such as before a release or a large migration.
- Choosing days of the week.
- Changing how a failing run is reported, its failing files' second try, or how its fix ticket is made.
- Changing any project's own settings, including speck's.

## Notes
- Measured on an 8-core machine, 27-28 December 2026, in a project with about 6,700 tests: the main part of a ship's tests took 212 to 259 s with 6 workers, and 374 to 526 s with 3.
- `fullSuiteQueue` in `scripts/full-suite.mjs` decides when a run starts. `scripts/owner-hours.mjs` already reads spans of hours for `owner.hours` (0796), including ones that cross midnight: read them the same way.
- `scripts/run.mjs` is at its 600-line limit.
- After a failed night's run, its fix ticket is built and shipped as today, and the next night's run confirms it. Until then the failure doesn't count under Needs you, because no run has had the fix (`ranWithFix` in `scripts/full-fix.mjs`).
- If `speck run` is off for the whole span, that night has no run, and the next one covers it.
- Once this is released, the project that asked for it updates speck and sets `full_suite_hours` to `01:00-06:00`.
- Failing before this build: none
- Self-check: hours put in by hand that can't be read are named once in the log; a start time in the future (the clock was put back) holds no run back
- speck (2026-12-28 22:18 UTC) told you: Nothing is stuck, and you don't need to do anything, but the build has spent about 32 of its 34 minutes waiting for a turn to run its tests. The code and the ticket's own test file are written, but those tests haven't run yet. Four times the build queued for 8 minutes, gave up its place without running a test, and queued again; it is now queueing for the fifth time. The test workers were taken by the full suite on main, ships and builds of other tickets, and for a while another project's full suite. It can carry on once enough workers are free, though I can't say when that will be. Separately, the full suite now running on main at 51ab07f shows one failed test so far (from ticket 0622). It isn't what is slowing this build, and I haven't looked into it. Why: The build's log shows four waits, ending at 21:52, 22:01, 22:09 and 22:17 UTC, each saying no tests were run, with 6 of the 7 test workers in use and at least 2 needed; the full suite was still writing results at 22:18 UTC.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
