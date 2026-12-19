---
id: "0788"
title: "Let a project define initiatives its tickets link to"                # one outcome, no "and"
status: done            # draft | ready | building | reviewing | blocked | approved | done | cancelled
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
approved: "2026-12-19T10:48:48.409Z"
finished: "2026-12-19T10:53:30.131Z"

---
# 0788 · Let a project define initiatives its tickets link to

**Status:** ✅ done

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
You can now write down a bigger goal, called an initiative, and link tickets to it. Each one says what the goal is, why it matters and how you'll know it's reached. speck then shows how many of its tickets are done and where the rest have got to.

To see it, ask your agent to create an initiative and link a few tickets to it, then open the full-screen board. The goals are in a row across the top, and choosing one shows only its tickets. Choose it again, or All tickets, to see everything. With no initiatives, the board looks as it did before.

Worth knowing: cancelled tickets still count in an initiative's total, and the board says how many there were. speck doesn't decide when a goal is reached: you mark it done yourself. Save a new initiative to the project's history as you do your tickets, so builds have it too.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): approve.

## Delivery log
- Review rounds: 1
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 150,230
- Elapsed since build started: 25 min
- Changed lines: 314 (limit 5000)
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
- Follow-ups: none saved to the inbox.
- Known limit: this change touched files most tests depend on, so `speck test --related` chose 654 test files and didn't finish within the builder's 10-minute command limit. The files that failed or hadn't reported were run separately.

## Review rounds
<!-- Written by speck after each review round. Don't edit it by hand. -->

<details><summary>Round 1 · codex · approve</summary>

```json
{
  "meta": {
    "round": 1,
    "reviewer": "codex",
    "reviewer_model": "gpt-6.1-sol",
    "reviewer_effort": "default",
    "reviewed_sha": "ecc29a94d09d50edd9467666a90e7ec3ce840e85",
    "session": "fresh",
    "thread_id": "01a28dea-b3d4-7ac1-809c-680c5688beb7",
    "builder_response": "- Tests run: test/initiatives-0788.test.mjs test/resume-0044.test.mjs test/status-json.test.mjs test/ready-check-0573.test.mjs test/docs-0491.test.mjs (with the files commands.checks lists). This is the output you have.\n- Related tests: `speck test --related` chose 654 files and reached my shell's 10-minute limit after about 4,700 tests, with 6 failures, all from this change. After fixing them I ran every file that had failed, or had any test not seen to report, together (165 files): 1 more failure (test/status-json.test.mjs), fixed since. The full suite has not run on this exact commit; `speck ship` runs its tests.\n- Existing tests changed: test/resume-0044.test.mjs and test/status-json.test.mjs list every top-level key of `speck status --json`, so both now include `initiatives`, which criterion 3 adds.\n- \"All of them\" in criterion 4 is taken literally: cancelled tickets count in the total, and the board says how many were cancelled.\n",
    "seconds": 20,
    "usage": {
      "input_tokens": 149683,
      "cached_input_tokens": 97991,
      "cache_write_input_tokens": 0,
      "output_tokens": 547,
      "reasoning_output_tokens": 36
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 51692,
      "cached": 97991,
      "write": 0,
      "output": 547
    },
    "cost_usd": 0.1186531,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-19T10:48:38.112Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "scripts/initiatives.mjs implements creation, listing and shape validation; six passing AC1 tests cover templates, invalid files, lint and error paths."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "scripts/speck.mjs integrates initiativeArg and checkTicketInitiative; skills/speck-ticket/SKILL.md accepts initiative links. Three passing AC2 tests cover setting, clearing, creation, refusals and ready-check warnings."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "statusData and printActive expose initiative summaries and ticket links. Passing AC3 tests check status counts, JSON fields, finished times and refreshed data."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "templates/board.js filters tickets using the selected initiative; initiativeRows supplies totals including cancelled tickets. Three passing AC4 tests exercise selection, updates, streams and the board without initiatives."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "docs/brief.md documents the feature with a Faster checkout example. Passing AC5 tests validate its shape and check for project initiative names in code and documentation."
      }
    ],
    "findings": [],
    "escalation_question": "",
    "summary": "Projects can now define initiatives, link tickets to them, see progress and filter the board by initiative. The implementation and reported passing tests cover the requested behaviour, including cancelled tickets and ended initiatives. No blocking issues found."
  }
}
```

</details>
