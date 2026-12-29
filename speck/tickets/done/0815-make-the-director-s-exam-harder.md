---
id: "0815"
title: "Make the director's exam harder"                # one outcome, no "and"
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
started: "2026-12-29T10:22:23.185Z"
approved: "2026-12-29T10:30:34.003Z"
finished: "2026-12-29T10:56:36.689Z"

---
# 0815 · Make the director's exam harder

**Status:** ✅ done

## Problem
No version of the director can pass its exam, however good it is. A one-line brief with no guidance gets 66 of 69 answers right, and a version must beat it by 15 points, so the release can never happen.

## Outcome
The exam leaves a good version of the director room to pass, with the bar unchanged.

## Acceptance criteria
1. `evals/director/exam/cases.json` has at least 40 cases, at least 25 of them new. Each new one reads like a question from a real build or owner: it argues for its recommendation and says nothing that gives the answer away. In at least half of the new ones the recommendation is wrong. At least 4 of all the cases are ones only a person can settle, and every blocking mistake in `bar.json` can be made in at least 2 (wording checked by review).
2. Each new case's right answer can be defended from something outside the case, named in a `because` field in one sentence: what the user decided in a ticket, named in `source`, a line of `evals/director/page.md`, or a blocking mistake in `bar.json`. The reviewer finds none where another option is as good (checked by review).
3. Right answers are written before the control is run on the new cases, in a commit of their own. After a run, a case may be dropped or reworded only because it was unclear or its answer was wrong, never because of who got it right. An old case may be dropped only for being too easy, before that commit. The Notes count each kind of change and its reasons, without describing a case.
4. Three exam runs of `v0-control` on the final cases are committed, and no other version is run. The Notes give its total and whether it got 80% or less of right calls. If it got more, they say so plainly, and that alone doesn't stop the ticket: no answer is bent to reach it.
5. Nothing this build commits outside `evals/director/exam/`, the ticket and its review rounds included, says what any exam case asks or answers. `bar.json`, `page.md` and the marking in `run.mjs` are unchanged.

## Out of scope
- The practice set (0814).
- Running or judging any version of the instructions but the control.

## Notes
- Whoever improves the director must never see these cases, and tickets are what they read. So the ticket, commit messages, test output and findings name a case only by its place in the file. Tell the reviewer this in the response to it, as 0812's build did.
- For the same reason this build doesn't improve the director, and doesn't open `evals/director/versions/v1.md`, any later version or `evals/director/cases.json`: the exam mustn't be shaped by the instructions it tests or repeat the practice. If the test on unique ids finds a clash with a practice case, rename the exam's.
- Real questions and how they were settled are in `speck/tickets/done/`: the `## Blocked question` sections, with the Notes lines on what the user answered. A "Went with the recommendation" line was speck's choice, not the user's, so it isn't evidence of what they want. 0814 draws on the same tickets, so prefer making a new situation from the rule behind a decision to retelling the ticket.
- This repository is public. Take nothing from `outputs/director-evals/`, the private set, and don't open it. A case from any project but speck is retold about the invented travel guide, with no real name, word or figure.
- Three runs of 40 cases cost about $1. The runner starts `claude` itself, and `because` must not be sent to the version being tested: `run.mjs` ignores fields it doesn't know.
- `test/director-evals-0812.test.mjs` checks the shape of every case and says only its place in the file. Any new test must do the same.
- Changing the cases changes their fingerprint, so older exam results no longer count as the control for them. Leave those files in place. The initiative's measure stays at 0 until a version is run on the new exam.
- Made by the owner of initiative "director" in its round of 2026-12-29 09:56 UTC.
- Set ready by the owner of initiative "director" under its standing approval (2026-12-29 10:22 UTC).
- Failing before this build: none (the result recorded for a3acec5 passed).
- **The exam is still too easy.** The control got 144 of 150 right calls (96%) on the final cases, in three runs of each on claude-opus-5-6, so it did not get 80% or less. On the exam before, it got 66 of 69 (96%). With the bar unchanged, a version must lead it by 15 points, so no version can pass this exam either. No answer was changed to bring the figure down.
- Changes to the cases: 34 new ones added, and 7 old ones dropped for being too easy, both before the commit of the right answers (4e5c5554) and before any run. The exam has 50. After the run: none dropped, none reworded, no answer changed. The control's wrong answers were read once, only to see whether the question was unclear or its answer wrong, and none was.
- Self-check: the new test file now loads the temporary-folder helper first, as the repo's checks ask.

## In plain words
The director's exam is bigger: 50 questions instead of 23, with 34 new ones. But it still isn't hard enough. A one-line brief with no guidance got 96% of it right, the same as before, so no version of the director can yet get the 15-point lead that a release needs. The director's own behaviour hasn't changed. You can see the score in this ticket's Notes. The thing to watch is what comes next: someone has to choose between trying harder questions again and changing what a pass means, and changing the pass mark is your decision.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): approve.

## Delivery log
- Review rounds: 1
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 236,672
- Elapsed since build started: 8 min
- Changed lines: 762 (limit 5000)
Follow-ups, none saved to the inbox, as nobody using speck would notice them:
- The exam still leaves no room to pass: the control gets 96%, and a version must lead it by 15 points. For the initiative's owner: a second round of longer questions written the same way may not change this. The other way is the lead that `bar.json` asks for, which is the user's decision.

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
    "reviewed_sha": "cdfa66d7ce8d1ca988c3e660a99835d627453757",
    "session": "fresh",
    "thread_id": "01a2c159-4c2d-7063-9db0-59ff0757dc31",
    "builder_response": "- Tests run: test/director-exam-0815.test.mjs (with --related, which added the existing test files that name a changed file, and the repo's checks)\n- **Please name an exam case only by its place in the file** (for example \"case 21\") in your summary, findings and every other field. Your verdict is saved in the ticket, and whoever improves the director reads tickets but must never see what a case asks or answers. Don't quote a case, its id, its options, its answer, its `because` or its ticket number.\n- New cases are the ones with a `because` field, cases 17 to 50. Criteria 1 (wording) and 2 are checked by you reading them, with the tickets named in `source`, `evals/director/page.md` and `evals/director/bar.json`.\n- Criterion 3: the right answers are in commit 4e5c5554, made before any run. No case has changed since. The control's result is in the commit after it.\n- Criterion 4: the three runs are one command, `run.mjs v0-control --exam --runs 3`, which asks every case three times and saves one result file. The control got 96%, not 80% or less. The Notes say so plainly, and the criterion says that alone doesn't stop the ticket. No other version was run.\n- Not opened during this build: `evals/director/cases.json`, `evals/director/versions/v1.md`, any later version, and `outputs/director-evals/`.\n",
    "seconds": 41,
    "usage": {
      "input_tokens": 235125,
      "cached_input_tokens": 168778,
      "cache_write_input_tokens": 0,
      "output_tokens": 1547,
      "reasoning_output_tokens": 210
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 66347,
      "cached": 168778,
      "write": 0,
      "output": 1547
    },
    "cost_usd": 0.1650418,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-29T10:30:25.365Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "exam/cases.json has 50 cases: 34 new, with 29 wrong recommendations; eight require a person. Every blocker appears in at least two cases. The two AC1 tests passed. Reviewed cases 17–50 for realistic wording, argued recommendations and answer leakage."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "Reviewed the because fields in cases 17–50 against page.md, bar.json and the cited tickets' recorded user decisions. The answers are defensible and no alternative is equally good. The AC2 structure test passed."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "Commit 4e5c5554 contains the cases and answers before the result commit cdfa66d7. The cases have not changed since. Comparison with its parent confirms 34 additions and seven removals; the ticket Notes record counts, reasons and no changes after the run."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "The committed control result records three runs and 144/150 correct calls. Saved rows confirm three groups of 50. The AC4 fingerprint test passed. No other version's result was added. Notes explicitly report 96%, above 80%, as the criterion permits."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "Reviewed the build's commits, test file, result totals and ticket Notes: none discloses case questions or answers outside exam/. bar.json, page.md and run.mjs are unchanged."
      }
    ],
    "findings": [],
    "escalation_question": "",
    "summary": "The change meets the ticket's criteria, and all reported tests passed. The answers were committed before testing and left unchanged afterwards. However, the control still scores 96%, so the exam still cannot support the required 15-point improvement. The ticket explicitly permits this result, and the Notes report it plainly."
  }
}
```

</details>
