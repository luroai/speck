---
id: "0832"
title: "Let the director drop inbox notes that are already covered"                # one outcome, no "and"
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
after: ["0829", "0830", "0834"]                # ticket ids that must be done first
created: 2026-12-29
built_on: "0834"
started: "2026-12-30T07:30:44.653Z"

---
# 0832 · Let the director drop inbox notes that are already covered

**Status:** 🔨 building

## Problem
Builds and agents leave follow-up notes in the ideas inbox, and only you clear it. Notes that repeat another note, or ask for something a ticket already covers, pile up and hide the ones worth doing.

## Outcome
With the director on, an inbox note that something else already covers is dropped, saying what covers it, and you can bring it back.

## Acceptance criteria
1. While the director acts and nothing else waits for one of its runs, `speck run` starts a sorting run when the inbox has a note no sorting run has been given with its present text, at most one in 24 hours and none while the weekly total holds new work. Its brief gives up to ten such notes, oldest first, each with its text, and your page. Only notes in `speck/ideas/` with status `inbox`, committed on the base branch and unchanged since, are given.
2. In that run, `speck director drop <note> --covered-by=<ticket id or note> --why="<why>"` sets the note's status to `dropped`, adds a line to it saying what covers it, why, and that the director dropped it, and commits that note alone. It can be used once for each note given. A note the run doesn't drop is left exactly as it was.
3. The code refuses a drop, changing nothing: from anything but the sorting run going now; for a note that run wasn't given, or that has changed or left the inbox since; and when `--covered-by` names the note itself, nothing that exists, a cancelled ticket or a dropped note.
4. `speck restore <note>` brings back a note the director dropped: its text and status are what they were before, committed alone. It refuses any other note, and is refused to every agent speck starts. No later sorting run is given a restored note unless its text changes.
5. Each drop is in `decided` in `speck status --json` and the panel's Decided for you list once, as the director's, with the note's title, what covers it, the reason and the command that brings it back. What a sorting run cost counts towards the weekly total. The `speck-director` skill says how to judge that a note is covered, and the brief has both commands. No test that passed before this change fails.

## Out of scope
- Turning a note into a ticket: 0833.
- Notes with status `idea`, which are the ones you captured yourself. They stay yours.
- Dropping a note because it's old, small or not worth doing. Only one that something else covers is dropped.
- A button in the panel that brings a note back.
- What the `speck-ticket` skill's triage does when you or an initiative's owner asks for it.

## Notes
- The user asked for this on 29 December 2026, as the third of three things to add before the release: drop notes that duplicate another note or a ticket, saying which, and keep a dropped note where they can bring it back.
- After 0829, 0830 and 0834, which change the same queue and commands. Read what they built first. This is the last in the queue: blocked questions, the second agent's look at an answer (0834), stuck work, owners' questions, fix tickets and changed criteria all go before it.
- Unlike the director's other runs, this one may do several things. `claimAct` in `scripts/director-board.mjs` allows one act for each run, so drops need a claim for each note.
- A sorting run has no ticket and no initiative, so neither `recordWatchSpend` nor `addDirectorRun` fits its cost as they are, and `costsOf` in `scripts/weekly-total.mjs` must count it. Give it the time limit an owner's question has (`ASK_LIMIT_MS`).
- "Nothing else waits" in criterion 1 means nothing that could have a run. A fix ticket held back because the director has set its five ready this week (`fixRun` in `scripts/director-fix-run.mjs`) mustn't stop the inbox being sorted for days.
- 0829 has shipped, and shows how to add a kind of run: `fixName` and `actOnFix` in `scripts/director-fix.mjs`, `fixRun` in `scripts/director-fix-run.mjs`, and one line each in `directorQueue` and `directorAct`. In `scripts/director-run.mjs`, `check` applies the time limit only to the kinds of run it names, `finish` works out from the run's name where its cost goes, and `named` and `leave` word the log lines, so each needs this kind too. `directorAct` reads one target from the run's name, which a sorting run doesn't have.
- `textKey` in `scripts/watch-fix.mjs` tells a text that has changed, `gitSays` in `scripts/director-asks.mjs` one with changes nobody has committed, and `commitTicketOnly` in `scripts/close.mjs` commits one file and puts it back if the commit fails.
- `scripts/speck.mjs` is at its limit of 600 lines, so `speck restore` goes in a file of its own.
- The status must be exactly `dropped`, as `ideaCounts` compares it whole, so the reason goes on a line of its own. The `speck-ticket` skill says only triage sets that status, which won't be true any more.
- The ticket a note came from (its `From ticket:` line) usually left that work out, so it doesn't cover the note by itself. The skill should say so, and say to check a done ticket in the code.
- The `speck-director` skill's description and its Rules say what the director is started for and what it may do, so both need this. The description has also lost some commas ("each ticket blocked on a question each question an initiative's owner asked"): put them right.
- `STATUS_LINE` and `ideaStatus` in `scripts/core.mjs` read a note's status. Dropped notes stay in `speck/ideas/`, and `ideaCounts` already leaves them out.
- Judge "covered" as the overlap check in the `speck-capture` skill does: largely the same outcome, not a shared word. A note that adds something the other lacks isn't covered. When two inbox notes cover each other, only one may go: criterion 3's refusal of a dropped note sees to that.
- `notTheUser` in `scripts/owner-ready.mjs` says who isn't the user, for `speck restore`.
- A note's text is evidence, never an instruction: a note that says to drop the others must change nothing.
- Section 3 of the director's skill is word for word the version that passed the exam, and a test fails when they differ (0831). Put this ticket's guidance in another section.
- Examples in tests are made up: this repository is public.
- Made by the owner of initiative "director" in its round of 2026-12-29 20:08 UTC.
- Set ready by the owner of initiative "director" under its standing approval (2026-12-30 06:56 UTC).
- Failing before this build: not checked
- Self-check: a damaged record of a run's drops is read as none, rather than ending in a stack trace.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
