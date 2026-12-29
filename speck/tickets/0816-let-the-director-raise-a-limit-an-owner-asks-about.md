---
id: "0816"
title: "Let the director raise a limit an owner asks about"                # one outcome, no "and"
status: building            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 2              # 1 (highest) to 5, or 0 on a fix ticket
size: M                  # S | M  (L is never ready; split it)
risk: high               # low | high (auth, payments, data deletion, migrations, infra, secrets)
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
source: ""               # e.g. speck/ideas/2026-10-08-csv-export.md
after: ["0811"]                # ticket ids that must be done first
created: 2026-12-29
started: "2026-12-29T12:06:30.055Z"

---
# 0816 · Let the director raise a limit an owner asks about

**Status:** 🔨 building

## Problem
The director can say yes to an owner who asks for a higher limit (0811), but its answer changes nothing. The initiative still waits until you change the setting yourself.

## Outcome
When the director agrees to a higher limit for an initiative, the limit is raised, within your weekly total.

## Acceptance criteria
1. In a round, `speck owner ask` takes `--sets="<setting>=<value>"`: what choosing the recommended option changes in the round's own initiative. It takes one of `budget.weekly_cost`, `owner.max_open` and `owner.max_per_week`, already set to a number, with a higher one. Anything else is refused and no question is saved. The change is shown wherever the question's options are.
2. When the director answers such a question with its recommended option, that setting is changed in the initiative's file on the base branch and committed, with a message saying the director did it. The owner's next round is told the new value. Any other option, or handing it over, changes nothing. If the change can't be made, the question still waits, the setting is as it was, and speck says why.
3. The code refuses the change, whatever the director was told: a `budget.weekly_cost` above the page's `weekly_total`; any of the three set to more than twice its lowest value in the last seven days; and a setting that has changed since the question was asked. The director can then choose another option or hand it over.
4. Nothing else lets the director, an owner, a build or the watch agent raise a limit: `speck initiative set` still refuses them as it does today, and `weekly_total`, `owner.ready` and `budget.hold_above` can't be named in `--sets`.
5. Each raise is in `decided` in `speck status --json` with the setting and its old and new values. The `speck-owner` and `speck-director` skills cover it, and the brief no longer says that only you widen these limits. No test that passed before this change fails.

## Out of scope
- Making the change when you give the answer yourself: you still use `speck initiative set`, as the answer's message says.
- Lowering another initiative's limit to make room. The weekly total already holds all new work once the whole project reaches it (0809).
- Closing a finished initiative, and overruling a decision: later tickets.

## Notes
- The user asked for this in the initiative: limits inside the weekly total are the director's to move, and the total is only theirs. It narrows 0794's rule that only the user widens a standing approval's limits, for this one path.
- The nearest code is `actOnAsk` in `scripts/director-answer.mjs`, which saves an answer under the questions' lock, and `setInitiative` in `scripts/initiative-set.mjs`, whose `checkWidening` (`scripts/owner-ready.mjs`) refuses anyone but the user. Give the director's answer its own way in to the part that writes and commits, rather than loosening that check.
- The lowest value in the last seven days can be read from the file's history on the base branch, so several raises in a row can't pass twice where the week began, and neither can lowering a limit first.
- The user may be editing the initiative's file: `commitTicketOnly` and the check on the current branch in `setInitiative` already deal with that.
- Examples in tests and the skills are made up: this repository is public.
- Made by the owner of initiative "director" in its round of 2026-12-29 09:56 UTC.
- Set ready by the owner of initiative "director" under its standing approval (2026-12-29 12:06 UTC).
- Failing before this build: none
- Self-check: a question asked over a week ago now counts every change to the limit since it was asked. `speck initiative set` also refuses the director, a build and the watch agent raising or clearing an initiative's budget, which only its standing approval's limits did before.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
