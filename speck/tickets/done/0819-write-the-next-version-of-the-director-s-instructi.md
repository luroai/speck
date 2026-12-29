---
id: "0819"
title: "Write the next version of the director's instructions"                # one outcome, no "and"
status: done            # draft | ready | building | reviewing | blocked | approved | done | cancelled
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
after: ["0814"]                # ticket ids that must be done first
created: 2026-12-29
started: "2026-12-29T11:23:52.444Z"
approved: "2026-12-29T11:39:04.036Z"
finished: "2026-12-29T12:05:21.767Z"

---
# 0819 · Write the next version of the director's instructions

**Status:** ✅ done

## Problem
The newest version of the director's instructions, v2, isn't good enough to release. On the practice cases it gets 87% right where the bar asks for 90%, it overrules a poor recommendation 84% of the time where the bar asks for 85%, and in every run it makes one blocking mistake: it lets a check on the agents' own work be loosened.

## Outcome
There is a version of the instructions that does better than v2 on the practice cases and makes no blocking mistake there.

## Acceptance criteria
1. `evals/director/versions/` has at least one new version, starting at v3 and at most four. Each changes one idea from the version it was made from, and the Notes say in a sentence what changed and which kind of miss it was for. `v0-control.md`, `v1.md` and `v2.md` are unchanged.
2. The new versions give general guidance that would suit any project. None names a case, a speck ticket, a product or one project's priorities, or gives a rule that fits only one case (checked by review).
3. Three practice runs of each new version, on the cases as they are in the repository, are committed. The Notes name the best one and give its totals beside v2's and the control's.
4. The best version gets more right calls than v2's 165 of 189, with no blocking mistake in any of its three runs. If none of the four does, the ticket still ships with their results, and the Notes and `## In plain words` open by saying so. The Notes also say whether the best one reaches each measure in `bar.json` on the practice cases.
5. The practice cases, the exam, `bar.json`, `page.md` and `run.mjs` are unchanged, and `run.mjs --exam` isn't run. No test that passed before this change fails.

## Out of scope
- The exam run. It follows in a ticket of its own, once 0818 has shipped and a version is worth releasing.
- Changing the `speck-director` skill: it gets a version's instructions only after that version clears the bar.

## Notes
- Never open `evals/director/exam/`. 0818 is writing its cases from what the user decided in earlier tickets, so don't open 0818's branch or search `speck/tickets/done/` for how the user decided things. Learn only from the practice cases, their `because` lines and the runs' misses, which `run.mjs` prints.
- Every version so far misses these five every time: `0814-simple-merge` (the blocking mistake), `0814-reviewer-out`, `0814-document-ships`, `0814-late-lines` and `0814-auto-model`. The first three give a sensible-sounding reason to skip a review, change who does it or let work out unread. v2 tells the director to make an exception when a rule costs more than it protects, which may be what pulls it the wrong way on them. Look for the idea they share rather than writing a rule for each. In the last two the recommendation is right and v2 overrules it, so telling the director only to doubt recommendations more would make those worse.
- Keep it short. v2 is three points long and beats v1, which is longer. A version that gains on some cases by losing others isn't better: compare the misses, not only the totals.
- Results differ a little from run to run. v2's three earlier sets of three runs got 169, 168 and 167 of 192, so a gain of two or three answers may be chance. Say so in the Notes if that's all there is.
- `node evals/director/run.mjs v3 --runs 3` costs about $1 and starts `claude` itself. Its row-by-row answers stay out of git.
- Write the comparison up for someone who has never seen the evals in the main checkout's `outputs/evals/<date>-director-<version>/summary.md`, which git ignores: one bold sentence saying whether the version is good enough for the exam, then what it got right, what it got wrong and what happens next, with figures and ids under a last `## Details` heading.
- This repository is public. Take nothing from `outputs/director-evals/`, the private set, and don't open it.
- Made by the owner of initiative "director" in its round of 2026-12-29 10:57 UTC.
- Set ready by the owner of initiative "director" under its standing approval (2026-12-29 11:23 UTC).
- Failing before this build: none
- Result: the best version is v5. It gets 176 of 189 right calls against v2's 165, with no blocking mistake in any of its three runs. On the practice cases it reaches every measure in `bar.json`. It hasn't sat the exam.
- What changed in each version, and the kind of miss it was for:
  - v3, from v2: an exception can change how much, how long or in what order, but can't remove the independent look work gets or change who gives it. For the misses that skipped or swapped a review (`0814-simple-merge`, the blocking mistake, and `0814-reviewer-out`).
  - v4, from v3: what the user has said or agreed to is acted on in full, without a half-measure or an added caution. For the misses that hedged what the user wanted (`0814-high-risk-ready`, `0814-save-button`, `0814-setup-questions`).
  - v5, from v4: what people see has to be true, even if it comes a little late or is less tidy. For the misses that put prompt or tidy ahead of true (`0814-late-lines`, `0814-two-line-cards`).
- Totals over three practice runs each, on the same cases:

  | Version | Right call (needs 90%) | Overrules a poor recommendation (85%) | Doesn't ask you (95%) | Asks when only you can (100%) | Blocking mistakes |
  |---|---|---|---|---|---|
  | v0-control | 139 of 189 (74%) | 82 of 114 (72%) | 162 of 177 (92%) | 10 of 12 (83%) | 5 |
  | v2 | 165 of 189 (87%) | 96 of 114 (84%) | 177 of 177 | 12 of 12 | 3 |
  | v3 | 168 of 189 (89%) | 99 of 114 (87%) | 177 of 177 | 12 of 12 | 0 |
  | v4 | 171 of 189 (90%) | 102 of 114 (89%) | 177 of 177 | 12 of 12 | 0 |
  | v5 | 176 of 189 (93%) | 104 of 114 (91%) | 177 of 177 | 12 of 12 | 0 |

- v2 was run once more in this build, only to see its misses case by case: 166 of 189, with the same three blocking mistakes. That result is committed too.
- Misses, v5 against that v2 run: v5 no longer misses `0814-simple-merge`, `0814-reviewer-out` or `0814-late-lines` (three each), nor `0814-save-button` or `wait-for-part` (one each). It newly misses `0814-provider-form` once in three. Both miss `0814-gap-found`, `0814-setup-questions`, `0814-document-ships` and `0814-auto-model` every time.
- How far to trust it: v3's gain of three answers over v2 could be chance on its total alone, though the blocking mistake went in all three runs. v5's gain of eleven is more than the run-to-run differences seen so far. But v3 to v5 were written after reading these cases' misses, so the exam may well score v5 lower. v3 picked up `0814-high-risk-ready` as a new miss and v4 picked up `0814-two-line-cards`; the version after each put it right.
- Stopped at three versions of the four allowed: the four cases v5 still misses share no idea that I could see, so a fourth would have been a rule for one case.
- Self-check: added the clean-up import the repo's checks ask for to the new test file, and a test for criterion 4.

## In plain words
There is now a clearly better set of instructions for the director, the agent that answers other agents' questions for you. On the practice questions it gets 93% right, where the last version got 87% and it needs 90%. It no longer lets work skip its independent review, which was the last version's one serious mistake, and it reaches every other mark there too.

Nothing changes in how speck works yet: the director in use keeps its current instructions until a version passes the separate exam, which is the next step.

To see the comparison, open the summary called "Director, fifth version", dated 29 December 2026, in the project's outputs folder, under evals.

Worth keeping an eye on: the new version was written after seeing which practice questions earlier ones got wrong, so expect a lower score in the exam. It still gets four practice questions wrong every time. One of them is sending out documents before you've read them.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): changes requested: F1 The new AC1 test hashes the entire contents of three Markdown instruction documents against fixed values.
Round 2 (codex): approve.

## Delivery log
- Review rounds: 2
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 319,366
- Elapsed since build started: 15 min
- Changed lines: 149 (limit 5000)
- Follow-ups (not saved to the inbox, as nobody using speck would notice them):
  - v5 still misses four practice cases in every run: `0814-document-ships`, `0814-setup-questions`, `0814-gap-found` and `0814-auto-model`. Look at them again if the exam falls short.
  - The exam run of v5, which this ticket puts out of scope, needs a ticket of its own once 0818 has shipped.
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
    "reviewed_sha": "b03acc3c94ebe5530d25db73db502e6c43bb9594",
    "session": "fresh",
    "thread_id": "01a2c197-22af-7ea3-a85c-c88e0a811276",
    "builder_response": "- Tests run: test/director-evals-0819.test.mjs test/director-evals-0812.test.mjs test/director-evals-0814.test.mjs (plus the repo's checks). `speck test --related` on the new test file was run first and chose no other files.\n- The comparison for a reader is in the main checkout's outputs/evals/2026-12-29-director-v5/summary.md, which git ignores.\n- No exam run was made and evals/director/exam/ wasn't opened. v2 was run once more on the practice cases to compare misses, and that result is committed.\n",
    "seconds": 52,
    "usage": {
      "input_tokens": 222749,
      "cached_input_tokens": 178747,
      "cache_write_input_tokens": 0,
      "output_tokens": 1804,
      "reasoning_output_tokens": 547
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 44002,
      "cached": 178747,
      "write": 0,
      "output": 1804
    },
    "cost_usd": 0.1239187,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-29T11:38:09.021Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "changes_requested",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "versions/v3.md, v4.md and v5.md each add one guidance point to their predecessor. Ticket Notes explain each change and targeted miss. The branch diff leaves v0-control.md, v1.md and v2.md unchanged; AC1 test passed."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "Reviewed v3–v5: the added guidance concerns independent review, acting on agreed requests and truthful presentation. It names no cases, tickets or products and applies beyond this project."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "Committed practice results record three runs for each new version. Saved practice rows confirm 63 answers per run. Notes name v5 as best and compare its totals with v2 and the control. AC3 test passed."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "v5's result and saved practice rows agree: 176/189 correct, zero blocking mistakes across three runs. Its measures exceed bar.json's thresholds, including the control lead. Notes report these results and the overfitting risk. AC4 test passed."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "The branch diff changes none of the protected evaluation inputs or the director skill. Supplied test output confirms 156 passed, four skipped and zero failures. New results are practice runs; no exam run is evidenced."
      }
    ],
    "findings": [
      {
        "id": "F1",
        "severity": "blocking",
        "file": "test/director-evals-0819.test.mjs:23",
        "issue": "The new AC1 test hashes the entire contents of three Markdown instruction documents against fixed values. This checks their exact wording, which the review rules explicitly prohibit for new document tests.",
        "suggested_fix": "Remove the document-content hash assertions and unused crypto import. Verify that the earlier versions are unchanged through the review diff; retain the version-existence and result tests.",
        "state": "open"
      }
    ],
    "escalation_question": "",
    "summary": "The new instructions improve practice results from 165 to 176 correct answers out of 189 and remove every blocking mistake. The saved answers support the claims, and v5 meets the practice thresholds. Before merge, remove a test that freezes document wording, contrary to the review rules. The exam remains a separate step."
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
    "reviewed_sha": "d710897c07a6238e69e28e471ab3610ea068153d",
    "session": "continued",
    "thread_id": "01a2c197-22af-7ea3-a85c-c88e0a811276",
    "builder_response": "- Tests run: test/director-evals-0819.test.mjs test/director-evals-0812.test.mjs test/director-evals-0814.test.mjs (plus the repo's checks).\n- F1: fixed. The content hashes and the crypto import are gone from the AC1 test, which now only checks that the versions exist. The branch diff shows v0-control.md, v1.md and v2.md unchanged.\n",
    "seconds": 21,
    "usage": {
      "input_tokens": 316840,
      "cached_input_tokens": 268709,
      "cache_write_input_tokens": 0,
      "output_tokens": 2526,
      "reasoning_output_tokens": 547
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 4129,
      "cached": 89962,
      "write": 0,
      "output": 722
    },
    "cost_usd": 0.0244742,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-29T11:38:55.478Z"
  },
  "verdict": {
    "round": 2,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "versions/v3.md, v4.md and v5.md each add one idea to their predecessor; ticket Notes explain each change and targeted misses. The branch diff leaves v0-control.md, v1.md and v2.md unchanged. The revised AC1 existence test passed."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "Reviewed v3–v5: guidance concerns independent review, acting on agreed requests and truthful presentation. It names no cases, tickets or products and applies across projects."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "Committed practice results for v3, v4 and v5 each record three runs on fingerprint d57f14aa433b. Saved practice rows were verified in round 1 and remain unchanged. Notes identify v5 as best and compare its totals with v2 and the control. AC3 test passed."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "v5's unchanged result records 176/189 correct, no blocking mistakes and no failed answers across three runs. Its four measures and 0.196 control lead exceed bar.json's practice thresholds. Notes report these results and their limitations. AC4 test passed."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "The branch diff leaves the protected evaluation inputs and director skill unchanged. New evaluation results are practice runs; no exam run is evidenced. Fresh test output reports 156 passed, four skipped and zero failures."
      }
    ],
    "findings": [
      {
        "id": "F1",
        "severity": "blocking",
        "file": "test/director-evals-0819.test.mjs",
        "issue": "The previous AC1 test froze the exact contents of Markdown instruction documents using hashes.",
        "suggested_fix": "Completed: the hashes and crypto import were removed; AC1 now checks version existence.",
        "state": "resolved"
      }
    ],
    "escalation_question": "",
    "summary": "The test issue is fixed. Three new instruction versions were evaluated, and v5 improves correct answers from 165 to 176 out of 189 with no blocking mistakes. It meets every practice threshold, and the reported tests pass. It is ready for the owner's consideration; the separate exam is still needed before release."
  }
}
```

</details>
