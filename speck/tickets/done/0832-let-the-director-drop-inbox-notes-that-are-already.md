---
id: "0832"
title: "Let the director drop inbox notes that are already covered"                # one outcome, no "and"
status: done            # draft | ready | building | reviewing | blocked | approved | done | cancelled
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
approved: "2026-12-30T08:30:22.710Z"
finished: "2026-12-30T09:01:48.722Z"

---
# 0832 · Let the director drop inbox notes that are already covered

**Status:** ✅ done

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
With the director on, speck now tidies the ideas inbox. At most once a day, when the director has nothing else to do, it looks at up to ten inbox notes, oldest first, and drops the ones that a ticket or another note already covers. Ideas you captured yourself are never touched, and a note is never dropped for being old or small.

To see it, open Decided for you in the panel. Each dropped note is listed with what covers it, why, and the command that brings it back just as it was. Once you've brought a note back, the director won't look at it again unless its text changes.

Worth keeping an eye on: the first few days of drops, to see that you agree with what it counts as covered. Each daily run costs a little, which counts towards the project's weekly total.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): changes requested: F1 Damaged drop records can permanently stall the director queue.
Round 2 (codex): approve.

## Delivery log
- Review rounds: 2
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 528,317
- Elapsed since build started: 60 min
- Changed lines: 343 (limit 5000)
- Follow-ups, none saved to the inbox:
  - `speck test --related` chose 668 test files here, and ran past the builder's 10-minute shell limit, so its files were run in ten parts. Already covered by speck/ideas/2026-10-15-let-a-build-s-full-suite-run-past-ten-minutes.md and speck/ideas/done/2026-11-26-keep-related-tests-from-following-a-template-through-panel-support.md.

## Review rounds
<!-- Written by speck after each review round. Don't edit it by hand. -->

<details><summary>Round 1 · codex · changes_requested</summary>

```json
{
  "meta": {
    "round": 1,
    "reviewer": "codex",
    "reviewer_model": "gpt-6.1-sol",
    "reviewer_effort": "default",
    "reviewed_sha": "8075c5984662fa0eaf8f54de867255755e535fbc",
    "session": "fresh",
    "thread_id": "01a2c610-3979-7703-80d2-ec48519175f3",
    "builder_response": "- Tests run: test/director-inbox-0832.test.mjs test/director-inbox-refuse-0832.test.mjs, with every existing test file that names a file this branch changed (668 files, as `speck test --related` chose them). `--related` ran past the shell's 10-minute limit on a busy machine, so the files it listed were run with `speck test --files` in ten parts, all on the same commit. Every part exited 0. The output file is the ten parts one after another, so each part has its own totals, and the files in commands.checks are in each.\n- Test results recorded before this build: none, so the ticket's Notes say \"not checked\".\n- The panel's Decided for you list was looked at in a real browser, in both looks, and the pictures are in the review pack.\n",
    "seconds": 58,
    "usage": {
      "input_tokens": 367260,
      "cached_input_tokens": 292459,
      "cache_write_input_tokens": 0,
      "output_tokens": 2209,
      "reasoning_output_tokens": 878
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 74801,
      "cached": 292459,
      "write": 0,
      "output": 2209
    },
    "cost_usd": 0.2009379,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-30T08:28:59.490Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "changes_requested",
    "criteria": [
      {
        "id": 1,
        "status": "fail",
        "evidence": "The AC1 tests cover scheduling, ordering, eligibility and budget holds. However, director-run.mjs finish() cannot finish a sorting run whose drops array contains null: sortedSays() throws before the cleared running state is saved, preventing all subsequent director runs."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "director-inbox.mjs dropNote() and saveNote() implement individual drops and isolated commits. Passing AC2 tests exercise multiple drops, once-per-note enforcement, command dispatch and unchanged remaining notes."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "The passing AC3 refusal tests exercise run identity, note eligibility, changed text, missing or invalid coverage, self-coverage, cancelled tickets, dropped notes and failed commits."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "restore.mjs restoreNote() reverses the drop annotation and records the restored text's key. Passing AC4 tests cover exact restoration, isolated commits, agent refusal and exclusion from later runs until changed."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "Passing AC5 tests exercise status entries, panel rendering and weekly cost accounting. The director skill explains coverage judgement, and docs/brief.md lists both commands. The supplied test results report no failures."
      }
    ],
    "findings": [
      {
        "id": "F1",
        "severity": "blocking",
        "file": "scripts/director-inbox-run.mjs",
        "issue": "Damaged drop records can permanently stall the director queue. sortedSays() checks only that drops is an array, then dereferences every entry. A read-only reproduction with {drops:[null]} throws TypeError. director-run.mjs finish() calls this before saving running=null, so each subsequent check encounters the same record and fails again. dropNote() similarly dereferences unchecked entries in drops.some(). This contradicts the ticket's self-check claim that damaged drop records are read as none.",
        "suggested_fix": "Validate drop records before either consumer uses them, treating a malformed record as none. Add regression coverage showing that malformed entries neither crash drop commands nor prevent a completed sorting run from being cleared and subsequent director work from starting.",
        "state": "open"
      }
    ],
    "escalation_question": "",
    "summary": "The main sorting, dropping and restore flows are well covered and appear to work. One recovery bug needs fixing: a damaged saved drop record can leave the director stuck indefinitely, stopping it from handling further work."
  }
}
```

</details>

<details><summary>Round 2 · codex · approve</summary>

```json
{
  "meta": {
    "round": 2,
    "reviewer": "codex",
    "reviewer_model": "gpt-6.1-sol",
    "reviewer_effort": "default",
    "reviewed_sha": "8ce576bdceb26cf2c732a8d1f9d9c1d9009f038e",
    "session": "continued",
    "thread_id": "01a2c610-3979-7703-80d2-ec48519175f3",
    "builder_response": "- Tests run: test/director-inbox-0832.test.mjs test/director-inbox-refuse-0832.test.mjs\n- F1: fixed. dropsOf() in scripts/director-inbox.mjs now reads a run's record, and gives no drops unless every entry is whole. Both dropNote() and sortedSays() use it. The new test \"0832 AC2: a damaged record of what a run dropped…\" writes six damaged records, `{\"drops\":[null]}` among them, and checks that the ended run is cleared, that the director's next run starts, and that a drop in such a run still works.\n",
    "seconds": 25,
    "usage": {
      "input_tokens": 525346,
      "cached_input_tokens": 445632,
      "cache_write_input_tokens": 0,
      "output_tokens": 2971,
      "reasoning_output_tokens": 878
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 4913,
      "cached": 153173,
      "write": 0,
      "output": 762
    },
    "cost_usd": 0.0327633,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-30T08:30:07.728Z"
  },
  "verdict": {
    "round": 2,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "directorQueue() and inboxRun() implement queue priority, daily throttling, weekly holds and selection of up to ten eligible committed notes, oldest first. Passing AC1 tests cover these behaviours. The new damaged-record regression also verifies that subsequent director work starts."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "dropNote() and saveNote() update and commit each note alone. Passing AC2 tests cover multiple drops, once-per-note enforcement, unchanged remaining notes, command dispatch and damaged-record recovery."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "Passing AC3 tests exercise run identity, notes not given to the run, changed or missing notes, self-coverage, missing coverage, cancelled tickets, dropped notes and commit failure without changes."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "restoreNote() reverses the drop annotation and records the restored text's key. Passing AC4 tests cover restoration, isolated commits, refusal for other notes and agents, and exclusion from subsequent sorting until text changes."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "Passing AC5 tests cover unique status entries, panel display and weekly cost accounting. The director skill explains coverage judgement, and the brief lists both commands. The supplied round results report 170 passed, four skipped and no failures."
      }
    ],
    "findings": [
      {
        "id": "F1",
        "severity": "blocking",
        "file": "scripts/director-inbox-run.mjs",
        "issue": "Malformed drop entries previously threw during run completion, leaving the director queue stuck.",
        "suggested_fix": "Implemented: both consumers use dropsOf() to reject malformed entries. The passing regression test checks six damaged records, successful run clearance, subsequent work starting and successful drops. A direct read-only check also confirmed that the previous null-entry reproduction no longer throws.",
        "state": "resolved"
      }
    ],
    "escalation_question": "",
    "summary": "The recovery bug is fixed and covered by a meaningful regression test. Sorting, dropping, restoring, reporting and cost accounting meet the ticket’s criteria. No blocking findings remain."
  }
}
```

</details>
