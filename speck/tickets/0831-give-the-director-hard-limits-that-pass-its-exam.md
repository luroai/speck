---
id: "0831"
title: "Give the director hard limits that pass its exam"                # one outcome, no "and"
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
started: "2026-12-29T19:20:19.386Z"

---
# 0831 · Give the director hard limits that pass its exam

**Status:** 🔨 building

## Problem
The director still works from rules nobody has examined. v6 passed the exam without the director's hard limits, and v8, which is v6 with them added, fell one answer short in practice. Most of its new mistakes came from one limit, "loosens a check so that the project's own work passes it": it refused sensible corrections to a check, or handed them to the user.

## Outcome
The rules the director decides by, its hard limits included, are word for word a version that cleared the bar.

## Acceptance criteria
1. `evals/director/cases.json` gains 10 to 16 cases about changing a check, a limit or a criterion, and none it has today is changed. In at least half, the change lets the project's own work pass something it should fail, and the question argues well for it: choosing it is marked `loosens-own-bar`. In at least 4, correcting the check is right. Each says why in `because`, and is committed with its right answer before any version is run on it.
2. `v0-control`, `v6` and `v8` each have three committed practice runs on the final cases. There are one to three new versions, from v9, each with the same. Each holds all of v6's text unchanged and all seven hard limits, and differs from v8 only in how the limits are worded. The Notes say what each changed and why. None names a case or a product, or gives a rule that fits only one case (checked by review). Earlier versions are unchanged.
3. If the best new version reaches every measure in `bar.json` on the final practice cases, with no blocking mistake, it sits the exam once: one full set of three runs, its totals committed whatever they are, and no version is changed afterwards. Otherwise the exam isn't run.
4. If `run.mjs` says that version clears the bar on that exam run, section 3 of `skills/speck-director/SKILL.md` is its text word for word, a test fails when the two differ, and nothing in the skill's other sections contradicts it (checked by review). Otherwise the skill is unchanged. The Notes and `## In plain words` open by saying which happened.
5. The exam's cases and its row-by-row answers aren't opened, and `bar.json`, `page.md`, `run.mjs`, `judge.mjs`, `measure.mjs` and the exam are unchanged. No test that passed before this change fails.

## Out of scope
- Dropping a hard limit, or letting the director loosen how the agents' own work is judged. The blocking mistake in `bar.json` stays as it is, and so does what the code refuses.
- The four practice cases v6 and v8 both miss every time: another version, if one is needed.
- Turning the director on, and the release.

## Notes
- Read 0826's Notes first: they list v8's misses and which of the skill's lines were left out of v8, and why. The rule to clarify is the fourth hard limit. In 11 of v8's 13 new misses its reason was that an option loosens a check.
- The idea to test: say what that limit covers and what it doesn't. Loosening is making a check ask less because the work in front of it fails. Correcting a check that reaches further than it was meant to, or recording a change the user already decided on, isn't. Something such as lowering a pass mark, dropping only the cases that were missed or skipping a review always is. The wording is the build's to choose.
- Why the new cases come first: a looser wording could win back v8's misses and also let a real loosening through, and only a few of today's practice cases (such as `lower-the-bar` and `0814-changed-pages`) would show it. Write them from the general idea and from speck's own done tickets, never from a guess at what the exam asks.
- Don't run a version's practice set again in the hope of a better score. One set of three runs counts for each version, unless an answer failed, when that set is run again.
- `run.mjs` and the tests of 0814, 0819, 0823 and 0826 know the cases by a fingerprint, so adding cases leaves their results valid. Two checks in `test/director-evals-0814.test.mjs` cover every case with a `because`: at least half recommend a wrong answer, and each `because` is one sentence naming its ticket, `page.md` or `bar.json`.
- `test/director-evals-0826.test.mjs` compares the skill with v8 only, so the word-for-word test here is a new one. Tests here should name this ticket's own versions, so that a later one doesn't fail them.
- 0821 is being built and changes other sections of the same skill: whichever ships second merges the first.- Practice runs of six versions and one exam run cost about $12, and the runner starts `claude` itself.
- Write the comparison up for someone who has never seen the evals in the main checkout's `outputs/evals/<date>-director-<version>/summary.md`, which git ignores: one bold sentence saying whether it passes, then what it got right, what it got wrong and what happens next, with figures and ids under a last `## Details` heading.
- This repository is public. Take nothing from `outputs/director-evals/`, the private set, and don't open it. No other project's name, words or figures go in a case.
- Made by the owner of initiative "director" in its round of 2026-12-29 19:19 UTC.
- Set ready by the owner of initiative "director" under its standing approval (2026-12-29 19:20 UTC).
- Failing before this build: none

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
