---
id: "0781"
title: "Stop speck status saying a handed-back ticket waits for you"                # one outcome, no "and"
status: done            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 2              # 1 (highest) to 5, or 0 on a fix ticket
size: S                  # S | M  (L is never ready; split it)
risk: low                # low | high (auth, payments, data deletion, migrations, infra, secrets)
kind: code               # code | task (what the build does: changes the project's code, or does a task and leaves its result in outputs/)
type: "bug"                 # blank | bug (a ticket that fixes a defect) | fix (fixes a broken base branch, at priority 0)
level: ""                # blank: no level, so the settings decide. Otherwise one of the levels in speck/config.yml, such as quick, balanced or deep
builder: ""              # blank: the builder your settings give when the build starts
builder_model: ""        # blank: your settings' builder_model, given only to the builder they name
builder_effort: ""       # blank: your settings' builder_effort. Otherwise low | medium | high | xhigh | max
reviewer: ""             # blank: the reviewer your settings give when each review round starts
reviewer_model: ""       # blank: your settings' reviewer_model (blank there too: the reviewer's default)
reviewer_effort: ""      # blank: your settings' reviewer_effort. Otherwise low | medium | high | xhigh | max
source: "speck/ideas/2026-11-26-say-whether-speck-is-handling-it-or-waiting-on-you.md"               # e.g. speck/ideas/2026-10-08-csv-export.md
after: []                # ticket ids that must be done first
created: 2026-11-28
started: "2026-12-28T20:25:00.937Z"
waited_seconds: 884
approved: "2026-12-28T20:59:37.666Z"
finished: "2026-12-28T21:39:25.415Z"

---
# 0781 · Stop speck status saying a handed-back ticket waits for you

**Status:** ✅ done

## Problem
When an approved ticket's ship fails and speck run hands it back to its build, `speck status` lists it under "APPROVED: waiting for you. Read `speck pack <id>`, then run /speck-ship <id>", while its own top lines say speck is working on it. On 2026-11-27 an agent in another project read that header and asked the user to push 0084 through while speck was already handling it. The panel has said this correctly since 0338.

## Outcome
`speck status` says an approved ticket speck run is carrying on is being handled, and counts as waiting for you only the ones that are.

## Acceptance criteria
1. An approved ticket that speck run is carrying on (handed back to its build since its last ship and the build is running, or due to be shipped again at the next commit on main or its branch, as the panel works it out since 0338) isn't counted in the APPROVED header's "waiting for you", and the header doesn't tell you to ship it.
2. Its line in `speck status` says speck is handling it and what it's doing, in the same words as the panel ("Handed back to its build, which is working on it", or that it will be shipped again at the next commit).
3. An approved ticket whose auto-ship failed and that nothing carries on (speck run off, or nothing else on its way) is still listed as waiting for you, as today.
4. The speck-status skill tells an agent never to ask the user to ship a ticket `speck status` says speck is handling. (checked by review)
5. No test that passed before this change fails.

## Out of scope
- The rest of the source idea: every ticket and question saying whether speck is handling it or waiting on you.

## Notes
- Failing before this build: not checked
- Self-check: kept a handed-back ticket built on a cancelled one as waiting for you, since it can't ship as it is, with a test.
- Pictures: none, because it only changes the text `speck status` prints in the terminal.
- Raised by the user on 2026-11-28 after 0084 in another project.
- The header is in `cmdStatus` in `scripts/speck.mjs` ("waiting for you. Read `speck pack <id>`…"), which excepts only tickets waiting for the one they were built on (0709). The panel's rule is `carried_by` in `templates/panel-model.js` and `atShip` in `scripts/panel-summary.mjs`.

## In plain words
When a finished ticket fails to ship and speck passes it back to its build, `speck status` now says speck is handling it, and what it's doing about it. Before, it told you to ship the ticket yourself. The number waiting for you now leaves those tickets out.

To see it, run `speck status` while speck is carrying on a ticket whose ship failed: the ticket has a line saying "speck is handling it". If speck run is off, or nothing is carrying the ticket on, it's still listed as waiting for you.

Worth knowing: an approved ticket that is simply in line to ship by itself, or is shipping right now, is still counted as waiting for you there.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): approve.

## Delivery log
- Review rounds: 1
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 145,303
- Elapsed since build started: 35 min
- Changed lines: 62 (limit 5000)
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
Follow-ups:
- `speck status` still counts an approved ticket that auto-ship covers, waiting in the ship queue or shipping now, as waiting for you. Not saved to the inbox: `speck/ideas/2026-11-26-say-whether-speck-is-handling-it-or-waiting-on-you.md` covers it.
- The panel's page keeps its own copy of the rule in `scripts/carried-on.mjs`, as it can't import it. This ticket's tests check that the two agree.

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
    "reviewed_sha": "52e402ff5f120cabbf71089ee54e33e6395b886e",
    "session": "fresh",
    "thread_id": "01a2be73-0566-7570-b099-f4ecb703abbe",
    "builder_response": "- Tests run: test/status-carried-0781.test.mjs (with the project's commands.checks files). All pass.\n- Before that, `speck test --related test/status-carried-0781.test.mjs` ran the 161 related test files. Its only failure was one of this ticket's own new tests, whose fixture was wrong (the cancelled ticket wasn't committed on a branch). Only that test changed since, and it passes in the run above.\n- The rule and words moved out of `atShip` into `scripts/carried-on.mjs`, shared with `speck status`. The page's model keeps its own copy, as a page script can't import it; the new tests check that both give the same words from the same records.\n- AC3's tests passed before the change too: they pin today's behaviour.\n- An approved ticket built on a cancelled one stays counted as the user's, even if handed back, as it can't ship without their decision (0710).\n",
    "seconds": 24,
    "usage": {
      "input_tokens": 144618,
      "cached_input_tokens": 98556,
      "cache_write_input_tokens": 0,
      "output_tokens": 685,
      "reasoning_output_tokens": 42
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 46062,
      "cached": 98556,
      "write": 0,
      "output": 685
    },
    "cost_usd": 0.1088296,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-28T20:59:22.244Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "cmdStatus in scripts/speck.mjs excludes carried tickets from the waiting count using carriedTickets. Passing AC1 tests cover a running build, another ticket on its way and a mixed approved group."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "scripts/carried-on.mjs returns the panel's existing wording. Passing AC2 tests compare status output with templates/panel-model.js and cover a custom project name."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "Passing AC3 tests exercise run off, no other work pending, draft-only work, absent or stale hand-back records and a cancelled prerequisite. These remain waiting for the user."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "skills/speck-status/SKILL.md explicitly tells agents to describe what a handling line says and 'never ask the user to ship it', including when speck has a custom name."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "Verified the supplied test log: 148 passed, 9 skipped and no failures. The panel-summary refactor preserves its previous decision rule; existing tests were not weakened. The whole-suite check remains part of shipping."
      }
    ],
    "findings": [],
    "escalation_question": "",
    "summary": "Status now distinguishes approved tickets speck is handling from those waiting for the user, and explains what speck is doing using the panel's wording. Tickets needing user action still say so. The tests exercise the real status command and compare its results with the panel. No blocking concerns found."
  }
}
```

</details>
