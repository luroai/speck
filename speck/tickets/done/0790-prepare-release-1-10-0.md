---
id: "0790"
title: "Prepare release 1.10.0"                # one outcome, no "and"
status: done            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 2              # 1 (highest) to 5, or 0 on a fix ticket
size: S                  # S | M  (L is never ready; split it)
risk: low                # low | high (auth, payments, data deletion, migrations, infra, secrets)
kind: code               # code | task (what the build does: changes the project's code, or does a task and leaves its result in outputs/)
type: ""                 # blank | bug (a ticket that fixes a defect) | fix (fixes a broken base branch, at priority 0)
level: ""                # blank: no level, so the settings decide. Otherwise one of the levels in speck/config.yml, such as quick, balanced or deep
stream: ""               # blank: no work stream. Otherwise the id of one listed under streams: in speck/config.yml
builder: ""              # blank: the builder your settings give when the build starts
builder_model: ""        # blank: your settings' builder_model, given only to the builder they name
builder_effort: ""       # blank: your settings' builder_effort. Otherwise low | medium | high | xhigh | max
reviewer: ""             # blank: the reviewer your settings give when each review round starts
reviewer_model: ""       # blank: your settings' reviewer_model (blank there too: the reviewer's default)
reviewer_effort: ""      # blank: your settings' reviewer_effort. Otherwise low | medium | high | xhigh | max
source: ""               # e.g. speck/ideas/2026-10-08-csv-export.md
after: ["0788","0789"]                # ticket ids that must be done first
created: 2026-12-19
built_on: "0789"
started: "2026-12-19T11:11:22.313Z"
approved: "2026-12-19T11:28:08.253Z"
finished: "2026-12-19T11:31:40.713Z"

---
# 0790 · Prepare release 1.10.0

**Status:** ✅ done

## Problem
Since 1.9.0, a project can define initiatives that its tickets link to, and speck records each initiative's measure as its tickets ship. Anyone updating speck still gets 1.9.0.

## Outcome
speck is ready to be released as 1.10.0.

## Acceptance criteria
1. `package.json` has version `1.10.0`, and `speck init` prints `speck 1.10.0`.
2. `CHANGELOG.md` has a 1.10.0 section above the 1.9.0 one. It describes, in plain English, what someone using speck will notice is new or changed since the `v1.9.0` tag, from the tickets shipped since (checked by review). The 1.9.0 and earlier sections are unchanged.
3. The README's and the brief's status lines say 1.10.0, the setup prompt still installs the latest release, and the shipped price table has been refreshed with `npm run prices` on the day this is built, its date saying so.
4. `docs/releases/v1.10.0.md` holds the notes for the GitHub release page: a short paragraph on what the release is about, each change and why it matters, how to update (running the install command again in each project), how to define a first initiative, and a link to the 1.10.0 section of `CHANGELOG.md`. Every claim in it matches a shipped ticket, and it uses no one's name.
5. The README's "Built with speck" figures are worked out again from `speck/tickets/done/` when this is built, as 0598 did, and match it. No test that passed before this change fails, and the test that checks the version in `package.json` and the newest changelog section match passes with 1.10.0, including where it compares versions with two digits in a part.

## Out of scope
- Creating the `v1.10.0` tag and publishing the GitHub release: the release workflow does both from `docs/releases/v1.10.0.md` when this lands on `main`.
- The landing page, which lives in its own repo.

## Notes
<!-- Constraints, links and decisions. Optional. -->
- Failing before this build: not checked
- `npm run prices` ran on 2026-12-19. 1.9.0 refreshed the table the same day and no rate has changed since, so `scripts/prices.json` is the same and isn't in the diff.
- The figures count the done tickets on the base branch when this was built: 0788 is among them, and 0789, approved and waiting to ship, isn't.
- Self-check: no changes. The release notes' steps for a first initiative were run as written in a throwaway project, and each worked.
- Pictures: none, because nothing anyone sees in the panel or on the board changes; the README changes only its status line and figures.

## In plain words
speck is ready to go out as 1.10.0. Once this lands, the release page appears on GitHub and the setup prompt installs 1.10.0. The release is about goals bigger than a ticket: you can write one down as an initiative, link tickets to it and see how far it has got. An initiative can also have a number to aim for, which speck records as its tickets ship. The changelog and release notes describe both, and the notes walk through making a first initiative. The README's figures and the price table are up to date as of today.

To see it, open the GitHub releases page once it has shipped and check that 1.10.0 is there. Worth keeping an eye on: if the release page doesn't appear within a few minutes, the release workflow on GitHub will say why. The README's count of shipped tickets was taken just before the last ticket in this release shipped, so it's one behind.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): approve.

## Delivery log
- Review rounds: 1
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 83,785
- Elapsed since build started: 17 min
- Changed lines: 90 (limit 5000)
- Follow-ups: none saved to the inbox. Skipped one: the 0476 AC2 swipe test failed once on a heavily loaded machine because the browser dropped the end of a touch, and passed when run again. It has the same cause as `speck/ideas/2026-11-27-steady-the-0476-ac4-swipe-test-under-heavy-load.md`, which names the AC4 test in the same file.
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
    "reviewed_sha": "5bf82efb07eb555abdc33746fc24a1cf5633e051",
    "session": "fresh",
    "thread_id": "01a28e0e-a361-7fd1-a466-a4b4bad77248",
    "builder_response": "- Tests run: test/release-0790.test.mjs test/release-0785.test.mjs test/docs-0491.test.mjs test/panel-0476.test.mjs, with the repo's quick checks (tests 187,pass 184,fail 0).\n- Before that, `speck test --related` chose 661 files. The shell's 10-minute limit cut that run off with one failure, 0476 AC2: the browser dropped the end of a touch while the machine was heavily loaded. The 92 files that hadn't fully reported were then run on their own (1030 tests, 1027 passing, 0 failing, 3 skipped), and 0476's file passes in the run above. This change touches nothing that test exercises.\n- Covered since `v1.9.0`: 0788 (initiatives) and 0789 (an initiative's measure), the only tickets shipped or about to ship since. This ticket is built on 0789's approved branch and ships after it.\n- `npm run prices` ran on 2026-12-19. `scripts/prices.json` was refreshed for 1.9.0 earlier the same day and the rates came back the same, so it isn't in the diff. Its `taken` date is 2026-12-19.\n- Figures worked out with `builtWithSpeckFigures(doneTicketsAt('main'))` when built: 767 shipped, 19 cancelled, 16 min median, 2 rounds median, 373 first-round. 0789 wasn't in `speck/tickets/done/` yet, so it isn't counted.\n- The release notes' steps for a first initiative were run as written in a throwaway project: new, check, measure (50, target reached), linking a ticket, status and show.\n- 0785's tests that named 1.9.0 as the current version now check the current version, as 0785 did for 0779's. `test/release-0790.test.mjs` is added to 0491's allowed list.\n",
    "seconds": 25,
    "usage": {
      "input_tokens": 83128,
      "cached_input_tokens": 52776,
      "cache_write_input_tokens": 0,
      "output_tokens": 657,
      "reasoning_output_tokens": 10
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 30352,
      "cached": 52776,
      "write": 0,
      "output": 657
    },
    "cost_usd": 0.0725516,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-19T11:27:58.646Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "package.json names 1.10.0. The passing 0790 AC1 tests check both the version and actual speck init output."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "CHANGELOG.md places 1.10.0 above 1.9.0; the diff leaves all older sections unchanged. Its initiative and measure descriptions match tickets 0788 and 0789, which this release follows."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "README.md and docs/brief.md status lines name 1.10.0. Passing AC3 tests verify those versions, the latest-release setup prompt and the price-table date. scripts/prices.json records 2026-12-19; the builder reports running the refresh that day with unchanged rates."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "docs/releases/v1.10.0.md includes the release overview, changes and benefits, per-project update command, first-initiative instructions and changelog link. Claims match 0788 and 0789, and no person's name appears. Passing AC4 tests check commands and the link anchor; the builder also exercised the example."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "README figures match the passing historical calculation using builtWithSpeckFigures and doneTicketsAt: 767 shipped, 19 cancelled, 16 minutes, two rounds and 373 first-round approvals. Version agreement and multi-digit version tests pass. The reported review run has 184 passes, zero failures and three skips."
      }
    ],
    "findings": [],
    "escalation_question": "",
    "summary": "The release updates the version, changelog, release notes and project figures for 1.10.0. The notes accurately explain initiatives and their measures, and the reported checks pass. No blocking issues found."
  }
}
```

</details>
