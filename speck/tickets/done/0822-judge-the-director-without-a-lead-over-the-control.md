---
id: "0822"
title: "Judge the director without a lead over the control"                # one outcome, no "and"
status: done            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 2              # 1 (highest) to 5, or 0 on a fix ticket
size: S                  # S | M  (L is never ready; split it)
risk: low                # low | high (auth, payments, data deletion, migrations, infra, secrets)
kind: code               # code | task (what the build does: changes the project's code, or does a task and leaves its result in outputs/)
type: ""                 # blank | bug (a ticket that fixes a defect) | fix (fixes a broken base branch, at priority 0)
level: ""                # blank: no level, so the settings decide. Otherwise one of the levels in speck/config.yml, such as quick, balanced or deep
stream: ""               # blank: no work stream. Otherwise the id of one listed under streams: in speck/config.yml
initiative: "director"           # blank: no initiative. Otherwise the id of an active one in speck/initiatives/
builder: ""              # blank: the builder your settings give when the build starts
builder_model: ""        # blank: your settings' builder_model, given only to the builder they name
builder_effort: ""       # blank: your settings' builder_effort. Otherwise low | medium | high | xhigh | max
reviewer: ""             # blank: the reviewer your settings give when each review round starts
reviewer_model: ""       # blank: your settings' reviewer_model (blank there too: the reviewer's default)
reviewer_effort: ""      # blank: your settings' reviewer_effort. Otherwise low | medium | high | xhigh | max
source: ""               # e.g. speck/ideas/2026-10-08-csv-export.md
after: []                # ticket ids that must be done first
created: 2026-12-29
started: "2026-12-29T16:38:58.140Z"
approved: "2026-12-29T16:54:19.649Z"
finished: "2026-12-29T17:02:13.304Z"

---
# 0822 · Judge the director without a lead over the control

**Status:** ✅ done

## Problem
A version of the director passes only if it's 15 points ahead of a one-line brief with no guidance, the control. The control already gets 96% of the exam's calls right, so no version can pass, however good it is. The user nearly always takes the recommendation, so an exam where good guidance is far ahead on ordinary calls wouldn't be like their real decisions.

## Outcome
A version passes on what it gets right and on making no blocking mistake, not on how far ahead of the control it is.

## Acceptance criteria
1. `evals/director/bar.json` no longer has `leads_control_by`. Its four measures and their shares, its blocking mistakes and its three runs are unchanged.
2. A version clears the bar on a full exam run when it reaches every measure and makes no blocking mistake, as long as the newest full control run on the same cases doesn't do both itself. With no such control run, or a control that would pass too, it doesn't clear, and `run.mjs` says which.
3. `run.mjs` still prints how many points ahead of the control a version is, as information, without saying a number it needs.
4. `measure.mjs` gives the newest full exam run's share of right calls when that run clears the bar by criterion 2, and 0 otherwise. It judges results already saved the same way, whatever `clears_bar` they were saved with.
5. No exam or practice case, answer, version or `page.md` is changed, and no test that passed before this change fails.

## Out of scope
- Changing the exam, the practice set or any version of the director.
- Releasing the director.

## Notes
- The user agreed to this change to the bar on 2026-12-29, and to stopping 0818, which was to write a harder exam from decisions where they went against a recommendation: they can hardly remember one.
- Why the control must still fail: a bar that a brief with no guidance also clears would prove nothing. On today's exam it fails two parts: it made 6 blocking mistakes in three runs, and handed over 21 of the 24 questions only a person can settle, where the bar needs all of them.
- v5 sat today's exam on 2026-12-29, three runs: 144 of 150 calls right, level with the control, and 3 blocking mistakes to the control's 6. So it doesn't clear the changed bar either. The result is in the main checkout's `outputs/evals/v5-exam-2026-12-29T14-33-48-657Z.json`: this build adds it to `evals/director/results/`.
- The build doesn't need to open the exam cases. A test of the rules can use small made-up results.
- Failing before this build: none
- Self-check: a run with no answers at all now says so instead of asking for a control run that already exists, and the message about a missing control gives the command that makes a full one.
- "The same cases" keeps its meaning from before this change: the same exam and page, sat by the same model. A control run on another model isn't counted.
- v6 sat today's exam after this ticket was written: 147 of 150 calls right, every measure reached and no blocking mistake. By the new rule it clears the bar, so `measure.mjs` goes from 0 to 98 when this ships.
- 0814's test copies the evals' scripts by name, so `judge.mjs` was added to its list. Nothing it checks changed.
- Tests in this build ran with `node --test` directly, not `speck test --files`: a paused build in another project was first in the machine's line for small test runs, so every other small run waited behind it and gave up. The files were the ones `speck test --related` chose, with every file in `commands.checks`.

## In plain words
A version of the director now passes its exam on what it gets right and on making no blocking mistake. It no longer has to be 15 points ahead of a one-line brief with no guidance. That brief must still fail the same exam, because otherwise passing would prove nothing.

To see it, run the initiative's measure: it goes from 0 to 98, because the sixth version of the director's instructions already sat the exam and passes under the new rule. The fifth version still doesn't pass, as it made blocking mistakes. Its result is now kept with the others.

Worth keeping an eye on: the initiative's number is now above its target of 90, so its owner may move on towards the release. The director itself hasn't changed.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): approve.

## Delivery log
- Review rounds: 1
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 127,058
- Elapsed since build started: 15 min
- Changed lines: 86 (limit 5000)
Follow-ups:
- Saved to the inbox: a paused build whose test run is waiting holds up every other small test run on the computer (`speck/ideas/2026-12-29-let-test-runs-pass-a-paused-build-in-the-queue.md`).
- Not saved: `evals/director/run.mjs` counts a question as answered, wrongly, when `claude` fails without printing anything, because the failure's text is empty. If `claude` quits before reading its question, the script stops with an error. Both were there before this ticket.

<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->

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
    "reviewed_sha": "c11e4d6a34f21b9948b3fbd761f0528ee6aa0d69",
    "session": "fresh",
    "thread_id": "01a2c2b8-9a44-7453-9bf5-157cf2d57061",
    "builder_response": "- Tests run: test/brief-0111.test.mjs test/build-0116.test.mjs test/director-bar-0822.test.mjs test/director-evals-0812.test.mjs test/director-evals-0814.test.mjs test/director-evals-0819.test.mjs test/director-evals-0823.test.mjs test/director-exam-0815.test.mjs test/flaky-0207.test.mjs test/full-suite-0630.test.mjs test/history-0085.test.mjs test/initiatives-0789.test.mjs test/install-0253.test.mjs test/luro-0082.test.mjs test/panel-0161.test.mjs test/panel-0427.test.mjs test/panel-0543.test.mjs test/panel-0577.test.mjs test/panel-line-0764.test.mjs test/product-0068.test.mjs test/quick-waits-0232.test.mjs test/ready-0337.test.mjs test/related-0447.test.mjs test/repo-speck-0122.test.mjs test/review.test.mjs test/run-0245.test.mjs test/run-0247.test.mjs test/run-switch-0301.test.mjs test/setup-0107.test.mjs test/sleep-0344.test.mjs test/split-0018.test.mjs test/split-0078.test.mjs test/split-0270.test.mjs test/stopped-0173.test.mjs test/ticket-0205.test.mjs test/tmp-cleanup.test.mjs test/watch-at-0625.test.mjs\n- They ran with `node --test` directly rather than `speck test --files`, whose queue is held on this machine by another project's paused build (see the ticket's Notes). The files are exactly those `speck test --related` chose, plus every file in `commands.checks`.\n- AC5: `git diff main --stat -- evals/director` shows no case, answer, version or page.md changed. The one existing test edited is test/director-evals-0814.test.mjs: it copies the scripts by name, so judge.mjs joined its list. Its assertions are unchanged.\n- The new test file failed before the change (judge.mjs didn't exist).\n- 'The same cases' keeps run.mjs's earlier meaning: same exam and page fingerprint, same model.\n- By the new rule v6's committed exam result clears, so measure.mjs prints 98.\n",
    "seconds": 33,
    "usage": {
      "input_tokens": 126320,
      "cached_input_tokens": 90041,
      "cache_write_input_tokens": 0,
      "output_tokens": 738,
      "reasoning_output_tokens": 21
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 36279,
      "cached": 90041,
      "write": 0,
      "output": 738
    },
    "cost_usd": 0.0889421,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-29T16:54:00.872Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "The bar.json diff removes only leads_control_by. The passing 0822 AC1 test verifies the four thresholds, blockers and three runs."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "judge.mjs checks measures, blocking mistakes and completeness, then selects the newest full control matching the exam fingerprint and model. Passing AC2 tests cover missing, mismatched and passing controls, newest-control selection, incomplete runs and run.mjs explanations."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "run.mjs prints the points ahead without a required lead. The passing AC2/AC3 integration test exercises the script and verifies that output."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "measure.mjs selects the newest full non-control exam result and rejudges it using judge(), ignoring saved clears_bar. Passing AC4 tests cover historical flags and newer incomplete results. Independently running measure.mjs printed 98."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "The diff changes no cases, answers, versions or page.md. The existing 0814 test only gains the required judge.mjs fixture copy; its assertions remain unchanged. The saved test output confirms 327 passed, four skipped and zero failures."
      }
    ],
    "findings": [],
    "escalation_question": "",
    "summary": "The director now passes by meeting every measure without blocking mistakes, provided the matching control cannot also pass. The lead remains informational, and saved results are reassessed consistently. Tests cover the decision rules and script output; no blocking concerns found."
  }
}
```

</details>
