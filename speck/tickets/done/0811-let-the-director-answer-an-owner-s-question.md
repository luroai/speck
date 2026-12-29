---
id: "0811"
title: "Let the director answer an owner's question"                # one outcome, no "and"
status: done            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 2              # 1 (highest) to 5, or 0 on a fix ticket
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
after: ["0810"]                # ticket ids that must be done first
created: 2026-12-29
started: "2026-12-29T08:19:29.505Z"
approved: "2026-12-29T09:48:22.531Z"
finished: "2026-12-29T10:21:47.294Z"

---
# 0811 · Let the director answer an owner's question

**Status:** ✅ done

## Problem
An owner's question (0810) waits for you even with the director on, though most of them ask for something you'd say yes to, and the initiative waits until you do.

## Outcome
With the director on, it answers the questions owners ask, going by the page you wrote.

## Acceptance criteria
1. While the director is on and its page has no problem, `speck run` starts it on each waiting question from an active initiative's owner, once per question. One director runs at a time in the project, and a blocked build's question goes first. Its brief gives the question with its options, recommendation and reason, the initiative's file, budget and limits, and the page as committed on the base branch. A question marked as needing a person gets no run and stays with you. None starts while the weekly total holds new work, as no round could act on the answer.
2. In that run, `speck director answer <initiative>#<number> "<option>" --why="<why>"` takes one of the question's options, recommended or not, and saves it as the director's answer, which makes the owner's next round due and reaches it as yours would (0810). That round's brief and its entry say the director gave it, never that you did, and the brief gives the reason. `speck director hand-over <initiative>#<number> --why="<why>"` leaves it with you, with the reason shown beside it. A run that ends with neither, or can't start, leaves it with you and says so.
3. These are refused by the code, changing nothing: either command from anything but the run started for that question, or a second time in one run; an option the question doesn't have; a question that has been answered or withdrawn since; and a sixth answer from the director to one initiative in seven days, after which its questions wait for you. An answer changes no setting, limit, ticket or initiative.
4. A question the director is to answer, or is answering, isn't counted under Needs you, on the same terms as a blocked build's question (0807). One left with you is. You can still answer any waiting question yourself, and yours stands if it comes first.
5. Each answer is in `decided` in `speck status --json`, `by` the director, with its initiative, question, reason and the options it didn't choose. What each run costs counts once towards the initiative's budget and the weekly total. The brief and the `speck-director` skill cover owners' questions. No test that passed before this change fails.

## Out of scope
- Carrying an answer out: moving limits between initiatives, closing one or setting a ticket ready come in later tickets, each with its own checks in the code.
- Overruling an answer, and showing the director's list in the panel: a later ticket.
- New guidance on how to decide: that section of the skill is replaced by a version that has passed its evaluation.

## Notes
- The limit of five answers in seven days stops an owner and the director starting each other's runs without end, as an answer makes the owner's next round due.
- The nearest code is 0807's: `directorQueue` and `directorBrief` in `scripts/director-run.mjs`, `directorAct` in `scripts/director-answer.mjs`, and `directorBoard` and `directorDecided` in `scripts/director-board.mjs`. Its run record is keyed by ticket id, so an owner's question needs a key that can't be taken for one.
- From 0810: `scripts/owner-questions.mjs` keeps the questions. `update` with `changeWaiting` saves an answer safely while something else writes, and refuses one that isn't waiting. `briefQuestions` and `entryQuestions` say "The user answered" and "Given your answer" for every answer, so a saved answer needs to say who gave it. `waitingQuestions` and `questionsOf` feed Needs you. `speck owner answer` stays the user's only: it goes on refusing the director's run.
- The round's entry is committed, and public in a public repository, so the skill should say the director's reason holds nothing private.
- A run's cost is kept on its ticket now (`recordWatchSpend`), and an owner's question has none. `budgetView` in `scripts/budget.mjs` and `costsOf` in `scripts/weekly-total.mjs` both count an initiative's rounds already, so the cost belongs beside those.
- The director's run has no time limit (a follow-up noted in 0807), so one that hangs holds up every question after it. Give the runs for owners' questions one, as a round has.
- Examples in tests and the skill are made up: this repository is public.
- Made by the owner of initiative "director" in its round of 2026-12-29 07:25 UTC.
- Set ready by the owner of initiative "director" under its standing approval (2026-12-29 08:19 UTC).
- Failing before this build: none
- Self-check: a run past its time limit is ended by the token it was given, never by its process id, which may belong to another program by then; a question you answer while the director runs is no longer reported as waiting for you; and an owner's question waits for a blocked build's even while that build is still ending.
- speck (2026-12-29 08:58 UTC) made draft fix ticket 0813: Keep enough test workers free for a small test run to start on an 8-core machine. Why: 0811's code is written, but its quick test runs gave up four times after about 8 minutes each in the queue without running a test, about 32 of its 38 minutes: this machine shares 7 test workers and speck keeps only 1 back for small runs, while a small run of two or more files needs 2, so when I looked two background full suites (speck's and carbon's) held 6 and 0811 couldn't start on the 1 left, though speck's own rule in scripts/test-workers.mjs says a quick check never waits behind a whole suite. I saw the holders for the current wait only, so the earlier waits may have had other runs in the way too.

## In plain words
When you have the project's director turned on, it now also answers the questions an initiative's owner asks, going by the page you wrote. The owner's next round then starts by itself with the answer and the reason, and always says the director gave it, not you.

You'll see fewer questions under Needs you. `speck status` still lists the ones the director is about to answer, and you can answer first if you want to. A question that needs you to pay, give a password or sign in always comes to you. So does any the director hands over or doesn't manage to answer, with the reason shown beside it.

Each answer appears in the panel's Decided for you list. Keep an eye on that list at first: an answer only tells the owner what to go by and changes no settings or limits, but there's no button to overrule one yet. The director gives one initiative at most five answers in seven days, and then its questions come to you. With the director off, nothing changes.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): approve.

## Delivery log
- Review rounds: 1
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 364,505
- Elapsed since build started: 89 min
- Changed lines: 350 (limit 5000)
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
Follow-ups, none saved to the inbox:
- Small test runs waited over half an hour behind two full suites, though some workers are meant to be kept back for them: with 7 workers, 1 is kept back and a small run needs 2. Skipped as a duplicate of `speck/ideas/2026-12-28-let-small-test-runs-start-beside-whole-suites.md`.
- The panel's Decided for you list shows the director's answers to owners' questions, but not that the director gave them, or why, and its heading says "I went with my recommendation". The ticket leaves the director's list in the panel to a later one.
- The director's runs for blocked builds' questions still have no time limit (noted in 0807), so one that hangs also holds up owners' questions.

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
    "reviewed_sha": "e0f26a1201121867d03cf3f1464280114bd29820",
    "session": "fresh",
    "thread_id": "01a2c132-795f-7e03-8476-338765389296",
    "builder_response": "- Tests run: `speck test --related` with test/director-owner-start-0811.test.mjs test/director-owner-answer-0811.test.mjs test/director-owner-refuse-0811.test.mjs, so those three (the ticket's own) and every existing test file that names a file this branch changed.\n- Where to look: scripts/director-asks.mjs (which questions are the director's, and `decided`), `actOnAsk` in scripts/director-answer.mjs (the two commands and their refusals), `nextAsk`, `askBrief` and the time limit in scripts/director-run.mjs, `readDirectorRuns` in scripts/owner.mjs (costs).\n- Choices the ticket left open: a question is named `<initiative>#<number>`, which can't be a ticket's id. An owner's question waits for every blocked build's question the director is to answer, even one whose build is still ending. Once five answers are given, no run starts and the questions count as the user's until one of the five is over seven days old. An initiative with no owner gets no run, as nobody could act on the answer. A run is stopped at 30 minutes by its token, never its process id. A run that reported no cost makes the weekly total say \"at least\".\n- The skill's \"How to decide\" section is unchanged, as the ticket puts it out of scope.\n- The one `--related` run (5,761 passed, 2 failed) found only that scripts/speck.mjs had gone one line over the repo's 600-line rule. That's fixed, and the output you're given is the run after it, of the ticket's three files with test/split-0078.test.mjs and test/split-0270.test.mjs.\n",
    "seconds": 45,
    "usage": {
      "input_tokens": 363172,
      "cached_input_tokens": 291131,
      "cache_write_input_tokens": 0,
      "output_tokens": 1333,
      "reasoning_output_tokens": 370
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 72041,
      "cached": 291131,
      "write": 0,
      "output": 1333
    },
    "cost_usd": 0.1865251,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-29T09:48:04.934Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "directorQueue, nextAsk and askBrief in scripts/director-run.mjs implement scheduling, priority, committed guidance and the weekly hold. All six AC1 tests in test/director-owner-start-0811.test.mjs passed."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "actOnAsk saves answers and hand-overs; briefQuestions and entryQuestions preserve director attribution. Five AC2 tests passed, covering delivery, failure, timeout and stopping processes by token."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "directorAct authenticates the run and claims its single action. actOnAsk rechecks waiting state and answer limits under the questions lock. All six AC3 refusal and unchanged-state tests passed."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "withDirector in scripts/director-asks.mjs and questionsOf in scripts/owner-questions.mjs exclude director-owned questions from Needs you. Passing AC4 tests cover counting, user answers and panel hand-over reasons; AC3 tests verify that a user's earlier answer stands."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "directorAsksDecided supplies the required metadata. addDirectorRun deduplicates costs consumed by budget.mjs and weekly-total.mjs. Three AC5 tests passed, including documentation command checks. The recorded final run had 166 passes, zero failures and four skips."
      }
    ],
    "findings": [],
    "escalation_question": "",
    "summary": "The director can answer owners' questions, pass its answer and reason to the next owner round, and leave questions with you when needed. The safeguards protect earlier user answers, enforce the answer limit and count run costs once. The reviewed tests pass, and I found no blocking issue."
  }
}
```

</details>
