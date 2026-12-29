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

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
