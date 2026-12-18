---
id: "0787"
title: "Fix the full suite failing on main at e39778c"                # one outcome, no "and"
status: building            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 0              # 1 (highest) to 5, or 0 on a fix ticket
size: S                  # S | M  (L is never ready; split it)
risk: low                # low | high (auth, payments, data deletion, migrations, infra, secrets)
kind: code               # code | task (what the build does: changes the project's code, or does a task and leaves its result in outputs/)
type: fix                 # blank | bug (a ticket that fixes a defect) | fix (fixes a broken base branch, at priority 0)
level: ""                # blank: no level, so the settings decide. Otherwise one of the levels in speck/config.yml, such as quick, balanced or deep
stream: ""               # blank: no work stream. Otherwise the id of one listed under streams: in speck/config.yml
builder: ""              # blank: the builder your settings give when the build starts
builder_model: ""        # blank: your settings' builder_model, given only to the builder they name
builder_effort: ""       # blank: your settings' builder_effort. Otherwise low | medium | high | xhigh | max
reviewer: ""             # blank: the reviewer your settings give when each review round starts
reviewer_model: ""       # blank: your settings' reviewer_model (blank there too: the reviewer's default)
reviewer_effort: ""      # blank: your settings' reviewer_effort. Otherwise low | medium | high | xhigh | max
source: ""               # e.g. speck/ideas/2026-10-08-csv-export.md
after: []                # ticket ids that must be done first
created: 2026-12-18
started: "2026-12-18T23:05:45.566Z"

---
# 0787 · Fix the full suite failing on main at e39778c

**Status:** 🔨 building

## Problem
The full suite fails on main at commit e39778c (e39778c1ca469829433731be035d5b2eb07ca6bd). Failing tests:
- 0140 AC2: the stylesheet's only width-based media query is for screens narrower than 700 px

## Outcome
The full suite passes on main again.

## Acceptance criteria
1. Each of these tests passes on main again: 0140 AC2: the stylesheet's only width-based media query is for screens narrower than 700 px.
2. No test that passed before this change fails.

## Out of scope
- Changes the failing tests don't need.

## Notes
- Failing before this build: 0140 AC2: the stylesheet's only width-based media query is for screens narrower than 700 px
- Cause: 0784's table of work streams in Build's list had its own narrow-screen rule, below 480 px. The panel has one narrow-screen width, 700 px, so the table's rule now uses that. Between 480 and 700 px each stream's name is now on a line of its own over its counts, as it already was below 480 px.
- Tests: the failing test itself checks criterion 1, so there's no new one. The whole suite checks criterion 2.
- Self-check: no changes

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
