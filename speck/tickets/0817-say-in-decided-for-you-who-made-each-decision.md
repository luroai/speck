---
id: "0817"
title: "Say in Decided for you who made each decision"                # one outcome, no "and"
status: building            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 3              # 1 (highest) to 5, or 0 on a fix ticket
size: S                  # S | M  (L is never ready; split it)
risk: low                # low | high (auth, payments, data deletion, migrations, infra, secrets)
kind: code               # code | task (what the build does: changes the project's code, or does a task and leaves its result in outputs/)
type: ""                 # blank | bug (a ticket that fixes a defect) | fix (fixes a broken base branch, at priority 0)
level: ""                # blank: no level, so the settings decide. Otherwise one of the levels in speck/config.yml, such as quick, balanced or deep
stream: ""               # blank: no work stream. Otherwise the id of one listed under streams: in speck/config.yml
initiative: director           # blank: no initiative. Otherwise the id of an active one in speck/initiatives/
builder: ""              # blank: the builder your settings give when the build starts
builder_model: ""        # blank: your settings' builder_model, given only to the builder they name
builder_effort: ""       # blank: your settings' builder_effort. Otherwise low | medium | high | xhigh | max
reviewer: ""             # blank: the reviewer your settings give when each review round starts
reviewer_model: ""       # blank: your settings' reviewer_model (blank there too: the reviewer's default)
reviewer_effort: ""      # blank: your settings' reviewer_effort. Otherwise low | medium | high | xhigh | max
source: "speck/ideas/2026-12-20-say-in-decided-for-you-which-calls-an-owner-made.md"               # e.g. speck/ideas/2026-10-08-csv-export.md
after: []                # ticket ids that must be done first
created: 2026-12-29
started: "2026-12-29T12:58:21.097Z"

---
# 0817 · Say in Decided for you who made each decision

**Status:** 🔨 building

## Problem
The panel's Decided for you list says speck made every call in it. The director's answers and the tickets an initiative's owner set ready look the same as speck's own, so you can't tell who decided, why, or which setting to change if you disagree.

## Outcome
Each decision in the list says who made it, with the reason where there is one.

## Acceptance criteria
1. Each row says who made the call, from the entry's `by`: the director; the owner of the initiative it names; or speck itself, by its name (`speck_name`), when there's no `by`. A `by` the panel doesn't know is never shown as speck's.
2. A director's row shows its reason (`why`) under "Why", as plain text, and a row with no reason has no "Why". A director's answer to an owner's question names the initiative and has no Change button, as it has no ticket.
3. The words at the top of the list, and on the line that opens it, are true of what's listed. They stay as they are when every call is speck's own. Otherwise they claim nobody else's call as speck's, and don't say you can change every one.
4. On a row that changed a ticket's criteria, "I changed…" is said only of speck's own call. On anyone else's, it names who made it.
5. The days, their order and the Change button otherwise work as they do today. No test that passed before this change fails.

## Out of scope
- Overruling a director's answer, or undoing an owner's: a later ticket.
- Changing what `speck status --json` gives. Every entry already has what this needs.

## Notes
- The code is in `templates/panel-popups.js`: `decidedRow`, `decidedChanged`, `drawDecidedLine`, and the intro in `renderDecided`. `decidedLineSaid` and `decidedBuilt` stop needless redraws, so what they compare has to cover who made the calls.
- The entries come from `directorDecided` in `scripts/director-board.mjs`, `directorAsksDecided` in `scripts/director-asks.mjs`, `ownerDecided` in `scripts/owner-ready.mjs` and `decidedFor` in `scripts/foreman-took.mjs`. An owner's question has an id such as `exports#2`, and its `title` is the initiative's.
- An owner setting a ticket ready chose between no options, so "Went with" may not be the right label on its row.
- The fake page can test all of this: `test/support/decided.mjs` has helpers, and `test/panel-decided-0590.test.mjs` pins the words used when every call is speck's own.
- 0816 has shipped since this was written: a director's row can also say "Raised" or "Not raised", with the limit's old and new values (`d.sets`). Keep that as it is.
- Failing before this build: none
- Self-check: no changes. The first test run had already caught that the new line under the title could not be 13px (0427), so it is the usual text size.
- It covers the source idea note, from 0794, and 0811's follow-up about the same list.
- This list is where the user checks what the director decided, so it should ship before the release that carries the director.
- Made by the owner of initiative "director" in its round of 2026-12-29 10:22 UTC.
- Set ready by the owner of initiative "director" under its standing approval (2026-12-29 12:58 UTC).

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
