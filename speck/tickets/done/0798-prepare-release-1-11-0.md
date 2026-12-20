---
id: "0798"
title: "Prepare release 1.11.0"                # one outcome, no "and"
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
after: ["0791","0792","0793","0794","0795","0796","0797"]                # ticket ids that must be done first
created: 2026-12-20
built_on: "0797"
started: "2026-12-20T23:28:30.878Z"
approved: "2026-12-20T23:36:28.029Z"
finished: "2026-12-20T23:42:06.804Z"

---
# 0798 · Prepare release 1.11.0

**Status:** ✅ done

## Problem
Since 1.10.0, an initiative can be standing, can have an owner that writes its next tickets in rounds, can let that owner set tickets ready under a standing approval within a budget and set hours, and can be changed from the command line and the panel. Anyone updating speck still gets 1.10.0.

## Outcome
speck is ready to be released as 1.11.0.

## Acceptance criteria
1. `package.json` has version `1.11.0`, and `speck init` prints `speck 1.11.0`.
2. `CHANGELOG.md` has a 1.11.0 section above the 1.10.0 one. It describes, in plain English, what someone using speck will notice is new or changed since the `v1.10.0` tag, from the tickets shipped since (checked by review). The 1.10.0 and earlier sections are unchanged.
3. The README's and the brief's status lines say 1.11.0, the setup prompt still installs the latest release, and the shipped price table has been refreshed with `npm run prices` on the day this is built, its date saying so.
4. `docs/releases/v1.11.0.md` holds the notes for the GitHub release page: a short paragraph on what the release is about, each change and why it matters, how to update (running the install command again in each project), how to give a first initiative an owner and a standing approval, and a link to the 1.11.0 section of `CHANGELOG.md`. Every claim in it matches a shipped ticket, and it uses no one's name.
5. The README's "Built with speck" figures are worked out again from `speck/tickets/done/` when this is built, as 0598 did, and match it. No test that passed before this change fails, and the test that checks the version in `package.json` and the newest changelog section match passes with 1.11.0.

## Out of scope
- Creating the `v1.11.0` tag and publishing the GitHub release: the release workflow does both from `docs/releases/v1.11.0.md` when this lands on `main`.
- The landing page, which lives in its own repo.

## Notes
- Follows 0790, the 1.10.0 release.
- Failing before this build: not checked
- `npm run prices` ran on 2026-12-20, and `scripts/prices.json` now says it was taken that day.
- The figures count the done tickets on the base branch when this was built (main at 0795's ship): 0789 to 0796 are among them, and 0797, approved and waiting to ship, isn't. The changelog and release notes still cover 0797, as this ships only once it has.
- Self-check: narrowed the changelog's line on who can't turn a standing approval on to a build `speck run` started, as the brief says. The release notes' steps for a first owner were run as written in a throwaway project, apart from `speck initiative round`, which starts a real agent: each worked from a user's terminal. In this build `owner.ready on` is refused, as it should be, since `speck run` started it.
- Pictures: none, because nothing anyone sees in the panel or on the board changes; the README changes only its status line and figures.

## In plain words
speck is ready to go out as version 1.11.0. The changelog and the release page explain what's new since 1.10.0: standing initiatives with no end, an owner agent that writes an initiative's next tickets in rounds, a standing approval that lets it set them ready itself, a weekly budget, set hours for its rounds, and the initiative's view on the full-screen board. The release page walks through giving a first initiative an owner and a standing approval. The README's status line and its "Built with speck" figures are up to date, and the price table was refreshed today.

To see it, read the new 1.11.0 section at the top of the changelog and the release notes for 1.11.0. Once it lands, the release is published from those notes.

Worth keeping an eye on: this includes the board's initiative view, which is approved but not yet shipped, so 1.11.0 ships only after it.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): changes requested: F1 The new test 'the 1.10.0 section is still there beside the 1.11.0 one' asserts the order of document headings with indexOf.
Round 2 (codex): approve.

## Delivery log
- Review rounds: 2
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 126,518
- Elapsed since build started: 8 min
- Changed lines: 140 (limit 5000)
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
- Follow-ups: none. Nothing in the review or the build needs a ticket of its own.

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
    "reviewed_sha": "13ebd652eb1472a501927e1cd6d462e95681f30c",
    "session": "fresh",
    "thread_id": "01a295ce-f67f-7991-860d-fc2325f374ce",
    "builder_response": "- Tests run: `speck test --related test/release-0798.test.mjs test/release-0790.test.mjs test/docs-0491.test.mjs` (194 files, all passing).\n- Version bumped to 1.11.0; 0790's release test now checks the current version, as 0790 did to 0785's, and 0798's release test is added to 0491's allowed list.\n- The changelog and release notes cover 0791 to 0797. 0797 is approved and waiting to ship; this branch is built on it and ships only after it.\n- The Built with speck figures count the done tickets on main at 0795's ship (775 shipped, 19 cancelled, 16 min, 2 rounds, 375 first round).\n- `npm run prices` ran on 2026-12-20.\n- The release notes' owner steps were run as written in a throwaway project (apart from `speck initiative round`, which starts a real agent), each working from a user's terminal.\n",
    "seconds": 21,
    "usage": {
      "input_tokens": 57204,
      "cached_input_tokens": 26506,
      "cache_write_input_tokens": 0,
      "output_tokens": 688,
      "reasoning_output_tokens": 68
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 30698,
      "cached": 26506,
      "write": 0,
      "output": 688
    },
    "cost_usd": 0.0709266,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-20T23:35:19.329Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "changes_requested",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "package.json names 1.11.0; both 0798 AC1 tests passed, including running init and checking its output."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "CHANGELOG.md adds the 1.11.0 section above 1.10.0, covering initiative settings, standing initiatives, owners, approvals, budgets, schedules and the board. The diff leaves older sections unchanged."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "README.md and docs/brief.md status lines name 1.11.0. The setup-prompt test passed. scripts/prices.json records 2026-12-20 and includes an additional model rate; the builder records running npm run prices that day."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "docs/releases/v1.11.0.md explains the changes, update command, first owner and standing approval, and links to the changelog. Its claims correspond to tickets 0791–0797; the command, setting and link tests passed."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "The figures test recomputed the recorded build-base figures as 775 shipped, 19 cancelled, 16 minutes, two rounds and 375 first-round approvals, matching README.md. The version/changelog consistency test passed; the supplied run reports no failures."
      }
    ],
    "findings": [
      {
        "id": "F1",
        "severity": "blocking",
        "file": "test/release-0798.test.mjs",
        "issue": "The new test 'the 1.10.0 section is still there beside the 1.11.0 one' asserts the order of document headings with indexOf. The review rules explicitly prohibit added tests of heading order, even though the requested placement itself is correct.",
        "suggested_fix": "Remove the heading-order assertion and check placement by review. The checks that both version sections exist can remain.",
        "state": "open"
      }
    ],
    "escalation_question": "",
    "summary": "The release version, notes, prices and published figures meet the criteria, and the reported tests pass. One new test enforces document heading order, which the review rules prohibit; remove that assertion before approval."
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
    "reviewed_sha": "de3d8f638ced26dbf40d3bcd39d9080bfdf3cdb2",
    "session": "continued",
    "thread_id": "01a295ce-f67f-7991-860d-fc2325f374ce",
    "builder_response": "- Tests run: test/release-0798.test.mjs test/release-0790.test.mjs test/docs-0491.test.mjs (all passing).\n- F1: fixed. Removed the heading-order assertion from 'the 1.10.0 section is still there beside the 1.11.0 one'; it now only checks both sections exist, and where the section sits is left to review.\n",
    "seconds": 19,
    "usage": {
      "input_tokens": 125274,
      "cached_input_tokens": 89718,
      "cache_write_input_tokens": 0,
      "output_tokens": 1244,
      "reasoning_output_tokens": 68
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 4858,
      "cached": 63212,
      "write": 0,
      "output": 556
    },
    "cost_usd": 0.0215972,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-20T23:36:18.884Z"
  },
  "verdict": {
    "round": 2,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "package.json remains at 1.11.0. Both AC1 tests passed, including executing speck init and checking its printed version."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "CHANGELOG.md places 1.11.0 above 1.10.0 and describes the changes from tickets 0791–0797 in plain English. Older sections remain unchanged. Version-section and command tests passed."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "README.md and docs/brief.md status lines say 1.11.0; the latest-release setup-prompt test passed. scripts/prices.json records 2026-12-20, consistent with the recorded prices refresh."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "docs/releases/v1.11.0.md explains the release and each change, updating in each project, and configuring a first owner and standing approval. Its claims match tickets 0791–0797, it names no person, and its command and changelog-link tests passed."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "README figures match the passing build-base calculation: 775 shipped, 19 cancelled, 16 minutes median, two review rounds median and 375 first-round approvals. The version/changelog consistency test passed. The fresh run reports 177 passed, three skipped and no failures."
      }
    ],
    "findings": [
      {
        "id": "F1",
        "severity": "blocking",
        "file": "test/release-0798.test.mjs",
        "issue": "The added document heading-order assertion has been removed; the test now checks only that both release sections exist.",
        "suggested_fix": "No further change required.",
        "state": "resolved"
      }
    ],
    "escalation_question": "",
    "summary": "The release meets all five criteria. The prohibited heading-order test has been removed, and the fresh targeted tests pass. The change is ready for the product owner to consider for merge."
  }
}
```

</details>
