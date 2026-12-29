---
id: "0820"
title: "Let the director close an initiative that has met its goal"                # one outcome, no "and"
status: done            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 3              # 1 (highest) to 5, or 0 on a fix ticket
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
after: ["0817"]                # ticket ids that must be done first
created: 2026-12-29
started: "2026-12-29T13:44:41.632Z"
approved: "2026-12-29T14:28:40.381Z"
finished: "2026-12-29T14:36:33.820Z"

---
# 0820 · Let the director close an initiative that has met its goal

**Status:** ✅ done

## Problem
When an initiative has met its goal, only you can mark it done. Until you do, it stays active and its owner's rounds go on, each costing money and finding nothing to do.

## Outcome
When an owner asks to close its finished initiative and the director agrees, the initiative is marked done.

## Acceptance criteria
1. In a round, `speck owner ask` takes `--sets="status=done"`: choosing the recommended option marks the round's own initiative done. It's refused, and no question is saved, for a standing initiative and for any other `status`. Wherever the question's options are shown, that option says it marks the initiative done when the director chooses it.
2. When the director answers such a question with its recommended option, `status` becomes `done` in the initiative's file on the base branch, committed with a message saying the director did it, and no more of its owner's rounds start. Any other option, or handing it over, leaves it active. If the change can't be made, the question still waits, the file is as it was, and speck says why.
3. The code refuses to close it, whatever the director was told, while one of its tickets is ready, building, reviewing, blocked or approved; while it has a `measure` that can't be used, or whose latest reading is missing or short of the target; and when its `status`, `type`, `measure` or `## Done when` has changed since the question was asked. The director can then choose another option or hand it over.
4. `speck initiative set <id> status done` or `dropped` is refused from the director's run, the watch agent's run and a build `speck run` started, as it already is from an owner's round. You can still set any status, and making a closed initiative active again undoes the director's closing.
5. Each closing is in `decided` in `speck status --json`, and in the panel's Decided for you list, for seven days, though the initiative is no longer active. The `speck-owner` and `speck-director` skills and the brief cover it. No test that passed before this change fails.

## Out of scope
- Dropping an initiative, which gives its goal up: that stays yours.
- Closing one when nobody has asked, or one with no owner.
- Closing it when you give the answer yourself: you still use `speck initiative set`, as the answer's message says.
- A button for overruling the director: a later ticket.

## Notes
- The user asked for this in the initiative: the director closes finished initiatives. It narrows the brief's rule that speck never marks an initiative done, for this one path.
- It extends 0816. `setsArg`, `cantRaise` and `raiseLimit` in `scripts/director-raise.mjs` check and make the change, and `writeSetting` in `scripts/initiative-set.mjs` writes and commits it. They assume a number that goes up, as do `setsText` and `setsSays` in `scripts/owner-questions.mjs` and `setsSaid` in `templates/panel-popups.js`, so a closing needs its own words, not "raises status from active to done".
- 0816 saves the base branch's commit with the question (`sets_commit`) and reads later commits, not dates, to tell what has changed since. Do the same here.
- `measureView` in `scripts/measures.mjs` says whether the target is reached. With no `measure` at all, the director judges by `## Done when`, so the skill should tell it to check each part of that against what shipped, and not take the owner's word.
- An answer normally makes the owner's next round due. A done initiative has no rounds, so what the director's command prints must not promise one.
- `checkWidening` in `scripts/owner-ready.mjs` is where 0816 added the refusals for budgets.
- Comes after 0817, as both change the Decided for you rows in `templates/panel-popups.js`.
- Examples in tests and the skills are made up: this repository is public.
- Made by the owner of initiative "director" in its round of 2026-12-29 12:58 UTC.
- Set ready by the owner of initiative "director" under its standing approval (2026-12-29 13:44 UTC).
- Failing before this build: none
- Self-check: a round already waiting for another round to finish now checks its initiative is still active before it starts, and the closing counts a ticket being built in its own worktree, each with a test.

## In plain words
When an initiative's owner thinks its goal is met, it can now ask to close it. If the project's director agrees, speck marks the initiative done and its owner stops having rounds, so it stops costing money.

speck checks first, whatever the director was told. It won't close an initiative that still has work under way, whose measure hasn't reached its target, or whose goal has changed since the owner asked. Only you can drop an initiative, and standing work can't be closed this way.

To see it, open Decided for you in the panel: a closing stays there for seven days, with the director's reason. If you disagree, set the initiative's status back to active and its owner carries on.

Worth keeping an eye on: an initiative with no measure is closed on the director's reading of its Done when, so read the reason it gives the first few times. If you answer the owner's question yourself, you still mark the initiative done yourself.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): approve.

## Delivery log
- Review rounds: 1
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 407,524
- Elapsed since build started: 44 min
- Changed lines: 217 (limit 5000)
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
- Follow-ups: none.
- The related test run chose 587 files, because the brief and the panel's page changed, and didn't fit the shell's 10-minute limit. It was cut off with no failures, then the same files were run whole in four parts, all passing.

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
    "reviewed_sha": "210ae394aa0f086e3aec9aaa9cf8f0e04ebbfcf9",
    "session": "fresh",
    "thread_id": "01a2c233-247c-7590-816d-01d3048d5971",
    "builder_response": "- Tests run: test/director-close-0820.test.mjs test/director-close-refuse-0820.test.mjs, and every existing test file `speck test --related` chose for this branch (587 files in all, as docs/brief.md and the panel's page changed).\n- How they were run: the single `--related` run was cut off by the shell's 10-minute limit, with 3,471 passes and no failures until then. The same 587 files were then run whole as four `speck test --files` runs, none overlapping apart from the project's `commands.checks` files, which every run adds. The output is those four runs one after another, so it has four sets of totals: 1505, 1504, 1502 and 1445 passed, 0 failed.\n- Pictures of the panel's two changed views are kept with the ticket, in both looks.\n",
    "seconds": 51,
    "usage": {
      "input_tokens": 406305,
      "cached_input_tokens": 334983,
      "cache_write_input_tokens": 0,
      "output_tokens": 1219,
      "reasoning_output_tokens": 90
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 71322,
      "cached": 334983,
      "write": 0,
      "output": 1219
    },
    "cost_usd": 0.1883323,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-29T14:28:31.754Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "director-close.mjs setsArg accepts status=done only for active goals. owner-questions.mjs setsSays and panel-popups.js describe the closing. Both AC1 tests passed, including refusals that save no question and option displays."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "director-answer.mjs actOnAsk applies and records the closing; initiative-set.mjs writeSetting commits on the base branch. owner-round.mjs rechecks active status after waiting. Passing AC2 tests cover committing alone, stopping subsequent rounds, alternative answers, failed commits, uncommitted edits and rollback when the user answers during the commit."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "director-close.mjs cantClose checks open tickets, including worktree copies, measure validity and latest reading, and committed changes to status, type, measure and Done when. Passing AC3 tests exercise each refusal, including changes subsequently reverted, and allow another option or hand-over."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "owner-ready.mjs checkWidening refuses closing through initiative set in all four agent contexts. Passing AC4 tests verify these refusals, user status changes and reactivation after a director closing."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "directorAsksDecided includes closed initiatives and retains decisions for seven days; panel-popups.js displays the closing. Passing AC5 tests cover retention, expiry, panel rendering and the status=done command in both skills and the brief. The director skill requires checking each Done when condition against shipped work. The full supplied test log contains four completed runs with 5,956 passes and zero failures."
      }
    ],
    "findings": [],
    "escalation_question": "",
    "summary": "The director can close a finished initiative when its owner asks, with checks for unfinished work, unmet measurements and changed goals. Successful closings stop future owner rounds and remain visible for seven days. The tests exercise the safeguards and failure recovery; no blocking issues found."
  }
}
```

</details>
