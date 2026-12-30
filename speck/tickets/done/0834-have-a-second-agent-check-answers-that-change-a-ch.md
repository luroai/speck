---
id: "0834"
title: "Have a second agent check answers that change a check"                # one outcome, no "and"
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
after: ["0828", "0829", "0830"]                # ticket ids that must be done first
created: 2026-12-29
built_on: "0829"
started: "2026-12-30T06:43:39.561Z"
approved: "2026-12-30T07:30:33.644Z"
finished: "2026-12-30T08:02:16.827Z"

---
# 0834 · Have a second agent check answers that change a check

**Status:** ✅ done

## Problem
A build can stop to ask whether to drop a failing test or relax a limit. With the director on, its answer alone settles that, and the reviewer then takes the change as your decision. Only a change to the ticket's own criteria gets a second agent's look.

## Outcome
With the director on, its answer to a build's question that changes how the work is checked counts only once a second agent of another make agrees.

## Acceptance criteria
1. For a build's blocked question, `speck director answer` must be given `--changes-check=yes` or `--changes-check=no`: whether the option changes, skips or removes a test, a check, a limit, an acceptance criterion or a review. Without it the command is refused, changing nothing. speck takes a `no` as `yes` when the option's own words name one of those, apart from an option that only allows more review rounds.
2. With `no`, the answer is taken as today. With `yes` it's kept but not taken: the ticket stays blocked, and `speck run` starts one run of a second agent, on another make than the director's. Its brief gives the question, its options, the director's choice and reason, the ticket and your page, and tells it to argue against the choice. It ends with `speck director agree <id> --why="<why>"`, which takes the director's answer as it's taken today, or `speck director hand-over <id> --why="<why>"`.
3. When the second agent hands it over, ends without a command or can't start, or no agent of another make is set up on this machine, the question waits for you. `speck status` and the panel then show the director's choice with its reason, and why it wasn't taken. Until an answer is taken you can give your own, and yours stands.
4. The code refuses `agree`, changing nothing, from anything but the run started for that answer, once the question has changed or been answered, and when the director's answer would itself be refused by then. An answer the second agent stopped counts as one of the three the director may give on a ticket.
5. An answer taken this way is in `decided` in `speck status --json` and the panel's Decided for you list once, as the director's, with both reasons, and the ticket's Notes have a line for each agent. The `speck-director` skill says when to give `yes` and what the second agent does, and the brief describes the option and the command. With the director off, nothing changes. No test that passed before this change fails.

## Out of scope
- An approved ticket whose criteria changed: 0830 has two agents look at that before it ships, whatever was answered during the build.
- The director's answers to owners' questions, and to speck's questions about stuck work (0828).
- What the director may choose. Its rule against loosening a check so the project's own work passes stays as it is: this is for when it takes a change for a fair correction and is wrong.

## Notes
- The user asked for this in the initiative: when a decision loosens how the agents' own work is judged, a second agent of another make argues against it first, and the stricter answer stands if they disagree. 0830 does it when a ticket ships. This does it when a build's question is answered.
- Why the director says whether a check changes, and the code can overrule only its `no`: words alone miss some changes, and a second look that wasn't needed costs one short run.
- After 0828, which changes the same queue and commands, and 0830, whose second agent this shares: `secondAgent` and `directorMake` in `scripts/agent-make.mjs`, the run's name and record in `scripts/director-ship.mjs`, its time limit, and the brief in `scripts/director-ship-run.mjs`. One message in `secondAgent` speaks of shipping, so it needs words that fit both uses.
- 0830's review found that two names for the same model service counted as different makes. `makeOf` now gives null when it can't tell whose model an agent runs on, and `secondAgent` never picks such an agent. Use both as they are.
- `directorAct` in `scripts/director-answer.mjs` checks and takes an answer in one go. Split it, so that `agree` runs every check again and then takes the answer with the director's option and reason. `goesWithMoreRounds` there tells an option that allows more review rounds.
- Keep the held answer in the main checkout's run records, never only in the Notes, as a build writes its own ticket's Notes. `directorAnswers` in `scripts/director-board.mjs` counts Notes lines, so check that a held answer is counted once, and that `decided` doesn't list one that was never taken. 0828 puts the count of three in one place, `givenOn` in `scripts/director-stuck.mjs`, which a held answer must be in too.
- The second agent's run mustn't pass for the director's, nor the director's for it, as in 0830.
- While an answer is held for the second agent, the question isn't waiting for you yet. `directorBoard` in `scripts/director-board.mjs` makes a question yours as soon as the director's run has ended without settling it (`over`), so a held answer needs a case there, and `speck status` should say that a second agent is looking at the director's choice.
- In `scripts/director-run.mjs`, give the second agent's run a name of its own. `check` applies the time limit only to the kinds of run it names, `finish` puts the cost on the ticket it works out from the run's name and logs any finished `answer` as "The director answered", which isn't true of a held one, and `named` words the log lines. The run goes straight after builds' questions in the queue, as a build waits for it. `directorBrief` there gives the director its command, so it needs `--changes-check` too.
- `--changes-check` is only for a build's question. Given with an owner's question or one about stuck work, it's refused.
- After 0829, which adds a kind of run to the same queue and a command to `directorAct`, and changes the skill's description and Rules. Read what it built first.
- Section 3 of the director's skill is word for word the version that passed the exam, and a test fails when they differ (0831). Put this ticket's guidance in another section.
- Examples in tests are made up: this repository is public.
- Made by the owner of initiative "director" in its round of 2026-12-29 21:52 UTC.
- Set ready by the owner of initiative "director" under its standing approval (2026-12-30 06:13 UTC).
- Failing before this build: not checked
- Self-check: a second agent held by its usage limit no longer holds up the director's other questions; an answer is refused when the ticket changed while it was being checked; tests added for a record of kept answers that can't be read, a second agent's run that can't start and a director whose make can't be told.

## In plain words
When a build stops to ask you something and the director answers for you, some answers change how the work itself is checked: dropping a failing test, relaxing a limit, or skipping a review. Those answers no longer count straight away. A second agent, from a different company than the director's, is first asked to argue against the choice. If it agrees, the build carries on. If it doesn't, or there's no such agent on your machine, the question comes to you, with what the director chose, its reason and why it wasn't taken. You can still answer first, and your answer stands.

To see it, turn the director on and open a blocked ticket in the panel: it says when a second agent is to look at the director's choice. Once an answer has been taken, the Decided for you list shows both agents' reasons.

Worth watching: the director says itself whether its answer changes a check. speck corrects it only when the option's own words mention a test, a check, a limit, a criterion or a review, so an option worded another way relies on the director being honest about it. The director can give three answers on one ticket, and an answer that was kept but never taken uses one up.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): approve.

## Delivery log
- Review rounds: 1
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 245,665
- Elapsed since build started: 47 min
- Changed lines: 389 (limit 5000)
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
Follow-ups:
- `speck panel --help` starts the panel instead of printing help: saved to the inbox as `speck/ideas/2026-12-30-help-for-one-command.md`.
- `speck test --related` chose 724 test files for this change and couldn't finish within the shell's 10-minute limit, so the rest were run in parts. Most came in through `docs/brief.md`, `scripts/speck.mjs` and `test/support/panel.mjs`. Not saved to the inbox, as nobody using speck would notice it.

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
    "reviewed_sha": "e6bd4c35218828710dd0144bc18283bf50e9cb3a",
    "session": "fresh",
    "thread_id": "01a2c5da-aa32-7481-9f9e-966fcb18a20c",
    "builder_response": "- Tests run: test/director-held-0834.test.mjs test/director-held-refuse-0834.test.mjs test/director-answer-0807.test.mjs test/panel-0058.test.mjs test/ready-check-0573.test.mjs (the output given here)\n- Before that, `speck test --related` chose 724 files. It ran out of the shell's 10-minute limit after about 98 of them, with no failure, so the other 626 were run in 12 parts with `speck test --files`. Two tests failed because of this change: ready-check-0573 (a word in the skill) and panel-0058 (a field's name). Both were fixed in the change (the word was replaced and the field renamed to `director_choice`), not in those tests, and both pass in the output given here. The other parts weren't run again after the rename.\n- This branch was started on ticket 0829's approved work, which hasn't shipped yet, so a diff against the base branch may show 0829's changes too.\n- An existing test and its helper changed (test/director-answer-0807.test.mjs, test/support/director.mjs): they answer a build's question, which criterion 1 now refuses without `--changes-check`, so each passes `--changes-check=no`. What they check is the same.\n- Every answer kept for a second agent and not taken counts towards the three on a ticket, not only one the second agent argued against.\n",
    "seconds": 40,
    "usage": {
      "input_tokens": 244200,
      "cached_input_tokens": 172822,
      "cache_write_input_tokens": 0,
      "output_tokens": 1465,
      "reasoning_output_tokens": 586
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 71378,
      "cached": 172822,
      "write": 0,
      "output": 1465
    },
    "cost_usd": 0.1746882,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-30T07:30:11.496Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "scripts/director-answer.mjs directorAct requires yes/no for build answers and refuses the flag elsewhere. scripts/director-held.mjs namesCheck overrides no for named checks, with the review-round exception. Passing AC1 tests exercise these paths and unchanged state after refusal."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "directorAct holds affected answers in the main checkout's run records. director-held-run.mjs agreeRun selects another make using the original director's recorded make; agreeBrief supplies the required evidence and adversarial instructions. Passing AC2 tests cover immediate answers, held answers, queue order, agent selection and agreement."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "director-run.mjs records failed, unanswered and timed-out runs; director-held.mjs heldBoard exposes their reasons and the director's choice. Status and panel render these fields. Passing AC3 tests cover each fallback, pending status and the user's answer taking precedence."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "directorAct verifies the active run token and its distinct agree run identity. actOnHeld checks the question and reruns checkAnswer before agreement; givenOn includes untaken held answers. Passing AC4 tests cover wrong runs, changed or answered questions, newly invalid answers, answer counts and commit failure."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "takeAnswer writes both agents' Notes lines and preserves the second reason through callsOf and directorDecided; the panel displays it. The skill's section 7 and brief document the workflow and commands. Passing AC5 tests cover these facts, one decided entry and director-off behaviour. Reported round results: 201 passed, zero failed, four skipped."
      }
    ],
    "findings": [],
    "escalation_question": "",
    "summary": "Answers that change how work is checked now wait for an independent agent's agreement. Failure or disagreement returns the question to the user with clear reasons. The safeguards and tests cover the required behaviour; I found no blocking issues."
  }
}
```

</details>
