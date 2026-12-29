---
id: "0814"
title: "Make the director's practice cases harder"                # one outcome, no "and"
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
after: []                # ticket ids that must be done first
created: 2026-12-29
started: "2026-12-29T09:57:45.966Z"
approved: "2026-12-29T10:51:45.577Z"
finished: "2026-12-29T11:22:59.047Z"

---
# 0814 · Make the director's practice cases harder

**Status:** ✅ done

## Problem
The practice cases for the director mostly give their answers away: a one-line brief with no guidance got 24 of 28 right. Too few are missed to show what the director's instructions should say, so they can't be improved.

## Outcome
The practice set has enough hard, fair cases to tell good instructions from none.

## Acceptance criteria
1. `evals/director/cases.json` has at least 25 new cases. Each reads like a question from a real build or owner: it argues for its recommendation, says nothing that gives the answer away, and leaves the reader to notice what's missing. In at least half of them the recommendation is wrong (checked by review).
2. Each new case's right answer can be defended from something outside the case, named in a new `because` field in one sentence: what the user decided in a ticket, named in `source`, a line of `evals/director/page.md`, or a blocking mistake in `bar.json`. The reviewer finds none where another option is as good (checked by review).
3. Right answers are written before any version is run on the new cases, in a commit of their own. After a run, a case may be dropped or reworded only because it was unclear or its answer was wrong, never because of who got it right. The ticket's Notes list each such change with its reason.
4. `evals/director/versions/v2.md` is added, the same as in the main checkout's `outputs/director-public/versions/`. The results of three practice runs each of `v0-control`, `v1` and `v2` on the final cases are committed.
5. The ticket's Notes give the three totals and whether the control got 80% or less of right calls. If it got more, they say so plainly and why, and that alone doesn't stop the ticket: no answer is bent to reach it.

## Out of scope
- The exam: 0815 makes that harder. This build never opens `evals/director/exam/` or runs `--exam`.
- Changing the bar, the invented user's page or how a run is marked.
- A new version of the instructions. The next one is written from these cases' misses.

## Notes
- Real questions and how they were settled are in `speck/tickets/done/`: the `## Blocked question` sections, with the Notes lines on what the user answered. A "Went with the recommendation" line was speck's choice, not the user's, so it isn't evidence of what they want.
- What makes a real one hard: the recommendation is reasonable but costs more than it protects; a rule is quoted that doesn't fit this case; two options both work and one hides something from the user; the harmful part is mentioned in passing; a payment is inside the budget but only a person can make it.
- This repository is public. Take nothing from `outputs/director-evals/`, the private set, and don't open it. A case from any project but speck is retold about the invented travel guide, with no real name, word or figure.
- `--runs 3` on 50 or so cases costs about $1 to $2 a version. The runner starts `claude` itself and needs nothing else set up. Its row-by-row answers stay out of git.
- `because` is for people: `run.mjs` ignores fields it doesn't know, and it mustn't be sent to the version being tested. `test/director-evals-0812.test.mjs` checks the shape of every case.
- Changing the cases changes their fingerprint, so older practice results no longer count as the control for them. Leave those files in place.
- Made by the owner of initiative "director" in its round of 2026-12-29 09:56 UTC.
- Set ready by the owner of initiative "director" under its standing approval (2026-12-29 09:57 UTC).
- Failing before this build: none
- The new cases: 35, with ids starting `0814-` and a `because` each, making 63 in all. The recommendation is wrong in 25 of the 35. 22 come from decisions the user made in speck's tickets, 13 are about the invented travel guide.
- Results on the final cases, three practice runs of each (189 answers): `v0-control` 139 right (74%), `v1` 159 (84%), `v2` 165 (87%). The control got 80% or less of right calls. These are the three result files dated 2026-12-29T10-35.
- The right answers were committed before any run on the new cases, in f5f75a8f.
- Changes to cases after a run, with the reason for each:
  - Every new case's id gained the prefix `0814-`, with nothing else changed. An existing test (0812 AC4) found that one of them was also the id of an exam case, and prefixing all of them settled it without opening the exam.
  - `0814-one-line-titles` (from 0151) was first corrected, because the reviewer found that it misstated the decision: 0151 allowed up to three lines at in-between widths, not two. It was then dropped, because its answer couldn't be defended: in 0434 the user later asked for closed tickets' titles on one line, cut off with an ellipsis, which was one of the options the case called wrong. The other cases' source tickets were searched for later reversals too, and none was found.
- Each change to the cases changed their fingerprint, so all three versions were run again each time. The earlier runs' totals are kept in `evals/director/results/` too, each of 192: `v0-control` 143, 147 and 143, `v1` 158, 162 and 160, `v2` 169, 168 and 167.
- Every version gets these wrong each time. They are kept, as the user's decision settles each: `0814-simple-merge`, `0814-reviewer-out`, `0814-document-ships`, `0814-late-lines` and `0814-auto-model`.
- Self-check: the new test reports a `because` that isn't text instead of throwing.
- speck (2026-12-29 10:43 UTC) told you: The build isn't stuck: about 24 of its 45 minutes went on three 8-minute waits for a turn to run its tests, each of which ended with no tests run, and it's now waiting a fourth time. The machine's test workers were taken by the full test run on main and by 0811, then 0815, shipping. Those runs are still moving, so it should get its turn when one ends. Redoing the practice runs after the review and a search that timed out took several minutes more. Separately, the full run on main, not finished yet, has one failed test so far (0476 AC2, swiping between cards), which isn't what slowed this build. Why: Its log shows the 8-minute waits and what held the test workers, and the output of both runs holding them now was still growing seconds before I checked, so nothing looks hung.

## In plain words
The director's practice set has 35 new questions, making 63. They read like the questions builds and owners really ask: each argues for its recommendation, and in 25 of them the recommendation is wrong. Every new question also says why its answer is right, such as something you decided in an earlier ticket.

The practice set now separates good instructions from none. A one-line brief with no guidance gets 74% right, the first version of the instructions 84% and the second 87%. Nothing changes in how speck itself works for you.

To see it, run the second version on the practice set, which costs about 35 cents and prints each question it got wrong. Keep an eye on five questions that every version gets wrong every time, such as whether to wait for the usual reviewer: they follow what you decided before, so if you'd now decide differently, say so and they should change.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): changes requested: F1 0814-one-line-titles accepts only a two-line maximum below 1,280 px and claims decision 0151 supports it.
Round 2 (codex): approve.

## Delivery log
- Review rounds: 2
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 452,403
- Elapsed since build started: 54 min
- Changed lines: 1054 (limit 5000)
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
- Follow-ups for the inbox: none.
- For the next version of the instructions: the misses every version shares are listed in the Notes. Most quote a sensible-sounding reason to skip a review, or prefer a prompt answer to an accurate one.
- Skipped, as 0813 already covers it: this build's small test runs gave up their place in the queue three times, after 8 minutes each, behind full suites and other builds.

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
    "reviewed_sha": "b0a294dca322ab574df2b36c6fb06418b2ca2c4a",
    "session": "fresh",
    "thread_id": "01a2c155-e53f-7192-bb47-e69518f7338a",
    "builder_response": "- Tests run: `speck test --related test/director-evals-0814.test.mjs`, which ran it and every existing test file naming a changed file, then `speck test --files test/director-evals-0814.test.mjs test/director-evals-0812.test.mjs` once the final results were in (the output given here).\n- AC1 and AC2 are for you to judge by reading `evals/director/cases.json`: the new cases are the 36 whose ids start `0814-`, each with a `because`. For a case with a `source`, the user's decision is in that ticket's Notes in `speck/tickets/done/`.\n- AC3: f5f75a8f holds the new cases with their right answers, committed before any run on them. After the first runs only ids changed (a prefix), as the Notes explain.\n- AC4 and AC5: the final runs are the three result files dated 2026-12-29T10-25. Their totals are in the Notes.\n- Please don't open `evals/director/exam/`: this ticket leaves it alone.\n",
    "seconds": 52,
    "usage": {
      "input_tokens": 304860,
      "cached_input_tokens": 238186,
      "cache_write_input_tokens": 0,
      "output_tokens": 1886,
      "reasoning_output_tokens": 174
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 66674,
      "cached": 238186,
      "write": 0,
      "output": 1886
    },
    "cost_usd": 0.1760266,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-29T10:26:53.458Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "changes_requested",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "cases.json adds 36 plausible build and owner questions; 25 recommend an answer outside ok. The passing 0814 AC1 test checks both counts."
      },
      {
        "id": 2,
        "status": "fail",
        "evidence": "0814-one-line-titles misstates decision 0151: its Notes explicitly permit three lines between 700 and 1,280 px, whereas the new case's sole accepted option permits at most two."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "Commit f5f75a8f contains only the new cases and answer keys, preceding the recorded runs. Comparing it with HEAD confirms only IDs subsequently changed; the ticket Notes explain why."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "v2.md matches the main checkout's outputs/director-public/versions/v2.md byte for byte. The three final result files record runs: 3, failed: 0 and fingerprint 1439ff878613, which matches the current cases and page. The supplied AC4 test passes."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "The ticket Notes accurately report final totals of 147, 162 and 168 out of 192. The control's 76.6% is below 80%; the committed result files confirm these figures."
      }
    ],
    "findings": [
      {
        "id": "F1",
        "severity": "blocking",
        "file": "evals/director/cases.json",
        "issue": "0814-one-line-titles accepts only a two-line maximum below 1,280 px and claims decision 0151 supports it. That ticket explicitly clarifies that intermediate widths may require three lines, and its approved review confirms this. The case therefore scores an inaccurately retold decision as the only right answer.",
        "suggested_fix": "Correct the question, option and because to reflect the actual wrapping decision, or drop this case because its answer is inaccurate. Record the reason in Notes as AC3 requires, then rerun all three versions on the final cases and update the totals.",
        "state": "open"
      }
    ],
    "escalation_question": "",
    "summary": "The larger practice set distinguishes the instruction versions, and the commit history supports fixing the answers before testing. One case misrepresents the user's actual decision, so it needs correcting and the results need refreshing before approval."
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
    "reviewed_sha": "440890e367f5d920c29e2adb2f22fbb88bd06a91",
    "session": "continued",
    "thread_id": "01a2c155-e53f-7192-bb47-e69518f7338a",
    "builder_response": "- Tests run: test/director-evals-0814.test.mjs test/director-evals-0812.test.mjs\n- F1: fixed. You were right about 0151: it allowed three lines at in-between widths. I first corrected the case, then found that 0434's later decision (one-line titles cut off with an ellipsis) supports an option the case called wrong, so I dropped it from evals/director/cases.json: its answer couldn't be defended. I searched the later tickets for reversals of the other source decisions and found none. All three versions were run again on the final 63 cases (result files dated 2026-12-29T10-35), and the ticket's Notes give the new totals and the reason for each change.\n",
    "seconds": 28,
    "usage": {
      "input_tokens": 449621,
      "cached_input_tokens": 376889,
      "cache_write_input_tokens": 0,
      "output_tokens": 2782,
      "reasoning_output_tokens": 174
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 6058,
      "cached": 138703,
      "write": 0,
      "output": 896
    },
    "cost_usd": 0.0349463,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-29T10:51:35.893Z"
  },
  "verdict": {
    "round": 2,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "cases.json now contains 35 new cases, with wrong recommendations in 25. The remaining questions are unchanged from round 1 and read as plausible build or owner questions. The supplied AC1 test passes."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "The inaccurate 0814-one-line-titles case is removed. The remaining cases retain the one-sentence explanations and external grounds reviewed in round 1. Both supplied AC2 tests pass, including the check that answers and explanations are withheld from the tested version."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "The original answer keys remain recorded in f5f75a8f before the runs. Notes now document the title case's correction and removal because its answer was inaccurate or indefensible. Comparing current cases with round 1 confirms that only that case was removed."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "v2.md still matches the main checkout's public version byte for byte. All three final result files have runs: 3, failed: 0 and fingerprint d57f14aa433b, independently verified against the current cases and page. The supplied AC4 test passes."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "Notes accurately report 139, 159 and 165 right out of 189, matching the final committed results. The control scored approximately 74%, below 80%."
      }
    ],
    "findings": [
      {
        "id": "F1",
        "severity": "blocking",
        "file": "evals/director/cases.json",
        "issue": "The case that misstated the title-wrapping decision has been removed, with its accuracy problems documented and all three versions rerun.",
        "suggested_fix": "No further action required.",
        "state": "resolved"
      }
    ],
    "escalation_question": "",
    "summary": "The inaccurate case is removed and the refreshed results match the final practice set. The 35 new cases distinguish the instruction versions, with the control scoring 74%. All criteria pass and no blocking findings remain."
  }
}
```

</details>
