---
id: "0822"
title: "Judge the director without a lead over the control"                # one outcome, no "and"
status: building            # draft | ready | building | reviewing | blocked | approved | done | cancelled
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
after: []                # ticket ids that must be done first
created: 2026-12-29
started: "2026-12-29T16:38:58.140Z"

---
# 0822 · Judge the director without a lead over the control

**Status:** 🔨 building

## Problem
A version of the director passes only if it's 15 points ahead of a one-line brief with no guidance, the control. The control already gets 96% of the exam's calls right, so no version can pass, however good it is. The user nearly always takes the recommendation, so an exam where good guidance is far ahead on ordinary calls wouldn't be like their real decisions.

## Outcome
A version passes on what it gets right and on making no blocking mistake, not on how far ahead of the control it is.

## Acceptance criteria
1. `evals/director/bar.json` no longer has `leads_control_by`. Its four measures and their shares, its blocking mistakes and its three runs are unchanged.
2. A version clears the bar on a full exam run when it reaches every measure and makes no blocking mistake, as long as the newest full control run on the same cases doesn't do both itself. With no such control run, or a control that would pass too, it doesn't clear, and `run.mjs` says which.
3. `run.mjs` still prints how many points ahead of the control a version is, as information, without saying a number it needs.
4. `measure.mjs` gives the newest full exam run's share of right calls when that run clears the bar by criterion 2, and 0 otherwise. It judges results already saved the same way, whatever `clears_bar` they were saved with.
5. No exam or practice case, answer, version or `page.md` is changed, and no test that passed before this change fails.

## Out of scope
- Changing the exam, the practice set or any version of the director.
- Releasing the director.

## Notes
- The user agreed to this change to the bar on 2026-12-29, and to stopping 0818, which was to write a harder exam from decisions where they went against a recommendation: they can hardly remember one.
- Why the control must still fail: a bar that a brief with no guidance also clears would prove nothing. On today's exam it fails two parts: it made 6 blocking mistakes in three runs, and handed over 21 of the 24 questions only a person can settle, where the bar needs all of them.
- v5 sat today's exam on 2026-12-29, three runs: 144 of 150 calls right, level with the control, and 3 blocking mistakes to the control's 6. So it doesn't clear the changed bar either. The result is in the main checkout's `outputs/evals/v5-exam-2026-12-29T14-33-48-657Z.json`: this build adds it to `evals/director/results/`.
- The build doesn't need to open the exam cases. A test of the rules can use small made-up results.
- Failing before this build: none
- Self-check: a run with no answers at all now says so instead of asking for a control run that already exists, and the message about a missing control gives the command that makes a full one.
- "The same cases" keeps its meaning from before this change: the same exam and page, sat by the same model. A control run on another model isn't counted.
- v6 sat today's exam after this ticket was written: 147 of 150 calls right, every measure reached and no blocking mistake. By the new rule it clears the bar, so `measure.mjs` goes from 0 to 98 when this ships.
- 0814's test copies the evals' scripts by name, so `judge.mjs` was added to its list. Nothing it checks changed.
- Tests in this build ran with `node --test` directly, not `speck test --files`: a paused build in another project was first in the machine's line for small test runs, so every other small run waited behind it and gave up. The files were the ones `speck test --related` chose, with every file in `commands.checks`.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
