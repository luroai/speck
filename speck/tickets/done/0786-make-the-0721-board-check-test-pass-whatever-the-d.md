---
id: "0786"
title: "Make the 0721 board check test pass whatever the date"                # one outcome, no "and"
status: done            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 0              # 1 (highest) to 5, or 0 on a fix ticket
size: S                  # S | M  (L is never ready; split it)
risk: low                # low | high (auth, payments, data deletion, migrations, infra, secrets)
kind: code               # code | task (what the build does: changes the project's code, or does a task and leaves its result in outputs/)
type: fix                 # blank | bug (a ticket that fixes a defect) | fix (fixes a broken base branch, at priority 0)
level: ""                # blank: no level, so the settings decide. Otherwise one of the levels in speck/config.yml, such as quick, balanced or deep
builder: ""              # blank: the builder your settings give when the build starts
builder_model: ""        # blank: your settings' builder_model, given only to the builder they name
builder_effort: ""       # blank: your settings' builder_effort. Otherwise low | medium | high | xhigh | max
reviewer: ""             # blank: the reviewer your settings give when each review round starts
reviewer_model: ""       # blank: your settings' reviewer_model (blank there too: the reviewer's default)
reviewer_effort: ""      # blank: your settings' reviewer_effort. Otherwise low | medium | high | xhigh | max
source: ""               # e.g. speck/ideas/2026-10-08-csv-export.md
after: []                # ticket ids that must be done first
created: 2026-12-18
started: "2026-12-18T22:35:30.539Z"
approved: "2026-12-18T22:38:27.060Z"
finished: "2026-12-18T22:41:56.485Z"

---
# 0786 · Make the 0721 board check test pass whatever the date

**Status:** ✅ done

## Problem
On main, the test "0721 AC1: a second board check with nothing changed reads no done or cancelled ticket's build log and starts no git for them" (test/run-reads-0721.test.mjs) fails every time, with "the first check asks git about the done ticket with a Foreman choice". It's in the tests each ship waits for, so no ticket can ship. The first one stopped was 0783, whose change has nothing to do with it.

## Outcome
The test passes on main whatever the date, so tickets can ship again.

## Acceptance criteria
1. "0721 AC1" passes on main today, and with the clock set a year ahead.
2. It still fails if a second board check with nothing changed starts git for a done ticket or reads its build log again.
3. Every other test in test/run-reads-0721.test.mjs still passes.

## Out of scope
- The unsteady 0476 swipe tests, which have a note in the inbox.
- What speck does: only the test changes.

## Notes
- Shown on 18 December 2026: it fails on main at 5efe0001, and passes there with the clock set to 27 November 2026. Its ticket's Foreman choice is dated 2026-11-24, and the board asks git only about choices from the last 7 days.
- `speck ship` told 0783 that main's tests pass, though this one fails there when run: it reused the pass recorded for the same code on 27 November 2026, when the date still fitted. Changing that reuse isn't part of this ticket.
- 0783 also carries an inbox note about this test, which this ticket covers.
- Failing before this build: none (the recorded result is the full suite's pass on 27 November 2026; run today, 0721 AC1 fails, as this ticket says).
- Self-check: the copy of the code the AC2 tests break on purpose was missing `skills/`, so they failed for the wrong reason; each now checks for its own failure message.

## In plain words
Nothing changes in how speck works. One of its own tests had a fixed date in it, so it began failing once that date was more than a week old, and that stopped every ticket from shipping. The test now uses today's date whenever it runs.

To see it, ship a waiting ticket: this test no longer stops it. The test has also been tried with the clock a year ahead, and it still catches the problem it was written for.

Worth keeping an eye on: speck can still say main's tests pass because of an old result. That's saved to the inbox as its own idea.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): approve.

## Delivery log
- Review rounds: 1
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 79,138
- Elapsed since build started: 3 min
- Changed lines: 0 (limit 5000)
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
Follow-ups:
- Saved to the inbox: don't trust an old test pass when shipping (speck/ideas/2026-12-18-don-t-trust-an-old-test-pass-when-shipping.md).
- The inbox note about this test, speck/ideas/2026-12-18-stop-the-0721-board-check-test-failing-as-time-passes.md in the worktrees of 0783 and 0784, is covered by this ticket and can be closed once they ship.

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
    "reviewed_sha": "2847b4200bcf20d860468fce5700dd50505558fc",
    "session": "fresh",
    "thread_id": "01a28b4d-b41f-7e13-a670-48a341f2c6d8",
    "builder_response": "- Tests run: test/run-reads-0786.test.mjs test/run-reads-0721.test.mjs (with `--related`, which added no other file, plus the commands.checks files): 152 passed, 0 failed, 3 skipped.\n- The fix is in test/run-reads-0721.test.mjs: the Foreman choice in its ticket is dated by the clock when the test runs, not 2026-11-24. Nothing speck does has changed.\n- test/run-reads-0786.test.mjs runs the 0721 file with the clock a year ahead (AC1, AC3), and runs 0721 AC1 against a temporary copy of the code with each cache turned off, checking that it fails with the matching message (AC2).\n",
    "seconds": 22,
    "usage": {
      "input_tokens": 78662,
      "cached_input_tokens": 47980,
      "cache_write_input_tokens": 0,
      "output_tokens": 476,
      "reasoning_output_tokens": 12
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 30682,
      "cached": 47980,
      "write": 0,
      "output": 476
    },
    "cost_usd": 0.070922,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-18T22:37:56.796Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "test/run-reads-0721.test.mjs dates decidedNotes from the current clock. The recorded output confirms 0721 AC1 passes today; test/run-reads-0786.test.mjs also passes the complete 0721 file with Date advanced by 365 days."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "The two 0786 AC2 tests separately disable cachedShipped and cachedBuildExit in temporary copies. Both confirm 0721 AC1 fails with the specific repeated-git or repeated-log-read assertion message; both passed in the recorded output."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "/tmp/speck-0786-tests.txt records all six 0721 tests passing. The 0786 future-clock test also runs the entire 0721 file and requires a successful exit without failing tests."
      }
    ],
    "findings": [],
    "escalation_question": "",
    "summary": "The test now uses a current date instead of a fixed November date, so its setup remains valid as time passes. Checks pass today and a year ahead, and deliberate cache regressions still trigger the intended failures. Product behaviour is unchanged."
  }
}
```

</details>
