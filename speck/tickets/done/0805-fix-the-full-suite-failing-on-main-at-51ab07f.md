---
id: "0805"
title: "Fix the full suite failing on main at 51ab07f"                # one outcome, no "and"
status: done            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 0              # 1 (highest) to 5, or 0 on a fix ticket
size: S                  # S | M  (L is never ready; split it)
risk: low                # low | high (auth, payments, data deletion, migrations, infra, secrets)
kind: code               # code | task (what the build does: changes the project's code, or does a task and leaves its result in outputs/)
type: fix                 # blank | bug (a ticket that fixes a defect) | fix (fixes a broken base branch, at priority 0)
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
started: "2026-12-28T22:26:44.179Z"
approved: "2026-12-28T23:21:44.538Z"
finished: "2026-12-28T23:46:52.831Z"

---
# 0805 · Fix the full suite failing on main at 51ab07f

**Status:** ✅ done

## Problem
The full suite fails on main at commit 51ab07f (51ab07f4c5a2d90f7bcc2b13b7e68822cbba385a). Failing tests:
- 0622 AC1 AC2 AC3: a build that hit the limit while speck run was off is waited out when it starts, and holds new work too

## Outcome
The full suite passes on main again.

## Acceptance criteria
1. Each of these tests passes on main again: 0622 AC1 AC2 AC3: a build that hit the limit while speck run was off is waited out when it starts, and holds new work too.
2. No test that passed before this change fails.

## Out of scope
- Changes the failing tests don't need.

## Notes
<!-- Constraints, links and decisions. Optional. -->
- Failing before this build: none (the recorded result is a pass; the full run of 51ab07f failed on the test in the Problem, which fails by chance)
- Cause: a race in speck, not only in the test. `speck run` reads the limit twice in one check: to carry on stopped builds, then to launch ready tickets. When the limit ended between the two, new work took the slot first. New work now waits until a check has ended the wait. In scratch copies without the fix the order swapped in 2 of 5 runs; with it, 21 of 21 runs of the failing test pass.
- The failing test also uses a session name of its own now: another run of it at the same time on this machine was taken for its build, seen while looking into this.
- Self-check: dropped a first fix that only loosened the test's order check, as it hid the race
- speck (2026-12-28 23:02 UTC) told you: The build is healthy but stuck waiting for a turn to run its tests. Its fix is written and committed, and the failing test passed 21 times out of 21 with it. Four times it queued for test workers for 8 minutes, gave up without running anything and queued again, which is about 32 of its 35 minutes. The workers were taken by full-suite runs of speck and carbon and by a carbon ticket's tests. It was queuing a fifth time when I looked, and its related tests and first review are still to come. Nothing needs doing: it carries on once enough workers are free. Why: The build's log shows four test runs in a row ending with 'Gave up this run's place in the queue after waiting 8 minutes', with 6 of the machine's 7 test workers in use when it named them and at least 2 needed, and main isn't stuck, as its latest full suite run, on 135a3e4a, passed.

## In plain words
When an agent's usage limit ends, speck run carries on the builds that stopped on it before it starts anything new. Now and then, if the limit ended at just the wrong moment, a new ticket could take the free slot first and the stopped build had to wait for it. New tickets now always wait until the stopped builds have had their turn.

This showed up as a test that failed by chance, and that test now passes steadily. There's nothing to see in the app, except that a new ticket may start one check later (about 5 seconds) after a limit ends.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): approve.

## Delivery log
- Review rounds: 1
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 180,007
- Elapsed since build started: 55 min
- Changed lines: 6 (limit 5000)
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
Follow-ups:
- None saved to the inbox.
- Tidy-up: the 0654 AC3 test still uses the fixed session name `off-session`. No test runs a process under that name any more, so it can't clash today, but a name of its own would be safer.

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
    "reviewed_sha": "baa366da21416f668f3b2eb31baf5dbfbeb5c639",
    "session": "fresh",
    "thread_id": "01a2bef5-1b68-75a3-af40-e6b1b8771455",
    "builder_response": "- Tests run: test/usage-limit-0805.test.mjs test/usage-limit-0622.test.mjs, with `speck test --related`, which also ran every existing test file naming a changed file, and the repo-wide checks.\n- Type fix: the failing test named in AC1 failed by chance. Its recorded failure is new work (`--session-id`) launched before the stopped build (`--resume`), with one build slot.\n- Cause: in one check, scripts/run.mjs calls `limits.check(tickets)` and later `limits.heldSays(...)` for each ready ticket, each comparing the clock with the wait's end. When the wait ended between them, new work took the slot. `heldSays` now holds until `check()` has cleared `carry_on`.\n- `holds` and `holdsBuild` are unchanged: they answer for the watch agent, stand-ins and builds being resumed, not for launching ready tickets. `standIns.pick` returns null when the agent is no longer held, and run.mjs then leaves the ticket waiting until the next check.\n- The 0805 test forces that timing and fails without the fix. The 0622 test's order assertions are unchanged; only its session name is now its own (`ownSession`), as speck finds sessions across the whole machine.\n- Repeats of the 0622 test: 21 of 21 passed with the fix; without it the order swapped in 2 of 5.\n",
    "seconds": 33,
    "usage": {
      "input_tokens": 179274,
      "cached_input_tokens": 144139,
      "cache_write_input_tokens": 0,
      "output_tokens": 733,
      "reasoning_output_tokens": 23
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 35135,
      "cached": 144139,
      "write": 0,
      "output": 733
    },
    "cost_usd": 0.0920139,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-28T23:21:36.412Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "The named 0622 test passed in /tmp/speck-0805-tests.txt, retaining its resume-first assertions. test/usage-limit-0805.test.mjs also passed: it forces the reset between check() and heldSays(), verifies new work stays held, and confirms the stopped build resumes first. scripts/usage-limit.mjs implements that hold until checkAgent() clears carry_on."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "The related test run recorded 330 passes, four skips and zero failures across 334 tests. The branch changes only the usage-limit hold, the affected test's session isolation, a focused regression test and ticket records. Existing order assertions remain intact. The whole-suite check remains required at ship."
      }
    ],
    "findings": [],
    "escalation_question": "",
    "summary": "The fix prevents new work taking a stopped build’s slot when a usage limit expires between checks. The original test and a focused timing regression test pass, with no failures in the related tests. No blocking concerns found."
  }
}
```

</details>
