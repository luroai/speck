---
id: "0783"
title: "Show the panel full screen on a wall or tablet display"                # one outcome, no "and"
status: building            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 2
size: M
risk: low
kind: code               # code | task (what the build does: changes the project's code, or does a task and leaves its result in outputs/)
type: ""                 # blank | bug (a ticket that fixes a defect) | fix (fixes a broken base branch, at priority 0)
level: ""                # blank: no level, so the settings decide. Otherwise one of the levels in speck/config.yml, such as quick, balanced or deep
builder: ""              # blank: the builder your settings give when the build starts
builder_model: ""        # blank: your settings' builder_model, given only to the builder they name
builder_effort: ""       # blank: your settings' builder_effort. Otherwise low | medium | high | xhigh | max
reviewer: ""             # blank: the reviewer your settings give when each review round starts
reviewer_model: ""       # blank: your settings' reviewer_model (blank there too: the reviewer's default)
reviewer_effort: ""      # blank: your settings' reviewer_effort. Otherwise low | medium | high | xhigh | max
source: ""               # e.g. speck/ideas/2026-10-08-csv-export.md
after: []
created: 2026-12-17
started: "2026-12-18T19:01:25.440Z"

---
# 0783 · Show the panel full screen on a wall or tablet display

**Status:** 🔨 building

## Problem
People running speck all day want the board on a dedicated screen, such as a wall display or a landscape tablet beside their desk, to see where everything is at a glance. The panel is laid out for a browser window beside other work: its chrome takes space, it needs scrolling on a wide screen, and it doesn't keep itself current without interaction.

## Outcome
The panel has a full-screen board view that fills a wide or tablet screen, shows every ticket in play at once, and keeps itself up to date untouched.

## Acceptance criteria
1. A full-screen view, opened from the panel and by its own address, shows the board with no settings or side chrome, using the whole width and height of the screen.
2. On a landscape screen from 1280×800 up to 2560×1600, every status column with tickets shows without sideways scrolling; a column with more tickets than fit scrolls on its own, and empty columns collapse.
3. Each ticket card shows its id, title, status, how long it has been in that status, and whether it needs the user, readable from arm's length (at least 16px text at 2560×1600 on an 11-inch tablet's scaling).
4. The view refreshes itself as tickets change, without a reload, and keeps the screen awake where the browser allows it; it works the same through `--url` behind a private tunnel.
5. Pictures of the view at 1280×800 and 2560×1600, in the light and dark looks, are kept with the review pack (checked by review).

## Out of scope
- Grouping tickets into work streams (0784); editing tickets from this view.

## Notes
- Requested 17 December 2026 for a dedicated tablet beside a desk.
- Failing before this build: none
- Every ticket in play means every status but done and cancelled: those have no column. A shipping ticket stays under Approved until its ship ends.
- The link to the board is at the end of the panel's Settings, as the header has no room for another button on a phone.
- Two tests fail on main as it is too, though the recorded result from 27 November passed: 0721 AC1 (test/run-reads-0721.test.mjs) every time, as it relies on 24 November 2026 being within the last 7 days, and 0476 AC2, the swipe test (test/panel-0476.test.mjs), now and then, as the browser drops the end of its touch (1 run in 3 on main, 1 in 3 here, run alone). Neither is changed here.
- Each ticket's time in its status is answered on its own, at /api/status-times, so the board data and speck status are unchanged.
- Self-check: added a test that a stream which dies without an error is started again.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
