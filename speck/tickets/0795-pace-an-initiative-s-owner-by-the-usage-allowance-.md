---
id: "0795"
title: "Pace an initiative's owner by the usage allowance left"                # one outcome, no "and"
status: building            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 2              # 1 (highest) to 5, or 0 on a fix ticket
size: M                  # S | M  (L is never ready; split it)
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
after: ["0794"]                # ticket ids that must be done first
created: 2026-12-20
started: "2026-12-20T22:56:58.488Z"

---
# 0795 · Pace an initiative's owner by the usage allowance left

**Status:** 🔨 building

## Problem
An owner with a standing approval can keep creating and starting work until the user's usage allowance is gone, leaving nothing for the user's own work or for other initiatives.

## Outcome
An initiative has a budget: its owner sees what is left, and speck holds the initiative's work when its budget or the usage allowance is used up.

## Acceptance criteria
1. An initiative has `budget.weekly_cost` (the most its work may cost in the last seven days, at the price table's rates; blank: no cap; its work is every ticket linked to it, whoever created it or set it ready, and every round) and `budget.hold_above` (a percentage: the initiative starts no new work while the weekly usage window of its owner's agent or of the builder is above it; blank: no hold). Each is changed with `speck initiative set` and listed in `settings`.
2. A round's brief gives the owner, and `speck owner budget` prints: each of those agents' usage windows with the share used, when each resets and how old the reading is; the initiative's cost in the last seven days against its cap; and its average cost for a shipped ticket.
3. While an initiative is over its cap or held by `budget.hold_above`, `speck owner ready` refuses, saying which and when it clears, and `speck run` starts no round for it and no build of any of its tickets, whoever set them ready: each stays ready and says what it waits for. A ticket of no initiative is never held by a budget.
4. When an agent's usage can't be read, or its latest reading is over a day old, `budget.hold_above` holds nothing, the cost cap still applies, and `speck status` says the usage is unknown.
5. `speck status --json` gives each initiative `budget`: the cost so far, the cap, whether it is held, why, and when it clears. `speck status` and `speck initiative show` say the same in a line. The budget is documented with an example, and no test that passed before this change fails.

## Out of scope
- A budget across all initiatives together.
- Changing how usage is read from each agent.
- Stopping a build that has already started.

## Notes
- A budget covers all of an initiative's work, whoever created it (the user's decision, 20 December 2026).
- Usage windows come from what `speck agents` already reads for each agent, so they count everything that agent has done on the user's account, not only this initiative's work.
- Cost is what speck already records for each ticket's build and review, plus each round's.
- A held ticket's wait is shown the way a ticket waiting on `after:` is shown.
- speck (2026-12-20 22:38 UTC) resumed its build: Run speck start 0795 again. Ticket 0794, which it waits for, is now approved, so if speck start accepts it, build 0795 as normal. If speck start still refuses, change nothing and end, saying exactly what it said.. Why: The build was started while 0794, which this ticket must follow, was still in review, so speck refused to begin it and nothing was changed; 0794 has since been approved, so the build can now start by itself.
- Failing before this build: none
- Self-check: `speck check` now names a budget value put in by hand that can't be read (it held nothing silently before), with a test.
- Pictures: none needed: the panel and pages are unchanged; the budget shows in `speck status`, `speck initiative show`, `speck owner budget` and `speck status --json`.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
