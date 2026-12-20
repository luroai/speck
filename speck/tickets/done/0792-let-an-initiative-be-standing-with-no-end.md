---
id: "0792"
title: "Let an initiative be standing, with no end"                # one outcome, no "and"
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
after: ["0791"]                # ticket ids that must be done first
created: 2026-12-20
built_on: "0791"
started: "2026-12-20T15:38:45.205Z"
approved: "2026-12-20T15:51:05.759Z"
finished: "2026-12-20T21:42:30.965Z"

---
# 0792 · Let an initiative be standing, with no end

**Status:** ✅ done

## Problem
An initiative must be a goal with an end. Some work never ends, such as keeping the ideas inbox triaged or doing the same job every week, so today it either has no initiative or one with a made-up end that speck then offers to mark done.

## Outcome
An initiative can be standing: work that goes on with no end, shown as that.

## Acceptance criteria
1. An initiative's frontmatter has `type`, `goal` or `standing`, and a blank or missing one is `goal`. A standing initiative needs its Goal and Why sections and no Done when, and `speck lint` accepts that. `speck initiative new "<title>" --standing` creates one from a template without Done when, and `speck initiative set <id> type <value>` changes it.
2. speck never says a standing initiative is reached and never suggests marking it done. When it has a measure, `speck status` and `speck initiative show` say whether the latest reading is on target or off it.
3. `speck status` and `speck initiative show` label a standing initiative as standing, and count its tickets shipped this week and last week in place of done out of all. `speck status --json` gives each initiative its `type` and, for a standing one, those two counts.
4. The panel's board shows a standing initiative with its count for this week in place of done out of all.
5. Standing initiatives are documented with one example, and no test that passed before this change fails.

## Out of scope
- Creating a standing initiative's tickets automatically: 0793.
- A schedule for its work: 0793 and 0796.

## Notes
- A week starts on Monday, in the machine's local time.
- Failing before this build: not checked
- Self-check: a `type` written by hand as a list or a block is refused by the check rather than read as a word, with a test.
- Two existing tests changed because the criteria add to what they list in full: the JSON of an initiative (0788 AC3) and the settings' keys (0791).

## In plain words
Some work never finishes, such as answering support emails every week. You can now give it an initiative marked as standing, which needs no "Done when". speck never says it's reached or asks you to mark it done. It shows how many of its tickets shipped this week and last week instead and, if it has a measure, whether the latest number is on target or off it.

To see it, run `speck initiative new "Answer support emails" --standing`, fill in its Goal and Why, then run `speck status`. The full-screen board shows it above the columns with this week's count. To change one you already have, run `speck initiative set <id> type standing`.

Worth knowing: weeks start on Monday, so the count goes back to 0 then. If you turn a standing initiative back into a goal, speck tells you when it still needs a "Done when".

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): approve.

## Delivery log
- Review rounds: 1
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 183,228
- Elapsed since build started: 12 min
- Changed lines: 358 (limit 5000)
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
- Follow-ups: none saved to the inbox. Skipped one: two real-browser swipe tests, 0476 AC2 and 0481 AC1–AC4, failed once in the related-tests run of 5,620 tests and passed when run again. 0476's failure, the browser dropping the end of a touch, is already in `speck/ideas/2026-11-27-steady-the-0476-ac4-swipe-test-under-heavy-load.md`, and 0481's, a timeout waiting for a swipe to change lane, looks like the same cause.
- This machine's `/tmp` had almost no inodes left, so the tests ran with temporary files under `/var/tmp`.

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
    "reviewed_sha": "fcfa5157e2cd95c1965959a54e1730b820c209d7",
    "session": "fresh",
    "thread_id": "01a29425-9127-73a3-b90b-9cd320aacddb",
    "builder_response": "- Tests run: first `speck test --related test/initiative-standing-0792.test.mjs test/initiatives-0788.test.mjs test/initiative-set-0791.test.mjs`: 5620 tests, 5615 passed, 3 skipped, 2 failed (test/panel-0476.test.mjs, \"the browser dropped the end of the touch 3 times in a row\", and test/panel-0481.test.mjs, a timeout waiting for a swipe). Both are real-browser swipe tests on the panel page, which this change doesn't alter in any swipe code. Then, with no change to the code, `speck test --files` with those two files and the three above: 191 passed, 0 failed, 3 skipped. The test output given is that second run.\n- TMPDIR was set to a folder under /var/tmp for both runs, as this machine's /tmp has almost no inodes left.\n- Two existing tests were changed because they list in full what criteria 1 and 3 add to: 0788 AC3 (an initiative's JSON, now with `type`) and 0791's list of settings keys (now with `type`). Nothing they checked was removed.\n- `when` moved from scripts/spend-view.mjs to scripts/weeks.mjs, unchanged, so initiatives.mjs can count by the same Monday week without importing the spend code. spend-view.mjs still exports it.\n",
    "seconds": 26,
    "usage": {
      "input_tokens": 182364,
      "cached_input_tokens": 113295,
      "cache_write_input_tokens": 0,
      "output_tokens": 864,
      "reasoning_output_tokens": 120
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 69069,
      "cached": 113295,
      "write": 0,
      "output": 864
    },
    "cost_usd": 0.1581075,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-20T15:50:45.772Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "initiativeShape and typeOf validate types and required sections; newInitiative selects the standing template; setInitiative supports type changes. Three passing 0792 AC1 tests exercise creation, lint, defaults, malformed types and changing type."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "measures.mjs metBy always sets reached=false for standing initiatives and reports on_target. The passing 0792 AC2 test checks status, show, list and measure output for on-target, off-target and missing readings."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "initiativesView, shippedByWeek and showInitiative provide standing labels and weekly counts. Three passing 0792 AC3 tests cover text, JSON and local Monday boundaries across years and clock changes."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "panel-model.js initiativeRows supplies the weekly count and board.js renders it instead of lifetime completion. The passing 0792 AC4 test exercises the board rendering, including zero counts and goal initiatives."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "docs/brief.md documents standing initiatives with a valid support-email example, checked by the passing 0792 AC5 test. The recorded final run has 191 passed, zero failed and three skipped; the two earlier browser failures passed on rerun without code changes."
      }
    ],
    "findings": [],
    "escalation_question": "",
    "summary": "Standing initiatives now represent ongoing work, report weekly shipping activity and show whether their measure is on target without suggesting completion. The command-line and board behaviour are covered by meaningful passing tests. No blocking issues found."
  }
}
```

</details>
