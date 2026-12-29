---
id: "0810"
title: "Let an initiative's owner ask a question in its round"                # one outcome, no "and"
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
after: []                # ticket ids that must be done first
created: 2026-12-29
started: "2026-12-29T07:26:03.810Z"
approved: "2026-12-29T07:50:45.223Z"
finished: "2026-12-29T08:18:05.228Z"

---
# 0810 · Let an initiative's owner ask a question in its round

**Status:** ✅ done

## Problem
An owner that needs a decision from you can only mention it in its round's note, as in "two things need the user". Nothing counts it, there's nothing to answer, and the owner never hears back, so its work waits until you happen to read the note.

## Outcome
An owner can ask you a question, and its next round starts with your answer.

## Acceptance criteria
1. In a round, `speck owner ask "<question>" --recommended="<option>" --options="<another>; <another>" --why="<why>"` saves a question for that round's initiative, with a number that's never used again there. `--needs-person` marks one that needs paying, a password or signing in as you. It's refused, saving nothing: outside a round, without a recommendation, a reason or at least one other option, or while three of the initiative's questions wait for an answer. `speck owner withdraw <number>` in a round takes back a waiting question of that initiative.
2. Each waiting question of an active initiative counts under Needs you wherever that's counted (the status word, the panel and the bridge). `speck status` and the panel's Needs you list show it with its initiative, options, recommendation, reason and the command that answers it. `speck status --json` gives the same facts.
3. `speck owner answer <initiative> <number> "<answer>"` saves your answer, one of the options or your own words, and the question stops waiting. It's refused, changing nothing, from an owner's round, the director's run, the watch agent's run or a build `speck run` started, and for a question that isn't waiting.
4. An answer makes the initiative's next round due, still held by its hours, its budget and the weekly total as any round is. The round's brief gives every waiting question, and every answer no finished round has been given yet. A round that fails, times out or meets a usage limit leaves them for the next one. The round's entry in the initiative's file lists what it asked, what it withdrew and the answers it was given.
5. The `speck-owner` skill says when to ask: only for a decision that's outside what the owner may do and that its work waits on, never for one it can make itself. It also says an answer lifts none of the refusals a round has. The brief names the three commands. No test that passed before this change fails.

## Out of scope
- The director answering these questions: 0811.
- Answering from the panel, which shows the command to run.
- Carrying an answer out, such as changing a limit or closing an initiative: you still do that, until the director can.
- A blocked build's question, which stays on its ticket.

## Notes
- Works the same with the director on or off: it's useful before the director answers anything.
- The questions belong with the owner's other records in `speck/.cache/owners/` (`scripts/owner.mjs`), which git ignores. The round's entry is what's committed, and it's public in a public repository, so the skill should say a question must hold nothing private.
- The nearest code: `cmdNote` in `scripts/owner-round.mjs` for a command only the running round may use, `ownerBrief` and `roundEntry` there, `dueBy` in `scripts/owner.mjs`, `notTheUser` and `cmdOwner` in `scripts/owner-ready.mjs`. For Needs you: `foremanView` and `foremanLines` in `scripts/foreman.mjs` and `projectSummary` in `scripts/panel-summary.mjs`. A row there that has no ticket already exists: the main checkout that isn't a work tree (0749).
- Keep the options as a list, read as a blocked question's `Other options:` is (`scripts/question-facts.mjs`), so 0811 can hold the director to them.
- Put it in a module of its own: several of these files are near the 600-line limit (0078).
- Examples in tests and the skill are made up: this repository is public.
- Made by the owner of initiative "director" in its round of 2026-12-29 07:25 UTC.
- Set ready by the owner of initiative "director" under its standing approval (2026-12-29 07:25 UTC).
- Failing before this build: none
- Self-check: a question record with parts missing no longer stops `speck status`, and an open panel now hears of a question asked or answered without waiting for its next check.

## In plain words
An initiative's owner can now ask you a question when its work waits on a decision that's yours. The question counts under Needs you in `speck status`, the panel and All projects, with the options, the one the owner recommends, why, and the command that answers it. You answer with one of the options or in your own words, and the owner's next round starts with your answer.

To see it, wait for an owner to ask something, then look at the top of `speck status` or at Needs you under Build in the panel. Copy the command shown there, put your answer in it and run it. The question goes from the list, and the owner's next round becomes due, within the hours and budget you've set.

Worth knowing: a question and its answer are both written into the initiative's page, which is committed, so put nothing private in an answer to a public project. Your answer tells the owner what you decided, but doesn't carry it out: if it means changing a setting, you still do that. An owner can have at most three questions waiting at once.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): approve.

## Delivery log
- Review rounds: 1
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 215,776
- Elapsed since build started: 25 min
- Changed lines: 349 (limit 5000)
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
- Follow-ups: none for the inbox. A round that starts with an answer, fails, and has neither `owner.after_ship` nor `owner.every` set waits for you to start the next one, which `speck status` says.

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
    "reviewed_sha": "19eb48d25cf925ada8b02a10dde9b4410a760db1",
    "session": "fresh",
    "thread_id": "01a2c0c7-31bb-7723-b1aa-0c959c93a38e",
    "builder_response": "- Tests run: `speck test --related test/owner-questions-0810.test.mjs` once (613 files, 5,770 tests): one failed because of this change, test/initiatives-0788.test.mjs, as `questions` was always in the JSON. It is now left out when none wait, and that test is unchanged. Then, for the output given here: test/owner-questions-0810.test.mjs test/initiatives-0788.test.mjs, with the files in `commands.checks`.\n- The store and what shows a question are in `scripts/owner-questions.mjs`; the three commands are in `scripts/owner-ask.mjs`. They're two modules because `foreman.mjs` and `owner.mjs` import the first, and importing the commands there made an import cycle.\n- A waiting question counts whether or not `speck run` is on, as criterion 2 says each one counts wherever Needs you does, and a round can be started by hand with it off.\n- A round that fails with an answer isn't started again at once: the answer waits for the next round otherwise due, so a round that keeps failing doesn't loop.\n- The panel's row was checked in a real browser in both looks; the pictures are with the review pack.\n",
    "seconds": 27,
    "usage": {
      "input_tokens": 214755,
      "cached_input_tokens": 153899,
      "cache_write_input_tokens": 0,
      "output_tokens": 1021,
      "reasoning_output_tokens": 184
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 60856,
      "cached": 153899,
      "write": 0,
      "output": 1021
    },
    "cost_usd": 0.1473119,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-29T07:50:36.410Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "scripts/owner-ask.mjs validates round access, required parts and the three-question limit before saving. Numbering retains answered and withdrawn records. The five AC1 tests passed and exercise these refusals, numbering and withdrawal."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "foremanView and foremanLines count and describe active initiatives' waiting questions; projectSummary supplies bridge facts, and ownerQuestionRows renders the panel list. Passing AC2 tests cover counts, status JSON, inactive initiatives, panel rendering and cache-change notifications."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "owner-ask.mjs answer uses notTheUser before updating and changeWaiting rejects questions already answered or withdrawn. Both AC3 tests passed, covering options, free text, all four forbidden agent contexts and unchanged records on refusal."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "ownerDue and ownerQueue schedule new answers through existing hours, budget and weekly-total gates. forRound supplies waiting questions and undelivered answers; runRound marks answers given only after an ok result and records question activity in roundEntry. Four passing AC4 tests exercise scheduling, budget holds, failed/limited/timed-out rounds, delivery once and answers arriving during a round."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "skills/speck-owner/SKILL.md section 2 restricts questions to decisions outside the owner's authority that hold up its work, prohibits private details and states that answers lift no refusals. docs/brief.md names all three commands, covered by the passing AC5 command-fact test. Reported verification: 177 passed, zero failed, four skipped."
      }
    ],
    "findings": [],
    "escalation_question": "",
    "summary": "Owners can ask questions, users can answer them, and subsequent rounds receive those answers. Waiting questions appear consistently under Needs you. The tests exercise the main behaviour and refusal paths; I found no blocking issue."
  }
}
```

</details>
