---
id: "0792"
title: "Let an initiative be standing, with no end"                # one outcome, no "and"
status: building            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 2              # 1 (highest) to 5, or 0 on a fix ticket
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
after: ["0791"]                # ticket ids that must be done first
created: 2026-12-20
built_on: "0791"
started: "2026-12-20T15:38:45.205Z"

---
# 0792 · Let an initiative be standing, with no end

**Status:** 🔨 building

## Problem
An initiative must be a goal with an end. Some work never ends, such as keeping the ideas inbox triaged or doing the same job every week, so today it either has no initiative or one with a made-up end that speck then offers to mark done.

## Outcome
An initiative can be standing: work that goes on with no end, shown as that.

## Acceptance criteria
1. An initiative's frontmatter has `type`, `goal` or `standing`, and a blank or missing one is `goal`. A standing initiative needs its Goal and Why sections and no Done when, and `speck lint` accepts that. `speck initiative new "<title>" --standing` creates one from a template without Done when, and `speck initiative set <id> type <value>` changes it.
2. speck never says a standing initiative is reached and never suggests marking it done. When it has a measure, `speck status` and `speck initiative show` say whether the latest reading is on target or off it.
3. `speck status` and `speck initiative show` label a standing initiative as standing, and count its tickets shipped this week and last week in place of done out of all. `speck status --json` gives each initiative its `type` and, for a standing one, those two counts.
4. The panel's board shows a standing initiative with its count for this week in place of done out of all.
5. Standing initiatives are documented with one example, and no test that passed before this change fails.

## Out of scope
- Creating a standing initiative's tickets automatically: 0793.
- A schedule for its work: 0793 and 0796.

## Notes
- A week starts on Monday, in the machine's local time.
- Failing before this build: not checked
- Self-check: a `type` written by hand as a list or a block is refused by the check rather than read as a word, with a test.
- Two existing tests changed because the criteria add to what they list in full: the JSON of an initiative (0788 AC3) and the settings' keys (0791).

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
