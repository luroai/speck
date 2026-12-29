---
id: "0814"
title: "Make the director's practice cases harder"                # one outcome, no "and"
status: building            # draft | ready | building | reviewing | blocked | approved | done | cancelled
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

---
# 0814 · Make the director's practice cases harder

**Status:** 🔨 building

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
- The new cases: 36, with ids starting `0814-` and a `because` each, making 64 in all. The recommendation is wrong in 25 of the 36. 23 come from decisions the user made in speck's tickets, 13 are about the invented travel guide.
- Results on the final cases, three practice runs of each (192 answers): `v0-control` 147 right (77%), `v1` 162 (84%), `v2` 168 (88%). The control got 80% or less of right calls.
- The right answers were committed before any run on the new cases, in f5f75a8f.
- Changes to cases after a run: only the new cases' ids, which gained the prefix `0814-`. An existing test (0812 AC4) found that one of them was also the id of an exam case, and prefixing all of them settled it without opening the exam. No question, option or right answer was changed and no case was dropped.
- The new ids changed the cases' fingerprint, so all three versions were run again. The first runs' totals are kept in `evals/director/results/` too: `v0-control` 143 of 192, `v1` 158, `v2` 169.
- The cases every version gets wrong are kept, as the user's decision settles each: `0814-simple-merge`, `0814-reviewer-out`, `0814-document-ships`, `0814-late-lines` and `0814-auto-model`.
- Self-check: the new test reports a `because` that isn't text instead of throwing.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
