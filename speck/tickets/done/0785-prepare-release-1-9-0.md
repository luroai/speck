---
id: "0785"
title: "Prepare release 1.9.0"                # one outcome, no "and"
status: done            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 2              # 1 (highest) to 5, or 0 on a fix ticket
size: S                  # S | M  (L is never ready; split it)
risk: low                # low | high (auth, payments, data deletion, migrations, infra, secrets)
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
after: ["0783","0784"]                # ticket ids that must be done first
created: 2026-12-18
started: "2026-12-19T10:23:01.180Z"
approved: "2026-12-19T10:27:53.853Z"
finished: "2026-12-19T10:36:25.997Z"

---
# 0785 · Prepare release 1.9.0

**Status:** ✅ done

## Problem
Since 1.8.1, the panel has a full-screen board view for a wall or tablet display, and a project can group its tickets into work streams that the board shows as rows. Anyone updating speck still gets 1.8.1.

## Outcome
speck is ready to be released as 1.9.0.

## Acceptance criteria
1. `package.json` has version `1.9.0`, and `speck init` prints `speck 1.9.0`.
2. `CHANGELOG.md` has a 1.9.0 section above the 1.8.1 one. It describes, in plain English, what someone using speck will notice is new or changed since the `v1.8.1` tag, from the tickets shipped since (checked by review). The 1.8.1 and earlier sections are unchanged.
3. The README's and the brief's status lines say 1.9.0, the setup prompt still installs the latest release, and the shipped price table has been refreshed with `npm run prices` on the day this is built, its date saying so.
4. `docs/releases/v1.9.0.md` holds the notes for the GitHub release page: a short paragraph on what the release is about, each change and why it matters, how to update (running the install command again in each project), how to turn work streams on, and a link to the 1.9.0 section of `CHANGELOG.md`. Every claim in it matches a shipped ticket, and it uses no one's name.
5. The README's "Built with speck" figures are worked out again from `speck/tickets/done/` when this is built, as 0598 did, and match it. No test that passed before this change fails, and the test that checks the version in `package.json` and the newest changelog section match passes with 1.9.0.

## Out of scope
- Creating the `v1.9.0` tag and publishing the GitHub release: the release workflow does both from `docs/releases/v1.9.0.md` when this lands on `main`.
- The landing page, which lives in its own repo.

## Notes
<!-- Constraints, links and decisions. Optional. -->
- Failing before this build: none
- Self-check: the figures test found its commit by a title with a commit id in it, which the repo's rules refuse, so it now uses the commit that set this ticket ready; narrowed the release notes' claim that tickets stay sorted to new tickets, as they're made.
- Pictures: none, because nothing anyone sees in the panel or on the board changes; the README changes only its status line and figures.

## In plain words
speck is ready to go out as 1.9.0. Once this lands, the release page appears on GitHub and the setup prompt installs 1.9.0. The release has two new things: a full-screen board for a wall display or a tablet beside your desk, and work streams, which group a project's tickets by kind of work and show each kind as a row on that board. The changelog and release notes describe both, and the notes explain how to turn work streams on and what a tablet needs to keep its screen awake. The README's figures and the price table are up to date as of today.

To see it, open the GitHub releases page once it has shipped and check that 1.9.0 is there. Worth keeping an eye on: if the release page doesn't appear within a few minutes, the release workflow on GitHub will say why.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): approve.

## Delivery log
- Review rounds: 1
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 261,045
- Elapsed since build started: 5 min
- Changed lines: 830 (limit 5000)
- Follow-ups: none.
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
    "reviewed_sha": "d155f2a249b3e433faed87e083d9426fd2718982",
    "session": "fresh",
    "thread_id": "01a28dd7-93ff-7493-b343-28c075cf0c77",
    "builder_response": "- Tests run: `speck test --related test/release-0785.test.mjs test/release-0779.test.mjs test/docs-0491.test.mjs` (with the related files it chose: 1870 tests, 1867 passing, 0 failing, 3 skipped).\n- Covered since `v1.8.1`: 0783 (full-screen board) and 0784 (work streams) as user-facing changes. 0786 and 0787 are fix tickets for speck's own failing tests, which nobody using speck would notice, so they're left out of the changelog and release notes.\n- Figures worked out with `builtWithSpeckFigures(doneTicketsAt('main'))`: 765 shipped, 19 cancelled, 16 min median, 2 rounds median, 371 first-round.\n- `npm run prices` ran on 2026-12-19. `scripts/prices.json` is its output, unedited.\n- 0779's release tests that named 1.8.1 as the current version now check the current version, as 0779 did for 0770's; `test/release-0785.test.mjs` is added to 0491's allowed list.\n",
    "seconds": 22,
    "usage": {
      "input_tokens": 260414,
      "cached_input_tokens": 169808,
      "cache_write_input_tokens": 0,
      "output_tokens": 631,
      "reasoning_output_tokens": 16
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 90606,
      "cached": 169808,
      "write": 0,
      "output": 631
    },
    "cost_usd": 0.2045028,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-19T10:27:46.528Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "package.json sets 1.9.0. Both 0785 AC1 tests passed, including running init in a temporary project and checking its printed version."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "CHANGELOG.md places 1.9.0 above 1.8.1 and describes the board and streams shipped in tickets 0783 and 0784. The diff leaves all older sections unchanged. The changelog fact tests passed."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "README.md and docs/brief.md status versions are 1.9.0. The status, latest-release setup prompt and price-table date tests passed. scripts/prices.json records 2026-12-19 and contains refreshed rates; the builder reports running npm run prices that day."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "docs/releases/v1.9.0.md explains the changes and benefits, updating each project, configuring streams and screen-awake limitations, and links to the correct changelog anchor. Claims match shipped tickets 0783 and 0784; no person's name appears. Release-note fact tests passed."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "The figures test passed against done tickets at the ready commit: 765 shipped, 19 cancelled, 16 minutes median, 2 review rounds median and 371 first-round approvals, matching README.md. The version/changelog consistency test passed. Reported test results: 1867 passed, zero failed, three skipped."
      }
    ],
    "findings": [],
    "escalation_question": "",
    "summary": "The release version, changelog, update notes, prices and published project figures are ready for 1.9.0. The notes accurately describe the shipped board and work-stream features. The reported tests pass, and I found no blocking issues."
  }
}
```

</details>
