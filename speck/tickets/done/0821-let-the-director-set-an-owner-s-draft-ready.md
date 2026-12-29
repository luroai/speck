---
id: "0821"
title: "Let the director set an owner's draft ready"                # one outcome, no "and"
status: done            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 3              # 1 (highest) to 5, or 0 on a fix ticket
size: M                  # S | M  (L is never ready; split it)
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
after: ["0820"]                # ticket ids that must be done first
created: 2026-12-29
started: "2026-12-29T15:16:59.581Z"
waited_seconds: 9221
blocked_at: ""
approved: "2026-12-29T19:28:19.727Z"
finished: "2026-12-29T20:07:22.335Z"

---
# 0821 · Let the director set an owner's draft ready

**Status:** ✅ done

## Problem
When an initiative has no standing approval, every draft its owner writes waits for you to set it ready, even with the director on. The work stops until you look.

## Outcome
When an owner asks for one of its drafts to be built and the director agrees, that draft is set ready.

## Acceptance criteria
1. In a round, `speck owner ask` takes `--sets="ready=<ticket>"`: choosing the recommended option sets that ticket ready. It's refused, and no question is saved, unless the ticket is a draft this initiative's owner created and it passes the ready check. Wherever the question's options are shown, that option says it sets the ticket ready when the director chooses it.
2. When the director answers such a question with its recommended option, the ticket becomes `ready` on the base branch, with a line in its Notes saying the director did it and why, committed alone. Any other option, or handing it over, leaves it a draft. If it can't be set ready, the question still waits, the ticket is as it was, and speck says why.
3. The code refuses it, whatever the director was told: when the ticket is no longer that owner's draft, fails the ready check or differs from what it said when the question was asked; and when `owner.max_open`, `owner.max_per_week`, the initiative's budget or the weekly total would stop its owner setting it ready. A ticket the director set ready counts towards both limits. No director's run starts for the question until the round that asked it has ended and its tickets are committed.
4. `speck set <id> status ready` is refused from the director's run, the watch agent's run and a build `speck run` started, as it already is from an owner's round. You can still set any draft ready.
5. Each ticket set ready this way is in `decided` in `speck status --json` once, as the director's, and in the panel's Decided for you list. The rule on who may set a ticket ready names this second exception wherever speck gives it: `AGENTS.md`, the section `speck init` writes, the skills and the brief. The director's brief for such a question gives the draft's text. No test that passed before this change fails.

## Out of scope
- Drafts nobody's owner wrote, such as the watch agent's fix tickets and your own: a later ticket.
- Turning a standing approval on, which stays yours. With one on, the owner sets its drafts ready itself and needn't ask.
- Setting it ready when you give the answer yourself: you still use `speck set <id> status ready`.
- What ships: `auto_ship` and the review decide that as they do today.

## Notes
- The user asked for this in the initiative: the director sets tickets ready. It works only while the director is on, which only the user can turn on.
- It's the third change an owner's question can name, after a limit (0816) and closing the initiative (0820). `setsArg`, `cantChange` and `makeChange` in `scripts/director-close.mjs` are the way in to both, and `actOnAsk` in `scripts/director-answer.mjs` makes the change. They take anything that isn't a closing as a raised limit, as do `setsText` and `setsSays` in `scripts/owner-questions.mjs`, so this one needs a branch and words of its own in each. `applyChange` in `scripts/director-raise.mjs` writes an initiative's file, not a ticket's.
- `ownerReady` in `scripts/owner-ready.mjs` has every check criterion 3 names, but it works only inside a round and needs `owner.ready` on. Share its checks rather than copy them. `ownerReadies` reads the Notes lines that count towards `owner.max_per_week`, and `ownerDecided` lists the same lines as the owner's, so the director's line must count in the first and stay out of the second.
- A question can be answered while its round is still running, before speck has committed the draft. Hence the last part of criterion 3. An owner that edits the draft after asking makes the director's answer refused, so the `speck-owner` skill should say to ask last.
- Check first which of criterion 4's refusals already exist: `notTheUser` names who isn't the user, and `checkRoundSet` in `scripts/owner.mjs` covers only a round. A build must still be able to change its own ticket's status in every other way it does now.
- One question names one ticket. The director's five answers to an initiative in seven days then also limit how many it can set ready.
- `AGENTS_SECTION` in `scripts/install.mjs` is the section `speck init` writes.
- Examples in tests and the skills are made up: this repository is public.
- Made by the owner of initiative "director" in its round of 2026-12-29 13:44 UTC.
- Set ready by the owner of initiative "director" under its standing approval (2026-12-29 15:16 UTC).
- Failing before this build: none
- Self-check: the tests no longer inherit the session of the build they run in (`test/support/tmp.mjs`), as `speck set <id> status ready` is now refused there and eleven older tests use it.
- Every test file that names a changed file was run in parts before the first review round, after `speck test --related` met the shell's 10-minute limit partway.
- speck (2026-12-29 16:26 UTC) told you: The build is moving again and main is fine, so it needs nothing from you. It lost about 32 minutes queueing for the test workers this machine shares, about 16 minutes when it was cut off as the machine restarted, and 10 minutes to a related-test run that hit its time limit. One thing may slow other builds: a paused test run from carbon's ticket 0373 (process 99349, still paused at 16:22) was first in the queue for small test runs, and those behind it can't start until it carries on or ends. If it's still paused, resume or end it. Why: The build's log shows four 8-minute waits that ran no tests, first behind full suites and carbon's 0411, then behind the paused run while only 3 of 7 workers were in use; its own 17 tests pass, it is now fixing one script that went over 600 lines and running the last related tests, and the full suite passed on main at 16:13.
- Went with the recommendation: Keep it for fix tickets only (chosen by the user in the panel, 2026-12-29 18:59 UTC).

## In plain words
When an initiative has no standing approval, its owner can now ask for one of the drafts it wrote to be built. If the project's director is on and agrees, that ticket is set ready and its build starts by itself. Before, it waited until you looked. The director can only do this for a draft that owner wrote and hasn't changed since asking, and only within the initiative's limits, its budget and your weekly total.

To see it, look at an owner's question in the panel's Build lane: the recommended option says which ticket it sets ready. Afterwards, Decided for you shows the ticket, that the director decided it, and why. The reason is in the ticket's Notes too.

Worth knowing: you can still answer first, but then you set the ticket ready yourself. Agents can no longer set tickets ready in any other way, with one exception you chose: a build may still do it for a ticket that mends a broken main branch.

## Blocked question
Criterion 4 stops a build from setting any ticket ready. But when the main branch's own tests are failing, a build today writes a fix ticket and sets it ready without asking you, so the repair starts by itself. You asked for that in 0116 and 0252, and this ticket doesn't mention it. Should a build still be able to do that? If so, only for a fix ticket, and every other ticket is refused as criterion 4 says. If not, a fix ticket a build writes stays a draft until you set it ready, and tickets that can't ship until the main branch is mended wait with it. The fix tickets speck run writes itself aren't affected. I recommend keeping it, because losing it would leave a broken main branch waiting for you.

Recommended: Keep it for fix tickets only
Other options: Refuse builds every ticket, fix tickets included
Changes what you'd notice: yes
Clear winner: yes

## Review log
Round 1 (codex): changes requested: F1 notCommitted checks sibling tickets only for a porcelain status beginning with '??'.; F2 The final AC5 test finds a single line containing both 'exception' and '`owner.ready`', then requires the exact phrase "project's director" on that line.
Round 2 (codex): approve.

## Delivery log
- Review rounds: 2
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 401,565
- Elapsed since build started: 251 min
- Changed lines: 320 (limit 5000)
Follow-ups, none saved to the inbox:
- A paused build's test run at the front of the queue stops every small test run behind it on this machine. Skipped as a duplicate of speck/ideas/2026-12-29-let-test-runs-pass-a-paused-build-in-the-queue.md.
- `speck test --related` chose 691 test files here, as docs/brief.md, AGENTS.md and scripts/speck.mjs are named by most of them, and couldn't finish within the shell's 10-minute limit. Close to speck/ideas/2026-10-15-let-a-build-s-full-suite-run-past-ten-minutes.md, which was dropped.
- The exception for fix tickets goes by the ticket's `type`, so it relies on a build giving that type only to a ticket that mends the base branch.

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
    "reviewed_sha": "dabb1c9df3a836fcd24a4ea53ecebba466a97950",
    "session": "fresh",
    "thread_id": "01a2c331-2eaa-7993-b68f-acdbfe90df5f",
    "builder_response": "- Tests run: test/director-ready-0821.test.mjs test/director-ready-refuse-0821.test.mjs test/cancel.test.mjs test/core.test.mjs test/full-fix-0658.test.mjs test/lint-0096.test.mjs test/panel-0167.test.mjs test/split-0270.test.mjs test/owner-ready-0794.test.mjs test/build-0116.test.mjs test/ready-gate-0252.test.mjs, plus the files in commands.checks. All pass.\n- Before this, every test file that names a changed file was run, in parts: `speck test --related` chose 691 files and met the shell's 10-minute limit partway, so the files it hadn't reached were run with `speck test --files`. Its failures were mine and are fixed: eleven older tests used `speck set <id> status ready` with the session mark of the build they ran in (test/support/tmp.mjs now clears those marks), and scripts/speck.mjs was one line over 600.\n- Criterion 4 has one exception the user decided on 2026-12-29 (see the ticket's Notes and Blocked question, \"Keep it for fix tickets only\"): a build may still set a `type: fix` ticket ready, as 0116 and 0252 have it do when the base branch's tests fail. Every other ticket is refused.\n",
    "seconds": 35,
    "usage": {
      "input_tokens": 252504,
      "cached_input_tokens": 182922,
      "cache_write_input_tokens": 0,
      "output_tokens": 1199,
      "reasoning_output_tokens": 202
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 69582,
      "cached": 182922,
      "write": 0,
      "output": 1199
    },
    "cost_usd": 0.1694462,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-29T19:05:44.609Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "changes_requested",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "readyArg in scripts/director-ready.mjs validates ownership, draft status and the ready check. Passing AC1 tests cover rejection without saving and option wording across displays."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "setReady and actOnAsk commit the ticket alone with the director's reason. Passing AC2 tests cover other answers, hand-over, commit failure and rollback when saving the answer fails."
      },
      {
        "id": 3,
        "status": "fail",
        "evidence": "The refusal tests cover changed drafts and all named limits. However, notCommitted in scripts/director-asks.mjs ignores a sibling ticket staged with git add but never committed, allowing the director's run to start prematurely."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "checkUserReady in scripts/owner-ready.mjs is called by cmdSet. Passing AC4 tests cover all agent contexts, user access and the user-approved exception for build-created fix tickets."
      },
      {
        "id": 5,
        "status": "fail",
        "evidence": "Passing AC5 tests cover director attribution, panel display and draft text in the brief; the supplied run reports no failures. The added documentation test nevertheless imposes wording and paragraph-layout requirements prohibited by the review rules."
      }
    ],
    "findings": [
      {
        "id": "F1",
        "severity": "blocking",
        "file": "scripts/director-asks.mjs",
        "issue": "notCommitted checks sibling tickets only for a porcelain status beginning with '??'. If a round creates two drafts, commits the requested draft and stages the second without committing it, the second has status 'A' and is ignored. The director can start before all the round's tickets are committed, contrary to criterion 3.",
        "suggested_fix": "Treat staged, modified and other uncommitted sibling-ticket states as holds. Add a test where the second draft is staged but uncommitted and verify no director run starts until it is committed.",
        "state": "open"
      },
      {
        "id": "F2",
        "severity": "blocking",
        "file": "test/director-ready-0821.test.mjs",
        "issue": "The final AC5 test finds a single line containing both 'exception' and '`owner.ready`', then requires the exact phrase \"project's director\" on that line. This enforces prose wording and paragraph layout: splitting the same accurate rule across paragraphs would fail the suite.",
        "suggested_fix": "Check stable facts such as command and setting names without requiring particular prose or same-line placement. Review the explanatory wording directly.",
        "state": "open"
      }
    ],
    "escalation_question": "",
    "summary": "The main flow works and the reported tests pass, including the agreed fix-ticket exception. Two changes are needed: prevent the director starting while another draft from the round is staged but uncommitted, and remove a documentation test that would fail on harmless wording or layout edits."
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
    "reviewed_sha": "80ac6ac09d6c8a2aa9892d074184fcdfaba02671",
    "session": "continued",
    "thread_id": "01a2c331-2eaa-7993-b68f-acdbfe90df5f",
    "builder_response": "- Tests run: test/director-ready-0821.test.mjs test/director-ready-refuse-0821.test.mjs test/cancel.test.mjs test/core.test.mjs test/full-fix-0658.test.mjs test/lint-0096.test.mjs test/panel-0167.test.mjs test/split-0270.test.mjs test/owner-ready-0794.test.mjs test/build-0116.test.mjs test/ready-gate-0252.test.mjs, plus the files in commands.checks. All pass.\n- F1: fixed. notCommitted in scripts/director-asks.mjs now holds the run back for any uncommitted state of any ticket the round made: untracked, staged or modified. \"0821 AC3: another ticket its round made that isn't committed holds the run back too\" checks each, and that the run starts once all are committed.\n- F2: fixed. The test now checks only that each place names both settings, `owner.ready` and `director`, anywhere in the file, and that the docs name --sets=\"ready=<ticket>\". No wording or layout.\n",
    "seconds": 22,
    "usage": {
      "input_tokens": 399617,
      "cached_input_tokens": 325383,
      "cache_write_input_tokens": 0,
      "output_tokens": 1948,
      "reasoning_output_tokens": 202
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 4652,
      "cached": 142461,
      "write": 0,
      "output": 749
    },
    "cost_usd": 0.0310401,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-29T19:28:03.466Z"
  },
  "verdict": {
    "round": 2,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "readyArg in scripts/director-ready.mjs checks ownership, draft status and ready-check validity before saving. Passing AC1 tests exercise refusals and option descriptions across the CLI, briefs and panel."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "setReady and actOnAsk write the director's reason and commit the ticket alone on the base branch. Passing AC2 tests cover alternative answers, hand-over, user answers, commit refusal and rollback."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "cantReady shares ownership, lint and limit checks with ownerReady and checks the draft fingerprint. Passing refusal tests cover all named limits. notCommitted now checks every porcelain change state; the expanded passing AC3 test covers untracked, staged and modified sibling drafts and eventual release."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "cmdSet calls checkUserReady. Passing AC4 tests cover director, watch, build and owner refusals, ordinary user access and other build status changes, including the user-approved fix-ticket exception."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "Passing AC5 tests cover single director attribution in decided, panel display and draft text in the brief. The rule appears in AGENTS.md, install.mjs, the skills and the brief. Document tests now check setting and command facts without constraining prose layout. The reported run has 251 passes, four skips and no failures."
      }
    ],
    "findings": [
      {
        "id": "F1",
        "severity": "blocking",
        "file": "scripts/director-asks.mjs",
        "issue": "The previous check ignored staged or modified sibling tickets when deciding whether the director could start.",
        "suggested_fix": "Implemented: all non-empty git status results hold the run; the expanded regression test covers staged and modified drafts.",
        "state": "resolved"
      },
      {
        "id": "F2",
        "severity": "blocking",
        "file": "test/director-ready-0821.test.mjs",
        "issue": "The previous documentation test constrained prose wording and same-line placement.",
        "suggested_fix": "Implemented: assertions now check only setting and command names anywhere in each document.",
        "state": "resolved"
      }
    ],
    "escalation_question": "",
    "summary": "Both blocking findings are fixed. The director can set an owner's eligible draft ready within the existing limits, with its reason recorded and the decision shown once. The reported tests pass, and the change is ready for the product owner's merge decision."
  }
}
```

</details>
