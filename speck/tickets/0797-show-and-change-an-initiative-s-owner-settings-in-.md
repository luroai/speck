---
id: "0797"
title: "Run an initiative's owner from the panel"                # one outcome, no "and"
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
after: ["0794","0795","0796"]                # ticket ids that must be done first
created: 2026-12-20
built_on: "0795"
started: "2026-12-20T23:10:01.658Z"

---
# 0797 · Run an initiative's owner from the panel

**Status:** 🔨 building

## Problem
An initiative's owner, its standing approval and its budget can be seen and changed only from the command line. Someone who works from the panel can't see what an owner did, why an initiative is waiting, or change how it runs.

## Outcome
The panel shows each initiative's owner, rounds, standing approval and budget, and changes any of its settings.

## Acceptance criteria
1. Choosing an initiative on the board opens its view: its type, goal and measure; its owner's agent and schedule, the last round's time and result, and when the next is due or what it waits for; its standing approval with any limit set and how much of it is used; and its budget, with the cost so far, the cap and whether it is held and why.
2. The view lists every setting in the initiative's `settings` with its explanation and a control that fits the values it allows. Changing one runs `speck initiative set`, and a refusal is shown beside the control with the setting left as it was.
3. Turning a standing approval on asks the user to confirm first, saying what the owner will then do without asking.
4. The view lists the initiative's last ten rounds, each with its date, what it decided and links to the tickets it created, and has a button that starts a round now.
5. The view works at a phone's width, a project with no initiatives shows the board as it is today, and no test that passed before this change fails.

## Out of scope
- Creating an initiative in the panel.
- Charts of a measure's readings.

## Notes
- Take the settings from `settings` in `speck status --json`, so a setting a later ticket adds shows up without a change here.
- Keep to the panel's existing look and its Settings view's controls.
- Failing before this build: not checked
- Where: the view is on the full-screen board (/board), where the initiatives are listed, as a pane beside the board that fills a phone's screen. The board page is now given the panel's key so the view can change settings; POST /api/initiatives/<id>/settings/<key> runs `speck initiative set` as a child process, and POST /api/initiatives/<id>/round starts `speck initiative round <id>` on its own.
- A round's record now keeps what it decided; for older rounds it's read from the initiative's ## Rounds entry. A ticket link keeps the ticket for the panel's page, which opens it (as the factory floor's links do).
- Self-check: added a test for the view closing when its initiative ends; the initiative's facts are added in statusData rather than in initiativesView, which made a module cycle.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
