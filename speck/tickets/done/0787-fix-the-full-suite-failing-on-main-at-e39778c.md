---
id: "0787"
title: "Fix the full suite failing on main at e39778c"                # one outcome, no "and"
status: done            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 0              # 1 (highest) to 5, or 0 on a fix ticket
size: S                  # S | M  (L is never ready; split it)
risk: low                # low | high (auth, payments, data deletion, migrations, infra, secrets)
kind: code               # code | task (what the build does: changes the project's code, or does a task and leaves its result in outputs/)
type: fix                 # blank | bug (a ticket that fixes a defect) | fix (fixes a broken base branch, at priority 0)
level: ""                # blank: no level, so the settings decide. Otherwise one of the levels in speck/config.yml, such as quick, balanced or deep
stream: ""               # blank: no work stream. Otherwise the id of one listed under streams: in speck/config.yml
builder: ""              # blank: the builder your settings give when the build starts
builder_model: ""        # blank: your settings' builder_model, given only to the builder they name
builder_effort: ""       # blank: your settings' builder_effort. Otherwise low | medium | high | xhigh | max
reviewer: ""             # blank: the reviewer your settings give when each review round starts
reviewer_model: ""       # blank: your settings' reviewer_model (blank there too: the reviewer's default)
reviewer_effort: ""      # blank: your settings' reviewer_effort. Otherwise low | medium | high | xhigh | max
source: ""               # e.g. speck/ideas/2026-10-08-csv-export.md
after: []                # ticket ids that must be done first
created: 2026-12-18
started: "2026-12-18T23:05:45.566Z"
approved: "2026-12-18T23:12:43.168Z"
finished: "2026-12-18T23:16:17.501Z"

---
# 0787 · Fix the full suite failing on main at e39778c

**Status:** ✅ done

## Problem
The full suite fails on main at commit e39778c (e39778c1ca469829433731be035d5b2eb07ca6bd). Failing tests:
- 0140 AC2: the stylesheet's only width-based media query is for screens narrower than 700 px

## Outcome
The full suite passes on main again.

## Acceptance criteria
1. Each of these tests passes on main again: 0140 AC2: the stylesheet's only width-based media query is for screens narrower than 700 px.
2. No test that passed before this change fails.

## Out of scope
- Changes the failing tests don't need.

## Notes
- Failing before this build: 0140 AC2: the stylesheet's only width-based media query is for screens narrower than 700 px
- Cause: 0784's table of work streams in Build's list had its own narrow-screen rule, below 480 px. The panel has one narrow-screen width, 700 px, so the table's rule now uses that. Between 480 and 700 px each stream's name is now on a line of its own over its counts, as it already was below 480 px.
- Tests: the failing test itself checks criterion 1, so there's no new one. The whole suite checks criterion 2.
- Self-check: no changes

## In plain words
The small table of work streams at the top of the panel's Build list now changes to its phone layout at the same window width as the rest of the panel. That puts each stream's name on a line of its own, above its counts. Before, the table changed at a narrower width of its own, which broke one of the project's checks.

To see it, open the panel in a project that has work streams and make the window a little narrower than 700 pixels. On most phones held upright, and in wide windows, it looks as it did before. A project with no work streams sees no difference.

In a window between 480 and 700 pixels wide, the table is now a little taller than it was.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): approve.

## Delivery log
- Review rounds: 1
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 59,354
- Elapsed since build started: 7 min
- Changed lines: 2 (limit 5000)
Follow-ups: none.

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
    "reviewed_sha": "0d8048bc50ba8d866bb60215cf03e35546d6aa40",
    "session": "fresh",
    "thread_id": "01a28b6d-7760-7340-8ac4-cbfa8e5c373d",
    "builder_response": "- Tests run: `speck test --related test/panel-0140.test.mjs`, which ran that file and the 495 related test files: 4593 tests, 4590 passed, 0 failed, 3 skipped.\n- Criterion 1 is checked by the failing test itself, test/panel-0140.test.mjs, which is unchanged, so there's no new test.\n- Criterion 2: the related run above had no failures. `speck ship` runs the project's configured suite before merging.\n- The change is one line in templates/panel-cards.css: the streams table's narrow-screen rule now starts at the panel's one phone width (700 px) rather than 480 px. From 480 to 700 px the table's stream names are now on their own line over their counts, as they already were below 480 px.\n",
    "seconds": 19,
    "usage": {
      "input_tokens": 58922,
      "cached_input_tokens": 37906,
      "cache_write_input_tokens": 0,
      "output_tokens": 432,
      "reasoning_output_tokens": 0
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 21016,
      "cached": 37906,
      "write": 0,
      "output": 432
    },
    "cost_usd": 0.0501426,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-18T23:12:35.704Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "templates/panel-cards.css:530 now uses max-width: 699.98px. The unchanged test in test/panel-0140.test.mjs:224 checks every width-based media query; /tmp/speck-0787-tests.txt records it passing as test 1052."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "The recorded run reports 4590 passed, zero failed and three skipped. The production change only adjusts the streams table breakpoint. No tests were changed; speck ship will check the whole suite before shipping."
      }
    ],
    "findings": [],
    "escalation_question": "",
    "summary": "The streams table now switches to its narrow-screen layout below 700 px, matching the panel’s existing breakpoint. The original regression test passes, and the recorded test run has no failures. The change is small and within scope."
  }
}
```

</details>
