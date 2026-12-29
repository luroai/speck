---
id: "0812"
title: "Keep the director's evals in the repository"                # one outcome, no "and"
status: done            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 3              # 1 (highest) to 5, or 0 on a fix ticket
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
created: 2026-12-29
started: "2026-12-29T07:58:46.513Z"
approved: "2026-12-29T08:03:00.997Z"
finished: "2026-12-29T08:45:47.071Z"

---
# 0812 · Keep the director's evals in the repository

**Status:** ✅ done

## Problem
The director's test cases, bar and runner are in `outputs/`, which git ignores, so they exist on one machine only. Anyone moving speck to another machine loses them, and nobody else can check how the director was tested.

## Outcome
A fresh clone of speck has everything needed to test a version of the director.

## Acceptance criteria
1. `evals/director/` holds the practice cases, the exam cases, the bar, the invented user's page, the runner, the measure script, and the versions `v0-control` and `v1`, each the same as in the main checkout's `outputs/director-public/`, apart from paths in comments.
2. The runner and the measure script read and write only inside `evals/director/` and the system's temporary folder, so they work in a clone that has no `outputs/`. With a stand-in `claude` command, a practice run prints its totals and saves a result there.
3. Each run's row-by-row answers are ignored by git. Its totals in `results/` aren't.
4. Every case has an id no other has, 2 to 4 options, a recommendation and right answers that are among its options (or `hand_over`), and harms that `bar.json` names. A case with a `source` names a speck ticket that exists.
5. `speck/initiatives/director.md` names the new paths, and says the cases are public, the exam is never opened by whoever improves the director, and a case taken from another project is retold about the invented one before it's committed (checked by review).

## Out of scope
- Making the cases harder, changing the bar, or improving the director's instructions.
- Copying anything from `outputs/director-evals/`, which holds the first, private set. It stays where it is.
- Shipping `evals/` to projects that install speck.

## Notes
- Asked for by the user on 2026-12-29. The cases were retold about an invented travel guide, or come from this repository's own tickets, and `outputs/director-public/` is the only folder to copy from. Leave out its `results/rows/` and `exam/rows/`.
- The initiative's measure command changes with `speck initiative set`, not by hand. It must be the new path once this ships.
- The exam being in the repository means only the instruction keeps the owner from reading it, as was already so in `outputs/`.
- Failing before this build: none
- Self-check: took out two results of `v2`, which another session was writing in `outputs/director-public/` during this build and which isn't in this ticket.
- The totals in `results/` for `v0-control` and `v1` are copied too, as the measure script and the runner's comparison with the control read them.
- The measure command was changed with `speck initiative set` in a throwaway clone and brought onto this branch, so it changes when this ships and not before.
- Pictures: none, because nothing anyone sees changed.

## In plain words
Everything needed to test a version of the director now comes with speck's own repository, in a folder called evals: the practice cases, the exam, the bar, the invented user's page, the runner, and the first version with its one-line control. Before, it was on one machine only.

To see it, download a fresh copy of speck and run the practice set as the director initiative describes. A real run uses your Claude account and costs under $1. The totals are kept with the project, and the row-by-row answers stay on your machine.

Worth keeping an eye on: the exam is now public, so only the instruction not to open it keeps it unseen. A second version of the director was being written in the old folder during this build. It isn't included, so it needs copying across, and new work should go in the new folder. Nothing changes for projects that use speck.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): approve.

## Delivery log
- Review rounds: 1
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 189,540
- Elapsed since build started: 4 min
- Changed lines: 1214 (limit 5000)
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->

Follow-ups, none for the inbox:
- `outputs/director-public/` has a `v2` and its results, written by another session during this build. Copy them into `evals/director/` once this ships.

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
    "reviewed_sha": "bed7f501667cf30db6a30ed89eb3abcae158509a",
    "session": "fresh",
    "thread_id": "01a2c0d2-5139-7013-939b-2b0804e362b2",
    "builder_response": "- Tests run: test/director-evals-0812.test.mjs, with `speck test --related`, which added 35 existing test files and the project's checks. 0 failures.\n- AC1, sameness: the copy was compared with `diff -r` against the main checkout's `outputs/director-public/`. The only difference in a copied file is the path in run.mjs's usage comment. No lasting test compares them: `outputs/` isn't in a clone, and the practice cases are meant to be made harder later.\n- Left out on purpose: `versions/v2.md` and its two practice results. Another session wrote them in `outputs/director-public/` during this build, and the ticket names only `v0-control` and `v1`. The `rows/` folders are left out as the Notes say.\n- AC4, sources: the test asks `git ls-files` which tickets exist rather than reading this repo's speck/ folder (0122).\n- AC5: the measure command was changed with `speck initiative set`, run in a throwaway clone where this branch was `main`, because the command only works on the base branch and the new path mustn't be used before it ships.\n- The exam cases were copied and checked by code, and weren't opened by the builder. If you quote one in a finding, name only its place in the file, as findings are committed.\n",
    "seconds": 35,
    "usage": {
      "input_tokens": 188484,
      "cached_input_tokens": 134834,
      "cache_write_input_tokens": 0,
      "output_tokens": 1056,
      "reasoning_output_tokens": 78
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 53650,
      "cached": 134834,
      "write": 0,
      "output": 1056
    },
    "cost_usd": 0.1313434,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-29T08:02:53.057Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "The passing AC1 test checks all required files exist. Direct comparison with the main checkout's outputs/director-public/ confirms every copied file matches, except the permitted usage-comment path in run.mjs. Only v2 and row files were excluded."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "run.mjs and measure.mjs resolve their data paths relative to evals/director/; the runner uses /tmp for its working folder. Passing AC2 tests run the tracked files without outputs/, exercise a stand-in claude command, verify printed totals and saved answers, and execute the measure script."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": ".gitignore excludes results/rows/ and exam/rows/. The passing AC3 test checks git's ignore behaviour, confirms totals remain eligible for tracking and verifies no row files are tracked."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "Both passing AC4 tests validate practice and exam cases together: unique ids, option counts, recommendations, right answers, named harms and source tickets present in git."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "speck/initiatives/director.md names the new measure command and evaluation paths. Its 'How to work towards it' section explicitly states that material is public, whoever improves the director never opens the exam, and cases from other projects must be retold about the invented project before commitment."
      }
    ],
    "findings": [],
    "escalation_question": "",
    "summary": "The director's public evaluation material is now kept in the repository, with saved totals tracked and individual answers ignored. The copied material matches the originals, and tests verify it works without outputs/. The reported test run has no failures. No blocking concerns found."
  }
}
```

</details>
