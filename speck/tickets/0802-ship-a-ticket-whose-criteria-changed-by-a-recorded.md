---
id: "0802"
title: "Ship a ticket whose criteria changed by a recorded decision with watch: decide"                # one outcome, no "and"
status: reviewing            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 1              # 1 (highest) to 5, or 0 on a fix ticket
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
after: []                # ticket ids that must be done first
created: 2026-12-28
started: "2026-12-28T20:12:17.693Z"
waited_seconds: 945

---
# 0802 · Ship a ticket whose criteria changed by a recorded decision with watch: decide

**Status:** 🔍 reviewing

## Problem
With `watch: decide`, speck takes a build's recommendation to correct a ticket's acceptance criteria, then refuses to ship the ticket because its criteria changed (0565). So its own decision comes back to the user as a ship to press. On 28 December 2026 an approved low-risk ticket in another project sat for over four hours this way, holding up the ticket after it and picking up a merge conflict meanwhile.

## Outcome
With `watch: decide`, a low-risk ticket whose criteria changed because of a recorded decision ships by itself, while a change nobody decided still waits for the user.

## Acceptance criteria
1. With `watch: decide`, a change to a low-risk ticket's criteria no longer stops `speck run`'s ship queue or `speck ship <id> --auto` when it was decided: every commit on its branch that changed the Acceptance criteria section comes after a commit that added a `Went with the recommendation` line to its Notes, whether speck or the user chose it. Everything else that stops an automatic ship still does.
2. A ticket with any criteria change that came before the first such line, or with no such line, waits for the user, as today, with the same reason.
3. A ticket that isn't low risk, or a project with `watch` set to `off`, `tell` or `fix`, is held back as today.
4. The review pack still shows what changed in the criteria, and says the ticket ships by itself when it does. Decided for you still marks the decision as one that changed the criteria.
5. The brief says when a ticket whose criteria changed ships by itself. No test that passed before this change fails.

## Out of scope
- Letting a build change criteria without a decision.
- Decisions taken by typing an answer rather than going with a recommendation.

## Notes
- Asked for by the user on 28 December 2026: "These sorts of decisions shouldn't be coming to me". It narrows 0565's rule, which was made so that a ticket couldn't ship with criteria nobody agreed to: a change with no recorded decision still waits.
- `autoShipWhyNot` in `scripts/ship.mjs` and `criteriaChange` in `scripts/criteria-changed.mjs` hold today's rule, and `statusData` in `scripts/speck.mjs` passes the same fact. `scripts/ship.mjs` is at its 600-line limit, so put the new check in `scripts/criteria-changed.mjs`.
- The base branch's own commits merged into the branch aren't the ticket's changes: follow the branch's own line, as `branchStart` does.
- Relies on nothing outside this repo.
- Overlap check, 28 December 2026: 0565 (done) set the rule this changes. No open ticket or idea covers it.
- Failing before this build: not checked. Found during the build and confirmed on main's own code: `0585 AC4`, `0586 AC4`, `0587 AC4` and `0599 AC1, AC3, AC4` (the 320 px ones) fail on a machine with no browser, as they start one without skipping when there's none.
- Self-check: the panel's row, callout and Decided for you line, the README and the build skill also said a changed ticket always waits, so they now say when it doesn't.
- Pictures: none, because no browser is installed on this machine for a real page (no Chromium, Chrome or Playwright). The change to the panel is wording only.
- speck (2026-12-28 21:01 UTC) told you: Nothing is stuck, and you don't need to do anything. The build worked for 33 minutes, about 28 of them waiting for or running tests while other test runs shared the machine. It then sat stopped for 16 minutes, until the Codex reviewer's usage limit reset at 20:51 UTC and a build slot came free. It resumed at 21:00 UTC and started its first review round. The 48 minutes counts that stop as build time. Why: The logs show one 8-minute wait for a turn to run the tests, one test run cut off by a 10-minute time limit and a full rerun of about 10 minutes, then the stop from 20:44 to 21:00 UTC; the only 4 failing tests also fail on main and already have their own fix ticket, 0804.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
