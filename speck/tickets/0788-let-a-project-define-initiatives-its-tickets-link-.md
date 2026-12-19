---
id: "0788"
title: "Let a project define initiatives its tickets link to"                # one outcome, no "and"
status: building            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 2              # 1 (highest) to 5, or 0 on a fix ticket
size: M                  # S | M  (L is never ready; split it)
risk: low                # low | high (auth, payments, data deletion, migrations, infra, secrets)
kind: code               # code | task (what the build does: changes the project's code, or does a task and leaves its result in outputs/)
type: ""                 # blank | bug (a ticket that fixes a defect) | fix (fixes a broken base branch, at priority 0)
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
created: 2026-12-19
started: "2026-12-19T10:23:30.838Z"

---
# 0788 · Let a project define initiatives its tickets link to

**Status:** 🔨 building

## Problem
A project often works towards a goal that takes many tickets, such as getting one part of the product to a set standard. speck has no way to say which tickets serve which goal, so between sessions the user has to remember what the goal was, what has been done towards it and what is left.

## Outcome
A project can define initiatives, each a goal with an end, and link tickets to them, and speck shows how far each initiative has got.

## Acceptance criteria
1. An initiative is a file `speck/initiatives/<id>.md` with frontmatter `id`, `title`, `status` (`active`, `done` or `dropped`), `created` and an optional `measure` (given meaning by 0789), and the sections Goal, Why and Done when. `speck initiative new "<title>"` creates one from a template, `speck initiative list` lists them, and `speck lint` reports a file that breaks this shape.
2. A ticket names its initiative with an `initiative:` field in its frontmatter. `speck set <id> initiative <id>` sets it and `speck set <id> initiative ""` clears it, refusing an id that isn't an active initiative. `speck new` and `/speck-ticket` accept an initiative.
3. `speck status` lists each active initiative with its title and its tickets counted by status. `speck status --json` has `initiatives`, each with `id`, `title`, `status`, `goal`, `done_when`, `created` and `tickets` (the ids in each status, and `done` with each ticket's `finished` time), and each ticket has its `initiative`.
4. The panel's board lists the active initiatives above the columns, each with how many of its tickets are done out of all of them, and choosing one shows only its tickets; with no initiatives the board is as it is today.
5. The feature is documented with one example initiative, and a project's own initiative names never appear in speck's code or docs beyond that example.

## Out of scope
- Measuring an initiative's progress with a number: 0789.
- Creating tickets for an initiative automatically.
- Changing what streams do: a ticket can have a stream and an initiative.

## Notes
<!-- Constraints, links and decisions. Optional. -->
- Failing before this build: none
- Cancelled tickets count in an initiative's total, as criterion 4 says all of them, and the board says how many were cancelled.
- The ready check only warns about an initiative that is done or dropped, so finishing one doesn't break its open tickets; `speck set` and `speck new` refuse it.
- Self-check: a folder that can't be made is now said in plain words rather than a stack trace, and an initiative with no status is described as that. `speck lint` stays an exact alias of `speck check`, so both take an initiative's id.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
