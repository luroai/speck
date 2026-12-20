---
id: "0797"
title: "Run an initiative's owner from the panel"                # one outcome, no "and"
status: reviewing            # draft | ready | building | reviewing | blocked | approved | done | cancelled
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

**Status:** 🔍 reviewing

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

## Review rounds
<!-- Written by speck after each review round. Don't edit it by hand. -->

<details><summary>Round 1 · codex · changes_requested</summary>

```json
{
  "meta": {
    "round": 1,
    "reviewer": "codex",
    "reviewer_model": "gpt-6.1-sol",
    "reviewer_effort": "default",
    "reviewed_sha": "e1f7d0bb1c29aa4f391d8f4a2526562a873f0acb",
    "session": "fresh",
    "thread_id": "01a295c7-2833-74a1-8902-bd479c52b68d",
    "builder_response": "- Tests run: test/initiative-view-0797.test.mjs test/initiatives-0788.test.mjs test/panel-0118.test.mjs (after one `speck test --related` run on the ticket's file, 5669 tests, whose only two failures were from this change and are fixed: 0788's exact initiative JSON and 0118's port rule)\n- Where the view is: the initiatives are listed only on the full-screen board (/board), so choosing one there opens its view as a pane beside the board (the whole screen below 600 px). The board was read-only with no key; it now gets the panel's key in a meta tag so the view can post. The routes check the origin and key as every other write does.\n- Writes: POST /api/initiatives/<id>/settings/<key> (value as the body) runs `speck initiative set <id> <key> <value>` as a child process, so every check of the command applies, and its refusal is returned as the error. POST /api/initiatives/<id>/round starts `speck initiative round <id>` on its own after checking what the command would refuse at once.\n- State: statusData adds `rounds` (last ten), `approval` (open, set_ready_this_week) and `agents` to each initiative (initiative-view.mjs). Done in statusData, not initiativesView, as importing from initiatives.mjs made a module cycle. test/initiatives-0788.test.mjs changed only because it pins an initiative's exact JSON, which now has those three keys.\n- What a round decided: its record now keeps `decided`; for older rounds it's read from the ## Rounds entry in the initiative's file, matched by the minute.\n- Ticket links: kept in sessionStorage as the factory floor's are; panel-header.js's openAskedTicket accepts one with from: 'board' (that panel's own).\n- Pictures: six, wide and phone width, light and dark, the confirm question and a refusal beside its control.\n",
    "seconds": 23,
    "usage": {
      "input_tokens": 135356,
      "cached_input_tokens": 87490,
      "cache_write_input_tokens": 0,
      "output_tokens": 704,
      "reasoning_output_tokens": 59
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 47866,
      "cached": 87490,
      "write": 0,
      "output": 704
    },
    "cost_usd": 0.111521,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-20T23:26:49.339Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "changes_requested",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "templates/initiative-view.js renders aboutFacts, ownerFacts, approvalFacts and budgetFacts. The passing AC1 tests exercise these facts and opening/closing the pane."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "controlOf renders settings dynamically; change restores refused values and displays errors. Passing AC2 tests exercise the controls, real CLI commits and authenticated HTTP writes."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "ask requires confirmation before posting owner.ready=on and explains the authority granted. Passing AC3 tests verify confirmation and cancellation."
      },
      {
        "id": 4,
        "status": "fail",
        "evidence": "Round history and links have passing tests, but panelInitiativeRound reports success without checking foremanCantStart, which runRound checks before starting. Tests replace the launcher and miss this failure."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "The AC5 test checks phone-width CSS and unchanged empty-initiative behaviour. The reported targeted run passed 182 tests with no failures."
      }
    ],
    "findings": [
      {
        "id": "F1",
        "severity": "blocking",
        "file": "scripts/initiative-view.mjs",
        "issue": "Start a round now can report 'Round started.' when no round starts. panelInitiativeRound omits runRound's foremanCantStart validation; for example, an unavailable configured owner executable makes the detached CLI exit immediately. Its error goes only to the log, leaving the panel showing success.",
        "suggested_fix": "Validate the owner's launch requirements before returning success and show refusals in the pane. Add a test with an unavailable owner executable that exercises the production launch path or its actual preflight validation.",
        "state": "open"
      }
    ],
    "escalation_question": "",
    "summary": "The initiative pane shows the requested information, edits settings and confirms standing approval. The tests cover most behaviour well. The round button still needs fixing: it can tell the user a round started when the owner cannot run, hiding the failure in a log."
  }
}
```

</details>
