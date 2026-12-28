---
id: "0801"
title: "Let watch: decide allow more review rounds"                # one outcome, no "and"
status: done            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 1              # 1 (highest) to 5, or 0 on a fix ticket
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
started: "2026-12-28T20:12:16.959Z"
waited_seconds: 2095
approved: "2026-12-28T21:00:28.884Z"
finished: "2026-12-28T22:09:10.623Z"

---
# 0801 · Let watch: decide allow more review rounds

**Status:** ✅ done

## Problem
With `watch: decide`, speck takes every low-risk recommendation except one: at the review limit it always waits for the user to press "Allow 2 more review rounds". The user always presses it. On 28 December 2026 a low-risk ticket in another project waited over six hours for that press, then was approved in the next round.

## Outcome
With `watch: decide`, a low-risk ticket that runs out of review rounds gets more without waiting for the user.

## Acceptance criteria
1. With `watch: decide`, speck takes the recommendation of a low-risk ticket blocked with `Review limit: yes`, as it takes any other. When it does, the ticket's Notes say speck allowed 2 more review rounds, and `speck next`, `speck review` and `speck record` accept those rounds as they do after the user's answer.
2. These count towards the 3 recommendations speck may take for one ticket. After the third, or when the ticket isn't low risk or its question has no recommendation, the question waits for the user, as today.
3. A ticket speck will take at the review limit doesn't count under Needs you. The review pack and review log say speck allowed the rounds, not the user.
4. With `off`, `tell` or `fix`, a question at the review limit still waits for the user.
5. The brief's Max rounds reached line and what it says of `watch: decide` match this. No test that passed before this change fails, except those of 0680 that check `decide` never takes such a question, which are changed to check criteria 1 and 2.

## Out of scope
- Changing `limits.max_review_rounds` or its default.
- A repeated disagreement between builder and reviewer, and merge rounds.

## Notes
- Asked for by the user on 28 December 2026: "These sorts of decisions shouldn't be coming to me". It reverses 0680's third criterion for `decide` only.
- 0680 feared speck resuming a build that could only block again. That no longer happens once taking the recommendation allows the rounds, and the cap of 3 stops an endless loop.
- `atReviewLimit` and `decidable` in `scripts/foreman.mjs`, the refusal in `goWith` in `scripts/go-with.mjs` and `allowedLine` in `scripts/review-limit.mjs` hold today's rule. `scripts/run.mjs` and `scripts/ship.mjs` are at their 600-line limit.
- Relies on nothing outside this repo.
- Overlap check, 28 December 2026: 0680 (done) set the rule this changes. No open ticket or idea covers it.
- Failing before this build: not checked
- Self-check: no changes
- speck (2026-12-28 21:00 UTC) told you: Nothing is wrong with this build: it worked for about 13 minutes, then sat stopped for 35 minutes, first until the Codex reviewer's usage limit reset at 20:51 UTC and then until a build slot came free. It resumed at 20:59 UTC and its first review round is now running, so you don't need to do anything. The 47 minutes counts that wait as build time. Why: The logs show the build ended normally at 20:24 UTC on the reviewer's limit and resumed at 20:59, after other builds had held both slots past the reset; the full suite failure on main didn't hold it up, and already has its own fix ticket, 0804.

## In plain words
When a build runs out of review rounds, it stops and asks what to do. With watch set to decide, speck now goes with the build's recommendation itself on a low-risk ticket, and the ticket gets 2 more review rounds straight away instead of waiting for you.

To see it, set watch to decide. The next low-risk ticket that runs out of rounds carries on without appearing under Needs you, its notes say speck allowed the rounds, and its review pack marks them as rounds speck allowed.

Keep in mind that each extra pair of rounds uses more of your reviewer's allowance. speck makes at most 3 such choices for one ticket, then asks you. High-risk tickets, and every other watch setting, still wait for you as before.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): approve.

## Delivery log
- Review rounds: 1
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 310,493
- Elapsed since build started: 48 min
- Changed lines: 105 (limit 5000)
Follow-ups: none.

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
    "reviewed_sha": "b247d1ee59aff7e6768e8630aa969a9ee21f65fe",
    "session": "fresh",
    "thread_id": "01a2be73-d11c-7332-a3e0-88c138924679",
    "builder_response": "- Tests run: test/review-limit-0801.test.mjs test/review-limit-0680.test.mjs, with --related, which also ran every test file naming a changed file. All passed.\n- A round speck allowed is saved with `allowed: \"speck\"` in its meta. One the user allowed keeps `allowed: true`, so rounds saved before this read as before.\n- The watch agent's `decide` and `leave` on a check in the app also accept a review-limit question with watch: decide, as they do any other, and note the same line. The brief's `speck watch` row said it refuses there, so that clause was removed.\n- With watch: decide, `speck run` no longer says why a review-limit question waits unless the cap of 3 stops it. Other questions already behave so.\n",
    "seconds": 31,
    "usage": {
      "input_tokens": 309549,
      "cached_input_tokens": 238021,
      "cache_write_input_tokens": 0,
      "output_tokens": 944,
      "reasoning_output_tokens": 76
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 71528,
      "cached": 238021,
      "write": 0,
      "output": 944
    },
    "cost_usd": 0.1762981,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-28T21:00:21.852Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "goWith and foremanAction add the speck allowance Notes line. review-limit.mjs nextRound supplies the allowance to review and record. Passing 0801 AC1 tests exercise automatic selection, Notes, next, review and record."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "goWith and cantDecide enforce low risk and MAX_DECIDED using choseCount. The passing 0801 AC2 test exercises taking the third recommendation and refusing further choices, high risk and missing recommendations."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "foremanFacts uses decidable and the recommendation count to set foreman_will. nextRound preserves allowed: \"speck\"; pack.mjs and close.mjs render its attribution. Passing 0801 AC3 tests cover Needs you, mixed attribution, the review pack and review log."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "foremanFixQueue leaves review-limit questions untouched outside decide; goWith refuses automatic allowance there. The passing 0801 AC4 test checks off, tell and fix, and the app-check test checks the agent's refusal with fix."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "The brief's Max rounds reached passage and watch: decide description document automatic two-round allowances and the three-recommendation cap. The document test checks setting and Notes-line facts. Reported related tests passed: 3,656 passes, zero failures; the changed 0680 test retains fix's refusal coverage."
      }
    ],
    "findings": [],
    "escalation_question": "",
    "summary": "Low-risk tickets can now receive two more review rounds automatically with watch: decide. These decisions count towards the existing cap of three, and the review records correctly credit speck. Other watch modes still wait for the user. The tests cover the main paths and safeguards; no blocking concerns found."
  }
}
```

</details>
