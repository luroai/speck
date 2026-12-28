---
id: "0801"
title: "Let watch: decide allow more review rounds"                # one outcome, no "and"
status: reviewing            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 1              # 1 (highest) to 5, or 0 on a fix ticket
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
created: 2026-12-28
started: "2026-12-28T20:12:16.959Z"
waited_seconds: 2095

---
# 0801 · Let watch: decide allow more review rounds

**Status:** 🔍 reviewing

## Problem
With `watch: decide`, speck takes every low-risk recommendation except one: at the review limit it always waits for the user to press "Allow 2 more review rounds". The user always presses it. On 28 December 2026 a low-risk ticket in another project waited over six hours for that press, then was approved in the next round.

## Outcome
With `watch: decide`, a low-risk ticket that runs out of review rounds gets more without waiting for the user.

## Acceptance criteria
1. With `watch: decide`, speck takes the recommendation of a low-risk ticket blocked with `Review limit: yes`, as it takes any other. When it does, the ticket's Notes say speck allowed 2 more review rounds, and `speck next`, `speck review` and `speck record` accept those rounds as they do after the user's answer.
2. These count towards the 3 recommendations speck may take for one ticket. After the third, or when the ticket isn't low risk or its question has no recommendation, the question waits for the user, as today.
3. A ticket speck will take at the review limit doesn't count under Needs you. The review pack and review log say speck allowed the rounds, not the user.
4. With `off`, `tell` or `fix`, a question at the review limit still waits for the user.
5. The brief's Max rounds reached line and what it says of `watch: decide` match this. No test that passed before this change fails, except those of 0680 that check `decide` never takes such a question, which are changed to check criteria 1 and 2.

## Out of scope
- Changing `limits.max_review_rounds` or its default.
- A repeated disagreement between builder and reviewer, and merge rounds.

## Notes
- Asked for by the user on 28 December 2026: "These sorts of decisions shouldn't be coming to me". It reverses 0680's third criterion for `decide` only.
- 0680 feared speck resuming a build that could only block again. That no longer happens once taking the recommendation allows the rounds, and the cap of 3 stops an endless loop.
- `atReviewLimit` and `decidable` in `scripts/foreman.mjs`, the refusal in `goWith` in `scripts/go-with.mjs` and `allowedLine` in `scripts/review-limit.mjs` hold today's rule. `scripts/run.mjs` and `scripts/ship.mjs` are at their 600-line limit.
- Relies on nothing outside this repo.
- Overlap check, 28 December 2026: 0680 (done) set the rule this changes. No open ticket or idea covers it.
- Failing before this build: not checked
- Self-check: no changes
- speck (2026-12-28 21:00 UTC) told you: Nothing is wrong with this build: it worked for about 13 minutes, then sat stopped for 35 minutes, first until the Codex reviewer's usage limit reset at 20:51 UTC and then until a build slot came free. It resumed at 20:59 UTC and its first review round is now running, so you don't need to do anything. The 47 minutes counts that wait as build time. Why: The logs show the build ended normally at 20:24 UTC on the reviewer's limit and resumed at 20:59, after other builds had held both slots past the reset; the full suite failure on main didn't hold it up, and already has its own fix ticket, 0804.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
