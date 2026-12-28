---
id: "0804"
title: "Fix the full suite failing on main at 5e0663a"                # one outcome, no "and"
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
started: "2026-12-28T20:44:18.766Z"
approved: "2026-12-28T20:58:43.148Z"
finished: "2026-12-28T21:09:12.454Z"

---
# 0804 · Fix the full suite failing on main at 5e0663a

**Status:** ✅ done

## Problem
The full suite fails on main at commit 5e0663a (5e0663a502d2214538aa267361ff9c4a651f3530). Failing tests:
- 0585 AC4: at 320 px wide a row is at least 44 px tall and a long title is cut off on one line (0599)
- 0586 AC4: at 320 px wide each row is at least 44 px tall, long titles are cut off on one line (0599), and an empty lane shows the real face
- 0587 AC4: at 320 px wide each row is at least 44 px tall, long titles are cut off on one line (0599), and the tiles fit
- 0599 AC1, AC3, AC4: at 320 and 1280 px, every closed row is one title line and one details line; an open one wraps

## Outcome
The full suite passes on main again.

## Acceptance criteria
1. Each of these tests passes on main again: 0585 AC4: at 320 px wide a row is at least 44 px tall and a long title is cut off on one line (0599), 0586 AC4: at 320 px wide each row is at least 44 px tall, long titles are cut off on one line (0599), and an empty lane shows the real face, 0587 AC4: at 320 px wide each row is at least 44 px tall, long titles are cut off on one line (0599), and the tiles fit, 0599 AC1, AC3, AC4: at 320 and 1280 px, every closed row is one title line and one details line; an open one wraps.
2. No test that passed before this change fails.

## Out of scope
- Changes the failing tests don't need.

## Notes
<!-- Constraints, links and decisions. Optional. -->
- Failing before this build: 0585 AC4: at 320 px wide a row is at least 44 px tall and a long title is cut off on one line (0599); 0586 AC4: at 320 px wide each row is at least 44 px tall, long titles are cut off on one line (0599), and an empty lane shows the real face; 0587 AC4: at 320 px wide each row is at least 44 px tall, long titles are cut off on one line (0599), and the tiles fit; 0599 AC1, AC3, AC4: at 320 and 1280 px, every closed row is one title line and one details line; an open one wraps
- Self-check: no changes
- With the browser found, the related test files ran 4,769 tests with one failure: 0622 AC1 AC2 AC3 (a build that hit the limit while speck run was off). It's unsteady without this change too: it failed 4 of 12 runs on main at 3b6e3be. This ticket doesn't name it, so it's unchanged and a follow-up.
- Cause: the tests' `findChrome()` found no browser, as this machine's is now in `~/.local/share/chrome-for-testing`, not `~/.cache/ms-playwright`. The other real-browser tests skip then (322 skipped in that run); these four have no skip, so they failed starting it. Given that browser, all four pass with no other change.

## In plain words
Nothing changes in speck itself. Some of its own checks open the panel in a real browser, and the browser on this machine had moved to a new folder where the checks didn't look. Most of them quietly skipped themselves, and four failed instead.

The checks now look in the new folder too, so all of the browser checks run again rather than being skipped. On a machine with no browser, those four now skip like the rest.

To see it, look at the next full run of the checks: these four pass, and far fewer are skipped. That run will take longer, as it does the browser checks again. One unrelated check, about waiting out a usage limit, still fails by chance now and then and could turn a run red.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): approve.

## Delivery log
- Review rounds: 1
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 139,832
- Elapsed since build started: 14 min
- Changed lines: 0 (limit 5000)
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
- Follow-ups:
  - Skipped as a duplicate: "0622 AC1 AC2 AC3: a build that hit the limit while speck run was off…" (test/usage-limit-0622.test.mjs) is unsteady on main, already named in speck/ideas/2026-11-11-keep-speck-run-s-tests-off-your-real-agents.md and speck/ideas/done/2026-11-10-steady-the-0622-and-0549-ac1-run-tests-under-load.md (0689, done). New detail: it failed 4 of 12 runs of its file on main at 3b6e3be, at a load of about 7 on this machine. Two builds start together once the limit passes, and the test expects the resumed one's call to be recorded first.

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
    "reviewed_sha": "e42a0958a3f730ebf7998791780079bd34d7b8a0",
    "session": "fresh",
    "thread_id": "01a2be72-29ad-7ca0-8ce3-a72882d50e80",
    "builder_response": "- Tests run: test/find-chrome-0804.test.mjs test/panel-0585.test.mjs test/panel-0586.test.mjs test/panel-0587.test.mjs test/panel-0599.test.mjs test/usage-limit-0622.test.mjs\n- Cause: `findChrome()` found no browser, because this machine's moved from `~/.cache/ms-playwright` to `~/.local/share/chrome-for-testing`. Other real-browser tests skip then (322 skipped in the recorded run); these four had no skip, so they failed.\n- The fix has two parts. `findChrome()` also looks in that folder, after Playwright's, so the four really run and pass here (not skipped). The four also have the same skip as the other browser tests, for a machine with no browser. Their assertions are unchanged.\n- Before this round, `speck test --related` ran the ticket's files and every test file that names a changed file, with the browser found: 4,769 tests, 4,763 passed, 5 skipped, 1 failed. Full output: /tmp/speck-0804-related.txt.\n- That one failure, `0622 AC1 AC2 AC3: a build that hit the limit while speck run was off…`, is unsteady without this change: it failed 4 of 12 runs of its file on unmodified main at 3b6e3be. It uses no browser. It waits for two builds launched together and assumes the order they're recorded in. The ticket doesn't name it, so it's left unchanged and will be a follow-up.\n",
    "seconds": 28,
    "usage": {
      "input_tokens": 139112,
      "cached_input_tokens": 92948,
      "cache_write_input_tokens": 0,
      "output_tokens": 720,
      "reasoning_output_tokens": 16
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 46164,
      "cached": 92948,
      "write": 0,
      "output": 720
    },
    "cost_usd": 0.1088228,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-28T20:58:29.909Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "test/support/panel.mjs findChrome() now searches Chrome for Testing after Playwright. /tmp/speck-0804-tests.txt records all four named browser tests passing without skips. Their assertions are unchanged. test/find-chrome-0804.test.mjs covers both browser layouts and skipping when no browser exists."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "The final recorded run passed 236 tests with zero failures and four skips. It includes test/usage-limit-0622.test.mjs, whose earlier failure passed on rerun. The diff preserves existing browser discovery precedence and changes no application code or unrelated tests. The whole-suite shipping check remains pending as required."
      }
    ],
    "findings": [],
    "escalation_question": "",
    "summary": "Browser tests now find Chrome in its new installation folder, and all four previously failing checks ran and passed. Machines without a browser skip them consistently with existing tests. No blocking issues found; an unrelated intermittent test passed on rerun."
  }
}
```

</details>
