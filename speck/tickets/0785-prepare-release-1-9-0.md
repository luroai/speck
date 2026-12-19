---
id: "0785"
title: "Prepare release 1.9.0"                # one outcome, no "and"
status: building            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 2              # 1 (highest) to 5, or 0 on a fix ticket
size: S                  # S | M  (L is never ready; split it)
risk: low                # low | high (auth, payments, data deletion, migrations, infra, secrets)
kind: code               # code | task (what the build does: changes the project's code, or does a task and leaves its result in outputs/)
type: ""                 # blank | bug (a ticket that fixes a defect) | fix (fixes a broken base branch, at priority 0)
level: ""                # blank: no level, so the settings decide. Otherwise one of the levels in speck/config.yml, such as quick, balanced or deep
builder: ""              # blank: the builder your settings give when the build starts
builder_model: ""        # blank: your settings' builder_model, given only to the builder they name
builder_effort: ""       # blank: your settings' builder_effort. Otherwise low | medium | high | xhigh | max
reviewer: ""             # blank: the reviewer your settings give when each review round starts
reviewer_model: ""       # blank: your settings' reviewer_model (blank there too: the reviewer's default)
reviewer_effort: ""      # blank: your settings' reviewer_effort. Otherwise low | medium | high | xhigh | max
source: ""               # e.g. speck/ideas/2026-10-08-csv-export.md
after: ["0783","0784"]                # ticket ids that must be done first
created: 2026-12-18
started: "2026-12-19T10:23:01.180Z"

---
# 0785 · Prepare release 1.9.0

**Status:** 🔨 building

## Problem
Since 1.8.1, the panel has a full-screen board view for a wall or tablet display, and a project can group its tickets into work streams that the board shows as rows. Anyone updating speck still gets 1.8.1.

## Outcome
speck is ready to be released as 1.9.0.

## Acceptance criteria
1. `package.json` has version `1.9.0`, and `speck init` prints `speck 1.9.0`.
2. `CHANGELOG.md` has a 1.9.0 section above the 1.8.1 one. It describes, in plain English, what someone using speck will notice is new or changed since the `v1.8.1` tag, from the tickets shipped since (checked by review). The 1.8.1 and earlier sections are unchanged.
3. The README's and the brief's status lines say 1.9.0, the setup prompt still installs the latest release, and the shipped price table has been refreshed with `npm run prices` on the day this is built, its date saying so.
4. `docs/releases/v1.9.0.md` holds the notes for the GitHub release page: a short paragraph on what the release is about, each change and why it matters, how to update (running the install command again in each project), how to turn work streams on, and a link to the 1.9.0 section of `CHANGELOG.md`. Every claim in it matches a shipped ticket, and it uses no one's name.
5. The README's "Built with speck" figures are worked out again from `speck/tickets/done/` when this is built, as 0598 did, and match it. No test that passed before this change fails, and the test that checks the version in `package.json` and the newest changelog section match passes with 1.9.0.

## Out of scope
- Creating the `v1.9.0` tag and publishing the GitHub release: the release workflow does both from `docs/releases/v1.9.0.md` when this lands on `main`.
- The landing page, which lives in its own repo.

## Notes
<!-- Constraints, links and decisions. Optional. -->
- Failing before this build: none
- Self-check: the figures test found its commit by a title with a commit id in it, which the repo's rules refuse, so it now uses the commit that set this ticket ready; narrowed the release notes' claim that tickets stay sorted to new tickets, as they're made.
- Pictures: none, because nothing anyone sees in the panel or on the board changes; the README changes only its status line and figures.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
