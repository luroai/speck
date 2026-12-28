---
id: "0800"
title: "Keep the full suite's runs to set hours"                # one outcome, no "and"
status: done            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 2              # 1 (highest) to 5, or 0 on a fix ticket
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
started: "2026-12-28T21:43:44.093Z"
approved: "2026-12-28T22:46:31.621Z"
finished: "2026-12-28T23:20:20.455Z"

---
# 0800 · Keep the full suite's runs to set hours

**Status:** ✅ done

## Problem
While `speck run` is on, it runs `commands.test_full` on the base branch after ships. On a machine with few cores that run takes half the test workers big runs share, so a ship that comes while it runs takes about twice as long. A project that ships many tickets a day can't put these runs off to a quiet time without turning the full suite off.

## Outcome
A project can keep the full suite's runs to set hours, such as overnight, so daytime ships don't share the machine with it and a failure still gets its fix ticket.

## Acceptance criteria
1. With a new setting `full_suite_hours` set to a span such as `01:00-06:00` (the machine's local time, and it may cross midnight), `speck run` starts a full run only within those hours. A run already going when they end carries on to its end.
2. Within one span of hours, `speck run` starts no further full run once one has recorded a result, passed or failed, even when newer commits land. A run that ended without a result is tried again within the hours, as today. Restarting `speck run` doesn't allow a second one.
3. When the base branch's newest commit already has a recorded result, or only speck's notes have changed since the last one, no run starts in those hours, as today.
4. With `full_suite_hours` blank or missing, full runs start as they do today. `speck config set full_suite_hours` refuses a value that isn't a span of hours, naming a valid example, and `speck config show` explains the setting.
5. The brief describes `full_suite_hours`, and no test that passed before this change fails.

## Out of scope
- A command that runs the full suite on demand, such as before a release or a large migration.
- Choosing days of the week.
- Changing how a failing run is reported, its failing files' second try, or how its fix ticket is made.
- Changing any project's own settings, including speck's.

## Notes
- Measured on an 8-core machine, 27-28 December 2026, in a project with about 6,700 tests: the main part of a ship's tests took 212 to 259 s with 6 workers, and 374 to 526 s with 3.
- `fullSuiteQueue` in `scripts/full-suite.mjs` decides when a run starts. `scripts/owner-hours.mjs` already reads spans of hours for `owner.hours` (0796), including ones that cross midnight: read them the same way.
- `scripts/run.mjs` is at its 600-line limit.
- After a failed night's run, its fix ticket is built and shipped as today, and the next night's run confirms it. Until then the failure doesn't count under Needs you, because no run has had the fix (`ranWithFix` in `scripts/full-fix.mjs`).
- If `speck run` is off for the whole span, that night has no run, and the next one covers it.
- Once this is released, the project that asked for it updates speck and sets `full_suite_hours` to `01:00-06:00`.
- Failing before this build: none
- Self-check: hours put in by hand that can't be read are named once in the log; a start time in the future (the clock was put back) holds no run back
- speck (2026-12-28 22:18 UTC) told you: Nothing is stuck, and you don't need to do anything, but the build has spent about 32 of its 34 minutes waiting for a turn to run its tests. The code and the ticket's own test file are written, but those tests haven't run yet. Four times the build queued for 8 minutes, gave up its place without running a test, and queued again; it is now queueing for the fifth time. The test workers were taken by the full suite on main, ships and builds of other tickets, and for a while another project's full suite. It can carry on once enough workers are free, though I can't say when that will be. Separately, the full suite now running on main at 51ab07f shows one failed test so far (from ticket 0622). It isn't what is slowing this build, and I haven't looked into it. Why: The build's log shows four waits, ending at 21:52, 22:01, 22:09 and 22:17 UTC, each saying no tests were run, with 6 of the 7 test workers in use and at least 2 needed; the full suite was still writing results at 22:18 UTC.

## In plain words
You can now keep the full suite's runs to a quiet time, such as overnight, so they don't slow your ships down during the day. Set `full_suite_hours` to a span such as 01:00-06:00, in your computer's local time. Each night speck run starts the full suite once on the newest work. When that run gives a result, passed or failed, there's no other until the next night. A run still going when the hours end is left to finish, and a failure still gets its fix ticket.

To see it, run `speck config set full_suite_hours 01:00-06:00`, then `speck config show`, which lists it under Shipping with what it does. Leave it blank and nothing changes.

Worth keeping an eye on: a problem only the full suite catches can now go unnoticed until the next night. If speck run is off for the whole span, that night has no run.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): approve.

## Delivery log
- Review rounds: 1
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 201,794
- Elapsed since build started: 63 min
- Changed lines: 52 (limit 5000)
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
- Follow-ups: none.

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
    "reviewed_sha": "f095c7d95304d92bb256d25aca5df39ed8292bf0",
    "session": "fresh",
    "thread_id": "01a2bed4-f198-7782-ae9d-c4c593c1017b",
    "builder_response": "- Tests run: `speck test --related test/full-suite-hours-0800.test.mjs`, which ran that file (the ticket's own) and every existing test file that names a file this branch changed, 215 in all. All passed.\n",
    "seconds": 28,
    "usage": {
      "input_tokens": 200825,
      "cached_input_tokens": 152604,
      "cache_write_input_tokens": 0,
      "output_tokens": 969,
      "reasoning_output_tokens": 203
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 48221,
      "cached": 152604,
      "write": 0,
      "output": 969
    },
    "cost_usd": 0.1213924,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-28T22:46:24.063Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "scripts/full-suite.mjs: fullSuiteQueue gates launches through hoursLet and hoursAllow. Passing AC1 tests cover ordinary and midnight-crossing hours, boundaries, and a real run continuing after the hours end."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "runFull persists its start time in ran.json after a result; hoursLet checks it against spanStart. Passing AC2 tests cover passes, failures, newer commits, queue restarts, retries without results, late completion and a clock put back."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "fullSuiteQueue retains the recordedAt check before launch. The passing AC3 test exercises an unchanged commit, speck-only changes and a subsequent code change."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "scripts/config.mjs validates full_suite_hours with parseHours and supplies valid examples; scripts/settings.mjs explains it in config show. Passing AC4 tests exercise blank and missing settings, accepted and rejected values, and displayed configuration."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "docs/brief.md's speck run entry describes local hours, midnight crossing, continued execution and one result per span. The documentation test checks only the setting's name. Verified test output reports 2,374 passes, zero failures and five skips."
      }
    ],
    "findings": [],
    "escalation_question": "",
    "summary": "The change lets projects restrict full-suite runs to chosen local hours and remembers completed runs across restarts. Tests cover the requested behaviour and preserve existing behaviour when the setting is blank. No blocking issues found."
  }
}
```

</details>
