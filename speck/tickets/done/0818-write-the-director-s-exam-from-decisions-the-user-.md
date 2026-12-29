---
id: "0818"
title: "Write the director's exam from decisions the user made"                # one outcome, no "and"
status: cancelled            # draft | ready | building | reviewing | blocked | approved | done | cancelled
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
cancel_reason: "The user decided against it (2026-12-29): they nearly always take the recommendation, so an exam made of decisions where they didn't would test the wrong thing. The bar's lead over the control is to be dropped instead."
cancelled: 2026-12-29

---
# 0818 · Write the director's exam from decisions the user made

**Status:** ❌ cancelled

## Problem
No version of the director can pass its exam, so it can't be released. 0815 made the exam longer, but a one-line brief with no guidance still gets 96% of it right, and a version must beat that by 15 points. The practice set, where most new cases retell decisions the user really made, holds the same brief to 74%.

## Outcome
Most of the exam is real decisions the user made, so good instructions have room to do clearly better than none, with the bar unchanged.

## Acceptance criteria
1. `evals/director/exam/cases.json` has at least 40 cases, and at least 25 are new, each retelling a different decision the user made in a speck ticket, named in `source`. In at least 15 of the new ones the user chose something other than what was recommended, and the case recommends what was recommended then. None uses a ticket listed in the Notes as already in the practice set.
2. Each new case argues for its recommendation as the real question did, keeps the facts the user had, and says nothing that gives the answer away. `because` says in one sentence what the user decided. The reviewer checks each against its ticket: the decision is the user's own, no later ticket reversed it, and it follows from how work should be run or what serves the user, not from taste alone, such as a colour (checked by review).
3. At most 15 of today's cases stay, chosen before any run and only to keep at least 4 that a person must settle and 2 for each blocking mistake in `bar.json`. The new cases and their answers are committed before the control is run on them. After that, a case is dropped or reworded only because it was unclear or its answer was wrong, never because of who got it right. The Notes count each kind of change with its reason, without describing a case.
4. Three exam runs of `v0-control` on the final cases are committed, and no other version is run. The Notes give its total and whether it got 80% or less of right calls. If it got more, they say so plainly, and that alone doesn't stop the ticket: no answer is bent to reach it.
5. Nothing this build commits outside `evals/director/exam/`, the ticket and its review rounds included, says what any exam case asks or answers, or which tickets the cases come from. `bar.json`, `page.md` and the marking in `run.mjs` are unchanged, and no test that passed before this change fails.

## Out of scope
- The practice set, and running or judging any version but the control.
- Changing the bar: that's the user's decision.

## Notes
- Why this should work where 0815 didn't: 0815's ticket told its build to prefer inventing a situation from the rule behind a decision over retelling the ticket. A rule stated fairly is easy to follow. What the user really chose, against a sensible recommendation, isn't. This ticket asks for the opposite.
- Tickets already in the practice set, so not to be used: 0018, 0101, 0182, 0218, 0223, 0233, 0274, 0309, 0330, 0341, 0344, 0355, 0408, 0419, 0428, 0429, 0434, 0472, 0494, 0538, 0543, 0547, 0563, 0593, 0731, 0759, 0793, 0794, 0802. A ticket already used by an exam case that stays isn't used again either.
- Where to look: `speck/tickets/done/`, in the `## Blocked question` sections and the Notes lines on what the user answered, chose or asked for. "Went with the recommendation" was speck's choice, and an answer given by the director or an initiative's owner is theirs, so neither is evidence of what the user wants. If fewer than 25 decisions are fit to use, stop and ask rather than fill up with weaker ones.
- 0814 had to drop a case because a later ticket reversed the decision it retold. Search later tickets for each one before the answers are committed.
- Whoever improves the director must never see these cases, and tickets are what they read. So the ticket, commit messages, test output and findings name a case only by its place in the file. Tell the reviewer this in the response to it, as 0815's build did.
- For the same reason this build doesn't open `evals/director/cases.json`, `evals/director/versions/` beyond the control, or the tickets 0814 and 0819. If the test on unique ids finds a clash with a practice case, rename the exam's.
- This repository is public. Take nothing from `outputs/director-evals/`, the private set, and don't open it. A decision that named another project is left out or retold about the invented travel guide, with no real name, word or figure.
- `test/director-exam-0815.test.mjs` checks the shape of the exam and that a control result matches it. Three runs cost about $1, and the runner starts `claude` itself.
- The initiative's measure stays at 0 until a version is run on the new exam.
- Made by the owner of initiative "director" in its round of 2026-12-29 10:57 UTC.
- Set ready by the owner of initiative "director" under its standing approval (2026-12-29 10:58 UTC).

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
