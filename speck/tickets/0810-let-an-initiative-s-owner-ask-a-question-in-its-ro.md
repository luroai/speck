---
id: "0810"
title: "Let an initiative's owner ask a question in its round"                # one outcome, no "and"
status: building            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 2              # 1 (highest) to 5, or 0 on a fix ticket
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
after: []                # ticket ids that must be done first
created: 2026-12-29
started: "2026-12-29T07:26:03.810Z"

---
# 0810 · Let an initiative's owner ask a question in its round

**Status:** 🔨 building

## Problem
An owner that needs a decision from you can only mention it in its round's note, as in "two things need the user". Nothing counts it, there's nothing to answer, and the owner never hears back, so its work waits until you happen to read the note.

## Outcome
An owner can ask you a question, and its next round starts with your answer.

## Acceptance criteria
1. In a round, `speck owner ask "<question>" --recommended="<option>" --options="<another>; <another>" --why="<why>"` saves a question for that round's initiative, with a number that's never used again there. `--needs-person` marks one that needs paying, a password or signing in as you. It's refused, saving nothing: outside a round, without a recommendation, a reason or at least one other option, or while three of the initiative's questions wait for an answer. `speck owner withdraw <number>` in a round takes back a waiting question of that initiative.
2. Each waiting question of an active initiative counts under Needs you wherever that's counted (the status word, the panel and the bridge). `speck status` and the panel's Needs you list show it with its initiative, options, recommendation, reason and the command that answers it. `speck status --json` gives the same facts.
3. `speck owner answer <initiative> <number> "<answer>"` saves your answer, one of the options or your own words, and the question stops waiting. It's refused, changing nothing, from an owner's round, the director's run, the watch agent's run or a build `speck run` started, and for a question that isn't waiting.
4. An answer makes the initiative's next round due, still held by its hours, its budget and the weekly total as any round is. The round's brief gives every waiting question, and every answer no finished round has been given yet. A round that fails, times out or meets a usage limit leaves them for the next one. The round's entry in the initiative's file lists what it asked, what it withdrew and the answers it was given.
5. The `speck-owner` skill says when to ask: only for a decision that's outside what the owner may do and that its work waits on, never for one it can make itself. It also says an answer lifts none of the refusals a round has. The brief names the three commands. No test that passed before this change fails.

## Out of scope
- The director answering these questions: 0811.
- Answering from the panel, which shows the command to run.
- Carrying an answer out, such as changing a limit or closing an initiative: you still do that, until the director can.
- A blocked build's question, which stays on its ticket.

## Notes
- Works the same with the director on or off: it's useful before the director answers anything.
- The questions belong with the owner's other records in `speck/.cache/owners/` (`scripts/owner.mjs`), which git ignores. The round's entry is what's committed, and it's public in a public repository, so the skill should say a question must hold nothing private.
- The nearest code: `cmdNote` in `scripts/owner-round.mjs` for a command only the running round may use, `ownerBrief` and `roundEntry` there, `dueBy` in `scripts/owner.mjs`, `notTheUser` and `cmdOwner` in `scripts/owner-ready.mjs`. For Needs you: `foremanView` and `foremanLines` in `scripts/foreman.mjs` and `projectSummary` in `scripts/panel-summary.mjs`. A row there that has no ticket already exists: the main checkout that isn't a work tree (0749).
- Keep the options as a list, read as a blocked question's `Other options:` is (`scripts/question-facts.mjs`), so 0811 can hold the director to them.
- Put it in a module of its own: several of these files are near the 600-line limit (0078).
- Examples in tests and the skill are made up: this repository is public.
- Made by the owner of initiative "director" in its round of 2026-12-29 07:25 UTC.
- Set ready by the owner of initiative "director" under its standing approval (2026-12-29 07:25 UTC).
- Failing before this build: none
- Self-check: a question record with parts missing no longer stops `speck status`, and an open panel now hears of a question asked or answered without waiting for its next check.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
