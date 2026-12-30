---
id: "0828"
title: "Let the director answer speck's questions about stuck work"                # one outcome, no "and"
status: reviewing            # draft | ready | building | reviewing | blocked | approved | done | cancelled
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
started: "2026-12-29T21:53:51.410Z"

---
# 0828 · Let the director answer speck's questions about stuck work

**Status:** 🔍 reviewing

## Problem
When a build stops partway or a ship is refused, speck's watch agent looks into it, and when it's unsure it asks you. The director answers builds' and owners' questions but never these, so with it on, stuck work still waits until you look.

## Outcome
With the director on, a question speck asks about stuck work is answered by the director, or handed to you with a reason.

## Acceptance criteria
1. `speck watch ask` takes `--recommended`, `--options` and `--needs-person`, meaning what they mean in `speck owner ask`. They're kept with the question, and shown with it in the ticket's Notes, `speck status` and the panel. A question asked without them is still taken, and waits for you as today. The `speck-watch` skill says to give them.
2. While the director acts, each such question with options about a ticket that isn't blocked gets one director's run, after any blocked build's question and before any owner's. Its brief gives the question, the options, why the work stopped, the end of the log, the ticket and your page. The question doesn't count under Needs you until the director hands it over or its run ends without an answer. Then it does, with the reason, and you can answer or dismiss it as today.
3. The director's answer is one of the options. It's noted in the ticket's Notes with its reason, and `speck run` then does what it does with your answer: resumes the build with it or, for an approved ticket `auto_ship` covers, ships it again once. For such a ticket, shipping it again is the only option the director may choose.
4. The code refuses the director's answer, changing nothing, when the question needs a person, has been answered or dismissed, or its ticket has moved on; when the option may let the ticket past the size limit; and once the director has given three answers on that ticket, those to its build's questions included. The director still can't use `speck answer` or `speck dismiss`.
5. Each answer is in `decided` in `speck status --json` and the panel's Decided for you list once, as the director's, with the question, its reason and the other options. Wherever speck says who answered the question, it names the director, not you. The `speck-director` skill says how to answer one. No test that passed before this change fails.

## Out of scope
- A question about a check in the running app: its ticket is blocked, and the director can't look at an app, so it stays yours.
- Setting speck's draft fix tickets ready: the next ticket.
- What the watch agent may do itself, and when it looks into a stop.

## Notes
- The user asked for this on 29 December 2026, as the first of three things to add before the release.
- After 0821, which changed the same commands and skill. Read what it built first.
- Section 3 of the director's skill is word for word the version that passed the exam, and a test fails when they differ (0831). Put this ticket's guidance in another section.
- 0830 added a third kind of run, for an approved ticket whose criteria changed, after every question. It names its runs `<id>:second` and `<id>:director` (`shipName` in `scripts/director-ship.mjs`), and `directorAct` in `scripts/director-answer.mjs` sends each kind of run to its own code. Follow both for this one, with the same time limit.
- `foremanAction` in `scripts/foreman-agent.mjs` saves the question, `agentView` there lists those still waiting and says what became of each, and `foremanReply` in `scripts/foreman-answer.mjs` takes your answer. Share its checks and its claim file rather than copy them, so that when you and the director answer at the same moment, only one answer counts.
- A trap: `foremanReply` ships an approved ticket again whatever the answer says, so an option such as "leave it for now" would ship it. That's why criterion 3 allows only one option there.
- `directorQueue` in `scripts/director-run.mjs` tells an owner's question from a ticket's by its `#`. These need a name of their own, as one ticket can have both a build's question and one of these over time.
- `directorAnswers` in `scripts/director-board.mjs` reads the Notes lines that count towards the three answers, and `went_with` and `lastChoice` in `scripts/foreman-took.mjs` read them too: check that a line for one of these reads properly in each.
- `scripts/foreman-agent.mjs` is at its limit of 600 lines, so new code goes in another file.
- Examples in tests are made up: this repository is public.
- Made by the owner of initiative "director" in its round of 2026-12-29 17:03 UTC.
- Set ready by the owner of initiative "director" under its standing approval (2026-12-29 21:53 UTC).
- Failing before this build: none
- Merged main after 0830 shipped, before writing the parts that build on it.
- Self-check: an answer counts only while the build is as it was when speck asked, so the question now keeps the branch's commit and the build's session, and the answer is dropped if the build has been carried on before speck run gets to it. An approved ticket whose ship was refused no longer waits at Ship while the director is to answer. A question whose saved time can't be read is left to the user rather than holding up the owners' questions, and the panel shows the options on a ticket whose build ended before it started too.
- The related tests ran as `speck test --files` in parts, not one `--related` run, which would have outlasted the shell's time limit: the same files `--related` chose. One failed (0434 AC5, the panel), because of this change, and is fixed.
- speck (2026-12-29 22:43 UTC) told you: I found nothing broken: the change is written and committed, and the build is mostly waiting for a turn to run its tests. About 39 of its 49 minutes went on four rounds of test runs, each cut off or finished at about 10 minutes. In the last round, none of its eight parts got to start. The machine shares 7 test workers and each part needs at least 3, but the full test run on main held 2 and ticket 0827's tests held 3, with a ship in the carbon project also in line. Earlier, carbon's tests held 4 to 6. Splitting the tests into smaller parts hasn't helped, as each part still needs 3 workers. The build is still going and should get its turn as those runs finish, but it could take a while yet, and it still has its review to come. Why: The build's log shows the four rounds from 22:03 to 22:42 UTC and which runs held the test workers, the parts that did finish had no failed tests, and the output of the full run on main and of another test run was still growing at 22:42 UTC.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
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
    "reviewed_sha": "5eeaa956d50d858e0588bdf7e6ec9a5a1a4fa9f6",
    "session": "fresh",
    "thread_id": "01a2c450-7e7e-7632-816d-8f5ae3381773",
    "builder_response": "- Tests run: test/director-stuck-0828.test.mjs test/director-stuck-answer-0828.test.mjs test/panel-0434.test.mjs (this output, with the repo-wide checks).\n- Before that, the 636 files `speck test --related` chooses for this branch ran as `speck test --files` in parts, as one run would have outlasted the shell's time limit. All passed but one, 0434 AC5 in test/panel-0434.test.mjs, broken by this change: the panel draws the question of a ticket that hasn't started in a second place, which I had missed. It's fixed, has a test of its own, and passes in this output. main was merged in twice (0830 and then 0827) while they ran, so some parts ran before the second merge.\n- docs/brief.md is unchanged on purpose: AGENTS.md rule 5 allows a change only for a command or setting added or removed, or a change to the workflow, and this adds flags to an existing agent-only command. The two skills, the `director` setting's explanation and templates/config.yml are updated.\n- A question recording an option but marked as needing a person still gets its one run, as criterion 2 says each such question does: the brief says speck would refuse any answer, so the director hands it over with a reason.\n",
    "seconds": 62,
    "usage": {
      "input_tokens": 500966,
      "cached_input_tokens": 406407,
      "cache_write_input_tokens": 0,
      "output_tokens": 2000,
      "reasoning_output_tokens": 820
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 94559,
      "cached": 406407,
      "write": 0,
      "output": 2000
    },
    "cost_usd": 0.2497587,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-30T00:20:00.709Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "changes_requested",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "watch-ask.mjs parses and formats the flags; foremanAction saves them. Passing AC1 tests exercise Notes, status, panel display and questions without flags."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "directorQueue places stuckRun between blocked-build and owner questions. stuckBrief supplies the required context; withDirectorAsks handles waiting and handover. Passing AC2 tests cover priority, one run, timeout and Needs you."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "actOnStuck validates the option and uses settleAsk; foremanAgentQueue carries out the reply once. Passing AC3 tests cover resume and the restricted reship option."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "cantAnswerStuck checks person requirements, movement and combined answer counts; actOnStuck checks size limits. settleAsk shares the user's claim file. Passing AC4 tests exercise refusals and unchanged state."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "stuckCalls feeds directorDecided through statusData, preserving attribution and options for the panel's existing Decided rendering. Section 5 of speck-director documents the commands. All reported tests passed."
      }
    ],
    "findings": [
      {
        "id": "F1",
        "severity": "blocking",
        "file": "docs/brief.md",
        "issue": "The brief still describes the director as answering only blocked builds' and owners' questions. This change adds a workflow in which watch questions go to the director, disappear from Needs you temporarily, and can cause another ship attempt. AGENTS.md rule 5 requires updating the brief when a ticket changes the workflow; the builder's explanation considers only whether commands or settings were added.",
        "suggested_fix": "Update the director workflow passage to describe stuck-work questions, their queue priority, handover behaviour, shared three-answer limit and restricted reship choice. Keep the update factual and within this ticket's scope.",
        "state": "open"
      }
    ],
    "escalation_question": "",
    "summary": "The implementation and reported tests support the requested behaviour, including safeguards against duplicate and stale answers. Before merge, update the product brief so it accurately explains this new automated decision workflow, as the repository instructions require."
  }
}
```

</details>
