---
id: "0795"
title: "Pace an initiative's owner by the usage allowance left"                # one outcome, no "and"
status: done            # draft | ready | building | reviewing | blocked | approved | done | cancelled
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
after: ["0794"]                # ticket ids that must be done first
created: 2026-12-20
started: "2026-12-20T22:56:58.488Z"
approved: "2026-12-20T23:09:51.350Z"
finished: "2026-12-20T23:13:16.834Z"

---
# 0795 · Pace an initiative's owner by the usage allowance left

**Status:** ✅ done

## Problem
An owner with a standing approval can keep creating and starting work until the user's usage allowance is gone, leaving nothing for the user's own work or for other initiatives.

## Outcome
An initiative has a budget: its owner sees what is left, and speck holds the initiative's work when its budget or the usage allowance is used up.

## Acceptance criteria
1. An initiative has `budget.weekly_cost` (the most its work may cost in the last seven days, at the price table's rates; blank: no cap; its work is every ticket linked to it, whoever created it or set it ready, and every round) and `budget.hold_above` (a percentage: the initiative starts no new work while the weekly usage window of its owner's agent or of the builder is above it; blank: no hold). Each is changed with `speck initiative set` and listed in `settings`.
2. A round's brief gives the owner, and `speck owner budget` prints: each of those agents' usage windows with the share used, when each resets and how old the reading is; the initiative's cost in the last seven days against its cap; and its average cost for a shipped ticket.
3. While an initiative is over its cap or held by `budget.hold_above`, `speck owner ready` refuses, saying which and when it clears, and `speck run` starts no round for it and no build of any of its tickets, whoever set them ready: each stays ready and says what it waits for. A ticket of no initiative is never held by a budget.
4. When an agent's usage can't be read, or its latest reading is over a day old, `budget.hold_above` holds nothing, the cost cap still applies, and `speck status` says the usage is unknown.
5. `speck status --json` gives each initiative `budget`: the cost so far, the cap, whether it is held, why, and when it clears. `speck status` and `speck initiative show` say the same in a line. The budget is documented with an example, and no test that passed before this change fails.

## Out of scope
- A budget across all initiatives together.
- Changing how usage is read from each agent.
- Stopping a build that has already started.

## Notes
- A budget covers all of an initiative's work, whoever created it (the user's decision, 20 December 2026).
- Usage windows come from what `speck agents` already reads for each agent, so they count everything that agent has done on the user's account, not only this initiative's work.
- Cost is what speck already records for each ticket's build and review, plus each round's.
- A held ticket's wait is shown the way a ticket waiting on `after:` is shown.
- speck (2026-12-20 22:38 UTC) resumed its build: Run speck start 0795 again. Ticket 0794, which it waits for, is now approved, so if speck start accepts it, build 0795 as normal. If speck start still refuses, change nothing and end, saying exactly what it said.. Why: The build was started while 0794, which this ticket must follow, was still in review, so speck refused to begin it and nothing was changed; 0794 has since been approved, so the build can now start by itself.
- Failing before this build: none
- Self-check: `speck check` now names a budget value put in by hand that can't be read (it held nothing silently before), with a test.
- Pictures: none needed: the panel and pages are unchanged; the budget shows in `speck status`, `speck initiative show`, `speck owner budget` and `speck status --json`.

## In plain words
An initiative can now have a budget, so its owner can't use up your whole allowance. You can cap what its work may cost in a week, and hold it while your agents' weekly usage is above a share you choose. While it's held, its owner can't set tickets ready, and speck run starts no round of it and builds none of its tickets: they stay ready and say what they're waiting for. Builds already running carry on, and tickets of no initiative are never held.

To see it, give an initiative a cap with `speck initiative set <id> budget.weekly_cost 20` and a hold with `speck initiative set <id> budget.hold_above 80`, then run `speck owner budget <id>` or `speck status`. The owner sees the same in each round's brief.

Worth keeping an eye on: the hold reads the usage speck last saw for each agent, so when it has no reading, or only one over a day old, the hold does nothing (the cap still works) and `speck status` says the usage is unknown. The panel doesn't show the budget yet: ticket 0797 adds that.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): changes requested: F1 Budget enforcement reads different ticket data from status.
Round 2 (codex): approve.

## Delivery log
- Review rounds: 2
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 433,453
- Elapsed since build started: 13 min
- Changed lines: 244 (limit 5000)
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
- Follow-ups (Delivery log only):
  - Showing the budget in the panel: skipped as a note, as ticket 0797 already covers it.
  - The hold checks the settings' builder (`builder` in speck/config.yml), not a ticket's own builder or level's.
  - Raising `budget.weekly_cost` or `budget.hold_above` isn't refused from the watch agent or a build, as widening `owner.ready`'s limits is (an owner's round can't change settings at all).
  - The tests were written alongside the code rather than strictly first.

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
    "reviewed_sha": "4f137b92259c8dd49c4375be0c8691859f123233",
    "session": "fresh",
    "thread_id": "01a295b5-5698-73b2-9c2f-5b6dd85f5a81",
    "builder_response": "- Tests run: test/budget-0795.test.mjs test/initiative-set-0791.test.mjs test/initiative-standing-0792.test.mjs test/initiatives-0788.test.mjs (and the commands.checks files, which speck test runs with them). Before this, `speck test --related test/budget-0795.test.mjs` ran 3407 tests: 3 failed because of this change (0791 AC4 and 0788 AC3 list every initiative setting and field exactly, and now include the two budget settings and `budget`; 0792 AC3 passed tickets without raw text, which budget.mjs now handles). Those three files pass now.\n- Design: the budget lives in scripts/budget.mjs. `budgetView` sums the recorded cost (spendParts of each linked ticket, as speck spend counts them, plus the owner's rounds' cost_usd) that ended in the last seven days, and reads usage from readUsage (what `speck agents` shows). The hold is applied in four places: `speck owner ready` (owner-ready.mjs), speck run's round queue (owner-round.mjs ownerQueue), speck run's build starts (run.mjs ownWait, via each ticket's `budget_wait` in `speck status --json`, which withBudgetWaits sets), and the owner's `waiting` in its view.\n- \"at the price table's rates\" in AC1: the cost used is what speck already records for each build, review round and round, per the ticket's Notes (\"Cost is what speck already records\"); Codex and Cursor builds are priced from the price table there, Claude Code's from its own total_cost_usd.\n",
    "seconds": 37,
    "usage": {
      "input_tokens": 281751,
      "cached_input_tokens": 213012,
      "cache_write_input_tokens": 0,
      "output_tokens": 1238,
      "reasoning_output_tokens": 217
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 68739,
      "cached": 213012,
      "write": 0,
      "output": 1238
    },
    "cost_usd": 0.1711592,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-20T23:07:35.679Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "changes_requested",
    "criteria": [
      {
        "id": 1,
        "status": "fail",
        "evidence": "Settings are covered by the passing AC1 test, but ownerQueue and ownerBudget supply listTickets(base checkout) to budgetView, omitting review costs recorded in active ticket worktrees."
      },
      {
        "id": 2,
        "status": "fail",
        "evidence": "The passing AC2 test covers costs stored in one checkout. ownerBrief/budgetOfBrief and ownerBudget omit active worktree review rounds, so their reported cost can be lower than statusData's."
      },
      {
        "id": 3,
        "status": "fail",
        "evidence": "ownerQueue and ownerReady can permit new work after worktree review costs exhaust the cap. Existing AC3 tests exercise single-checkout costs and the budgetWait helper, without exercising an actual build-start decision."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "agentUsage ignores missing readings and readings over a day old. The passing AC4 test verifies unknown usage reporting and continued cost-cap enforcement."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "Passing AC5 tests cover JSON fields, status/show lines and documented setting names and example values. Reported tests have no failures; whole-suite verification remains the ship check."
      }
    ],
    "findings": [
      {
        "id": "F1",
        "severity": "blocking",
        "file": "scripts/owner-round.mjs",
        "issue": "Budget enforcement reads different ticket data from status. ownerQueue passes listTickets(at), and ownerReady, ownerBudget and budgetOfBrief likewise read only their checkout. Completed review rounds are saved in the ticket's build worktree by saveRound. Until shipping brings those records onto the base branch, these paths omit their costs. Status can therefore report the initiative held while its owner starts another round or sets another ticket ready.",
        "suggested_fix": "Use a shared ticket reader that overlays active worktree tickets, as statusData and speck spend do, for every budget calculation. Add a regression with a linked ticket whose completed review costs exist only in its worktree: verify consistent totals, round suppression and owner-ready refusal. Also exercise the build-start hold through the scheduling path.",
        "state": "open"
      }
    ],
    "escalation_question": "",
    "summary": "The budget settings and displays are implemented, and the reported tests pass. However, the owner can miss review costs from work still awaiting shipment and continue starting work after its budget is exhausted. That needs fixing before approval."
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
    "reviewed_sha": "024780dafaf6d55edcee30febdb4f088f1aa4478",
    "session": "continued",
    "thread_id": "01a295b5-5698-73b2-9c2f-5b6dd85f5a81",
    "builder_response": "- Tests run: test/budget-0795.test.mjs test/initiative-set-0791.test.mjs test/initiative-standing-0792.test.mjs test/initiatives-0788.test.mjs (with the commands.checks files)\n- F1: fixed. scripts/budget.mjs has budgetTickets(repo, cfg), which reads the tickets as statusData's statusTickets does: listTickets overlaid with ticketsElsewhere, so a ticket being built in another worktree is read from there, with the review rounds saved in it. ownerQueue (owner-round.mjs), the brief (budgetOfBrief), ownerReady and ownerBudget (owner-ready.mjs) all use it now; statusData and speck initiative show already passed the overlaid tickets. New test \"0795 AC3 F1: a review round saved only in its ticket's worktree counts…\" puts a $6 round only in a real worktree's copy of a linked ticket, with a $5 cap, and checks status's cost and hold, speck owner budget, the brief, that ownerQueue launches no round, and that speck owner ready refuses. New test \"0795 AC3 F1: speck run builds no ticket of a held initiative…\" starts a real speck run with a stand-in build command, a ready ticket of a held initiative and a ready ticket of none: only the second is built, and speck run's record says the first waits, with kind budget and why.\n",
    "seconds": 21,
    "usage": {
      "input_tokens": 431586,
      "cached_input_tokens": 355783,
      "cache_write_input_tokens": 0,
      "output_tokens": 1867,
      "reasoning_output_tokens": 217
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 7064,
      "cached": 142771,
      "write": 0,
      "output": 629
    },
    "cost_usd": 0.0346951,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-20T23:09:26.527Z"
  },
  "verdict": {
    "round": 2,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "initiative-settings.mjs defines both editable budget settings. budgetView counts linked ticket spend and owner rounds; budgetTickets now includes worktree review records. Passing AC1 and F1 regression tests cover these paths."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "ownerBudget and budgetOfBrief use budgetTickets and budgetText. Passing AC2 and worktree regression tests verify usage windows, reading age, resets, cost against cap and shipped-ticket average."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "ownerReady and ownerQueue enforce budgetView's hold; run.mjs checks budgetWait before launch. Passing AC3 tests cover cost and usage holds, worktree review costs, refusal and clearance messages. The new real speck run test verifies that a held ticket waits while an unrelated ticket builds."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "agentUsage treats absent or day-old readings as unknown without imposing a usage hold. The passing AC4 test verifies status reporting and independent cost-cap enforcement."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "Passing AC5 tests cover JSON budget fields, status/show lines and the documented example. The supplied run reports 191 passed, zero failed and three skipped; whole-suite verification remains the ship check."
      }
    ],
    "findings": [
      {
        "id": "F1",
        "severity": "blocking",
        "file": "scripts/budget.mjs",
        "issue": "Owner budget calculations previously omitted completed review costs held in ticket worktrees.",
        "suggested_fix": "Completed: budgetTickets overlays worktree tickets for all affected owner paths. Passing regression tests cover worktree costs and actual build scheduling.",
        "state": "resolved"
      }
    ],
    "escalation_question": "",
    "summary": "The budget now consistently counts review costs before work ships. Tests verify that exhausted budgets prevent new owner rounds, ready approvals and builds, while unrelated tickets can proceed. The previous blocking issue is resolved."
  }
}
```

</details>
