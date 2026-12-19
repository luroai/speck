---
id: "0789"
title: "Track an initiative's measure as its tickets ship"                # one outcome, no "and"
status: building            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 2              # 1 (highest) to 5, or 0 on a fix ticket
size: M                  # S | M  (L is never ready; split it)
risk: low                # low | high (auth, payments, data deletion, migrations, infra, secrets)
kind: code               # code | task (what the build does: changes the project's code, or does a task and leaves its result in outputs/)
type: ""                 # blank | bug (a ticket that fixes a defect) | fix (fixes a broken base branch, at priority 0)
level: ""                # blank: no level, so the settings decide. Otherwise one of the levels in speck/config.yml, such as quick, balanced or deep
stream: ""               # blank: no work stream. Otherwise the id of one listed under streams: in speck/config.yml
builder: ""              # blank: the builder your settings give when the build starts
builder_model: ""        # blank: your settings' builder_model, given only to the builder they name
builder_effort: ""       # blank: your settings' builder_effort. Otherwise low | medium | high | xhigh | max
reviewer: ""             # blank: the reviewer your settings give when each review round starts
reviewer_model: ""       # blank: your settings' reviewer_model (blank there too: the reviewer's default)
reviewer_effort: ""      # blank: your settings' reviewer_effort. Otherwise low | medium | high | xhigh | max
source: ""               # e.g. speck/ideas/2026-10-08-csv-export.md
after: ["0788"]                # ticket ids that must be done first
created: 2026-12-19
built_on: "0788"
started: "2026-12-19T10:48:58.990Z"

---
# 0789 · Track an initiative's measure as its tickets ship

**Status:** 🔨 building

## Problem
With 0788 an initiative shows how many of its tickets are done, but tickets shipped is activity, not progress: ten tickets can ship while the thing the initiative is about gets no better. The user can't see whether the work is moving the number the goal is stated in.

## Outcome
An initiative can name a measure, a command that prints a number and a target for it, and speck records that number as the initiative's tickets ship.

## Acceptance criteria
1. An initiative's `measure` has `command`, `target`, `direction` (`up` or `down`) and an optional `unit`. `speck initiative measure <id>` runs the command in the base branch's checkout with a time limit, takes the number from the last line it prints (a bare number, or JSON with a numeric `value`), and appends `{at, value, commit, after}` to `speck/initiatives/<id>.measures.jsonl`, `after` being the ticket of that initiative that shipped last. Output with no number is refused and recorded as a failed reading, with nothing appended.
2. `speck run` takes a measure after each ticket of the initiative ships, and at most once a day when none has. A measure that fails or times out is logged and never stops or fails the ship.
3. `speck status --json` gives each initiative its `measure` settings, its `measures` (the last 50 readings), `latest` and `reached` (whether the latest reading meets the target in its direction). When it is reached, `speck status` says so and leaves marking the initiative done to the user.
4. `speck initiative show <id>` prints the goal, the latest reading against the target, each reading with the ticket that shipped before it, the tickets by status, and, for each of the last eight weeks, the tickets of the initiative shipped and what they cost.
5. The panel shows each active initiative's latest reading against its target beside its ticket count, and the measure is documented with an example whose command is a one-line script.

## Out of scope
- Deciding what the measure's command should be for a project.
- Charts of the readings in the panel.
- Acting on a reading, such as creating tickets when the number stalls.

## Notes
<!-- Constraints, links and decisions. Optional. -->
- Failing before this build: not checked
- The readings files aren't committed by speck: a commit on the base branch for each reading would make a ship that's running test again. With worktrees off, the checks for uncommitted files leave them out, so they never stop a build, review or ship.
- A measure's time limit is 5 minutes.
- Self-check: a worktree left behind no longer delays the reading after its ticket's ship, a reading is refused when the folder leaves the base branch while the command runs, and the ship test now covers readings that were committed and added to since.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
