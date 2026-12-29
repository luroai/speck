---
id: "0813"
title: "Keep enough test workers free for a small test run to start on an 8-core machine"                # one outcome, no "and"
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
source: "speck/ideas/done/2026-12-28-let-small-test-runs-start-beside-whole-suites.md"               # e.g. speck/ideas/2026-10-08-csv-export.md
after: []                # ticket ids that must be done first
created: 2026-12-29
started: "2026-12-29T20:05:04.696Z"
approved: "2026-12-29T20:09:21.196Z"
finished: "2026-12-29T20:38:31.748Z"

---
# 0813 · Keep enough test workers free for a small test run to start on an 8-core machine

**Status:** ✅ done

## Problem
On an 8-core machine, a build's quick check of its own test files can't start while whole suites are running. The machine shares 7 test workers and speck keeps back a fifth of them, rounded down, for small runs: that's 1, but a small run of two or more files needs 2. So it waits 8 minutes, gives up without running a test, and queues again. 0811 lost about 32 of its 38 minutes this way, and 0802 over an hour. Machines sharing 5 to 9 test workers all have the fault.

## Outcome
On a machine sharing 5 to 9 test workers, a small test run can start while whole suites hold all the workers they're allowed.

## Acceptance criteria
1. With a budget of 5, 6, 7, 8 or 9 test workers, whole suites and the full suite on the base branch never hold so many between them that fewer than 2 are left for small runs.
2. With a budget of 7, a small run of two or more files starts at once with 2 workers when no other small run is going, both beside whole suites holding all they may and while another whole suite waits its turn.
3. With each budget from 5 to 9, a whole suite, a ship's run and the full suite on the base branch each still start when nothing else is running, and a ship that comes while the base branch's full suite runs still starts beside it.
4. With a budget under 5, or of 10 or more, every kind of run gets the same number of workers as before this change.

## Out of scope
- A paused build holding its place at the front of the queue: `speck/ideas/2026-12-29-let-test-runs-pass-a-paused-build-in-the-queue.md`.
- A second small run starting while another holds the workers kept back. It still waits for that one.
- The 8-minute limit, the order runs go in, `machine_test_workers`, and which runs count as small.
- `docs/brief.md`: this changes no workflow, command or setting (see `AGENTS.md`).

## Notes
- The cause is `reserveOf` in `scripts/test-workers.mjs`, `Math.floor(budget / 5)`, against the `min` of 2 that `workerRequest` gives a small run. `bigShare`, `grantFor` and `fits` all follow from `reserveOf`, so keeping back at least 2 from a budget of 5 up should be the whole change. With 7, whole suites then share 5 rather than 6.
- Keeping back 2 was chosen over letting a small run start with 1, which would leave a build's check running one file at a time beside a suite.
- Criteria 1 to 4 can be tested by calling `workerRequest`, `grantFor` and `fits` directly, as `test/test-workers.test.mjs` does. Its budgets are 10 and 15, so its numbers shouldn't change.
- The comment at the top of `scripts/test-workers.mjs` should stay true.
- Main's tests aren't failing. This is a fix ticket because speck's watch agent wrote it after 0811 got stuck.
- Failing before this build: none
- Self-check: corrected the comment at the top of `scripts/test-workers.mjs`, which said some workers are always kept back; with a budget under 5 none are.

## In plain words
On an 8-core machine, a build's quick check of its own few test files can now start straight away while whole test suites are running. Before, it could wait 8 minutes, give up without running anything, and queue again. The same goes for any machine that shares 5 to 9 test workers between its runs. Smaller and larger machines behave as they did.

To see it, start a quick check while a whole suite is running on such a machine: it starts with 2 workers instead of saying it's waiting.

In exchange, a whole suite there gets one worker fewer than before (5 rather than 6 on an 8-core machine), so it may take a little longer. A second quick check still waits while another is using the workers kept back.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): approve.

## Delivery log
- Review rounds: 1
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 125,868
- Elapsed since build started: 4 min
- Changed lines: 19 (limit 5000)
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
- Follow-up, not saved to the inbox because it's only wording: `docs/brief.md` still says a fifth of the budget, rounded down, is always kept back for small runs. With a budget of 5 to 9 it's now 2, and under 5 it's none. The ticket put the brief out of scope.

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
    "reviewed_sha": "e71fb5e57d163c750f5d2e839534551ab67cbd33",
    "session": "fresh",
    "thread_id": "01a2c36b-8125-7651-8cc5-da0dbc09f634",
    "builder_response": "- Tests run: `speck test --related test/test-workers-0813.test.mjs`, which ran test/test-workers-0813.test.mjs, test/test-workers.test.mjs, test/suite-0229.test.mjs, test/suite-0233.test.mjs and the `commands.checks` files. None failed.\n- AC3 and AC4 also passed before the change: they guard behaviour that mustn't change. AC1 and AC2 failed before it.\n- `docs/brief.md` says a fifth of the budget, rounded down, is kept back. That's now incomplete for budgets of 5 to 9, but the ticket puts the brief out of scope, so it's left as it is and will be listed as a follow-up.\n",
    "seconds": 21,
    "usage": {
      "input_tokens": 125263,
      "cached_input_tokens": 86877,
      "cache_write_input_tokens": 0,
      "output_tokens": 605,
      "reasoning_output_tokens": 15
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 38386,
      "cached": 86877,
      "write": 0,
      "output": 605
    },
    "cost_usd": 0.0915097,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-29T20:09:13.044Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "scripts/test-workers.mjs: reserveOf keeps 2 workers back for budgets 5–9; grantFor and fits enforce the remaining shared limit. Passing test '0813 AC1' explores combinations of suites, ships and background runs."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "Passing test '0813 AC2' exercises grantFor with budget 7 and 5 workers held, confirming 2 workers for small runs of 2, 18 and 40 files, including when another suite waits. It also checks fits."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "Passing test '0813 AC3' checks each run type starts alone for budgets 5–9 and a ship receives a valid share beside the base branch's full suite."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "Passing test '0813 AC4' checks previous allocations for budgets 1–4 and 10–64. Code review confirms reserveOf is mathematically unchanged for every integer budget outside 5–9, and replacing literal 2 with SMALL_MIN preserves small-run requests."
      }
    ],
    "findings": [],
    "escalation_question": "",
    "summary": "The change keeps two workers available for small checks on machines sharing 5–9 workers. The tests exercise the allocation logic directly and all four criteria pass; the reported run had no failures. Other budgets retain their previous behaviour. The brief's outdated description remains an acknowledged follow-up, explicitly outside this ticket's scope."
  }
}
```

</details>
