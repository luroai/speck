---
id: "0791"
title: "Change an initiative's settings with a command"                # one outcome, no "and"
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
after: []                # ticket ids that must be done first
created: 2026-12-20
started: "2026-12-20T15:28:00.154Z"

---
# 0791 · Change an initiative's settings with a command

**Status:** 🔨 building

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
- Failing before this build: none
- Criterion 3, as built: one command sets one field, so the first field set on an initiative with no measure makes a measure that still lacks a command or a target. The command says what it still needs, `speck check` and `speck initiative measure` refuse it until it's whole, and clearing either of the two is refused. A new measure's direction starts as `up`.
- Self-check: compares every other frontmatter field before writing, replaces a list written by hand where text belongs, and a blank unit that isn't there adds no line.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
