---
id: "0798"
title: "Prepare release 1.11.0"                # one outcome, no "and"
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
after: ["0791","0792","0793","0794","0795","0796","0797"]                # ticket ids that must be done first
created: 2026-12-20
built_on: "0797"
started: "2026-12-20T23:28:30.878Z"

---
# 0798 · Prepare release 1.11.0

**Status:** 🔨 building

## Problem
Since 1.10.0, an initiative can be standing, can have an owner that writes its next tickets in rounds, can let that owner set tickets ready under a standing approval within a budget and set hours, and can be changed from the command line and the panel. Anyone updating speck still gets 1.10.0.

## Outcome
speck is ready to be released as 1.11.0.

## Acceptance criteria
1. `package.json` has version `1.11.0`, and `speck init` prints `speck 1.11.0`.
2. `CHANGELOG.md` has a 1.11.0 section above the 1.10.0 one. It describes, in plain English, what someone using speck will notice is new or changed since the `v1.10.0` tag, from the tickets shipped since (checked by review). The 1.10.0 and earlier sections are unchanged.
3. The README's and the brief's status lines say 1.11.0, the setup prompt still installs the latest release, and the shipped price table has been refreshed with `npm run prices` on the day this is built, its date saying so.
4. `docs/releases/v1.11.0.md` holds the notes for the GitHub release page: a short paragraph on what the release is about, each change and why it matters, how to update (running the install command again in each project), how to give a first initiative an owner and a standing approval, and a link to the 1.11.0 section of `CHANGELOG.md`. Every claim in it matches a shipped ticket, and it uses no one's name.
5. The README's "Built with speck" figures are worked out again from `speck/tickets/done/` when this is built, as 0598 did, and match it. No test that passed before this change fails, and the test that checks the version in `package.json` and the newest changelog section match passes with 1.11.0.

## Out of scope
- Creating the `v1.11.0` tag and publishing the GitHub release: the release workflow does both from `docs/releases/v1.11.0.md` when this lands on `main`.
- The landing page, which lives in its own repo.

## Notes
- Follows 0790, the 1.10.0 release.
- Failing before this build: not checked
- `npm run prices` ran on 2026-12-20, and `scripts/prices.json` now says it was taken that day.
- The figures count the done tickets on the base branch when this was built (main at 0795's ship): 0789 to 0796 are among them, and 0797, approved and waiting to ship, isn't. The changelog and release notes still cover 0797, as this ships only once it has.
- Self-check: narrowed the changelog's line on who can't turn a standing approval on to a build `speck run` started, as the brief says. The release notes' steps for a first owner were run as written in a throwaway project, apart from `speck initiative round`, which starts a real agent: each worked from a user's terminal. In this build `owner.ready on` is refused, as it should be, since `speck run` started it.
- Pictures: none, because nothing anyone sees in the panel or on the board changes; the README changes only its status line and figures.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
