---
id: "0809"
title: "Start no new work past the project's weekly total"                # one outcome, no "and"
status: building            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 2              # 1 (highest) to 5, or 0 on a fix ticket
size: M                  # S | M  (L is never ready; split it)
risk: low                # low | high (auth, payments, data deletion, migrations, infra, secrets)
kind: code               # code | task (what the build does: changes the project's code, or does a task and leaves its result in outputs/)
type: ""                 # blank | bug (a ticket that fixes a defect) | fix (fixes a broken base branch, at priority 0)
level: ""                # blank: no level, so the settings decide. Otherwise one of the levels in speck/config.yml, such as quick, balanced or deep
stream: ""               # blank: no work stream. Otherwise the id of one listed under streams: in speck/config.yml
initiative: director           # blank: no initiative. Otherwise the id of an active one in speck/initiatives/
builder: ""              # blank: the builder your settings give when the build starts
builder_model: ""        # blank: your settings' builder_model, given only to the builder they name
builder_effort: ""       # blank: your settings' builder_effort. Otherwise low | medium | high | xhigh | max
reviewer: ""             # blank: the reviewer your settings give when each review round starts
reviewer_model: ""       # blank: your settings' reviewer_model (blank there too: the reviewer's default)
reviewer_effort: ""      # blank: your settings' reviewer_effort. Otherwise low | medium | high | xhigh | max
source: ""               # e.g. speck/ideas/2026-10-08-csv-export.md
after: []                # ticket ids that must be done first
created: 2026-12-29
started: "2026-12-29T06:04:49.403Z"

---
# 0809 · Start no new work past the project's weekly total

**Status:** 🔨 building

## Problem
The director's page says the most the whole project may cost in any seven days, but nothing holds the project to it. Each initiative has a cap of its own, and those can add up to more than the total. Work outside any initiative has no cap at all.

## Outcome
While the director is on, speck starts no new work once the project has cost its weekly total.

## Acceptance criteria
1. speck works out what the whole project cost in the last seven days: every ticket's builds, review rounds and other runs that `speck spend` counts, in an initiative or not, including those saved only in a ticket's worktree, and every initiative's owner rounds, whatever that initiative's status. Each cost counts once. `speck director` prints it beside the weekly total.
2. While the `director` setting is `on` and that cost has reached the `weekly_total` on the page as committed on the base branch, `speck run` starts no build of a ready ticket, whoever set it ready and whatever its priority, and no owner's round, and `speck owner ready` refuses, changing nothing. A build that has started carries on to the end, its reviews and any resume included, and an approved ticket still ships.
3. Everything held says why: a ready ticket's wait in `speck status --json`, what `speck run` prints, `speck owner ready`'s refusal, and a line in `speck status`. Each gives the cost, the total and when enough of the cost is over seven days old for work to start again. It then starts by itself.
4. With the director `off`, or no `weekly_total` above 0 on the committed page, nothing is held by it. Any other problem with the page doesn't lift the hold. An initiative's own budget holds its work as it does now, and when both hold a ticket, both reasons are given.
5. When some of the week's work has a cost speck doesn't know, `speck director` says the cost is at least the known part, and only the known part counts towards the hold. No test that passed before this change fails.

## Out of scope
- Moving limits between initiatives within the total, and warning before the total is reached: later tickets.
- Stopping a build that's under way, or refusing `speck start` or `speck initiative round` when the user runs it themselves.
- Showing the project's cost against its total in the panel, beyond the wait a held ticket already shows there.

## Notes
- The director may later move limits inside the total, so the total has to be held by the code and not by its instructions. That's why this comes before anything that moves a limit.
- The nearest code is `scripts/budget.mjs` (0795): `costsOf` and `budgetView` count one initiative's cost and work out when it clears, `withBudgetWaits` gives a held ticket its wait, and `ownWait` in `scripts/run.mjs` reads that. `directorView` in `scripts/director.mjs` reads the committed page. `scripts/director.mjs` imports `scripts/owner-ready.mjs`, which imports `scripts/budget.mjs`, so a module of its own avoids a circle.
- `scripts/run.mjs` and `scripts/speck.mjs` are at the 600-line limit (0078).
- Off by default: a project that hasn't turned the director on sees no change.
- In `docs/brief.md`, change only what this makes untrue, such as the sentence saying a project can so far only turn the director on and write its page. 0808 and 0807 change that section too.
- Amounts in the tests are made up.
- Made by the owner of initiative "director" in its round of 2026-12-29 06:04 UTC.
- Set ready by the owner of initiative "director" under its standing approval (2026-12-29 06:04 UTC).
- Failing before this build: none
- `scripts/director-page.mjs` holds the page's reading, moved unchanged out of `scripts/director.mjs`, so `scripts/weekly-total.mjs` can read it without a circle of imports.
- A build or review round that left no usage at all counts as a cost speck doesn't know, though `speck spend` leaves it out.
- Self-check: a build whose cost `speck spend --backfill` has found no longer counts as unknown; `speck owner budget`, a round's brief and an owner's waiting round also say when the total holds, so none of them says work can start when it can't.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
