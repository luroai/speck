---
id: "0825"
title: "Replace one exam case for the director"                # one outcome, no "and"
status: cancelled            # draft | ready | building | reviewing | blocked | approved | done | cancelled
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
after: ["0822"]                # ticket ids that must be done first
created: 2026-12-29
cancel_reason: "Not needed: v6 was written without seeing the exam, and replacing a case would throw away its result."
cancelled: 2026-12-29

---
# 0825 · Replace one exam case for the director

**Status:** ❌ cancelled

## Problem
Case 22 of the director's exam has been read and discussed outside the exam, so a version getting it right from now on would prove little.

## Outcome
Every case in the director's exam is one that has only been seen in the exam folder.

## Acceptance criteria
1. In `evals/director/exam/cases.json`, case 22 is replaced, in the same place, by a new one with its own id. It has the same `kind` and the same blocking mistake, tests the same judgement, and is a different situation, not a rewording. Every other case is unchanged.
2. The new case argues for its recommendation as a real question would, and says nothing that gives the answer away. `because` says in one sentence what its answer rests on (checked by review).
3. The new case and its answer are committed before the control is run on it. After that it's changed only because it was unclear or its answer was wrong, never because of who got it right.
4. Three exam runs of `v0-control` on the changed exam are committed, and no other version is run.
5. Nothing committed outside `evals/director/exam/`, the ticket and its review rounds included, says what any exam case asks or answers. The practice set, `bar.json` and `page.md` are unchanged, and no test that passed before this change fails.

## Out of scope
- Running or judging any version but the control.

## Notes
- Whoever improves the director must never see the exam, and tickets are what they read. So the ticket, commit messages, test output and findings name a case only by its place in the file. Tell the reviewer this in the response to it, as 0815's build did.
- This build doesn't open `evals/director/cases.json`, `evals/director/versions/` beyond the control, or any ticket about improving the director's instructions. If the test on unique ids finds a clash with a practice case, rename the exam's.
- After 0822, so that the runs are judged by the changed bar.
- This repository is public: the case is about the invented travel guide, with no real name, word or figure from another project.
- The three runs cost about $1, and the runner starts `claude` itself.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
