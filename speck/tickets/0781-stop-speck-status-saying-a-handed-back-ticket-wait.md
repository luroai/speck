---
id: "0781"
title: "Stop speck status saying a handed-back ticket waits for you"                # one outcome, no "and"
status: reviewing            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 2              # 1 (highest) to 5, or 0 on a fix ticket
size: S                  # S | M  (L is never ready; split it)
risk: low                # low | high (auth, payments, data deletion, migrations, infra, secrets)
kind: code               # code | task (what the build does: changes the project's code, or does a task and leaves its result in outputs/)
type: "bug"                 # blank | bug (a ticket that fixes a defect) | fix (fixes a broken base branch, at priority 0)
level: ""                # blank: no level, so the settings decide. Otherwise one of the levels in speck/config.yml, such as quick, balanced or deep
builder: ""              # blank: the builder your settings give when the build starts
builder_model: ""        # blank: your settings' builder_model, given only to the builder they name
builder_effort: ""       # blank: your settings' builder_effort. Otherwise low | medium | high | xhigh | max
reviewer: ""             # blank: the reviewer your settings give when each review round starts
reviewer_model: ""       # blank: your settings' reviewer_model (blank there too: the reviewer's default)
reviewer_effort: ""      # blank: your settings' reviewer_effort. Otherwise low | medium | high | xhigh | max
source: "speck/ideas/2026-11-26-say-whether-speck-is-handling-it-or-waiting-on-you.md"               # e.g. speck/ideas/2026-10-08-csv-export.md
after: []                # ticket ids that must be done first
created: 2026-11-28
started: "2026-12-28T20:25:00.937Z"
waited_seconds: 884

---
# 0781 · Stop speck status saying a handed-back ticket waits for you

**Status:** 🔍 reviewing

## Problem
When an approved ticket's ship fails and speck run hands it back to its build, `speck status` lists it under "APPROVED: waiting for you. Read `speck pack <id>`, then run /speck-ship <id>", while its own top lines say speck is working on it. On 2026-11-27 an agent in another project read that header and asked the user to push 0084 through while speck was already handling it. The panel has said this correctly since 0338.

## Outcome
`speck status` says an approved ticket speck run is carrying on is being handled, and counts as waiting for you only the ones that are.

## Acceptance criteria
1. An approved ticket that speck run is carrying on (handed back to its build since its last ship and the build is running, or due to be shipped again at the next commit on main or its branch, as the panel works it out since 0338) isn't counted in the APPROVED header's "waiting for you", and the header doesn't tell you to ship it.
2. Its line in `speck status` says speck is handling it and what it's doing, in the same words as the panel ("Handed back to its build, which is working on it", or that it will be shipped again at the next commit).
3. An approved ticket whose auto-ship failed and that nothing carries on (speck run off, or nothing else on its way) is still listed as waiting for you, as today.
4. The speck-status skill tells an agent never to ask the user to ship a ticket `speck status` says speck is handling. (checked by review)
5. No test that passed before this change fails.

## Out of scope
- The rest of the source idea: every ticket and question saying whether speck is handling it or waiting on you.

## Notes
- Failing before this build: not checked
- Self-check: kept a handed-back ticket built on a cancelled one as waiting for you, since it can't ship as it is, with a test.
- Pictures: none, because it only changes the text `speck status` prints in the terminal.
- Raised by the user on 2026-11-28 after 0084 in another project.
- The header is in `cmdStatus` in `scripts/speck.mjs` ("waiting for you. Read `speck pack <id>`…"), which excepts only tickets waiting for the one they were built on (0709). The panel's rule is `carried_by` in `templates/panel-model.js` and `atShip` in `scripts/panel-summary.mjs`.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
