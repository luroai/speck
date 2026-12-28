---
id: "0804"
title: "Fix the full suite failing on main at 5e0663a"                # one outcome, no "and"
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
started: "2026-12-28T20:44:18.766Z"

---
# 0804 · Fix the full suite failing on main at 5e0663a

**Status:** 🔨 building

## Problem
The full suite fails on main at commit 5e0663a (5e0663a502d2214538aa267361ff9c4a651f3530). Failing tests:
- 0585 AC4: at 320 px wide a row is at least 44 px tall and a long title is cut off on one line (0599)
- 0586 AC4: at 320 px wide each row is at least 44 px tall, long titles are cut off on one line (0599), and an empty lane shows the real face
- 0587 AC4: at 320 px wide each row is at least 44 px tall, long titles are cut off on one line (0599), and the tiles fit
- 0599 AC1, AC3, AC4: at 320 and 1280 px, every closed row is one title line and one details line; an open one wraps

## Outcome
The full suite passes on main again.

## Acceptance criteria
1. Each of these tests passes on main again: 0585 AC4: at 320 px wide a row is at least 44 px tall and a long title is cut off on one line (0599), 0586 AC4: at 320 px wide each row is at least 44 px tall, long titles are cut off on one line (0599), and an empty lane shows the real face, 0587 AC4: at 320 px wide each row is at least 44 px tall, long titles are cut off on one line (0599), and the tiles fit, 0599 AC1, AC3, AC4: at 320 and 1280 px, every closed row is one title line and one details line; an open one wraps.
2. No test that passed before this change fails.

## Out of scope
- Changes the failing tests don't need.

## Notes
<!-- Constraints, links and decisions. Optional. -->
- Failing before this build: 0585 AC4: at 320 px wide a row is at least 44 px tall and a long title is cut off on one line (0599); 0586 AC4: at 320 px wide each row is at least 44 px tall, long titles are cut off on one line (0599), and an empty lane shows the real face; 0587 AC4: at 320 px wide each row is at least 44 px tall, long titles are cut off on one line (0599), and the tiles fit; 0599 AC1, AC3, AC4: at 320 and 1280 px, every closed row is one title line and one details line; an open one wraps
- Self-check: no changes
- With the browser found, the related test files ran 4,769 tests with one failure: 0622 AC1 AC2 AC3 (a build that hit the limit while speck run was off). It's unsteady without this change too: it failed 4 of 12 runs on main at 3b6e3be. This ticket doesn't name it, so it's unchanged and a follow-up.
- Cause: the tests' `findChrome()` found no browser, as this machine's is now in `~/.local/share/chrome-for-testing`, not `~/.cache/ms-playwright`. The other real-browser tests skip then (322 skipped in that run); these four have no skip, so they failed starting it. Given that browser, all four pass with no other change.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
