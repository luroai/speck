---
id: "0796"
title: "Keep an owner's rounds to set hours"                # one outcome, no "and"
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
after: ["0793"]                # ticket ids that must be done first
created: 2026-12-20
built_on: "0793"
started: "2026-12-20T22:03:21.763Z"

---
# 0796 · Keep an owner's rounds to set hours

**Status:** 🔨 building

## Problem
Some rounds should run only when the user isn't working, such as housekeeping overnight, so they don't take build slots and usage during the day. An owner's rounds can't be kept to a time of day.

## Outcome
An initiative can keep its owner's rounds to set hours.

## Acceptance criteria
1. An initiative has `owner.hours` (such as `22:00-06:00`, in the machine's local time, and it may cross midnight; blank: any time), `owner.days` (such as `mon-fri` or `sat,sun`; blank: every day) and `owner.when_idle` (`true`: only while no build or review is running). Each is changed with `speck initiative set`, which refuses a value it can't read, and is listed in `settings`.
2. A round due outside its hours or days, or while the project is busy with `owner.when_idle` on, waits and starts when they next allow. `owner` in `speck status --json` gives the time it is next due and what it waits for.
3. `speck initiative round <id>`, run by the user, starts a round whatever the hours, and says so.
4. The triage steps in the `speck-ticket` skill say what an owner does in place of asking the user: it drops what is covered, tickets up to three notes as drafts and leaves the rest (checked by review). The docs give a standing initiative that triages the ideas inbox each night as their example.
5. No test that passed before this change fails.

## Out of scope
- Holding builds to set hours: this covers rounds only.
- Time zones other than the machine's own.

## Notes
- Needs only 0793. It adds owner settings beside those 0794 and 0795 add, in different lines.
- Failing before this build: not checked
- A round's commit now takes in the idea notes it changed or filed, not only the new ones, so an owner can triage (AC4's example); notes changed before the round began are left alone.
- Pictures: none, because nothing in the panel changes.
- Self-check: added the `hours` and `days` setting types to the docs' list of types; no other changes.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
