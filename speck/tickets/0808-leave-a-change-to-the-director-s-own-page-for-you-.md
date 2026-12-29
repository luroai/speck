---
id: "0808"
title: "Leave a change to the director's own page for you to ship"                # one outcome, no "and"
status: building            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 2              # 1 (highest) to 5, or 0 on a fix ticket
size: S                  # S | M  (L is never ready; split it)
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
after: 806                # ticket ids that must be done first
created: 2026-12-29
started: "2026-12-29T05:46:12.947Z"

---
# 0808 · Leave a change to the director's own page for you to ship

**Status:** 🔨 building

## Problem
The director's weekly total and what must never happen are the user's to set. But a build can edit any file in its branch, so with `auto_ship` on, a ticket could raise the total or turn the director on, and ship, without the user seeing it.

## Outcome
A ticket that changes what the director may do ships only when the user ships it.

## Acceptance criteria
1. An approved ticket whose branch adds, changes, renames or removes `speck/director.md` never ships by itself, whatever `auto_ship`, `auto_ship_risk` and its own risk say. The user can still ship it with `/speck-ship` or the panel's Ship button.
2. The same goes for a ticket whose branch changes the value of `director` in `speck/config.yml` to `on`. A change to any other setting there, or to `off`, holds nothing.
3. Only the ticket's own changes count: one whose branch has merged in the base branch's own changes to the page or the setting, and made none itself, isn't held.
4. The reason, naming the file or the setting, is given wherever speck says why an approved ticket won't ship by itself: `auto_ship_why` in `speck status --json`, the review pack and what `speck run` prints.
5. The brief says such a ticket waits for the user to ship it. No test that passed before this change fails.

## Out of scope
- Stopping a build editing the page in its branch: the user sees the change in the review pack before shipping it.
- A commit made straight to the base branch by hand.

## Notes
- `autoShipBlocker` and `autoShipWhyNot` in `scripts/ship.mjs` give the reasons a ticket waits, and `scripts/criteria-changed.mjs` already tells a ticket's own change from one the base branch brought in (0802). `scripts/ship.mjs` has 599 of its 600 lines (0078).
- Made by the owner of initiative "director" in its round of 2026-12-29 05:44 UTC.
- Set ready by the owner of initiative "director" under its standing approval (2026-12-29 05:46 UTC).

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
