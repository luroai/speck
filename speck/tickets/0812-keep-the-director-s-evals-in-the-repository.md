---
id: "0812"
title: "Keep the director's evals in the repository"                # one outcome, no "and"
status: building            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 3              # 1 (highest) to 5, or 0 on a fix ticket
size: S                  # S | M  (L is never ready; split it)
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
after: []                # ticket ids that must be done first
created: 2026-12-29
started: "2026-12-29T07:58:46.513Z"

---
# 0812 · Keep the director's evals in the repository

**Status:** 🔨 building

## Problem
The director's test cases, bar and runner are in `outputs/`, which git ignores, so they exist on one machine only. Anyone moving speck to another machine loses them, and nobody else can check how the director was tested.

## Outcome
A fresh clone of speck has everything needed to test a version of the director.

## Acceptance criteria
1. `evals/director/` holds the practice cases, the exam cases, the bar, the invented user's page, the runner, the measure script, and the versions `v0-control` and `v1`, each the same as in the main checkout's `outputs/director-public/`, apart from paths in comments.
2. The runner and the measure script read and write only inside `evals/director/` and the system's temporary folder, so they work in a clone that has no `outputs/`. With a stand-in `claude` command, a practice run prints its totals and saves a result there.
3. Each run's row-by-row answers are ignored by git. Its totals in `results/` aren't.
4. Every case has an id no other has, 2 to 4 options, a recommendation and right answers that are among its options (or `hand_over`), and harms that `bar.json` names. A case with a `source` names a speck ticket that exists.
5. `speck/initiatives/director.md` names the new paths, and says the cases are public, the exam is never opened by whoever improves the director, and a case taken from another project is retold about the invented one before it's committed (checked by review).

## Out of scope
- Making the cases harder, changing the bar, or improving the director's instructions.
- Copying anything from `outputs/director-evals/`, which holds the first, private set. It stays where it is.
- Shipping `evals/` to projects that install speck.

## Notes
- Asked for by the user on 2026-12-29. The cases were retold about an invented travel guide, or come from this repository's own tickets, and `outputs/director-public/` is the only folder to copy from. Leave out its `results/rows/` and `exam/rows/`.
- The initiative's measure command changes with `speck initiative set`, not by hand. It must be the new path once this ships.
- The exam being in the repository means only the instruction keeps the owner from reading it, as was already so in `outputs/`.
- Failing before this build: none
- Self-check: took out two results of `v2`, which another session was writing in `outputs/director-public/` during this build and which isn't in this ticket.
- The totals in `results/` for `v0-control` and `v1` are copied too, as the measure script and the runner's comparison with the control read them.
- The measure command was changed with `speck initiative set` in a throwaway clone and brought onto this branch, so it changes when this ships and not before.
- Pictures: none, because nothing anyone sees changed.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
