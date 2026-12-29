---
id: "0817"
title: "Say in Decided for you who made each decision"                # one outcome, no "and"
status: done            # draft | ready | building | reviewing | blocked | approved | done | cancelled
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
approved: "2026-12-29T13:16:31.657Z"
finished: "2026-12-29T13:43:46.424Z"

---
# 0817 · Say in Decided for you who made each decision

**Status:** ✅ done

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
The Decided for you list now says who made each decision: the director, the owner of a named initiative, or speck itself. The director's decisions also show the reason it gave. When some decisions weren't speck's, the line that opens the list and the words at the top no longer say speck made them all, or that you can change every one.

To see it, open the panel and press Review on the line under the top bar. Each decision has a "Decided by" line under its title.

Worth knowing: the list doesn't yet let you overrule the director's answers or undo an owner's decision. A Change button appears only while a ticket is approved and waiting to ship, as before.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): approve.

## Delivery log
- Review rounds: 1
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 174,593
- Elapsed since build started: 18 min
- Changed lines: 40 (limit 5000)
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
- Follow-ups: none for the inbox. One note on known limits: a change to the panel's templates brings 530 test files into `speck test --related`, which took longer than the builder's 10-minute shell limit, so the run was finished in batches.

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
    "reviewed_sha": "259c4a16b6b3941533f40ac60aa3761edcd6def2",
    "session": "fresh",
    "thread_id": "01a2c1f1-5f80-7621-a2d8-0fb540df4ec2",
    "builder_response": "- Tests run: `speck test --related test/panel-decided-0817.test.mjs` chose 530 files. My shell's 10-minute limit stopped it after the first 405 files (to test/release-0803.test.mjs): 3,770 tests reported, none failed. I ran the other 125 files, with test/panel-decided-0817.test.mjs and the quick checks, in two `speck test --files` runs: 732 tests with no failures, then 724 with no failures. The output you have is the last of those runs, which includes this ticket's own tests. The earlier output is in /tmp/speck-0817-tests-part1.txt (cut off, so no totals) and /tmp/speck-0817-tests-part2.txt.\n- test/support/decided.mjs changed only by an optional argument that adds to the board's data.\n",
    "seconds": 33,
    "usage": {
      "input_tokens": 173651,
      "cached_input_tokens": 132135,
      "cache_write_input_tokens": 0,
      "output_tokens": 942,
      "reasoning_output_tokens": 40
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 41516,
      "cached": 132135,
      "write": 0,
      "output": 942
    },
    "cost_usd": 0.1056655,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-29T13:16:24.298Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "templates/panel-popups.js: decidedOwn, decidedWho and decidedBy identify speck by its configured name, the director, initiative owners and unknown callers. The four AC1 tests in test/panel-decided-0817.test.mjs passed."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "decidedRow renders non-empty reasons through el(), which uses textContent in templates/panel.js. decidedBy names the initiative for owner questions; their initiative#number IDs cannot match ticket IDs for Change. Both AC2 tests passed, including plain-text markup and retained Raised details."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "drawDecidedLine and decidedIntro preserve the existing wording for exclusively speck calls and use qualified wording otherwise. Their redraw signatures cover attribution changes. All three AC3 tests passed, including refresh with an unchanged count."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "decidedChanged uses 'I' only for speck's own calls and names other callers across its criteria-status branches. Both AC4 tests passed, covering attribution and removal of speck's face from others' changes."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "decidedDays and Change eligibility remain unchanged. The AC5 test passed, verifying day grouping, row order and opening an owner's approved ticket pack. The recorded final run reports 720 passed, four skipped and zero failures; whole-suite verification remains the ship gate."
      }
    ],
    "findings": [],
    "escalation_question": "",
    "summary": "The list now identifies who made each decision and shows available reasons safely as plain text. Mixed lists no longer claim every decision as speck's or promise every decision can be changed. Tests cover attribution, refreshes, day ordering and Change buttons. No blocking issues found."
  }
}
```

</details>
