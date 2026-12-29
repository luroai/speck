---
id: "0827"
title: "Let the user overrule the director's answer to an owner"                # one outcome, no "and"
status: building            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 3              # 1 (highest) to 5, or 0 on a fix ticket
size: M                  # S | M  (L is never ready; split it)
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
source: ""               # e.g. speck/ideas/2026-10-08-csv-export.md
after: ["0821"]                # ticket ids that must be done first
created: 2026-12-29
started: "2026-12-29T22:07:25.728Z"

---
# 0827 · Let the user overrule the director's answer to an owner

**Status:** 🔨 building

## Problem
When the director answers an initiative's owner and you disagree, you can't change the answer: `speck owner answer` refuses a question that has one. The owner carries on with the director's choice, and you have to undo by hand any limit it raised, initiative it closed or ticket it set ready.

## Outcome
Your answer replaces the director's, and what the director's answer changed is put back.

## Acceptance criteria
1. `speck owner answer <initiative> <number> "<answer>"` also takes a question the director answered, when your answer differs from its. Yours becomes the answer, and the director's and its reason are kept with it. Anyone but the user is still refused, and so is a question you answered yourself or one that was withdrawn.
2. When the director's answer raised a limit, marked the initiative done or set a ticket ready, overruling it puts that back, committed alone: the limit to what it was, the initiative to active, the ticket to draft with a line in its Notes saying you overruled it. After that only you can set that ticket ready: `speck owner ready` and an answer of the director's refuse it.
3. What has moved on since is left alone: a limit that has another value now, an initiative whose status has changed again, a ticket that's no longer ready, or a file with uncommitted changes. Your answer is still saved, and the command says what it left and what you can do about it.
4. The owner's next round is due, even if an earlier or running round was given the director's answer. That round's brief and entry say you overruled the director, and give both answers and what was put back.
5. In the panel's Decided for you list, a director's answer to an owner shows the command that overrules it, and once overruled, your answer. `decided` in `speck status --json` says the same. An overruled answer still counts towards the five the director may give an initiative in seven days. No test that passed before this change fails.

## Out of scope
- The director's answer to a build's question: until the ticket ships, its Change button in the same list asks for changes, and after that it takes a new ticket.
- Overruling with a button in the panel: a later ticket, if the command isn't enough.
- Turning a question that comes up twice into a rule or a ticket: a later ticket.

## Notes
- The user asked for this in the initiative: every decision is recorded with its reason, and they can overrule it.
- After 0821, which adds the third change an answer can make, setting a draft ready. Read what it built before starting.
- `answer` in `scripts/owner-ask.mjs` is the command, and `changeWaiting` in `scripts/owner-questions.mjs` is what refuses an answered question. A question's `sets` holds the setting with its old and new values, and `raised`, `closed` and `readied` say whether the change was made.
- Why only you can set an overruled ticket ready: its owner still has the draft, so under a standing approval, or by asking again, it could be set ready straight after you said no. `notItsDraft` in `scripts/owner-ready.mjs` is a check both ways share. The owner may still edit the draft, so go by the question's record, not by the line in the ticket's Notes.
- `setReady` in `scripts/director-ready.mjs` won't undo once the ticket's build branch exists: keep that. Leave the director's line in the ticket's Notes, as `ownerReadies` counts it towards `owner.max_per_week`.
- 0828 may be built at the same time, and also changes `decided` and the panel's Decided for you list, so keep the changes there small.
- `applyChange` in `scripts/director-raise.mjs` and `setReady` each return a function that undoes a change, but only in the same run. This needs one that works later, with the same care over uncommitted changes. Change the file and the question together or not at all, as `actOnAsk` in `scripts/director-answer.mjs` does.
- An edge to test: `markGiven` marks an answer as given when a round finishes, by its number alone. If you overrule while that round is running, your answer would be marked as given to a round that never saw it.
- `fullUp` and `directorAsksDecided` in `scripts/director-asks.mjs` find the director's answers by `answered_by`, so an overruled one must still be found by both.
- An initiative marked done has no rounds, so its owner hears of the overruling only once it's active again: put that back first.
- `test/support/decided.mjs` has helpers for testing the list on the fake page.
- Examples in tests are made up: this repository is public.
- Made by the owner of initiative "director" in its round of 2026-12-29 15:17 UTC.
- Set ready by the owner of initiative "director" under its standing approval (2026-12-29 22:07 UTC).
- Failing before this build: none
- Self-check: a ticket whose build starts while it's being put back is left ready; a build can't set an overruled fix ticket ready either; the hold also reads the line in the ticket's Notes, for when the question's record can't be read.
- One existing test, 0811 AC5 on the exact fields of an answer in `decided`, now expects the new `command` field that criterion 5 asks for.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
