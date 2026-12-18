---
id: "0784"
title: "Group a project's tickets into work streams on the board"                # one outcome, no "and"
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
after: ["0783"]
created: 2026-12-17
built_on: "0783"
started: "2026-12-18T19:20:49.363Z"

---
# 0784 · Group a project's tickets into work streams on the board

**Status:** 🔨 building

## Problem
A project with several kinds of work running at once, such as product code, data runs and test runs, sees all its tickets in one set of status columns, so it can't tell at a glance how each kind of work is going.

## Outcome
A project can define its own work streams, and the board, including its full-screen view, shows each stream as its own row of status columns.

## Acceptance criteria
1. `speck/config.yml` can list `streams`, each with an id, a name and an optional colour from the panel's palette; a ticket names its stream with a `stream:` field in its frontmatter, and `speck set <id> stream <id>` sets it, refusing an id that isn't listed.
2. With streams set, the board shows one row per stream, in the configured order, each with the status columns and its own counts, plus an "Other" row for tickets with no stream; with none set, the board is as it is today.
3. `speck new` and `/speck-ticket` accept a stream, and `speck status` and `speck status --json` show each ticket's stream.
4. The full-screen view (0783) shows the streams as rows, fitting the same screen sizes without sideways scrolling.
5. The setting is documented with an example of three streams; a project's stream names never appear in speck's own code or docs beyond that example.

## Out of scope
- Scheduling or creating tickets automatically; per-stream build slots.

## Notes
- Requested 17 December 2026. Not to be confused with the board's status columns, sometimes called lanes.
- Failing before this build: not checked
- The panel shows one lane at a time in a narrow column, with no status columns, so there each stream is a row of counts by status, in a small table at the top of Build's list. The rows of tickets are on the full-screen board (0783).
- A ticket whose stream the project no longer lists is under Other, and the ready check says so.
- Self-check: the example in the settings file was undone by an empty `streams:` line after it, so that line has gone, and a test reads the example with its comment marks taken off.
- 0721 AC1 (test/run-reads-0721.test.mjs) fails here as it does on main, where 0783 found it: it relies on a date in November 2026 being within the last 7 days. It isn't changed here.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
