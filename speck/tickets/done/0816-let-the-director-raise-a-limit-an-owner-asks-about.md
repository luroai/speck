---
id: "0816"
title: "Let the director raise a limit an owner asks about"                # one outcome, no "and"
status: done            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 2              # 1 (highest) to 5, or 0 on a fix ticket
size: M                  # S | M  (L is never ready; split it)
risk: high               # low | high (auth, payments, data deletion, migrations, infra, secrets)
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
after: ["0811"]                # ticket ids that must be done first
created: 2026-12-29
started: "2026-12-29T12:06:30.055Z"
approved: "2026-12-29T12:30:36.699Z"
finished: "2026-12-29T12:57:08.772Z"

---
# 0816 · Let the director raise a limit an owner asks about

**Status:** ✅ done

## Problem
The director can say yes to an owner who asks for a higher limit (0811), but its answer changes nothing. The initiative still waits until you change the setting yourself.

## Outcome
When the director agrees to a higher limit for an initiative, the limit is raised, within your weekly total.

## Acceptance criteria
1. In a round, `speck owner ask` takes `--sets="<setting>=<value>"`: what choosing the recommended option changes in the round's own initiative. It takes one of `budget.weekly_cost`, `owner.max_open` and `owner.max_per_week`, already set to a number, with a higher one. Anything else is refused and no question is saved. The change is shown wherever the question's options are.
2. When the director answers such a question with its recommended option, that setting is changed in the initiative's file on the base branch and committed, with a message saying the director did it. The owner's next round is told the new value. Any other option, or handing it over, changes nothing. If the change can't be made, the question still waits, the setting is as it was, and speck says why.
3. The code refuses the change, whatever the director was told: a `budget.weekly_cost` above the page's `weekly_total`; any of the three set to more than twice its lowest value in the last seven days; and a setting that has changed since the question was asked. The director can then choose another option or hand it over.
4. Nothing else lets the director, an owner, a build or the watch agent raise a limit: `speck initiative set` still refuses them as it does today, and `weekly_total`, `owner.ready` and `budget.hold_above` can't be named in `--sets`.
5. Each raise is in `decided` in `speck status --json` with the setting and its old and new values. The `speck-owner` and `speck-director` skills cover it, and the brief no longer says that only you widen these limits. No test that passed before this change fails.

## Out of scope
- Making the change when you give the answer yourself: you still use `speck initiative set`, as the answer's message says.
- Lowering another initiative's limit to make room. The weekly total already holds all new work once the whole project reaches it (0809).
- Closing a finished initiative, and overruling a decision: later tickets.

## Notes
- The user asked for this in the initiative: limits inside the weekly total are the director's to move, and the total is only theirs. It narrows 0794's rule that only the user widens a standing approval's limits, for this one path.
- The nearest code is `actOnAsk` in `scripts/director-answer.mjs`, which saves an answer under the questions' lock, and `setInitiative` in `scripts/initiative-set.mjs`, whose `checkWidening` (`scripts/owner-ready.mjs`) refuses anyone but the user. Give the director's answer its own way in to the part that writes and commits, rather than loosening that check.
- The lowest value in the last seven days can be read from the file's history on the base branch, so several raises in a row can't pass twice where the week began, and neither can lowering a limit first.
- The user may be editing the initiative's file: `commitTicketOnly` and the check on the current branch in `setInitiative` already deal with that.
- Examples in tests and the skills are made up: this repository is public.
- Made by the owner of initiative "director" in its round of 2026-12-29 09:56 UTC.
- Set ready by the owner of initiative "director" under its standing approval (2026-12-29 12:06 UTC).
- Failing before this build: none
- Self-check: a question asked over a week ago now counts every change to the limit since it was asked. `speck initiative set` also refuses the director, a build and the watch agent raising or clearing an initiative's budget, which only its standing approval's limits did before.

## In plain words
When an initiative's owner asks for a higher limit, the question can now carry the change itself: a bigger weekly budget, more tickets open at once or more tickets set ready in a week. If your director agrees, speck raises that limit straight away and records it as the director's doing. Before, the initiative waited until you changed the setting.

speck holds the director to three rules, whatever it was told: never above your weekly total, never more than double the lowest that limit has been in the last seven days, and never if the limit has changed since the question was asked. If you answer the question yourself, you still change the limit yourself.

To see it, look at a question from an owner in the panel's Build tab: the recommended option says which limit it would raise, and from what to what. Each raise is then listed under Decided for you, with the old and new values.

Worth keeping an eye on: a limit can still double about once a week if the director keeps agreeing, so your weekly total is the firm ceiling on spending. Builds, the watch agent and the director can also no longer raise or clear an initiative's budget directly, which speck didn't stop before.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): changes requested: F1 The stale-setting guard can miss changes after the question.; F2 The added test checks that an exact prose passage is absent from the brief.
Round 2 (codex): approve.

## Delivery log
- Review rounds: 2
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 376,927
- Elapsed since build started: 24 min
- Changed lines: 250 (limit 5000)
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
- Follow-ups, none saved to the inbox:
  - Decided for you opens with "I went with my recommendation" for the director's answers too. Ticket 0817 (say who made each decision) already covers who decided.
  - A change to the brief and the panel's page script brings 584 test files into `speck test --related`, which takes over 10 minutes on a busy machine, longer than a build's shell allows one command.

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
    "reviewed_sha": "b1c1adc54dd4c1ee285998b7be05454f6d180034",
    "session": "fresh",
    "thread_id": "01a2c1c5-9206-78c3-9de8-890291a6d80f",
    "builder_response": "- Tests run: test/director-raise-0816.test.mjs test/director-raise-refuse-0816.test.mjs (this output, which includes the project's `commands.checks` files).\n- Before that, `speck test --related` chose 584 existing test files. It was stopped by the shell's 10-minute limit after 3,214 tests had passed and none had failed, at test/pr-queue-bare-0750.test.mjs. The files from there on, that one included, and 4 whose results couldn't be matched to a file, were then run in two parts with `speck test --files` on the same code: 2,565 tests, 0 failed.\n- Beyond the letter of \"as it does today\" in AC4: `speck initiative set` did not refuse the director, a build or the watch agent raising or clearing `budget.weekly_cost` or `budget.hold_above`, so \"nothing else lets … raise a limit\" wasn't true. `checkWidening` now refuses those too. Lowering them is still allowed.\n- The raise is refused while the initiative's file has uncommitted changes, so nobody's edit in progress is committed as the director's.\n",
    "seconds": 42,
    "usage": {
      "input_tokens": 225192,
      "cached_input_tokens": 168019,
      "cache_write_input_tokens": 0,
      "output_tokens": 1390,
      "reasoning_output_tokens": 366
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 57173,
      "cached": 168019,
      "write": 0,
      "output": 1390
    },
    "cost_usd": 0.1450479,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-29T12:28:41.815Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "changes_requested",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "owner-ask.mjs ask() and director-raise.mjs setsArg() validate --sets before saving. Passing AC1 tests cover accepted limits, invalid inputs and display surfaces."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "director-answer.mjs actOnAsk() applies recommended raises through raiseLimit(). Passing AC2 tests cover commits, next-round notification, other options, hand-over, user answers and failure rollback."
      },
      {
        "id": 3,
        "status": "fail",
        "evidence": "director-raise.mjs cantRaise(), line 69, compares whole-second Git timestamps with millisecond asked_at timestamps, missing subsequent changes and reversions within that second. Existing AC3 tests do not cover this."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "checkWidening() retains agent restrictions and extends them to budgets; setsArg() allows only the three named limits. Passing AC4 tests exercise agent refusals and tampered questions."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "directorAsksDecided() exposes setting/from/to/made; the passing AC5 test checks status JSON and panel rendering. Both skills and the brief describe the exception. Supplied test output reports no failures."
      }
    ],
    "findings": [
      {
        "id": "F1",
        "severity": "blocking",
        "file": "scripts/director-raise.mjs:69",
        "issue": "The stale-setting guard can miss changes after the question. For a question asked at 12:00:00.100, commits changing 3→4→3 later in that second both have Git timestamps of 12:00:00.000. Neither satisfies w.at >= asked, and current equals from, so the director can raise a setting that changed since the question was asked. Backdated commit timestamps have the same weakness.",
        "suggested_fix": "Record the base commit when asking and inspect subsequent commits for changes to the setting, rather than using timestamps to establish commit order. Add a regression test for a change and reversal within the question's second.",
        "state": "open"
      },
      {
        "id": "F2",
        "severity": "blocking",
        "file": "test/director-raise-0816.test.mjs:126",
        "issue": "The added test checks that an exact prose passage is absent from the brief. The review rules explicitly prohibit tests of a document's exact wording; this assertion checks a policy sentence rather than a command, setting or other permitted fact.",
        "suggested_fix": "Remove the prose assertion. Keep the permitted tests of command and setting names, and verify the brief's explanation by review.",
        "state": "open"
      }
    ],
    "escalation_question": "",
    "summary": "The director can now commit requested limit increases, and the supplied tests pass. Changes are needed because the safety check can miss a limit changed and restored after the question, and one documentation test violates the review rules."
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
    "reviewed_sha": "d39aa085022ccdb4f083e557908c58ddd73d727d",
    "session": "continued",
    "thread_id": "01a2c1c5-9206-78c3-9de8-890291a6d80f",
    "builder_response": "- Tests run: test/director-raise-0816.test.mjs test/director-raise-refuse-0816.test.mjs\n- F1: fixed. `speck owner ask --sets` now saves the base branch's commit (`sets_commit`) that the old value was read from. `cantRaise` in scripts/director-raise.mjs reads the setting at every later commit that touched the file, and refuses if any differs, whatever the dates say. It also refuses when that commit is no longer in the base branch's history. The same weakness in the seven-day check is fixed too: in `commitsOf`, a commit never counts as older than one it follows, so a backdated commit can't hide the week's lowest value. New AC3 tests cover a change and reversal in the question's own second, backdated ones, rewritten history and a backdated commit in the seven-day window. They replace the over-a-week-old question test, whose case the backdated ones cover.\n- F2: fixed. The prose assertion on the brief is removed. The tests of the command and setting names stay.\n",
    "seconds": 22,
    "usage": {
      "input_tokens": 374799,
      "cached_input_tokens": 309194,
      "cache_write_input_tokens": 0,
      "output_tokens": 2128,
      "reasoning_output_tokens": 366
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 8432,
      "cached": 141175,
      "write": 0,
      "output": 738
    },
    "cost_usd": 0.0383615,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-29T12:30:26.265Z"
  },
  "verdict": {
    "round": 2,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "owner-ask.mjs ask() and director-raise.mjs setsArg() validate the three permitted settings and higher numeric values before saving. Passing AC1 tests cover invalid inputs and showing the change alongside options."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "actOnAsk() and raiseLimit() write and commit recommended raises on the base branch. Passing AC2 tests cover isolated commits, next-round notification, alternative answers, hand-over, user answers, commit failures and rollback."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "cantRaise() checks weekly_total, the week's lowest value and changes after sets_commit. Passing AC3 tests cover same-second changes and reversals, backdated commits, rewritten history, successive raises and lowering first."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "setsArg() restricts the permitted setting names; checkWidening() retains agent restrictions on initiative set. Passing AC4 tests cover director, owner, build and watch-agent refusals and invalid saved changes."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "directorAsksDecided() exposes setting, old value, new value and whether the raise occurred; passing AC5 tests check JSON and panel display. Both skills and the brief explain the director exception. Reported tests have 156 passes, no failures and four skips."
      }
    ],
    "findings": [
      {
        "id": "F1",
        "severity": "blocking",
        "file": "scripts/director-raise.mjs",
        "issue": "The stale-setting check previously missed changes and reversals within the question's second.",
        "suggested_fix": "Implemented: save the base commit when asking and inspect subsequent commits rather than comparing timestamps. Regression tests cover same-second and backdated changes.",
        "state": "resolved"
      },
      {
        "id": "F2",
        "severity": "blocking",
        "file": "test/director-raise-0816.test.mjs",
        "issue": "The documentation test previously asserted the absence of exact prose.",
        "suggested_fix": "Implemented: removed the prose assertion while retaining permitted command and setting-name checks.",
        "state": "resolved"
      }
    ],
    "escalation_question": "",
    "summary": "The director can raise requested initiative limits within the required safeguards, commit the change and tell the owner. Both previous findings are resolved, and the reported tests pass. This is ready for the product owner's merge decision."
  }
}
```

</details>
