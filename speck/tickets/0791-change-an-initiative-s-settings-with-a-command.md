---
id: "0791"
title: "Change an initiative's settings with a command"                # one outcome, no "and"
status: ready            # draft | ready | building | reviewing | blocked | approved | done | cancelled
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
after: []                # ticket ids that must be done first
created: 2026-12-20

---
# 0791 · Change an initiative's settings with a command

**Status:** 📋 ready

## Problem
An initiative's settings can be changed only by editing its file by hand. The panel, or any tool that shows speck's work, has no checked way to change one, and a slip in the file is found only by `speck lint`.

## Outcome
`speck initiative set <id> <key> <value>` changes one setting of an initiative, checked first.

## Acceptance criteria
1. `speck initiative set <id> <key> <value>` sets `title`, `status`, `measure.command`, `measure.target`, `measure.direction` or `measure.unit`. It changes that setting's line in the file's frontmatter and nothing else in the file, and commits the file.
2. It refuses, changing nothing, an initiative that doesn't exist, a key it doesn't know and a value the key doesn't allow (a `status` other than `active`, `done` or `dropped`, a `measure.direction` other than `up` or `down`, a `measure.target` that isn't a number). The message names the keys or values it does allow.
3. Setting a measure field on an initiative with no measure adds the measure, and `speck initiative set <id> measure ""` removes it. A measure left without a command or a target is refused.
4. `speck status --json` gives each initiative `settings`: every key `speck initiative set` accepts, each with its current value, the values it allows and a one-line explanation, so a tool can list and change them without knowing them beforehand.
5. The command is documented beside the other initiative commands, and no test that passed before this change fails.

## Out of scope
- Settings for an initiative's owner: 0793 to 0796 add theirs to this command.
- Changing an initiative's Goal, Why or Done when sections.
- The panel's controls: 0797.

## Notes
- Later tickets add keys: write the list of keys so one entry gives a key its check, allowed values and explanation.
- A dotted key (`measure.target`) names a field inside a block.
- speck (2026-12-20 15:47 UTC) asked you: This machine's /tmp is full (no free inodes), so every test fails to make its temporary folder. Can you clear the old speck-test and other leftover folders from /tmp, then ship 0791 again? I recommend that, as nothing is wrong with the ticket itself.. Why: The ship's tests did not fail on the ticket's work: the ship log shows every test stopping with 'no space left on device' when making a folder under /tmp, and shipping again would fail the same way until /tmp has room.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
