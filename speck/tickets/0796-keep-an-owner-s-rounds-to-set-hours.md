---
id: "0796"
title: "Keep an owner's rounds to set hours"                # one outcome, no "and"
status: reviewing            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 2              # 1 (highest) to 5, or 0 on a fix ticket
size: S                  # S | M  (L is never ready; split it)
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
after: ["0793"]                # ticket ids that must be done first
created: 2026-12-20
built_on: "0793"
started: "2026-12-20T22:03:21.763Z"

---
# 0796 · Keep an owner's rounds to set hours

**Status:** 🔍 reviewing

## Problem
Some rounds should run only when the user isn't working, such as housekeeping overnight, so they don't take build slots and usage during the day. An owner's rounds can't be kept to a time of day.

## Outcome
An initiative can keep its owner's rounds to set hours.

## Acceptance criteria
1. An initiative has `owner.hours` (such as `22:00-06:00`, in the machine's local time, and it may cross midnight; blank: any time), `owner.days` (such as `mon-fri` or `sat,sun`; blank: every day) and `owner.when_idle` (`true`: only while no build or review is running). Each is changed with `speck initiative set`, which refuses a value it can't read, and is listed in `settings`.
2. A round due outside its hours or days, or while the project is busy with `owner.when_idle` on, waits and starts when they next allow. `owner` in `speck status --json` gives the time it is next due and what it waits for.
3. `speck initiative round <id>`, run by the user, starts a round whatever the hours, and says so.
4. The triage steps in the `speck-ticket` skill say what an owner does in place of asking the user: it drops what is covered, tickets up to three notes as drafts and leaves the rest (checked by review). The docs give a standing initiative that triages the ideas inbox each night as their example.
5. No test that passed before this change fails.

## Out of scope
- Holding builds to set hours: this covers rounds only.
- Time zones other than the machine's own.

## Notes
- Needs only 0793. It adds owner settings beside those 0794 and 0795 add, in different lines.
- Failing before this build: not checked
- A round's commit now takes in the idea notes it changed or filed, not only the new ones, so an owner can triage (AC4's example); notes changed before the round began are left alone.
- Pictures: none, because nothing in the panel changes.
- Self-check: added the `hours` and `days` setting types to the docs' list of types; no other changes.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->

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
    "reviewed_sha": "7ccd7c3ecfcdf93ee3c31789877e2dd1a7fe069a",
    "session": "fresh",
    "thread_id": "01a29589-2261-7030-b71f-745d29735aa7",
    "builder_response": "- Tests run: test/owner-hours-0796.test.mjs test/owner-0793.test.mjs test/initiative-set-0791.test.mjs (as one `--related` run, which brought in every test file naming a changed file; 3115 passed, none failed)\n- Existing tests changed, because this ticket extends lists they pin exactly: test/initiative-set-0791.test.mjs (the initiative settings now end with owner.hours, owner.days and owner.when_idle), test/owner-0793.test.mjs (the owner object has hours, days and when_idle; the owner keys check takes 0793's five as the first five). test/support/owner.mjs: the stand-in owner gains a `triage` mode.\n- Design: the hours logic is scripts/owner-hours.mjs (parse, hoursAllow, nextAllowed, heldBack). ownerDue takes `busy` (ids being built or reviewed): a due round that its hours/days or when_idle hold back is not due, with `at` the next allowed time and `waiting` saying why; a round not yet due has its `at` moved into its hours. Hours that cross midnight count as the day they start on. busy comes from build_running/review_running (statusData entries, speck run's tickets) or, for `speck status`/`initiative show`/`round`, the same check in speck.mjs (busyTickets), passed in to avoid an import cycle.\n- AC3: speck run's launch adds `--queued`; without it, `speck initiative round` is the user's and says \"Starting it now, as you started it yourself, though …\" when its hours or when_idle would have held it back.\n- AC4: a round's commit now takes in idea notes it changed, moved or removed (git status -z, not only new untracked ones), leaving those that were already changed before it began, so an owner can triage as the docs' example does.\n- Pictures: none, as nothing in the panel changes.\n",
    "seconds": 19,
    "usage": {
      "input_tokens": 78983,
      "cached_input_tokens": 37799,
      "cache_write_input_tokens": 0,
      "output_tokens": 676,
      "reasoning_output_tokens": 21
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 41184,
      "cached": 37799,
      "write": 0,
      "output": 676
    },
    "cost_usd": 0.0929079,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-20T22:19:01.357Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "changes_requested",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "initiative-settings.mjs registers and validates all three settings. The two AC1 tests exercise CLI updates, blank values, invalid values and settings output; builder reports both passed."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "ownerDue applies heldBack; ownerQueue checks busy ticket ids. AC2 tests cover midnight, days, deferred starts, busy builds/reviews and status output; reported passed."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "cmdRound marks user starts with byYou, and runRound explains an override. The AC3 test executes a round outside its hours and checks its successful record; reported passed."
      },
      {
        "id": 4,
        "status": "fail",
        "evidence": "The brief supplies the requested nightly standing initiative. However, skills/speck-ticket/SKILL.md says to leave remaining notes unchanged, then requires step 5 counting, which changes them and drops them on their second triage."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "Builder reports 3115 passed, zero failed and three skipped across the related run. No regression is evident in the supplied results."
      }
    ],
    "findings": [
      {
        "id": "F1",
        "severity": "blocking",
        "file": "skills/speck-ticket/SKILL.md",
        "issue": "The owner is told to leave the remaining notes as they are, but the next paragraph says it still counts as in step 5. That step increments every remaining inbox note and drops it at two triages. An unattended nightly owner could therefore discard notes it never selected, contrary to AC4.",
        "suggested_fix": "Explicitly exempt owner triage from step 5's counting and automatic dropping, so unselected notes remain unchanged.",
        "state": "open"
      },
      {
        "id": "F2",
        "severity": "blocking",
        "file": "test/owner-hours-0796.test.mjs",
        "issue": "The documentation example test requires the exact heading '## How to work towards it' and exact adjacent YAML/Markdown block layout through its regular expression. This pins document wording and structure, which the review rules explicitly prohibit.",
        "suggested_fix": "Extract the example without requiring exact prose headings or block adjacency, then retain assertions about its configuration facts and validity.",
        "state": "open"
      }
    ],
    "escalation_question": "",
    "summary": "The scheduling settings and manual override appear to work, with passing tests. Two fixes are needed: nightly triage must leave unselected ideas alone, and the documentation test must allow normal editorial changes."
  }
}
```

</details>
