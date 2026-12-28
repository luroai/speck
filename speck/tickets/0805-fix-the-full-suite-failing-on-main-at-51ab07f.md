---
id: "0805"
title: "Fix the full suite failing on main at 51ab07f"                # one outcome, no "and"
status: building            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 0              # 1 (highest) to 5, or 0 on a fix ticket
size: S                  # S | M  (L is never ready; split it)
risk: low                # low | high (auth, payments, data deletion, migrations, infra, secrets)
kind: code               # code | task (what the build does: changes the project's code, or does a task and leaves its result in outputs/)
type: fix                 # blank | bug (a ticket that fixes a defect) | fix (fixes a broken base branch, at priority 0)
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
started: "2026-12-28T22:26:44.179Z"

---
# 0805 · Fix the full suite failing on main at 51ab07f

**Status:** 🔨 building

## Problem
The full suite fails on main at commit 51ab07f (51ab07f4c5a2d90f7bcc2b13b7e68822cbba385a). Failing tests:
- 0622 AC1 AC2 AC3: a build that hit the limit while speck run was off is waited out when it starts, and holds new work too

## Outcome
The full suite passes on main again.

## Acceptance criteria
1. Each of these tests passes on main again: 0622 AC1 AC2 AC3: a build that hit the limit while speck run was off is waited out when it starts, and holds new work too.
2. No test that passed before this change fails.

## Out of scope
- Changes the failing tests don't need.

## Notes
<!-- Constraints, links and decisions. Optional. -->
- Failing before this build: none (the recorded result is a pass; the full run of 51ab07f failed on the test in the Problem, which fails by chance)
- Cause: a race in speck, not only in the test. `speck run` reads the limit twice in one check: to carry on stopped builds, then to launch ready tickets. When the limit ended between the two, new work took the slot first. New work now waits until a check has ended the wait. In scratch copies without the fix the order swapped in 2 of 5 runs; with it, 21 of 21 runs of the failing test pass.
- The failing test also uses a session name of its own now: another run of it at the same time on this machine was taken for its build, seen while looking into this.
- Self-check: dropped a first fix that only loosened the test's order check, as it hid the race
- speck (2026-12-28 23:02 UTC) told you: The build is healthy but stuck waiting for a turn to run its tests. Its fix is written and committed, and the failing test passed 21 times out of 21 with it. Four times it queued for test workers for 8 minutes, gave up without running anything and queued again, which is about 32 of its 35 minutes. The workers were taken by full-suite runs of speck and carbon and by a carbon ticket's tests. It was queuing a fifth time when I looked, and its related tests and first review are still to come. Nothing needs doing: it carries on once enough workers are free. Why: The build's log shows four test runs in a row ending with 'Gave up this run's place in the queue after waiting 8 minutes', with 6 of the machine's 7 test workers in use when it named them and at least 2 needed, and main isn't stuck, as its latest full suite run, on 135a3e4a, passed.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
