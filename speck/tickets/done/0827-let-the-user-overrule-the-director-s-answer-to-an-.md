---
id: "0827"
title: "Let the user overrule the director's answer to an owner"                # one outcome, no "and"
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
after: ["0821"]                # ticket ids that must be done first
created: 2026-12-29
started: "2026-12-29T22:07:25.728Z"
approved: "2026-12-29T22:55:22.778Z"
finished: "2026-12-29T23:29:33.555Z"

---
# 0827 · Let the user overrule the director's answer to an owner

**Status:** ✅ done

## Problem
When the director answers an initiative's owner and you disagree, you can't change the answer: `speck owner answer` refuses a question that has one. The owner carries on with the director's choice, and you have to undo by hand any limit it raised, initiative it closed or ticket it set ready.

## Outcome
Your answer replaces the director's, and what the director's answer changed is put back.

## Acceptance criteria
1. `speck owner answer <initiative> <number> "<answer>"` also takes a question the director answered, when your answer differs from its. Yours becomes the answer, and the director's and its reason are kept with it. Anyone but the user is still refused, and so is a question you answered yourself or one that was withdrawn.
2. When the director's answer raised a limit, marked the initiative done or set a ticket ready, overruling it puts that back, committed alone: the limit to what it was, the initiative to active, the ticket to draft with a line in its Notes saying you overruled it. After that only you can set that ticket ready: `speck owner ready` and an answer of the director's refuse it.
3. What has moved on since is left alone: a limit that has another value now, an initiative whose status has changed again, a ticket that's no longer ready, or a file with uncommitted changes. Your answer is still saved, and the command says what it left and what you can do about it.
4. The owner's next round is due, even if an earlier or running round was given the director's answer. That round's brief and entry say you overruled the director, and give both answers and what was put back.
5. In the panel's Decided for you list, a director's answer to an owner shows the command that overrules it, and once overruled, your answer. `decided` in `speck status --json` says the same. An overruled answer still counts towards the five the director may give an initiative in seven days. No test that passed before this change fails.

## Out of scope
- The director's answer to a build's question: until the ticket ships, its Change button in the same list asks for changes, and after that it takes a new ticket.
- Overruling with a button in the panel: a later ticket, if the command isn't enough.
- Turning a question that comes up twice into a rule or a ticket: a later ticket.

## Notes
- The user asked for this in the initiative: every decision is recorded with its reason, and they can overrule it.
- After 0821, which adds the third change an answer can make, setting a draft ready. Read what it built before starting.
- `answer` in `scripts/owner-ask.mjs` is the command, and `changeWaiting` in `scripts/owner-questions.mjs` is what refuses an answered question. A question's `sets` holds the setting with its old and new values, and `raised`, `closed` and `readied` say whether the change was made.
- Why only you can set an overruled ticket ready: its owner still has the draft, so under a standing approval, or by asking again, it could be set ready straight after you said no. `notItsDraft` in `scripts/owner-ready.mjs` is a check both ways share. The owner may still edit the draft, so go by the question's record, not by the line in the ticket's Notes.
- `setReady` in `scripts/director-ready.mjs` won't undo once the ticket's build branch exists: keep that. Leave the director's line in the ticket's Notes, as `ownerReadies` counts it towards `owner.max_per_week`.
- 0828 may be built at the same time, and also changes `decided` and the panel's Decided for you list, so keep the changes there small.
- `applyChange` in `scripts/director-raise.mjs` and `setReady` each return a function that undoes a change, but only in the same run. This needs one that works later, with the same care over uncommitted changes. Change the file and the question together or not at all, as `actOnAsk` in `scripts/director-answer.mjs` does.
- An edge to test: `markGiven` marks an answer as given when a round finishes, by its number alone. If you overrule while that round is running, your answer would be marked as given to a round that never saw it.
- `fullUp` and `directorAsksDecided` in `scripts/director-asks.mjs` find the director's answers by `answered_by`, so an overruled one must still be found by both.
- An initiative marked done has no rounds, so its owner hears of the overruling only once it's active again: put that back first.
- `test/support/decided.mjs` has helpers for testing the list on the fake page.
- Examples in tests are made up: this repository is public.
- Made by the owner of initiative "director" in its round of 2026-12-29 15:17 UTC.
- Set ready by the owner of initiative "director" under its standing approval (2026-12-29 22:07 UTC).
- Failing before this build: none
- Self-check: a ticket whose build starts while it's being put back is left ready; a build can't set an overruled fix ticket ready either; the hold also reads the line in the ticket's Notes, for when the question's record can't be read.
- One existing test, 0811 AC5 on the exact fields of an answer in `decided`, now expects the new `command` field that criterion 5 asks for.

## In plain words
When the project's director answers a question from an initiative's owner and you disagree, you can now give your own answer with the same command you'd use to answer it yourself. Yours takes over, and the director's answer and its reason are kept beside it. If the director's answer raised a limit, closed the initiative or set a ticket ready, that's put back, and after that only you can set that ticket ready.

To see it, open Decided for you in the panel: each answer the director gave an owner shows the command that overrules it. Once you've used it, the entry shows what you said and what was put back.

Worth knowing: if things have moved on, such as a build that has already started, nothing is undone for you. Your answer is still saved, and the command says what it left and what you can do about it.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): changes requested: F1 entryQuestions() now appends the literal text 'false' to every ordinary user answer.
Round 2 (codex): approve.

## Delivery log
- Review rounds: 2
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 372,487
- Elapsed since build started: 48 min
- Changed lines: 187 (limit 5000)
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
- Follow-ups: none.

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
    "reviewed_sha": "c4e070b1b911083388f832da99458cdf5296144d",
    "session": "fresh",
    "thread_id": "01a2c401-cc31-7d00-96b0-042e52d7d971",
    "builder_response": "- Tests run: test/director-overrule-0827.test.mjs test/director-owner-refuse-0811.test.mjs (with the project's `commands.checks` files). Before that, `speck test --related` on the same files, which took in most of the suite, passed: 5627 passed, 0 failed, 5 skipped. Since then only one label in the panel changed (\"Your answer\" to \"You said\").\n- One existing test was changed: 0811 AC5 compares every field of a director's answer in `decided` exactly, so it now also expects the new `command` field, which criterion 5 asks for. Nothing in it was loosened.\n- docs/brief.md is unchanged on purpose: AGENTS.md rule 5. No command or setting was added.\n",
    "seconds": 37,
    "usage": {
      "input_tokens": 245398,
      "cached_input_tokens": 187265,
      "cache_write_input_tokens": 0,
      "output_tokens": 1165,
      "reasoning_output_tokens": 273
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 58133,
      "cached": 187265,
      "write": 0,
      "output": 1165
    },
    "cost_usd": 0.1466425,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-29T22:53:38.373Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "changes_requested",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "owner-ask.mjs answer() and director-overrule.mjs overrule() replace only director answers and retain their reason. Both AC1 tests passed, covering replacement and refusals."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "director-overrule.mjs settingBack() and ticketBack() reverse and separately commit changes. owner-ready.mjs prevents automated readiness afterwards. AC2 tests passed, including rollback failures and readiness restrictions."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "settingBack() and ticketBack() preserve changed or dirty files and report why. AC3 tests passed for changed settings, changed statuses, started builds and uncommitted edits."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "overrule() removes given_at; markGiven() compares the answer and timestamp. AC4 tests passed for earlier and running rounds, and for both answers and reversal details in the next brief and entry."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "directorAsksDecided(), directorsAnswer() and panel overruleFacts() expose the command and replacement answer while retaining the original decision for counting. AC5 tests passed. Reported checks passed with no failures; the changed existing assertion adds the required command field."
      }
    ],
    "findings": [
      {
        "id": "F1",
        "severity": "blocking",
        "file": "scripts/owner-questions.mjs:128",
        "issue": "entryQuestions() now appends the literal text 'false' to every ordinary user answer. For a question without overruled or answered_by, the interpolated expression evaluates to false: an answer of 'Blue' is committed in the round entry as 'Answer: Bluefalse'. Existing tests match only the prefix and miss this regression.",
        "suggested_fix": "Use an explicit empty-string fallback when the answer is neither overruled nor from the director. Add a focused test verifying that an ordinary user's answer is recorded without an added suffix.",
        "state": "open"
      }
    ],
    "escalation_question": "",
    "summary": "The override behaviour and its safeguards are well covered by passing tests. One regression needs fixing: ordinary user answers gain the word 'false' in the committed round history."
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
    "reviewed_sha": "65122910ae4deec017b2ac9cc83a07a206cef684",
    "session": "continued",
    "thread_id": "01a2c401-cc31-7d00-96b0-042e52d7d971",
    "builder_response": "- Tests run: test/director-overrule-0827.test.mjs test/director-owner-refuse-0811.test.mjs test/owner-questions-0810.test.mjs test/director-owner-answer-0811.test.mjs\n- F1: fixed. entryQuestions() in scripts/owner-questions.mjs falls back to an empty string when an answer is neither overruled nor the director's with a change. A new test, \"0827 AC4: an answer nobody overruled is in the entry as it was given, with nothing added\", checks the whole line for a user's answer and for a director's that changed nothing.\n",
    "seconds": 18,
    "usage": {
      "input_tokens": 370668,
      "cached_input_tokens": 306297,
      "cache_write_input_tokens": 0,
      "output_tokens": 1819,
      "reasoning_output_tokens": 273
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 6238,
      "cached": 119032,
      "write": 0,
      "output": 654
    },
    "cost_usd": 0.0309192,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-29T22:55:15.226Z"
  },
  "verdict": {
    "round": 2,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "owner-ask.mjs answer() restricts overrides to the user and differing director answers; director-overrule.mjs overrule() retains the original answer and reason. Both AC1 tests passed."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "director-overrule.mjs settingBack() and ticketBack() reverse changes in separate commits. owner-ready.mjs blocks automated readiness afterwards. AC2 tests passed, including commit failures and readiness restrictions."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "settingBack() and ticketBack() preserve subsequent changes and dirty files, recording and reporting what was left. AC3 tests passed, including a build starting during reversal."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "overrule() clears given_at; markGiven() checks answer identity. briefQuestions() and entryQuestions() include both answers and reversal details. All AC4 tests passed, including running rounds and the new ordinary-answer regression test."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "directorAsksDecided() and panel overruleFacts() expose the override command and replacement answer. fullUp() counts retained director answers. AC5 tests passed; the reported run had 196 passes, four skips and no failures."
      }
    ],
    "findings": [
      {
        "id": "F1",
        "severity": "blocking",
        "file": "scripts/owner-questions.mjs:128",
        "issue": "Ordinary user answers previously gained a literal 'false' suffix in round entries. The explicit empty-string fallback fixes this.",
        "suggested_fix": "Completed. The passing regression test checks complete generated entries for an ordinary user answer and a director answer that changed nothing.",
        "state": "resolved"
      }
    ],
    "escalation_question": "",
    "summary": "The override behaviour meets all five criteria. The round-history regression is fixed and covered by a passing test. No blocking findings remain."
  }
}
```

</details>
