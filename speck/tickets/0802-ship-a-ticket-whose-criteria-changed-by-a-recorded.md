---
id: "0802"
title: "Ship a ticket whose criteria changed by a recorded decision with watch: decide"                # one outcome, no "and"
status: reviewing            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 1              # 1 (highest) to 5, or 0 on a fix ticket
size: M                  # S | M  (L is never ready; split it)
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
created: 2026-12-28
started: "2026-12-28T20:12:17.693Z"
waited_seconds: 945

---
# 0802 · Ship a ticket whose criteria changed by a recorded decision with watch: decide

**Status:** 🔍 reviewing

## Problem
With `watch: decide`, speck takes a build's recommendation to correct a ticket's acceptance criteria, then refuses to ship the ticket because its criteria changed (0565). So its own decision comes back to the user as a ship to press. On 28 December 2026 an approved low-risk ticket in another project sat for over four hours this way, holding up the ticket after it and picking up a merge conflict meanwhile.

## Outcome
With `watch: decide`, a low-risk ticket whose criteria changed because of a recorded decision ships by itself, while a change nobody decided still waits for the user.

## Acceptance criteria
1. With `watch: decide`, a change to a low-risk ticket's criteria no longer stops `speck run`'s ship queue or `speck ship <id> --auto` when it was decided: every commit on its branch that changed the Acceptance criteria section comes after a commit that added a `Went with the recommendation` line to its Notes, whether speck or the user chose it. Everything else that stops an automatic ship still does.
2. A ticket with any criteria change that came before the first such line, or with no such line, waits for the user, as today, with the same reason.
3. A ticket that isn't low risk, or a project with `watch` set to `off`, `tell` or `fix`, is held back as today.
4. The review pack still shows what changed in the criteria, and says the ticket ships by itself when it does. Decided for you still marks the decision as one that changed the criteria.
5. The brief says when a ticket whose criteria changed ships by itself. No test that passed before this change fails.

## Out of scope
- Letting a build change criteria without a decision.
- Decisions taken by typing an answer rather than going with a recommendation.

## Notes
- Asked for by the user on 28 December 2026: "These sorts of decisions shouldn't be coming to me". It narrows 0565's rule, which was made so that a ticket couldn't ship with criteria nobody agreed to: a change with no recorded decision still waits.
- `autoShipWhyNot` in `scripts/ship.mjs` and `criteriaChange` in `scripts/criteria-changed.mjs` hold today's rule, and `statusData` in `scripts/speck.mjs` passes the same fact. `scripts/ship.mjs` is at its 600-line limit, so put the new check in `scripts/criteria-changed.mjs`.
- The base branch's own commits merged into the branch aren't the ticket's changes: follow the branch's own line, as `branchStart` does.
- Relies on nothing outside this repo.
- Overlap check, 28 December 2026: 0565 (done) set the rule this changes. No open ticket or idea covers it.
- Failing before this build: not checked. Found during the build and confirmed on main's own code: `0585 AC4`, `0586 AC4`, `0587 AC4` and `0599 AC1, AC3, AC4` (the 320 px ones) fail on a machine with no browser, as they start one without skipping when there's none.
- Self-check: the panel's row, callout and Decided for you line, the README and the build skill also said a changed ticket always waits, so they now say when it doesn't.
- Pictures: none, because no browser is installed on this machine for a real page (no Chromium, Chrome or Playwright). The change to the panel is wording only.
- speck (2026-12-28 21:01 UTC) told you: Nothing is stuck, and you don't need to do anything. The build worked for 33 minutes, about 28 of them waiting for or running tests while other test runs shared the machine. It then sat stopped for 16 minutes, until the Codex reviewer's usage limit reset at 20:51 UTC and a build slot came free. It resumed at 21:00 UTC and started its first review round. The 48 minutes counts that stop as build time. Why: The logs show one 8-minute wait for a turn to run the tests, one test run cut off by a 10-minute time limit and a full rerun of about 10 minutes, then the stop from 20:44 to 21:00 UTC; the only 4 failing tests also fail on main and already have their own fix ticket, 0804.

## In plain words
When you let speck make the obvious calls (`watch: decide`), going with a build's recommendation sometimes means correcting what the ticket asks for. Until now, a ticket corrected that way always came back to you to ship. Now, if it's low risk, it ships by itself like any other, as long as the decision was written down before the ticket was changed.

To see it, open such a ticket in the panel or read its review pack: it still shows what each criterion was and is now, and says the ticket still ships by itself. Decided for you still marks the call as one that changed the criteria.

A change nobody decided still waits for you, and so does any ticket that isn't low risk. Nothing changes if you use another `watch` setting. Worth an occasional look at Decided for you, as these tickets no longer stop for you before they ship.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
- Follow-up, in the inbox: small test runs can wait for a very long time behind whole suites on an 8-core machine (`speck/ideas/2026-12-28-let-small-test-runs-start-beside-whole-suites.md`).
- Follow-up, skipped: the four 320 px browser tests that failed here with no browser installed match ticket 0804, which has shipped on main.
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
    "reviewed_sha": "70cf8c046cd80701367610e1abd18988dcc577cc",
    "session": "fresh",
    "thread_id": "01a2be74-9c85-74e1-ae43-5ee1f7135d3f",
    "builder_response": "- Tests run: test/criteria-decided-0802.test.mjs test/panel-0585.test.mjs test/panel-0586.test.mjs test/panel-0587.test.mjs test/panel-0599.test.mjs (plus the commands.checks files). Before that, `speck test --related test/criteria-decided-0802.test.mjs` ran every test file naming a changed file: 5794 tests, 4 failed.\n- The 4 failures (0585 AC4, 0586 AC4, 0587 AC4, 0599 AC1/AC3/AC4) aren't from this change: they spawn a real browser without skipping when none is installed (\"The \"file\" argument must be of type string. Received null\"). The same 4 fail in a clean worktree of main on this machine. They're left unchanged and listed as a follow-up.\n- The panel, README and build skill are changed as well as the brief, because each said a ticket whose criteria changed always waits for the user, which is no longer true. No pictures: no browser is installed here, and the panel change is wording only.\n",
    "seconds": 47,
    "usage": {
      "input_tokens": 235263,
      "cached_input_tokens": 168496,
      "cache_write_input_tokens": 0,
      "output_tokens": 1643,
      "reasoning_output_tokens": 504
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 66767,
      "cached": 168496,
      "write": 0,
      "output": 1643
    },
    "cost_usd": 0.1668136,
    "tests": {
      "failing": 4,
      "second_try": []
    },
    "saved_at": "2026-12-28T21:01:29.540Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "changes_requested",
    "criteria": [
      {
        "id": 1,
        "status": "fail",
        "evidence": "The supplied AC1 tests pass for ordinary decided changes. However, scripts/criteria-changed.mjs:criteriaDecided counts criteria imported by a base-branch merge before the decision as an undecided change, contrary to the ticket's explicit history exclusion."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "The supplied AC2 tests exercise missing decisions, earlier changes, reverted changes, simultaneous changes, invalid lines and decisions imported by merges. All passed."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "criteriaDecided requires watch: decide and risk: low. The supplied AC3 tests cover high risk and watch off, tell and fix through status, the queue and --auto; all passed."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "pack.mjs:criteriaLines preserves the comparison and checks other shipping blockers. The supplied AC4 tests cover both packs, the panel and Decided for you; all passed."
      },
      {
        "id": 5,
        "status": "unclear",
        "evidence": "docs/brief.md principle 4 describes the exception, but no test exercises the newly documented rule. The reported browser failures are pre-existing; the supplied results show no new test failures."
      }
    ],
    "findings": [
      {
        "id": "F1",
        "severity": "blocking",
        "file": "scripts/criteria-changed.mjs:89",
        "issue": "criteriaDecided compares criteria at every first-parent commit, including merges. If main changes the criteria, the ticket merges main, then records a recommendation and makes its own criteria change, line 97 rejects the earlier imported change. This leaves an otherwise eligible ticket waiting for the user, although the ticket explicitly excludes the base branch's changes.",
        "suggested_fix": "Distinguish criteria imported from the base branch from the ticket's own changes, while still checking changes made during conflict resolution. Add a regression covering a base criteria change merged before the recorded decision, followed by a decided ticket change.",
        "state": "open"
      },
      {
        "id": "F2",
        "severity": "blocking",
        "file": "test/criteria-decided-0802.test.mjs",
        "issue": "AC5's new brief rule has no test coverage and is not marked checked by review.",
        "suggested_fix": "Add a test of the documented facts: watch: decide, low risk and a recorded recommendation preceding criteria changes. Avoid asserting exact prose or sentence order.",
        "state": "open"
      }
    ],
    "escalation_question": "",
    "summary": "The ordinary decision paths work and have useful tests. One merge-history edge case still makes eligible tickets wait for the user. The new rule in the brief also needs the required factual test coverage."
  }
}
```

</details>
