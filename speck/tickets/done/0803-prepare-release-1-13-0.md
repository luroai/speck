---
id: "0803"
title: "Prepare release 1.13.0"                # one outcome, no "and"
status: done            # draft | ready | building | reviewing | blocked | approved | done | cancelled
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
after: ["0781", "0782", "0800", "0801", "0802"]                # ticket ids that must be done first
created: 2026-12-28
built_on: "0802"
started: "2026-12-28T23:22:10.732Z"
approved: "2026-12-29T00:14:40.216Z"
finished: "2026-12-29T00:56:33.887Z"

---
# 0803 · Prepare release 1.13.0

**Status:** ✅ done

## Problem
Since 1.12.0, five tickets change what people see and set in speck: the full suite can keep to set hours, private words can apply to only some projects, `watch: decide` settles more low-risk questions itself, and `speck status` stops asking for ships speck is already handling. Until there's a release, anyone updating speck still gets 1.12.0.

## Outcome
speck is ready to be released as 1.13.0.

## Acceptance criteria
1. `package.json` has version `1.13.0`, and `speck init` prints `speck 1.13.0`.
2. `CHANGELOG.md` has a 1.13.0 section above the 1.12.0 one. It describes, in plain English, what someone using speck will notice is new or changed since the `v1.12.0` tag, from the commits on `main` since that tag (checked by review). The 1.12.0 and earlier sections are unchanged.
3. The README's and the brief's status lines say 1.13.0, the setup prompt still installs the latest release, and the shipped price table has been refreshed with `npm run prices` on the day this is built, its date saying so.
4. `docs/releases/v1.13.0.md` holds the notes for the GitHub release page: a short paragraph on what the release is about, each change and why it matters, how to update (running the install command again in each project), how to set `full_suite_hours`, how to limit a private word to one project, and a link to the 1.13.0 section of `CHANGELOG.md`. Every claim in it matches a commit on `main` since the `v1.12.0` tag, and it uses no one's name.
5. The README's "Built with speck" figures are worked out again from `speck/tickets/done/` when this is built, as 0598 did, and match it. No test that passed before this change fails, and the test that checks the version in `package.json` and the newest changelog section match passes with 1.13.0.

## Out of scope
- Creating the `v1.13.0` tag and publishing the GitHub release: the release workflow does both from `docs/releases/v1.13.0.md` when this lands on `main`.
- The landing page, which lives in its own repo.
- Updating any project to 1.13.0.

## Notes
- Follows 0799, the 1.12.0 release.
- Waits for 0781, 0782, 0800, 0801 and 0802, the changes it releases. Read what each really did with `git log v1.12.0..main`, not only its ticket.
- Say plainly in the changelog and the release notes that a project already on `watch: decide` behaves differently after updating: speck allows more review rounds itself (0801), and ships a low-risk ticket whose criteria changed by a recorded decision (0802).
- A project with a local edit to `.speck/scripts/private-words.mjs` loses it on updating. The release notes say to move its words under a `[<project>]` line first (0782).
- Checked 2026-12-28: `npm run prices` runs `scripts/update-prices.mjs` (`package.json`), and `.github/workflows/release.yml` is the release workflow.
- Failing before this build: not checked
- Self-check: said that a failing full run gets its fix ticket only with `watch: fix` or `decide`, and made a test read the release notes' private words example with speck's own code.
- Pictures: none, because the change alters no view: only the README's status line and figures, which render as text.
- speck (2026-12-28 23:58 UTC) told you: The build is healthy but stuck waiting for a turn to run its tests. The release files and tests are written and committed, and about 33 of its 35 minutes went on queueing for this machine's shared test workers. They were held first by 0805's ship and the full suite on main, then by 0802's ship and a carbon ticket's ship. Its own tests hadn't started when I looked, and its related tests (636 listed) and first review are still to come, so expect it to take a good while yet. Nothing needs doing: it queues again by itself and carries on once enough workers are free. Why: The build's log shows its test runs waiting since 23:23 UTC, two of them giving up after 8 minutes without running anything, with 6 of the 7 test workers in use each time it named them, and main isn't known to be broken, as the latest finished full suite run, on 8c229daf, passed.

## In plain words
speck is ready to be released as 1.13.0. When this ships, the release is tagged and published by itself, and anyone installing or updating speck gets it. It brings together the changes shipped since 1.12.0: the full suite can keep to set hours, a private word can apply to only some projects, speck settles two more kinds of low-risk question itself, and the status list no longer asks you to ship what speck is already handling.

To see it, read the 1.13.0 section at the top of the changelog, or the release page on GitHub once this has shipped. Running the install command in a project then says 1.13.0.

Worth keeping an eye on: a project where you already let speck decide for itself behaves differently after updating, as it allows more review rounds and ships some tickets that used to wait for you. The release notes say so near the top, with how to keep being asked. If you edited a project's own copy of speck to get round a private word, move the word in your list before updating that project, or the edit is lost.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): approve.

## Delivery log
- Review rounds: 1
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 382,602
- Elapsed since build started: 52 min
- Changed lines: 521 (limit 5000)
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
- Follow-ups: none.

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
    "reviewed_sha": "a497accaab68545e07384ea1b15c437b22102e07",
    "session": "fresh",
    "thread_id": "01a2bf25-616a-71f0-a3e3-2a5cddb51cba",
    "builder_response": "- Tests run: test/release-0803.test.mjs test/release-0799.test.mjs test/docs-0491.test.mjs, with `speck test --related`, which also ran every existing test file that names a file this branch changed.\n- test/release-0799.test.mjs changed only as each release does to the one before it: its checks that named 1.12.0 as the current version now check the current version. test/docs-0491.test.mjs lists the new release test among the files allowed to read the README.\n- The branch was started on 0802's approved work, which this ticket waits for and which describes one of the released changes.\n- 0804 and 0805 are fixes to speck's own tests, which nobody using speck would notice, so the changelog leaves them out.\n- The Built with speck figures are worked out from speck/tickets/done/ as it is on this branch (783 shipped, 19 cancelled), with test/support/figures.mjs, as 0598 did.\n",
    "seconds": 44,
    "usage": {
      "input_tokens": 381018,
      "cached_input_tokens": 305760,
      "cache_write_input_tokens": 0,
      "output_tokens": 1584,
      "reasoning_output_tokens": 185
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 75258,
      "cached": 305760,
      "write": 0,
      "output": 1584
    },
    "cost_usd": 0.196932,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-29T00:14:31.811Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "package.json names 1.13.0. Both AC1 tests in test/release-0803.test.mjs passed, including running init and checking its printed version."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "CHANGELOG.md places 1.13.0 above 1.12.0 and leaves earlier sections unchanged. Its descriptions match the implementations and commits for 0781, 0782, 0800, 0801 and the approved 0802 dependency. It explicitly explains the changed behaviour for existing watch: decide projects."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "README.md and docs/brief.md name 1.13.0. The setup-prompt test passed. scripts/prices.json contains refreshed rates dated 2026-12-28, the build's start and commit date; the price-table test passed."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "docs/releases/v1.13.0.md explains each change, updating each project, full_suite_hours, project-specific private words and the migration from local script edits. Its claims match the released implementations, it names no person, and its changelog link test passed. The private-word example is exercised with wordsInProject."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "Recalculation from this checkout's done tickets gives 783 shipped, 19 cancelled, 16 median minutes, 2 median review rounds and 381 first-round approvals, matching README.md. The historical-figures and version/changelog tests passed. The supplied related-test run reports 5903 passed, zero failed and five skipped."
      }
    ],
    "findings": [],
    "escalation_question": "",
    "summary": "The release preparation is ready for the owner's merge decision. The version, release notes, prices and published figures are consistent. The notes clearly explain the automatic decisions that existing users will see after updating. The reported tests passed, and I found no blocking issues."
  }
}
```

</details>
