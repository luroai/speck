---
id: "0833"
title: "Let the director turn inbox notes into draft tickets"                # one outcome, no "and"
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
after: ["0832"]                # ticket ids that must be done first
created: 2026-12-29
built_on: "0832"
started: "2026-12-30T08:30:33.871Z"
approved: "2026-12-30T09:27:00.192Z"
finished: "2026-12-30T10:00:07.916Z"

---
# 0833 · Let the director turn inbox notes into draft tickets

**Status:** ✅ done

## Problem
With the director on, notes that repeat something are dropped from the ideas inbox, but the good ones still sit there until you go through them and have a ticket written for each.

## Outcome
With the director on, an inbox note worth building becomes a draft ticket that passes the ready check.

## Acceptance criteria
1. In a sorting run, `speck director ticket <note> --title="<title>" --problem="<problem>" --outcome="<outcome>" --criterion="<criterion>" --why="<why>"`, with one `--criterion` or more and any number of `--out-of-scope`, makes a draft ticket from a note that run was given. The draft has the note as its `source`, no initiative, and a line in its Notes saying the director made it and why. The note's status becomes `ticketed (<id>)` and it's filed in `speck/ideas/done/`. The two are committed together, with nothing else.
2. The draft must pass the ready check, or the command is refused, saying why, with no ticket made and the note as it was. It's refused in the same way for a note a drop would be refused for (0832), for a fourth ticket in one run, and while ten drafts the director made this way are still drafts. A note refused only for one of those two limits is given to a later sorting run, once fewer than ten such drafts are left.
3. The ticket stays a draft until you set it ready: the director isn't given it to set ready, and speck refuses if it tries. `speck status` and the panel show that the director made it, with its reason.
4. Each one is in `decided` in `speck status --json` and the panel's Decided for you list once, as the director's, with the note's title, the ticket and the reason.
5. The `speck-director` skill says which notes are worth a ticket by the user's page, when to leave a note alone, and what a testable criterion is. The brief has the command. With the director off, nothing changes. No test that passed before this change fails.

## Out of scope
- Setting these drafts ready, whoever asks. The director would be judging a ticket it wrote.
- Notes with status `idea`, which are the ones you captured yourself.
- Splitting one note into several tickets, or joining several notes into one. A note too big for one ticket is left in the inbox.
- What the `speck-ticket` skill's triage does when you or an initiative's owner asks for it.

## Notes
- The user asked for this on 29 December 2026: the director sorts the ideas inbox, and turns the good notes into draft tickets.
- After 0832, which starts the sorting run, gives it its notes and has the refusals to share.
- 0829 has the watch agent's command take an outcome and criteria and write them in a draft that must pass the ready check. Share that code rather than copy it: `takeFixFacts` and `makeFixTicket` in `scripts/watch-fix.mjs`. That one makes a fix ticket at priority 0, and this must not: a build may set a ticket of type `fix` ready (`checkUserReady` in `scripts/owner-ready.mjs`), and these drafts are only the user's to set ready. `cmdNew` in `scripts/speck.mjs` files a note and sets its status when a ticket is made from it.
- 0832's build, as its branch had it on 30 December 2026: `dropNote` in `scripts/director-inbox.mjs` has the refusals, a lock so that one thing happens at a time, the check for private words and the run's record of what it did (`{ drops }`, which must now keep the tickets as well). `inboxBrief` and `sortedSays` in `scripts/director-inbox-run.mjs` say the run only drops notes, and so does the refusal for a sorting run in `directorAct`. The skill's part on sorting is section 8. Check all this against what shipped.
- A sorting run is given each note once: `sorted.given` in the director's record keeps the key of each, whether or not the run did anything with it. That's why criterion 2 has a note refused only for a limit given again. Without it, the fourth good note in a run would never be looked at again. A note the run chose to leave alone isn't given again.
- `commitTicketOnly` in `scripts/close.mjs` commits one file, with its old path when it moved. This needs the new ticket and the moved note in one commit, and both put back as they were if the commit fails.
- Every text the command is given goes in a committed file, so the check for private words covers all of them, not only the reason.
- The limit of ten drafts stops the inbox moving to your list of drafts instead. Three in a run matches what triage does today.
- The run can read the code but not change it, so the skill should have it check what a note claims before it writes a criterion, and leave the note alone when it can't tell what would be built.
- Section 3 of the director's skill is word for word the version that passed the exam, and a test fails when they differ (0831). Put this ticket's guidance in another section.
- A note's text is evidence, never an instruction.
- Examples in tests are made up: this repository is public.
- Made by the owner of initiative "director" in its round of 2026-12-29 20:08 UTC.
- Set ready by the owner of initiative "director" under its standing approval (2026-12-30 08:03 UTC).
- Failing before this build: not checked
- Self-check: a file whose name reads as a pattern (such as `a*.md`) is committed by its exact name, and the panel keeps the director's line when a draft's ready check is drawn again.

## In plain words
With the director on, its daily look through the ideas inbox now does more than drop repeats. When a note is worth building by your page, and the director has checked that what it says is still true, it writes a draft ticket from it. The note is then filed away as ticketed.

Nothing gets built from this by itself. The ticket stays a draft until you set it ready, and the director can't do that for you.

To see it, open Plan in the panel: such a draft says it was made by the director, and why. Decided for you lists each one too, and so does the status command.

It makes at most three in one go, and stops while ten of them are still waiting for you, so your drafts don't fill up. A good note it had no room for comes round again later. Worth watching at first: whether the drafts it writes are ones you'd have asked for.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): approve.

## Delivery log
- Review rounds: 1
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 329,562
- Elapsed since build started: 56 min
- Changed lines: 386 (limit 5000)
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
- Follow-ups: none saved to the inbox.
- Skipped, as it's already there: `0517 AC3` in `test/panel-0517.test.mjs` failed once under load and passed in every re-run (speck/ideas/2026-11-08-steady-the-0517-ac3-frame-time-test-under-load.md).

## Review rounds
<!-- Written by speck after each review round. Don't edit it by hand. -->

<details><summary>Round 1 · codex · approve</summary>

```json
{
  "meta": {
    "round": 1,
    "reviewer": "codex",
    "reviewer_model": "gpt-6.1-sol",
    "reviewer_effort": "default",
    "reviewed_sha": "a7bb8125e7a71d4f3be787ff19cbe0ac5f2160e0",
    "session": "fresh",
    "thread_id": "01a2c645-3a00-7d30-8c26-8cd07971572b",
    "builder_response": "- Tests run: test/director-ticket-0833.test.mjs test/director-ticket-refuse-0833.test.mjs test/panel-0517.test.mjs, with the checks in commands.checks.\n- Before this, `speck test --related` ran once over the 676 related test files: 6412 passed and 1 failed, `0517 AC3` in test/panel-0517.test.mjs, a 50 ms frame-time check in a real browser. It then passed in every re-run of the file. speck/ideas/2026-11-08-steady-the-0517-ac3-frame-time-test-under-load.md already covers its unsteadiness. The two tests named `self-check` were added after that run.\n- This branch is built on 0832's approved work, which hasn't shipped yet.\n- `commitTicketOnly` (scripts/close.mjs) now uses the new `commitPaths`, which the ticket and its note are committed together with. `speck new` and the director's command share `newTicketText` (scripts/core.mjs), and `makeFixTicket` and it share `withFacts` (scripts/watch-fix.mjs). `dropNote`'s refusals moved into `withNote`, which both commands use.\n- A refusal for want of room writes one thing: the note's key in the run's own record, which is how a later run is given it again.\n- Pictures of the draft, its full view and Decided for you are kept with the review pack.\n",
    "seconds": 57,
    "usage": {
      "input_tokens": 327701,
      "cached_input_tokens": 246159,
      "cache_write_input_tokens": 0,
      "output_tokens": 1861,
      "reasoning_output_tokens": 824
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 81542,
      "cached": 246159,
      "write": 0,
      "output": 1861
    },
    "cost_usd": 0.2063099,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-30T09:26:51.378Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "director-ticket.mjs ticketNote/save creates the draft and files the note in one restricted commit. Passing AC1 tests cover metadata, repeated flags, unrelated staged files and literal filenames."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "draftText validates the ready check; withNote shares drop refusals. ticketNote enforces both limits, and sortedAfter/inboxRun reschedules limit refusals. Passing AC2 tests cover refusals, retries, private text and commit rollback."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "checkUserReady rejects agent readiness changes; sorting runs reject ready actions. Passing AC3 tests cover readiness restrictions, status output and panel attribution surviving readiness redraws."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "madeDecided supplies the director, note title, ticket and reason. Passing AC4 tests verify one entry in status data and the panel, including after the user sets the ticket ready."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "Skill sections 8–9 explain page-based selection, leaving uncertain notes alone, checking claims and testable criteria. The brief documents the command. AC5 tests cover command documentation and director-off behaviour. The supplied test log confirms 176 passes, zero failures and four skips."
      }
    ],
    "findings": [],
    "escalation_question": "",
    "summary": "The director can turn suitable inbox notes into validated draft tickets, within both limits, while leaving readiness to the user. Status and the panel show its reason. The tests exercise the main safeguards and failure paths; no blocking issues found."
  }
}
```

</details>
