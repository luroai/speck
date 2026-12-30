---
id: "0836"
title: "Prepare release 1.14.0"                # one outcome, no "and"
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
source: ""               # e.g. speck/ideas/2026-10-08-csv-export.md
after: ["0827", "0829", "0830", "0831", "0832", "0833", "0834", "0835"]                # ticket ids that must be done first
created: 2026-12-29
built_on: "0835"
started: "2026-12-30T10:13:40.608Z"
approved: "2026-12-30T11:39:36.589Z"
finished: "2026-12-30T12:14:13.181Z"

---
# 0836 · Prepare release 1.14.0

**Status:** ✅ done

## Problem
Since 1.13.0, speck has gained a director, which answers the questions that builds and initiatives' owners would otherwise leave for you. Until there's a release, anyone installing or updating speck gets a version without it.

## Outcome
speck is ready to be released as 1.14.0, the first version with the director.

## Acceptance criteria
1. `package.json` has version `1.14.0`, and `speck init` prints `speck 1.14.0`.
2. `CHANGELOG.md` has a 1.14.0 section above the 1.13.0 one. It describes, in plain English, what someone using speck will notice is new or changed since the `v1.13.0` tag, from the commits on `main` since that tag (checked by review). The 1.13.0 and earlier sections are unchanged.
3. The README's and the brief's status lines say 1.14.0, the setup prompt still installs the latest release, and the shipped price table has been refreshed with `npm run prices` on the day this is built, its date saying so. The README says in a sentence or two what the director is, that it's off by default and how to turn it on.
4. `docs/releases/v1.14.0.md` holds the notes for the GitHub release page: a short paragraph on what the release is about, each change and why it matters, how to update (running the install command again in each project), and a link to the 1.14.0 section of `CHANGELOG.md`. For the director it says how to turn it on and write its page, what it decides, what it never does, where to see and overrule its decisions, and how it did in its exam, mistakes included. Every claim matches a commit on `main` since the `v1.13.0` tag, and it uses no one's name.
5. The README's "Built with speck" figures are worked out again from `speck/tickets/done/` when this is built, as 0598 did, and match it. No test that passed before this change fails, and the test that checks the version in `package.json` and the newest changelog section match passes with 1.14.0.

## Out of scope
- Creating the `v1.14.0` tag and publishing the GitHub release: the release workflow does both from `docs/releases/v1.14.0.md` when this lands on `main`.
- Turning the director on, in this project or any other. Only the user does that.
- The landing page, which lives in its own repo.
- Updating any project to 1.14.0.

## Notes
- The user asked for the director to be trained, released and shipped without coming back to them (initiative "director", 29 December 2026).
- Follows 0803, the 1.13.0 release. Read what each change really did with `git log v1.13.0..main`, not only its ticket.
- Waits for every ticket the release needs. If another ticket that changes what people see has shipped by then, it's in the release too.
- To turn the director on: `speck config set director on` makes `speck/director.md` from a template, and the director does nothing until that page has a weekly total, priorities and what must never happen, and is committed on the base branch. Check these steps against the code before writing them.
- Say plainly what works only with two agents of different makes set up on the machine, such as Claude and Codex: shipping a ticket whose criteria changed (0830), and an answer that changes a check (0834). Without them, those wait for the user.
- Say plainly what changes for a project that uses `watch: decide` and then turns the director on: the director answers blocked questions in its place.
- Say plainly what needs `watch` set to `fix` or `decide`, as speck's watch agent runs only then and the default is `tell`: the director answering questions about stuck work (0828), and setting ready the fix tickets that agent writes (0829).
- Say plainly that turning the director on also has it sort the ideas inbox, up to once a day: it drops notes that something else covers (0832) and makes draft tickets from good ones (0833), which stay drafts until the user sets them ready. Say how to bring a dropped note back: `speck restore <note>`, which Decided for you gives with each drop. Say too that it never touches ideas the user captured themselves (status `idea`), and that each sorting run's cost counts towards the weekly total.
- 0833 has shipped: a sorting run is given up to ten notes and makes at most three draft tickets, and none while ten the director made are still drafts. A draft's Notes, `speck status` and the panel say the director made it and why.
- Don't promise that every decision can be undone. What the code has: `speck owner answer` overrules the director's answer to an owner and puts back what it changed, unless things have moved on, such as a build that has started (0827); `speck restore` brings back a dropped note (0832); and a fix ticket it set ready can be put back to draft before its build starts. No command takes back its answer to a build's question or a ticket it let ship: Decided for you shows those with the reason. Check each against the code, and say what can't be taken back.
- Some changes since 1.13.0 can be noticed with the director off, such as an owner asking a question in its round (0810) and room kept for small test runs (0813).
- The exam's figures are in `evals/director/results/`, and v9 is the version in the skill. Its cases are made up or come from speck's own tickets, so don't present the score as a promise about anyone's project. v9 got 141 of 150 calls right with no blocking mistake, but its totals also say `leads_control_by: -0.02`: a one-line brief with no guidance scored 2 points higher. So don't say or suggest that the exam shows its instructions beat a plain brief, and say how the two compared wherever the score is given. Read the totals only, never the cases in `evals/director/exam/`. Take nothing from `outputs/director-evals/`, the private set, and don't open it.
- `npm run prices` runs `scripts/update-prices.mjs`, and `.github/workflows/release.yml` is the release workflow.
- Made by the owner of initiative "director" in its round of 2026-12-29 21:52 UTC.
- Set ready by the owner of initiative "director" under its standing approval (2026-12-30 10:01 UTC).
- Failing before this build: not checked
- Self-check: the release notes and changelog now say the director may set an owner's draft ready whatever its risk, and three README lines that became untrue with the director on (what holds a changed ticket at Ship, twice, and where tickets come from) now say so.
- The related tests ran as `speck test --files` in 27 parts, not one `--related` run, which gave up its place in the queue three times and would have outlasted the shell's time limit: the same 628 files `--related` chose. One failed (0267 AC1, AC3), because a test of this ticket pinned words around the exam's figures, and is fixed.
- Pictures: none, because the change alters no view: only the README's text, status line and figures.

## In plain words
speck is ready to be released as 1.14.0. When this ships, the release is tagged and published by itself, and anyone installing or updating speck gets it. It's the first version with the director: an agent that answers the questions that would otherwise wait for you, going by a page you write. It stays off until you turn it on.

To see it, read the 1.14.0 section at the top of the changelog, or the release page on GitHub once this has shipped. The release page says how to turn the director on, what it decides, what it never does and how to overrule it. Running the install command in a project then says 1.14.0.

Worth knowing before you turn it on: it answers questions on high-risk tickets too, it takes over from speck's own calls on blocked questions, and some of its decisions can't be taken back. The release page lists them. It also gives the exam result as it was: right 141 times out of 150, with no serious mistake, but a one-line brief with no guidance scored 2 points higher overall.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): changes requested: F1 The changelog says the director can raise an initiative's 'budget or ticket limits, never above the weekly total'.
Round 2 (codex): approve.

## Delivery log
- Review rounds: 2
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 433,622
- Elapsed since build started: 86 min
- Changed lines: 205 (limit 5000)
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
- Follow-ups, none saved to the inbox, as nobody using speck would notice them:
  - The first paragraph of the brief's section on the director still says that so far it only answers questions and holds the project to its weekly total. The paragraphs below it describe the rest.
  - `speck test --related` chose 628 test files for a release, too many for one run within a shell's 10-minute limit.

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
    "reviewed_sha": "f5fc3edaae51c24dbe3a158ffb42acfda05c18e2",
    "session": "fresh",
    "thread_id": "01a2c6b2-cb58-7dd0-a96b-9ee101d4fb99",
    "builder_response": "- Tests run: test/release-0836.test.mjs test/release-0803.test.mjs test/docs-0491.test.mjs test/docs-0267.test.mjs, whose output you have. Before that, the 628 files `speck test --related` chose were run with `speck test --files` in 27 parts, as the one run kept giving up its place in the queue. One failed because of this change (docs-0267, on a test of mine that pinned wording). It's fixed and passes, and so did every other part.\n- test/release-0803.test.mjs changed only as each release does to the one before it: its checks that named 1.13.0 as the current version now check the current version. test/docs-0491.test.mjs lists the new release test among the files allowed to read the README.\n- The branch was started on 0835's approved work, which this ticket waits for and which describes one of the released changes. 0835 has shipped since.\n- Besides the sentence on the director, three README lines changed because the director makes them untrue: what holds a ticket with changed criteria at Ship (twice), and that ideas only become tickets in conversation.\n- The Built with speck figures are worked out from speck/tickets/done/ as it is on this branch (812 shipped, 22 cancelled), with test/support/figures.mjs, as 0598 did.\n- The exam figures are the totals in evals/director/results/ for v9 and for v0-control on the same exam. The exam's cases weren't opened.\n- The changelog leaves out the tickets that only made or tested the director's instructions (0812, 0814, 0815, 0819, 0822, 0823, 0826, 0831), which nobody using speck would notice apart from the director itself. The release notes give the exam's result.\n",
    "seconds": 60,
    "usage": {
      "input_tokens": 296670,
      "cached_input_tokens": 232938,
      "cache_write_input_tokens": 0,
      "output_tokens": 1956,
      "reasoning_output_tokens": 403
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 63732,
      "cached": 232938,
      "write": 0,
      "output": 1956
    },
    "cost_usd": 0.1703178,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-30T11:26:35.231Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "changes_requested",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "package.json names 1.14.0. Both 0836 AC1 tests passed, including running init and checking its printed version."
      },
      {
        "id": 2,
        "status": "fail",
        "evidence": "The new section precedes 1.13.0 and earlier sections are unchanged. It covers the user-visible commits since v1.13.0, but its description of limit increases contains an incorrect guarantee; see F1."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "README.md and docs/brief.md name 1.14.0; the README explains the director, its default and activation. The setup-prompt and price-table tests passed. scripts/prices.json is dated 2026-12-30 and contains refreshed model entries."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "docs/releases/v1.14.0.md covers updating each project, activation, decisions, restrictions and overruling. Its example passes readPage validation. Exam totals match the v9 and control result files, including the control's two-percentage-point advantage and harmful mistakes. The release-note tests passed."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "Independently recalculating the current done tickets gives 812 shipped, 22 cancelled, 17 median minutes, 2 median review rounds and 397 first-round approvals, matching the README. The supplied test run has no failures, and the version/changelog consistency test passed."
      }
    ],
    "findings": [
      {
        "id": "F1",
        "severity": "blocking",
        "file": "CHANGELOG.md:22",
        "issue": "The changelog says the director can raise an initiative's 'budget or ticket limits, never above the weekly total'. That incorrectly applies a dollar-valued ceiling to ticket counts. scripts/director-raise.mjs:cantRaise applies weekly_total only to budget.weekly_cost; owner.max_open and owner.max_per_week are bounded by twice their lowest value in seven days.",
        "suggested_fix": "Say that all three limits are capped at twice their lowest value in seven days, and that the budget additionally cannot exceed the project's weekly total.",
        "state": "open"
      }
    ],
    "escalation_question": "",
    "summary": "The version, release notes, refreshed prices and README figures are consistent, and the reported tests pass. Correct one misleading statement about the director's limits in the changelog before merging."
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
    "reviewed_sha": "f1aaee6a08a65646ec362554dce77821e14822d6",
    "session": "continued",
    "thread_id": "01a2c6b2-cb58-7dd0-a96b-9ee101d4fb99",
    "builder_response": "- Tests run: test/release-0836.test.mjs test/release-0803.test.mjs test/docs-0491.test.mjs test/docs-0267.test.mjs\n- F1: fixed. CHANGELOG.md's 1.14.0 section now says all three limits are capped at twice their lowest value in the last seven days, and that the budget also never goes above the project's weekly total. The release notes only ever applied the weekly total to the budget, so they're unchanged.\n",
    "seconds": 22,
    "usage": {
      "input_tokens": 430969,
      "cached_input_tokens": 362490,
      "cache_write_input_tokens": 0,
      "output_tokens": 2653,
      "reasoning_output_tokens": 403
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 4747,
      "cached": 129552,
      "write": 0,
      "output": 697
    },
    "cost_usd": 0.0294192,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-30T11:39:27.131Z"
  },
  "verdict": {
    "round": 2,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "package.json remains at 1.14.0. Both AC1 tests passed, including running init and checking that it prints speck 1.14.0."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "CHANGELOG.md places 1.14.0 above the unchanged earlier sections and describes the user-visible commits since v1.13.0. Its corrected limit description now matches scripts/director-raise.mjs:cantRaise. All AC2 tests passed."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "The README and brief status lines name 1.14.0. The README explains the director, its default and activation. The latest-release setup prompt remains intact, and the refreshed price table is dated 2026-12-30. All AC3 tests passed."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "The unchanged docs/releases/v1.14.0.md covers updating each project, activation, decisions, restrictions, overruling and the exam's mistakes. Exam figures match the saved totals and explicitly compare the higher-scoring plain brief. All AC4 tests passed."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "The README figures remain consistent with the independently recalculated done tickets: 812 shipped, 22 cancelled, 17 median minutes, 2 median rounds and 397 first-round approvals. Both AC5 tests passed; the supplied run reports 181 passes, no failures and 4 skips."
      }
    ],
    "findings": [
      {
        "id": "F1",
        "severity": "blocking",
        "file": "CHANGELOG.md:22",
        "issue": "The previous wording incorrectly applied the dollar-valued weekly total to ticket-count limits.",
        "suggested_fix": "Completed: the text now applies the doubling limit to all three settings and the weekly-total ceiling only to the budget, matching cantRaise.",
        "state": "resolved"
      }
    ],
    "escalation_question": "",
    "summary": "The misleading limit description is corrected. The release files, figures and passing checks meet all five criteria, with no blocking findings remaining."
  }
}
```

</details>
