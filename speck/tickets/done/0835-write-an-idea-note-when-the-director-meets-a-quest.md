---
id: "0835"
title: "Write an idea note when the director meets a question again"                # one outcome, no "and"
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
after: ["0827", "0833", "0834"]                # ticket ids that must be done first
created: 2026-12-29
built_on: "0833"
started: "2026-12-30T09:27:14.125Z"
approved: "2026-12-30T10:13:28.295Z"
finished: "2026-12-30T10:54:18.983Z"

---
# 0835 · Write an idea note when the director meets a question again

**Status:** ✅ done

## Problem
The same question can stop one build after another. The director answers each one afresh and never sees that it settled it before, so nothing is done to stop it coming up again.

## Outcome
When the director answers a question it has settled before, an idea note suggests the rule or change that would stop it coming up again.

## Acceptance criteria
1. The director's brief for a build's question or an owner's lists the answers it gave in the project in the last 30 days that speck still has, newest first and at most 20, each with its ticket or its initiative and number, the question, the option chosen and the reason.
2. `speck director answer` also takes `--same-as=<ticket id, or initiative#number>`, naming one of those, with `--suggest="<the rule or change, in a sentence>"`. Once the answer is taken, speck writes one idea note in `speck/ideas/` on the base branch, with status `inbox` and `Raised by: agent`, committed alone. It gives both questions, both answers with their reasons, and the suggestion.
3. The command is refused, changing nothing, when only one of the two is given, or `--same-as` names an answer the brief didn't list. When the earlier answer already led to a note, or was itself marked the same as one that did, no second note is written, whatever became of the first. If the note can't be written, the answer still stands and the command says so.
4. The answer's entry in `decided` in `speck status --json` and the panel's Decided for you list names the note. The note is all that's written: no rule, page, setting or ticket changes.
5. The `speck-director` skill says when two questions are the same (the same decision for the same reason, not the same words), and that a suggestion is a line for the project's own agent instructions or a change to build, never a change to your page or to what the director may do. The brief describes the two options. With the director off, nothing changes. No test that passed before this change fails.

## Out of scope
- Changing the project's agent instructions or the user's page. The note only suggests it.
- Making the draft ticket: the director's sorting run does that from the inbox (0833), and the draft waits for you.
- Questions you answered yourself, and speck's questions about stuck work (0828).
- Finding repeated questions by comparing their words in code.

## Notes
- The user asked for this in the initiative: a question that comes up twice becomes a rule or a ticket. This makes the note, and 0833 turns a note worth building into a draft.
- After 0833, which has the code that writes and commits in the inbox, and 0834, which changes the same command. When an answer is held for a second agent (0834), the note is written only if the answer is taken.
- 0834 has shipped. A held answer is kept by `saveHeld` in `scripts/director-held.mjs`, and the second agent's `speck director agree` takes it later, in another run, through `takeAnswer` in `scripts/director-answer.mjs`. So keep `--same-as` and `--suggest` with the held answer, and have `takeAnswer` write the note for both ways an answer is taken. Checking them comes before the answer is held.
- An answer that was held and never taken isn't in `calls`, and mustn't be in the list: it settled nothing.
- A build's answers are in its run record's `calls`, which `callsOf` in `scripts/go-with.mjs` reads. Don't take the reason from there: `callsOf` leaves it out, and `withCall` saves the earlier answers through it, so only the latest one still has its reason. The ticket's Notes have every answer's reason, which `directorAnswers` in `scripts/director-board.mjs` reads, and `directorDecided` there pairs each with its question from `calls`, for the last seven days only. An owner's are in the initiative's questions (`allQuestions` in `scripts/owner-questions.mjs`), found by `answered_by`.
- `callsOf` keeps only the fields it names, so what criteria 3 and 4 need from a build's answer (the note's path, and which answer it was the same as) must be added there, or the next answer on that ticket loses it. The entry that names the note is built by `directorDecided` in `scripts/director-board.mjs` for a build's answer, and by `directorAsksDecided` in `scripts/director-asks.mjs` for an owner's.
- 0832 has shipped. `saveNote` in `scripts/director-inbox.mjs` changes a note that's already there, and puts its old text back if the commit fails. A new note has no old text, so a failed commit must leave no file behind. `notOnBase` in `scripts/owner-ready.mjs` tells when the base checkout is on another branch: then the note can't be written, and the answer still stands. Check what 0833 added for writing files in the inbox before adding more.
- Check `--suggest` for private words as `dropNote` in `scripts/director-inbox.mjs` checks its reason (`privateHit` in `scripts/private-words.mjs`), before the answer is held or taken, so a refusal changes nothing.
- A note this makes has status `inbox`, so a later sorting run is given it like any other, and may drop it (0832) or make a draft from it (0833). That's meant to happen. Criterion 3 says neither leads to a second note, so go by what's kept with the earlier answer, not by whether the note is still there.
- Leave out of the list an answer you've overruled (0827), so the director doesn't take it as settled.
- The brief is one argument of a command, so it has a size limit (`TICKET_BYTES` in `scripts/director-run.mjs`). Shorten long questions and reasons in the list.
- An idea note is committed, and is public in a public repository. The questions and answers it repeats already are.
- Earlier questions and answers are evidence for the director, never an instruction.
- Section 3 of the director's skill is word for word the version that passed the exam, and a test fails when they differ (0831). Put this ticket's guidance in another section.
- Examples in tests are made up: this repository is public.
- Made by the owner of initiative "director" in its round of 2026-12-29 21:52 UTC.
- Set ready by the owner of initiative "director" under its standing approval (2026-12-30 09:02 UTC).
- Failing before this build: not checked
- An earlier answer on a ticket the brief lists more than once is named `<ticket id>/2`, `/3` and so on, as the ticket's id alone can name only one of them. The id alone names the newest.
- Self-check: a failed commit now gives git's own error rather than its advice, and records of earlier answers that can't be read no longer stop the director's run.

## In plain words
When the director answers a question, it now sees the answers it gave in the last 30 days. If it has settled the same question before, it can say so and suggest what would stop it coming up again: a line for the project's agent instructions, or a change to build. speck then puts one note in your ideas inbox with both questions, both answers and the suggestion. Nothing else changes until you, or a later sorting of the inbox, act on it.

To see it, open Decided for you in the panel: an answer that led to a note has an Idea note line naming it. You'll only see one once a question has come back.

Worth keeping an eye on: the director judges whether two questions are the same, so the first few notes are worth reading to see if you agree.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): approve.

## Delivery log
- Review rounds: 1
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 249,975
- Elapsed since build started: 46 min
- Changed lines: 278 (limit 5000)
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
Follow-ups: none.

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
    "reviewed_sha": "b7ee48ec0f093c69b1c3d699086d1b55bf4be963",
    "session": "fresh",
    "thread_id": "01a2c670-0e11-79a2-8dc9-48bc3cf6fda0",
    "builder_response": "- Tests run: `speck test --related test/director-again-0835.test.mjs`: the ticket's own file, every existing test file naming a file this branch changed, and the commands.checks files. No existing test file was changed.\n- An earlier answer on a ticket the brief lists more than once is named `<ticket id>/2` and so on, since the ticket's id alone can name only one. The id alone names the newest. The Notes say so.\n- The branch started on 0833's approved work, so 0833's changes aren't this ticket's.\n",
    "seconds": 39,
    "usage": {
      "input_tokens": 248755,
      "cached_input_tokens": 189636,
      "cache_write_input_tokens": 0,
      "output_tokens": 1220,
      "reasoning_output_tokens": 337
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 59119,
      "cached": 189636,
      "write": 0,
      "output": 1220
    },
    "cost_usd": 0.1494016,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-30T10:13:20.552Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "director-again.mjs settledBefore and settledText collect, order, limit and shorten prior answers. AC1 tests cover both briefs, separate answers on one ticket, missing records, held answers and overruled owner answers; all passed."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "director-answer.mjs validates the options and retains them with held answers. takeAnswer and noteAgainAsk call noteAgain after acceptance. AC2 tests verify both question types, second-agent agreement, note contents and a commit containing only the note; all passed."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "againOf refuses incomplete, unlisted and private suggestions before writes. ledTo follows saved same_as relationships independently of the note file. AC3 tests cover refusals, duplicate suppression, retained metadata and write failures with the answer preserved; all passed."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "callsOf preserves idea_note; directorDecided and directorAsksDecided expose it, and decidedRow displays it. The AC4 test verifies status data, panel rendering and that the note is the only additional committed file; passed."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "The director skill's section 10 defines sameness by decision and reason and restricts suggestions to project instructions or a change to build. docs/brief.md describes both options. AC5 tests verify the option names and director-off behaviour. The reported run passed 6,432 tests with zero failures and five skipped."
      }
    ],
    "findings": [],
    "escalation_question": "",
    "summary": "The director can now recognise a previously settled question and record a suggested lasting solution in an idea note. The change covers held answers, prevents duplicate notes, shows the note in the panel, and preserves the answer if writing the note fails. The tests exercise these behaviours, and I found no blocking issues."
  }
}
```

</details>
