---
id: "0784"
title: "Group a project's tickets into work streams on the board"                # one outcome, no "and"
status: done            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 2
size: M
risk: low
kind: code               # code | task (what the build does: changes the project's code, or does a task and leaves its result in outputs/)
type: ""                 # blank | bug (a ticket that fixes a defect) | fix (fixes a broken base branch, at priority 0)
level: ""                # blank: no level, so the settings decide. Otherwise one of the levels in speck/config.yml, such as quick, balanced or deep
builder: ""              # blank: the builder your settings give when the build starts
builder_model: ""        # blank: your settings' builder_model, given only to the builder they name
builder_effort: ""       # blank: your settings' builder_effort. Otherwise low | medium | high | xhigh | max
reviewer: ""             # blank: the reviewer your settings give when each review round starts
reviewer_model: ""       # blank: your settings' reviewer_model (blank there too: the reviewer's default)
reviewer_effort: ""      # blank: your settings' reviewer_effort. Otherwise low | medium | high | xhigh | max
source: ""               # e.g. speck/ideas/2026-10-08-csv-export.md
after: ["0783"]
created: 2026-12-17
built_on: "0783"
started: "2026-12-18T19:20:49.363Z"
approved: "2026-12-18T19:42:16.627Z"
finished: "2026-12-18T22:55:32.574Z"

---
# 0784 · Group a project's tickets into work streams on the board

**Status:** ✅ done

## Problem
A project with several kinds of work running at once, such as product code, data runs and test runs, sees all its tickets in one set of status columns, so it can't tell at a glance how each kind of work is going.

## Outcome
A project can define its own work streams, and the board, including its full-screen view, shows each stream as its own row of status columns.

## Acceptance criteria
1. `speck/config.yml` can list `streams`, each with an id, a name and an optional colour from the panel's palette; a ticket names its stream with a `stream:` field in its frontmatter, and `speck set <id> stream <id>` sets it, refusing an id that isn't listed.
2. With streams set, the board shows one row per stream, in the configured order, each with the status columns and its own counts, plus an "Other" row for tickets with no stream; with none set, the board is as it is today.
3. `speck new` and `/speck-ticket` accept a stream, and `speck status` and `speck status --json` show each ticket's stream.
4. The full-screen view (0783) shows the streams as rows, fitting the same screen sizes without sideways scrolling.
5. The setting is documented with an example of three streams; a project's stream names never appear in speck's own code or docs beyond that example.

## Out of scope
- Scheduling or creating tickets automatically; per-stream build slots.

## Notes
- Requested 17 December 2026. Not to be confused with the board's status columns, sometimes called lanes.
- Failing before this build: not checked
- The panel shows one lane at a time in a narrow column, with no status columns, so there each stream is a row of counts by status, in a small table at the top of Build's list. The rows of tickets are on the full-screen board (0783).
- A ticket whose stream the project no longer lists is under Other, and the ready check says so.
- Self-check: the example in the settings file was undone by an empty `streams:` line after it, so that line has gone, and a test reads the example with its comment marks taken off.
- 0721 AC1 (test/run-reads-0721.test.mjs) fails here as it does on main, where 0783 found it: it relies on a date in November 2026 being within the last 7 days. It isn't changed here.

## In plain words
A project can now split its board into its own kinds of work, such as product code, data runs and test runs. The full-screen board shows each one as a row, with a column for each status, its own counts and a colour if you give it one. Tickets that belong to none are in a last row called Other. The panel's Build list starts with a small table of the same counts.

To try it, add your streams to the project's settings file, where a commented example shows how. Then put tickets in them, either by asking for it when you make a ticket or by setting it on one you have. Open the full-screen board from the end of the panel's Settings to see the rows. Projects that don't set any streams see the board as before.

With four or more rows on a small screen, each row shows about one card per column, and you scroll inside a column to see the rest. In the panel itself only the counts are split by stream, not the lists of tickets.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): approve.

## Delivery log
- Review rounds: 1
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 238,972
- Elapsed since build started: 21 min
- Changed lines: 684 (limit 5000)
Follow-ups:
- Skipped as a duplicate: the 0721 AC1 test fails on main every time, as it has a fixed date. Same as speck/ideas/2026-12-18-stop-the-0721-board-check-test-failing-as-time-passes.md.

<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->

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
    "reviewed_sha": "d53cc140d12844ec24a7c3b207aa16add4cc9f75",
    "session": "fresh",
    "thread_id": "01a28aac-b996-7ad2-bcb4-117f7341bd20",
    "builder_response": "- Tests run: test/streams-0784.test.mjs test/streams-browser-0784.test.mjs test/panel-0478.test.mjs test/panel-0600.test.mjs test/run-reads-0721.test.mjs\n- Before this, `speck test --related` ran once (614 files). It found two lane layout tests this change broke (0478, 0600). Both are fixed in this change's own code, with neither test changed.\n- One test still fails, 0721 AC1. It fails on main without this change too (checked by running it in the main checkout), as it has a fixed date that must be within the last 7 days. It isn't changed here.\n- This ticket was started on 0783's approved work, which hasn't shipped yet, so the branch holds 0783's commits too. 0783 was reviewed as its own ticket.\n- AC2: status columns exist only on the full-screen board (/board). The panel is a narrow column showing one lane at a time, so there each stream is a row of counts by status, in a table at the top of Build's list. Its lists of tickets aren't split by stream.\n- AC4: pictures at 1280×800 and 2560×1600 in both looks, and of the panel's table, are kept with the review pack.\n",
    "seconds": 22,
    "usage": {
      "input_tokens": 238283,
      "cached_input_tokens": 155777,
      "cache_write_input_tokens": 0,
      "output_tokens": 689,
      "reasoning_output_tokens": 52
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 82506,
      "cached": 155777,
      "write": 0,
      "output": 689
    },
    "cost_usd": 0.1874797,
    "tests": {
      "failing": 1,
      "second_try": []
    },
    "saved_at": "2026-12-18T19:42:06.718Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "scripts/streams.mjs reads ordered stream definitions and validates ids; checkSetTicket in scripts/speck.mjs rejects unlisted streams. Passing 0784 AC1 tests exercise setting, clearing, invalid ids, palette colours and ready checks."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "streamRows in templates/panel-model.js groups tickets in configured order with Other for missing or removed streams. board.js draws status cells and counts; panel.js adds the Build summary table described in the ticket's Notes. Passing AC2 tests cover counts, empty rows, shipping tickets and reverting to an ungrouped board."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "cmdNew, statusData and cmdStatus in scripts/speck.mjs handle streams. The ticket skill documents the stream flag. Passing AC3 tests exercise creation, refused inputs, status output, JSON data and the skill's command flag."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "templates/board.css and drawRows in templates/board.js implement aligned stream rows. The passing real-browser AC4 test checks screen sizes from 1280×800 to 2560×1600, including double pixel density, without sideways scrolling."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "docs/brief.md and templates/config.yml provide the three-stream example. The passing AC5 test parses both examples and verifies that uncommenting the settings example works. Stream handling uses project configuration rather than hard-coded project names."
      }
    ],
    "findings": [],
    "escalation_question": "",
    "summary": "The change groups the full-screen board by configured work streams and adds a matching count table to the panel. Creation, assignment and status reporting are covered by passing tests, including real-browser layout checks. The remaining failure is the unchanged, date-dependent 0721 test. The approved 0783 dependency was assessed separately from this ticket's changes."
  }
}
```

</details>
