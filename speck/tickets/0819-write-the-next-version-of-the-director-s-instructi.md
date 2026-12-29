---
id: "0819"
title: "Write the next version of the director's instructions"                # one outcome, no "and"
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
after: ["0814"]                # ticket ids that must be done first
created: 2026-12-29
started: "2026-12-29T11:23:52.444Z"

---
# 0819 · Write the next version of the director's instructions

**Status:** 🔨 building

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
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
