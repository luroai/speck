---
id: "0794"
title: "Let an initiative's owner set its own tickets ready"                # one outcome, no "and"
status: building            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 2              # 1 (highest) to 5, or 0 on a fix ticket
size: M                  # S | M  (L is never ready; split it)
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
started: "2026-12-20T22:03:31.921Z"

---
# 0794 · Let an initiative's owner set its own tickets ready

**Status:** 🔨 building

## Problem
An owner writes its initiative's next tickets, but each one waits for the user to set it ready. For routine, low-risk work the user would always approve, the initiative stops whenever they're away.

## Outcome
The user can give an initiative a standing approval, so its owner sets its own tickets ready, whatever their kind or risk.

## Acceptance criteria
1. An initiative has `owner.ready` (`off`, the default, or `on`) and two optional limits, each blank by default for no limit: `owner.max_open` (how many of its tickets may be ready or being built at once) and `owner.max_per_week` (how many it may set ready in a week). Each is changed with `speck initiative set` and listed in `settings`.
2. In a round, `speck owner ready <ticket>` sets a draft ticket ready when the standing approval is on, the ticket is linked to the round's initiative and was created by an owner's round, it passes the ready check and no limit that is set would be passed. Code and task tickets, low-risk and high-risk, are all covered. Otherwise it refuses with the reason and the ticket is unchanged. A ticket of another initiative, or of none, is never set ready this way.
3. A ticket set ready this way says so in its Notes and is listed in what speck decided for you (`decided` in `speck status --json`), with the initiative it belongs to.
4. Only the user turns a standing approval on or widens its limits: speck refuses those changes from within an owner's round, the watch agent's run and a build. Turning it off, or the initiative no longer being active, stops the owner setting anything ready, and tickets already ready stay ready.
5. The brief, the agent guide's rule on setting tickets ready and the skills that repeat it name the standing approval as the one exception, and say what it covers (checked by review). No test that passed before this change fails.

## Out of scope
- A budget for what those tickets cost: 0795.
- Shipping: `auto_ship` and its risk setting decide that, as now, so a high-risk ticket still waits for the user to ship it unless `auto_ship_risk` covers it.
- Approving work: the reviewer still approves every ticket.

## Notes
- This changes Gate 1 for the tickets it covers, on the user's decision of 20 December 2026: a standing approval is the user saying yes beforehand to whatever its owner writes for one initiative, high-risk tickets included. The user governs what those tickets may do with their own guards, outside speck.
- A week is the last seven days.
- `speck owner` commands check the round's token, as 0793's refusals do.

- Failing before this build: not checked
- Self-check: a build is told apart from the user only when `speck run` started it, so the brief now says so.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
