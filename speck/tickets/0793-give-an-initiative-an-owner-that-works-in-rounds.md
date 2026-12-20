---
id: "0793"
title: "Give an initiative an owner that works in rounds"                # one outcome, no "and"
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
after: ["0792"]                # ticket ids that must be done first
created: 2026-12-20
built_on: "0792"
started: "2026-12-20T21:37:56.116Z"

---
# 0793 · Give an initiative an owner that works in rounds

**Status:** 🔨 building

## Problem
An initiative moves only when the user comes back to it: someone has to read what shipped, decide what it means and write the next tickets. Between visits it stands still, however clear the next step is.

## Outcome
An initiative can name an owner, an agent that speck starts in rounds to read what shipped and write the next tickets as drafts.

## Acceptance criteria
1. An initiative has owner settings, each changed with `speck initiative set` and listed in `settings`: `owner.agent` (blank: no owner; otherwise one of your agents), `owner.model`, `owner.effort`, `owner.after_ship` (`true`: a round follows each of its tickets shipping) and `owner.every` (blank, or an interval such as `6h`, `1d` or `7d` since its last round started).
2. `speck run` starts an owner's round when one is due and the initiative is active, and `speck initiative round <id>` starts one now. One round runs at a time in a project and the others wait their turn. A round has a time limit of 30 minutes. One that fails or times out is logged and tried again when next due, one stopped by a usage limit waits for the reset, and none of these stops `speck run` or a ship.
3. A round runs the owner on a new agent-only skill, `speck-owner`, with the initiative's file, its measure's readings, its tickets by status and what shipped since the last round. The initiative's optional `## How to work towards it` section is the owner's own instructions. In a round the owner may create draft tickets linked to its initiative, of any kind and risk, edit drafts it created, and write idea notes. speck refuses, from within a round, setting any ticket ready, shipping, cancelling a ticket the owner didn't create, and `speck initiative set`. While an initiative has an owner, only its rounds link a ticket to it: `speck new --initiative` and `speck set <id> initiative` for that initiative are refused anywhere else, with a message saying to leave the owner an idea note or to clear `owner.agent` first.
4. Each round adds an entry to the initiative's `## Rounds` section, newest first: the date, what it read, what it decided and the tickets it created, or why it created none. speck commits the round's tickets and entry, and records each round's start, finish, agent, model, cost, tickets and result.
5. `speck status --json` gives each initiative `owner`: its settings, whether a round is running, the last round's time, result and tickets, when the next is due and, when one is waiting, why. `speck status` and `speck initiative show` say the same in a line. The owner is documented with an example, and no test that passed before this change fails.

## Out of scope
- The owner setting its own tickets ready: 0794. Here every ticket it writes waits for the user.
- Holding rounds to a budget or to set hours: 0795 and 0796.
- The panel's view of rounds: 0797.

## Notes
- An owner is a role, like the builder and the reviewer: the agent behind it can be any of the user's agents.
- The round checks who is calling the way `speck watch` checks its agent: a token speck gives the round, not the agent's word.
- Start the owner the way the watch agent is started, so its usage, limits and cost are counted the same way.
- Only the owner creates an initiative's tickets (the user's decision, 20 December 2026): anyone else who wants work done towards it writes an idea note, which the owner reads at its next round. Tickets linked before the initiative had an owner stay linked.
- A round that finds a ticket of its initiative blocked reads the question but doesn't answer it: that stays with the user and the `watch` setting.
- Failing before this build: not checked
- Self-check: an unforeseen error after a round took its turn (such as its log not being writable) now fails the round, recorded and with its turn given up, rather than ending in a stack trace.
- Pictures: none, because nothing anyone sees in the panel changes: the panel's view of rounds is 0797.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
