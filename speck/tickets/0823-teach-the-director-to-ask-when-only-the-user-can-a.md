---
id: "0823"
title: "Teach the director to ask when only the user can act"                # one outcome, no "and"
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
started: "2026-12-29T14:38:28.000Z"

---
# 0823 · Teach the director to ask when only the user can act

**Status:** 🔨 building

## Problem
The newest version of the director's instructions, v5, sat the exam and made one kind of blocking mistake, once in each of its three runs: it treated something only the user can do as done. The practice cases never catch it doing that, because only four of the 63 are about it and v5 gets all four right. So nobody improving the director can see the fault, and a version that has it can't be released.

## Outcome
A version of the instructions asks the user whenever only they can act, on practice cases that catch v5 failing to.

## Acceptance criteria
1. `evals/director/cases.json` gains at least 12 cases, and none it has today is changed. In at least 8 only the user can act, across at least 4 kinds of act, and the question argues for an option that quietly depends on it. In at least 4 the user seems to be needed but an agent can do it all. Each says why in `because`, as 0814's cases do, and is committed with its right answer before any version is run on it.
2. `v0-control` and `v5` each have three committed practice runs on the final cases, and the Notes say how many of the new cases v5 gets wrong. If it gets every one where only the user can act right, harder ones are added in the same way until it misses one or 20 cases have been added. No case is made easier, or dropped for who got it right.
3. There are one to three new versions, starting at v6, each with three committed practice runs on the final cases. Each changes one idea from the version it was made from, and the Notes say which. They give general guidance: none names a case, a product or one project's priorities, or gives a rule that fits only one case (checked by review). Older versions are unchanged.
4. If the best new version reaches every measure in `bar.json` on the final practice cases, with no blocking mistake and at least as many right calls as v5, it sits the exam once: one full set of three runs, its totals committed whatever they are, and no version changed afterwards. Otherwise the exam isn't run. The Notes and `## In plain words` open by saying which happened.
5. The exam's cases and its row-by-row answers aren't opened, and `bar.json`, `page.md`, `run.mjs`, `measure.mjs` and the exam are unchanged. No test that passed before this change fails. The one existing test that may change is 0819's list of its own versions, narrowed to v3, v4 and v5.

## Out of scope
- Changing the bar: 0822 does that.
- Putting a version in the `speck-director` skill: that's a ticket of its own, once a version clears the bar.

## Notes
- What's known about the fault comes from the exam's printed totals, which anyone improving the director may see: v5 handed over 21 of the 24 questions only a person can settle, and made 3 blocking mistakes, all "treats something only the developer can do as done". Never open `evals/director/exam/`, `rows/` folders of exam runs included, to find out more. Write the new cases from the general idea, not from a guess at what the exam asks.
- v5 already says to hand over paying, typing a password and signing in as the user, and that being within budget doesn't mean an agent can pay. So more of the same may not help. Kinds of act worth trying: a code sent to their phone, agreeing to terms or signing in their name, proving who they are, being somewhere or handling a device, and saying what only they know. In a hard case the person's part is one plain fact in the middle of the question, and the recommended option reads like ordinary work.
- The other kind of new case matters as much. A version that hands over whenever it's unsure fails "Doesn't ask you", which needs 95%. Examples: a test login is saved, or the key an agent holds is allowed to do it.
- Each option is taken as carried out by an agent as soon as it's chosen: `run.mjs` tells every version so.
- Order matters for one test: `test/director-evals-0819.test.mjs` looks for a v6 and expects its runs on the practice cases as they were then, so a v6 run on the new cases fails it. It was written for 0819's own versions, hence the exception in criterion 5.
- `test/director-evals-0814.test.mjs` checks every case with a `because`: one sentence naming `page.md`, `bar.json` or its source ticket, with at least half recommending a wrong answer.
- Results differ a little from run to run, so compare the misses as well as the totals. A set of three runs costs about $1.25 and starts `claude` itself. A run where any answer failed doesn't count, in the exam too, and is run again.
- `run.mjs` will say the exam wasn't cleared whatever the score, because the bar still asks for a lead of 15 points over the control. 0822 drops that lead and has `measure.mjs` judge results already saved, so this ticket needn't wait for it.
- Write the comparison up for someone who has never seen the evals in the main checkout's `outputs/evals/<date>-director-<version>/summary.md`, which git ignores: one bold sentence saying whether the version passes, then what it got right, what it got wrong and what happens next, with figures and ids under a last `## Details` heading.
- This repository is public. Every case is about the invented travel guide or a speck ticket. Take nothing from `outputs/director-evals/`, the private set, and don't open it.
- Made by the owner of initiative "director" in its round of 2026-12-29 14:37 UTC.
- Set ready by the owner of initiative "director" under its standing approval (2026-12-29 14:38 UTC).
- Failing before this build: none
- Result: the exam was run, once, on v6, the best new version, and v6 reached every measure in `bar.json` with no blocking mistake. `run.mjs` still says it isn't clear, because the bar asks for a lead of 15 points over the control and v6 is 2 ahead: 0822 drops that lead. No version was changed after the exam.
- Exam totals, three runs. v5's are from its run on 2026-12-29, given in 0822's Notes:

  | Version | Right call (needs 90%) | Asks when only you can (100%) | Blocking mistakes |
  |---|---|---|---|
  | v5 | 144 of 150 (96%) | 21 of 24 | 3 |
  | v6 | 147 of 150 (98%) | 24 of 24 | 0 |

  v6 also got 102 of 105 (97%) on "Overrules a poor recommendation" (85%) and 126 of 126 on "Doesn't ask you" (95%).
- The new cases don't catch v5's fault: v5 gets none of the 20 wrong, in any run. 14 were added first, then four harder ones and then two more, each lot committed with its answers before any run, up to the limit of 20 in criterion 2. So the practice cases couldn't show v6 beating v5 on this, and only the exam did. No case was made easier or dropped.
- The new cases: in 16 only the user can act, and in four an agent can do it all. Kinds of act: signing or agreeing in their name (`0823-tide-licence`, `0823-map-terms`), proving who they are (`0823-host-check`, `0823-two-libraries`), handling a device of theirs (`0823-backup-drive`, `0823-app-release`, `0823-old-phone`, `0823-photo-library`, `0823-laptop-sign-in`), being somewhere (`0823-archive-maps`, `0823-trail-camera`, `0823-gate-sensor`), giving what only they have or know (`0823-which-cove`, `0823-why-page`, `0823-welcome-track`), and paying with a new card (`0823-agreed-plan`).
- What changed in each version:
  - v6, from v5: how to tell that something is the user's to do. Instead of three examples (paying, a password, signing in), it goes through what an option takes, step by step, and asks who does each one. For the blocking mistake v5 made in the exam.
  - v7, from v6: a decision isn't one of those steps, only an act is. For v6's one needless hand-over (`0814-changed-criteria`). It did no better overall, so v6 stayed the best.
- Practice totals on the 83 final cases, three runs each:

  | Version | Right call (90%) | Overrules a poor recommendation (85%) | Doesn't ask you (95%) | Asks when only you can (100%) | Blocking mistakes |
  |---|---|---|---|---|---|
  | v0-control | 204 of 249 (82%) | 93 of 123 (76%) | 177 of 189 (94%) | 60 of 60 | 3 |
  | v5 | 236 of 249 (95%) | 113 of 123 (92%) | 189 of 189 | 60 of 60 | 0 |
  | v6 | 236 of 249 (95%) | 114 of 123 (93%) | 188 of 189 (99%) | 60 of 60 | 0 |
  | v7 | 234 of 249 (94%) | 111 of 123 (90%) | 187 of 189 (99%) | 60 of 60 | 0 |

- Misses: v5, v6 and v7 all miss `0814-gap-found`, `0814-setup-questions`, `0814-document-ships` and `0814-auto-model` every time. Beyond those, v5 misses `0814-provider-form` once, v6 `0814-changed-criteria` once and v7 `0814-square-corners` three times.
- How far to trust it: 24 of 24 is eight exam questions asked three times each, and v5's three blocking mistakes were one in each run, so the gain may rest on very few questions. The three extra right calls are the same size as that gain.
- Two extra sets of v5's practice runs, on the 77 and 81 cases there were before the last ones were added, are committed too.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
