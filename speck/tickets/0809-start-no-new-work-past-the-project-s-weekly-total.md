---
id: "0809"
title: "Start no new work past the project's weekly total"                # one outcome, no "and"
status: reviewing            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 2              # 1 (highest) to 5, or 0 on a fix ticket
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
after: []                # ticket ids that must be done first
created: 2026-12-29
started: "2026-12-29T06:04:49.403Z"

---
# 0809 · Start no new work past the project's weekly total

**Status:** 🔍 reviewing

## Problem
The director's page says the most the whole project may cost in any seven days, but nothing holds the project to it. Each initiative has a cap of its own, and those can add up to more than the total. Work outside any initiative has no cap at all.

## Outcome
While the director is on, speck starts no new work once the project has cost its weekly total.

## Acceptance criteria
1. speck works out what the whole project cost in the last seven days: every ticket's builds, review rounds and other runs that `speck spend` counts, in an initiative or not, including those saved only in a ticket's worktree, and every initiative's owner rounds, whatever that initiative's status. Each cost counts once. `speck director` prints it beside the weekly total.
2. While the `director` setting is `on` and that cost has reached the `weekly_total` on the page as committed on the base branch, `speck run` starts no build of a ready ticket, whoever set it ready and whatever its priority, and no owner's round, and `speck owner ready` refuses, changing nothing. A build that has started carries on to the end, its reviews and any resume included, and an approved ticket still ships.
3. Everything held says why: a ready ticket's wait in `speck status --json`, what `speck run` prints, `speck owner ready`'s refusal, and a line in `speck status`. Each gives the cost, the total and when enough of the cost is over seven days old for work to start again. It then starts by itself.
4. With the director `off`, or no `weekly_total` above 0 on the committed page, nothing is held by it. Any other problem with the page doesn't lift the hold. An initiative's own budget holds its work as it does now, and when both hold a ticket, both reasons are given.
5. When some of the week's work has a cost speck doesn't know, `speck director` says the cost is at least the known part, and only the known part counts towards the hold. No test that passed before this change fails.

## Out of scope
- Moving limits between initiatives within the total, and warning before the total is reached: later tickets.
- Stopping a build that's under way, or refusing `speck start` or `speck initiative round` when the user runs it themselves.
- Showing the project's cost against its total in the panel, beyond the wait a held ticket already shows there.

## Notes
- The director may later move limits inside the total, so the total has to be held by the code and not by its instructions. That's why this comes before anything that moves a limit.
- The nearest code is `scripts/budget.mjs` (0795): `costsOf` and `budgetView` count one initiative's cost and work out when it clears, `withBudgetWaits` gives a held ticket its wait, and `ownWait` in `scripts/run.mjs` reads that. `directorView` in `scripts/director.mjs` reads the committed page. `scripts/director.mjs` imports `scripts/owner-ready.mjs`, which imports `scripts/budget.mjs`, so a module of its own avoids a circle.
- `scripts/run.mjs` and `scripts/speck.mjs` are at the 600-line limit (0078).
- Off by default: a project that hasn't turned the director on sees no change.
- In `docs/brief.md`, change only what this makes untrue, such as the sentence saying a project can so far only turn the director on and write its page. 0808 and 0807 change that section too.
- Amounts in the tests are made up.
- Made by the owner of initiative "director" in its round of 2026-12-29 06:04 UTC.
- Set ready by the owner of initiative "director" under its standing approval (2026-12-29 06:04 UTC).
- Failing before this build: none
- `scripts/director-page.mjs` holds the page's reading, moved unchanged out of `scripts/director.mjs`, so `scripts/weekly-total.mjs` can read it without a circle of imports.
- A build or review round that left no usage at all counts as a cost speck doesn't know, though `speck spend` leaves it out.
- Self-check: a build whose cost `speck spend --backfill` has found no longer counts as unknown; `speck owner budget`, a round's brief and an owner's waiting round also say when the total holds, so none of them says work can start when it can't.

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
    "reviewed_sha": "1d53ec2ecdf03fdb4bf6dc7a9f1c21a2980a0e94",
    "session": "fresh",
    "thread_id": "01a2c074-260a-77a1-86d0-768e0d295ac6",
    "builder_response": "- Tests run: test/weekly-total-0809.test.mjs, with `speck test --related`, which also ran every existing test file naming a file this branch changed (3849 tests, 0 failed).\n- `scripts/director-page.mjs` is code moved unchanged out of `scripts/director.mjs`, to avoid an import circle.\n- A held ticket's wait is in the existing `budget_wait` field, with the existing `budget` kind, so the panel shows it with no change there.\n",
    "seconds": 53,
    "usage": {
      "input_tokens": 412689,
      "cached_input_tokens": 342367,
      "cache_write_input_tokens": 0,
      "output_tokens": 1496,
      "reasoning_output_tokens": 156
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 70322,
      "cached": 342367,
      "write": 0,
      "output": 1496
    },
    "cost_usd": 0.1898407,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-29T06:20:19.985Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "changes_requested",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "weekly-total.mjs costsOf uses spendParts and saved owner rounds. Passing AC1 tests cover ticket costs, worktree rounds, deduplication, inactive initiatives and director output."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "statusData supplies the budget wait checked by run.mjs ownWait; ownerQueue and ownerReady check projectHold. Passing AC2 tests exercise ready builds, owner rounds, refusal and an existing build's resume. Shipping remains outside the hold."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "projectHold supplies amounts and clearance time to status, ownerReady and totalWatch. Passing AC3 tests cover these messages and automatic scheduling after the hold lifts."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "projectHold checks directorOn and the committed weekly_total independently of other page problems. Passing AC4 tests cover disabled or invalid totals, uncommitted changes and combined initiative/project reasons."
      },
      {
        "id": 5,
        "status": "fail",
        "evidence": "The supplied run reports zero failures, and AC5 tests cover several unknown costs. However, costsOf drops a build with a builder object containing zero or null tokens and no known cost, so director output can omit the required 'at least' qualification."
      }
    ],
    "findings": [
      {
        "id": "F1",
        "severity": "blocking",
        "file": "test/weekly-total-0809.test.mjs:244",
        "issue": "The added brief test checks an exact prose phrase, 'Nothing enforces the weekly total'. This is a document wording assertion prohibited by the review rules.",
        "suggested_fix": "Remove this wording assertion. Verify the explanatory prose by review and retain behavioural tests for enforcement.",
        "state": "open"
      },
      {
        "id": "F2",
        "severity": "blocking",
        "file": "scripts/weekly-total.mjs:34",
        "issue": "Unknown builds are missed when their run record has a builder object but no known cost and no positive token count. For example, builder: {tokens: 0, cost_usd: null} is removed by the parts filter, and the fallback excludes it because rec.builder exists. A result reporting zero usage can produce this shape. The project's cost is then presented as fully known, contrary to criterion 5 and the ticket's explicit treatment of builds with no usage.",
        "suggested_fix": "Identify unknown builds by their missing cost rather than the absence of a builder object, preserving session deduplication and backfill handling. Add a regression test for a completed build with zero reported tokens and unknown cost.",
        "state": "open"
      }
    ],
    "escalation_question": "",
    "summary": "The weekly spending hold works across the main scheduling paths, and the supplied tests report no failures. Two fixes are needed: some builds with unknown costs are presented as fully accounted for, and one test depends on the brief's exact wording."
  }
}
```

</details>
