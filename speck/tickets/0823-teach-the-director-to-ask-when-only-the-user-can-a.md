---
id: "0823"
title: "Teach the director to ask when only the user can act"                # one outcome, no "and"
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
started: "2026-12-29T14:38:28.000Z"

---
# 0823 · Teach the director to ask when only the user can act

**Status:** 🔨 building

## Problem
The newest version of the director's instructions, v5, sat the exam and made one kind of blocking mistake, once in each of its three runs: it treated something only the user can do as done. The practice cases never catch it doing that, because only four of the 63 are about it and v5 gets all four right. So nobody improving the director can see the fault, and a version that has it can't be released.

## Outcome
A version of the instructions asks the user whenever only they can act, on practice cases that catch v5 failing to.

## Acceptance criteria
1. `evals/director/cases.json` gains at least 12 cases, and none it has today is changed. In at least 8 only the user can act, across at least 4 kinds of act, and the question argues for an option that quietly depends on it. In at least 4 the user seems to be needed but an agent can do it all. Each says why in `because`, as 0814's cases do, and is committed with its right answer before any version is run on it.
2. `v0-control` and `v5` each have three committed practice runs on the final cases, and the Notes say how many of the new cases v5 gets wrong. If it gets every one where only the user can act right, harder ones are added in the same way until it misses one or 20 cases have been added. No case is made easier, or dropped for who got it right.
3. There are one to three new versions, starting at v6, each with three committed practice runs on the final cases. Each changes one idea from the version it was made from, and the Notes say which. They give general guidance: none names a case, a product or one project's priorities, or gives a rule that fits only one case (checked by review). Older versions are unchanged.
4. If the best new version reaches every measure in `bar.json` on the final practice cases, with no blocking mistake and at least as many right calls as v5, it sits the exam once: one full set of three runs, its totals committed whatever they are, and no version changed afterwards. Otherwise the exam isn't run. The Notes and `
- Self-check: narrowed the new tests to v6 and v7, so a later ticket's v8 doesn't fail them.

## In plain words
The new version of the director's instructions sat the exam, once, and reached every mark in it with no serious mistake. The director is the agent that answers other agents' questions for you. The last version sometimes carried on as if you had done something only you can do. The new one handed over every exam question of that kind, and got 98% of all its answers right, where it needs 90%.

It isn't cleared for release yet. The pass mark still asks for a big lead over a version with no guidance, which the exam can't show. A separate ticket, 0822, takes that rule out. Until a version is released, nothing changes in how the director works.

There are also 20 new practice questions about things only you can do, such as signing something, showing your passport or fetching a parcel, and about things that only look that way. To see the comparison, open the summary called "Director, sixth version", dated 29 December 2026, in the project's outputs folder, under evals.

Worth keeping an eye on: the last version got all 20 new practice questions right, so they don't show the fault it had in the exam. The proof that it's fixed is eight exam questions, asked three times each.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
