---
id: "0799"
title: "Prepare release 1.12.0"                # one outcome, no "and"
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
after: []                # ticket ids that must be done first
created: 2026-12-21
started: "2026-12-21T22:22:46.733Z"
approved: "2026-12-21T22:28:55.866Z"
finished: "2026-12-21T22:32:06.127Z"

---
# 0799 · Prepare release 1.12.0

**Status:** ✅ done

## Problem
Since 1.11.0, the test runs of every project on a machine share one budget of test workers, a ship whose merge conflicts refuses before it runs its tests, and `auto_ship_tasks` lets an approved task ship by itself. Anyone updating speck still gets 1.11.0.

## Outcome
speck is ready to be released as 1.12.0.

## Acceptance criteria
1. `package.json` has version `1.12.0`, and `speck init` prints `speck 1.12.0`.
2. `CHANGELOG.md` has a 1.12.0 section above the 1.11.0 one. It describes, in plain English, what someone using speck will notice is new or changed since the `v1.11.0` tag, from the commits on `main` since that tag (checked by review). The 1.11.0 and earlier sections are unchanged.
3. The README's and the brief's status lines say 1.12.0, the setup prompt still installs the latest release, and the shipped price table has been refreshed with `npm run prices` on the day this is built, its date saying so.
4. `docs/releases/v1.12.0.md` holds the notes for the GitHub release page: a short paragraph on what the release is about, each change and why it matters, how to update (running the install command again in each project), how to put `{workers}` in a project's test commands so its runs take a share of the machine's test workers, and a link to the 1.12.0 section of `CHANGELOG.md`. Every claim in it matches a commit on `main` since the `v1.11.0` tag, and it uses no one's name.
5. The README's "Built with speck" figures are worked out again from `speck/tickets/done/` when this is built, as 0598 did, and match it. No test that passed before this change fails, and the test that checks the version in `package.json` and the newest changelog section match passes with 1.12.0.

## Out of scope
- Creating the `v1.12.0` tag and publishing the GitHub release: the release workflow does both from `docs/releases/v1.12.0.md` when this lands on `main`.
- The landing page, which lives in its own repo.

## Notes
- Follows 0798, the 1.11.0 release.
- The changes since 1.11.0 aren't tickets. They are five commits made straight on `main`, each reviewed by the configured reviewer before it landed: `3acba8a5`, `d93d9b4e`, `c868d57c`, `5d2565c3` and `6ef30252`. Read them with `git log v1.11.0..main` (the tag is on `1912e24a`, 0798's ship).
- What someone using speck will notice: `{workers}` in `commands.test`, `commands.test_full` and `commands.test_files`, and the home setting `machine_test_workers`; a conflicting ship refusing before its tests; `auto_ship_tasks`, off by default; and an owner's triage setting its drafts ready under a standing approval. `5d2565c3` changes only speck's own tests.
- These commits reach the remote for the first time when this ticket ships, as shipping pushes `main`.
- In two runs of the full suite on `6ef30252`, one test failed in each and passed in the other, and each passes when its file runs alone: `test/build-log-0176.test.mjs` (AC1, a timing) and `test/panel-0476.test.mjs` (AC2, a swipe's timing).
- Checked 2026-12-21: `npm run prices` runs `scripts/update-prices.mjs` (`package.json`).
- Checked 2026-12-21: the `v1.11.0` tag is on the remote at `1912e24a` (`git ls-remote --tags origin v1.11.0`), and `.github/workflows/release.yml` is the release workflow.
- Failing before this build: none
- Self-check: narrowed the changelog's small-run line to say which runs are small and that the kept-back fifth is rounded down, and swapped an `npm test` example in the release notes for a plain `node --test` one.
- Pictures: none, because the change alters no view: only the README's status line and figures, which render as text.

## In plain words
speck is ready to go out as version 1.12.0. The changelog and the release page explain what's new: test runs from all your projects can share the machine's cores, a ship that can't merge says so straight away, an approved task can ship by itself if you turn that on, and an initiative's owner can use its standing approval when it triages the inbox. The README and the brief now say 1.12.0, the README's count of shipped tickets is up to date, and the price table has today's rates. Once this ships, the release workflow tags it and publishes the release page; anyone running the install command again then gets 1.12.0. Worth a look: the release page's example of putting the worker count in a project's test commands.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): approve.

## Delivery log
- Review rounds: 1
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 116,713
- Elapsed since build started: 6 min
- Changed lines: 126 (limit 5000)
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
    "reviewed_sha": "41cbd35aa9e23ba1b21b5abffaae83efadadfc45",
    "session": "fresh",
    "thread_id": "01a29ab8-5cc6-7ae1-a17f-b8a4dd0de8fd",
    "builder_response": "- Tests run: `speck test --related test/release-0799.test.mjs test/release-0798.test.mjs test/docs-0491.test.mjs` (2000 tests, 1997 pass, 3 skipped, 0 fail), which also ran every test file naming README.md, docs/brief.md, CHANGELOG.md, package.json or scripts/prices.json, and the checks.\n- test/release-0798.test.mjs: its checks that named 1.11.0 as the current version now check the current version, as 0798 did to 0790's.\n- test/docs-0491.test.mjs: adds release-0799 to the files allowed to test the README's status line version.\n- Built with speck figures worked out from speck/tickets/done/ at 6ef30252 (main when built; no ticket shipped since 0798): 777 shipped, 19 cancelled, 16 min median, 2 rounds median, 375 first round. Only the shipped count changed.\n- `npm run prices` run today; scripts/prices.json is taken 2026-12-21.\n- Changelog and release notes describe the five commits since v1.11.0 (3acba8a5, d93d9b4e, c868d57c, 5d2565c3, 6ef30252); 5d2565c3 changes only speck's own tests, so neither mentions it.\n",
    "seconds": 26,
    "usage": {
      "input_tokens": 115995,
      "cached_input_tokens": 71271,
      "cache_write_input_tokens": 0,
      "output_tokens": 718,
      "reasoning_output_tokens": 0
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 44724,
      "cached": 71271,
      "write": 0,
      "output": 718
    },
    "cost_usd": 0.1037551,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-21T22:28:49.186Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "package.json names 1.12.0. Both 0799 AC1 tests passed, including running init and checking its printed version."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "CHANGELOG.md places 1.12.0 before 1.11.0; the diff leaves all older sections unchanged. Its worker sharing, conflict handling, task shipping and owner triage descriptions agree with the five implementation commits since v1.11.0. Relevant AC2 tests passed."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "README.md and docs/brief.md status lines name 1.12.0. AC3 tests passed for both lines, the latest-release setup prompt and the price table dated 2026-12-21. The refreshed table includes substantive rate changes."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "docs/releases/v1.12.0.md explains each user-facing change, updating in each project, {workers} configuration and the changelog link. Claims agree with the implementation commits; no person's name appears. All AC4 tests passed."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "Independently recalculating figures from the current done tickets produced 777 shipped, 19 cancelled, 16 median minutes, 2 median rounds and 375 first-round approvals, matching README.md. Both AC5 tests passed. The recorded related-test run has 1997 passes, 3 skips and no failures; whole-suite verification remains the ship gate."
      }
    ],
    "findings": [],
    "escalation_question": "",
    "summary": "The release version, changelog, update instructions, prices and project figures are ready for 1.12.0. The notes match the underlying changes, and the reported test results show no regressions. No blocking issues found."
  }
}
```

</details>
