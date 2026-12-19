---
id: "0789"
title: "Track an initiative's measure as its tickets ship"                # one outcome, no "and"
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
after: ["0788"]                # ticket ids that must be done first
created: 2026-12-19
built_on: "0788"
started: "2026-12-19T10:48:58.990Z"
approved: "2026-12-19T11:10:49.608Z"
finished: "2026-12-19T11:18:14.999Z"

---
# 0789 · Track an initiative's measure as its tickets ship

**Status:** ✅ done

## Problem
With 0788 an initiative shows how many of its tickets are done, but tickets shipped is activity, not progress: ten tickets can ship while the thing the initiative is about gets no better. The user can't see whether the work is moving the number the goal is stated in.

## Outcome
An initiative can name a measure, a command that prints a number and a target for it, and speck records that number as the initiative's tickets ship.

## Acceptance criteria
1. An initiative's `measure` has `command`, `target`, `direction` (`up` or `down`) and an optional `unit`. `speck initiative measure <id>` runs the command in the base branch's checkout with a time limit, takes the number from the last line it prints (a bare number, or JSON with a numeric `value`), and appends `{at, value, commit, after}` to `speck/initiatives/<id>.measures.jsonl`, `after` being the ticket of that initiative that shipped last. Output with no number is refused and recorded as a failed reading, with nothing appended.
2. `speck run` takes a measure after each ticket of the initiative ships, and at most once a day when none has. A measure that fails or times out is logged and never stops or fails the ship.
3. `speck status --json` gives each initiative its `measure` settings, its `measures` (the last 50 readings), `latest` and `reached` (whether the latest reading meets the target in its direction). When it is reached, `speck status` says so and leaves marking the initiative done to the user.
4. `speck initiative show <id>` prints the goal, the latest reading against the target, each reading with the ticket that shipped before it, the tickets by status, and, for each of the last eight weeks, the tickets of the initiative shipped and what they cost.
5. The panel shows each active initiative's latest reading against its target beside its ticket count, and the measure is documented with an example whose command is a one-line script.

## Out of scope
- Deciding what the measure's command should be for a project.
- Charts of the readings in the panel.
- Acting on a reading, such as creating tickets when the number stalls.

## Notes
<!-- Constraints, links and decisions. Optional. -->
- Failing before this build: not checked
- The readings files aren't committed by speck: a commit on the base branch for each reading would make a ship that's running test again. With worktrees off, the checks for uncommitted files leave them out, so they never stop a build, review or ship.
- A measure's time limit is 5 minutes.
- Self-check: a worktree left behind no longer delays the reading after its ticket's ship, a reading is refused when the folder leaves the base branch while the command runs, and the ship test now covers readings that were committed and added to since.

## In plain words
An initiative can now have a number that shows whether the work is getting anywhere, as well as a count of tickets done. You say how to get the number, what to aim for and whether higher or lower is better. speck then takes a reading after each of the initiative's tickets ships, and once a day when none has.

To see it, add a measure to an initiative (a new one has an example to fill in) and leave speck running, or ask your agent to take a reading now. The full-screen board shows the latest reading against the target beside the ticket count. Ask to be shown the initiative for every reading, the ticket that shipped before each, and what the last eight weeks of work cost.

Worth knowing: when the target is reached, speck tells you but leaves marking the goal done to you. A reading that fails never holds up a ship, and is tried again after the next one or a day later. The readings are saved in the project but not added to its history for you, so do that when you want to keep them. How you get the number must take less than 5 minutes.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): changes requested: F1 The queue loses ship-triggered readings when two or more initiative tickets ship while a measure is running, or between checks.
Round 2 (codex): approve.

## Delivery log
- Review rounds: 2
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 194,697
- Elapsed since build started: 22 min
- Changed lines: 1240 (limit 5000)
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
- Follow-ups: none saved to the inbox.
- Skipped: the 0476 AC4 swipe test at 390 px failed once in the related-tests run on a busy machine and passed when run again. Already noted in speck/ideas/2026-11-27-steady-the-0476-ac4-swipe-test-under-heavy-load.md.
- Known limit: with worktrees off, no measure is taken while a build has the project's only folder on its own branch. It's taken once the base branch is back.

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
    "reviewed_sha": "4538fd02098ce727e138a16fb39fe92373a430ed",
    "session": "fresh",
    "thread_id": "01a28dfd-aaf8-7151-ace1-de2523613b6b",
    "builder_response": "- Tests run: test/initiatives-0789.test.mjs test/initiatives-0788.test.mjs test/panel-0476.test.mjs (with the files commands.checks lists). This is the output you have.\n- Related tests: `speck test --related` ran 660 files to the end: 6,136 passed, 3 skipped and 1 failed, a swipe test in test/panel-0476.test.mjs whose browser \"dropped the end of the touch 3 times in a row\". This change doesn't touch that page or test, so the file was run again here.\n- Existing tests changed: test/initiatives-0788.test.mjs. Its helpers moved to test/support/initiatives.mjs, its JSON check has the new keys, and its \"measure of any kind\" case now gives a whole measure, as this ticket defines what a measure is.\n- Readings are left uncommitted on purpose: a commit on the base branch for each would make a running ship test again. With worktrees off, the uncommitted-file checks in start, review, close and ship leave out only speck/initiatives/*.measures.jsonl; staged ones still stop a ship, as git won't merge over them.\n- A failed reading is kept in speck/.cache/measures/<id>.json and shown by `speck initiative show`; nothing is added to the .measures.jsonl file.\n",
    "seconds": 17,
    "usage": {
      "input_tokens": 89898,
      "cached_input_tokens": 43505,
      "cache_write_input_tokens": 0,
      "output_tokens": 553,
      "reasoning_output_tokens": 48
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 46393,
      "cached": 43505,
      "write": 0,
      "output": 553
    },
    "cost_usd": 0.1026665,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-19T11:09:18.350Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "changes_requested",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "initiative-measure.mjs takeMeasure/runCommand and measures.mjs numberIn implement readings and failure recording; reported AC1 tests pass."
      },
      {
        "id": 2,
        "status": "fail",
        "evidence": "measureQueue.check considers only lastShipped and returns while a reading runs. Multiple ships during one reading are collapsed into one subsequent reading. Existing AC2 tests cover only one intervening ship."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "measureView supplies the last 50 readings, latest and reached; printActive reports reaching the target. Both reported AC3 tests pass."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "showInitiative prints the goal, all readings, status groups and eight weekly cost totals. Both reported AC4 tests pass."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "initiativeRows and board.js display readings beside counts; docs/brief.md provides an executable one-line example. Both reported AC5 tests pass."
      }
    ],
    "findings": [
      {
        "id": "F1",
        "severity": "blocking",
        "file": "scripts/initiative-measure.mjs",
        "issue": "The queue loses ship-triggered readings when two or more initiative tickets ship while a measure is running, or between checks. It retains only the latest shipped ticket, so it cannot take a measure after each ticket as required.",
        "suggested_fix": "Track pending shipped tickets individually and process each trigger. Add a test with two tickets shipping during one outstanding reading, verifying that both receive subsequent readings.",
        "state": "open"
      }
    ],
    "escalation_question": "",
    "summary": "The change records and displays initiative measures, and the reported tests pass. However, closely spaced ticket ships can lose required readings because the queue remembers only the latest ship. Fix that before merge."
  }
}
```

</details>

<details><summary>Round 2 · codex · approve</summary>

```json
{
  "meta": {
    "round": 2,
    "reviewer": "codex",
    "reviewer_model": "gpt-6.1-sol",
    "reviewer_effort": "default",
    "reviewed_sha": "9762789ddc3345e5e38c329e0a0351c3e2bc1d79",
    "session": "continued",
    "thread_id": "01a28dfd-aaf8-7151-ace1-de2523613b6b",
    "builder_response": "- Tests run: test/initiatives-0789.test.mjs test/initiatives-0788.test.mjs (with the files commands.checks lists). This is the output you have.\n- F1: fixed. measureQueue (scripts/initiative-measure.mjs) now tracks each shipped ticket, in speck/.cache/measures/<id>.seen.json, and takes one measure per ticket, earliest first, so ships during a running measure, between checks or just before speck run restarts each get their own. An initiative's very first measure covers the tickets that shipped before it. New test: \"each of several tickets that ship while a measure is going, or between checks, gets a measure of its own\". `after` stays the ticket that shipped last when the reading is taken, as criterion 1 says, so two readings in a row can name the same one.\n",
    "seconds": 16,
    "usage": {
      "input_tokens": 193669,
      "cached_input_tokens": 141259,
      "cache_write_input_tokens": 0,
      "output_tokens": 1028,
      "reasoning_output_tokens": 55
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 6017,
      "cached": 97754,
      "write": 0,
      "output": 475
    },
    "cost_usd": 0.0265594,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-19T11:10:26.506Z"
  },
  "verdict": {
    "round": 2,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "scripts/initiative-measure.mjs takeMeasure/runCommand validate and execute the command in the base checkout with a timeout, append successful readings and record failures separately. The reported AC1 tests pass."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "measureQueue now persists individually handled ticket IDs and processes pending ships earliest first. Passing AC2 tests cover multiple ships during a reading, between checks and across restarts, daily scheduling, failure logging and an actual child process."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "scripts/measures.mjs measureView returns settings, the last 50 readings, latest and reached. initiatives.mjs printActive reports reaching the target without changing initiative status. Both AC3 tests pass."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "showInitiative prints the goal, latest against target, all readings with preceding tickets, tickets grouped by status and eight weekly ship counts and costs. Both AC4 tests pass."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "templates/panel-model.js initiativeRows and templates/board.js display the measure beside ticket counts. docs/brief.md documents the settings with an executable one-line script. Both AC5 tests pass."
      }
    ],
    "findings": [
      {
        "id": "F1",
        "severity": "blocking",
        "file": "scripts/initiative-measure.mjs",
        "issue": "The previous queue collapsed multiple ship triggers into one reading.",
        "suggested_fix": "Implemented: persist handled ticket IDs and process each pending ship individually, with regression coverage for clustered ships and restarts.",
        "state": "resolved"
      }
    ],
    "escalation_question": "",
    "summary": "The queue now preserves separate readings for closely spaced ticket ships. Recording, failure handling, status output, initiative details and panel display meet the criteria. The reported checks pass, and no blocking findings remain."
  }
}
```

</details>
