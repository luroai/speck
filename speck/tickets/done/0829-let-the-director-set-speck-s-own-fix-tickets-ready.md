---
id: "0829"
title: "Let the director set speck's own fix tickets ready"                # one outcome, no "and"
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
after: ["0828"]                # ticket ids that must be done first
created: 2026-12-29
started: "2026-12-30T06:14:05.901Z"
approved: "2026-12-30T06:43:22.379Z"
finished: "2026-12-30T06:55:02.652Z"

---
# 0829 · Let the director set speck's own fix tickets ready

**Status:** ✅ done

## Problem
When speck's watch agent finds something broken outside the ticket it's looking into, it writes a draft fix ticket with only the problem filled in. You have to write the rest and set it ready. Until you do, the fault goes on slowing other builds, as 0813's did.

## Outcome
With the director on, a complete fix ticket the watch agent wrote is set ready when the director agrees it's worth building.

## Acceptance criteria
1. `speck watch fix` also takes `--outcome` and one or more `--criterion`, and writes them in the draft. When they're given, the draft must pass the ready check, or the command is refused, saying why, and no ticket is made. Without them it makes the draft it makes today. The `speck-watch` skill says to give them, and what a testable criterion is.
2. While the director acts, each draft made with them after this ships gets one director's run, once no question waits for one. Its brief gives the draft, the ticket the watch agent was looking into and your page. The run does one of two things: `speck director ready <id> --why="<why>"` sets the draft ready on the base branch, with a line in its Notes saying the director did it and why, committed alone. `speck director hand-over <id> --why="<why>"` leaves it a draft, and `speck status` shows the reason with it.
3. The code refuses to set it ready, changing nothing, when the ticket isn't that run's draft, has changed since the watch agent wrote it, fails the ready check or is high risk; when the weekly total holds new work; and when the director has set five of these ready in the last seven days.
4. Each one set ready is in `decided` in `speck status --json` and the panel's Decided for you list once, as the director's, with its reason. With the director off, or once its run ends without doing either, the draft waits for you as today.
5. The rule on who may set a ticket ready names this exception wherever speck gives it: `AGENTS.md`, the section `speck init` writes, the skills and the brief, whose commands table gains `speck director ready`. No test that passed before this change fails.

## Out of scope
- Drafts made without an outcome and criteria, and drafts you or a build wrote: they stay yours.
- The fix tickets `speck run` writes for a failing full suite, which it already sets ready itself.
- What ships: `auto_ship` and the review decide that as they do today.

## Notes
- The user asked for this on 29 December 2026, as the second of three things to add before the release, and named 0813 as one that waited for them.
- Why the watch agent writes the criteria and not the director: it's the one that looked into the fault, and the director then judges a draft it didn't write.
- After 0828, which changes the same files, and 0821, which sets an owner's draft ready on the director's word. Share 0821's checks, its Notes line's shape and its commit rather than copy them. This line must not count towards any owner's `owner.max_per_week`.
- `makeFixTicket` in `scripts/foreman-agent.mjs` writes the draft, and the watch agent's saved action has its `fix_id`: that, not the ticket's `type`, says the watch agent wrote it. That file is at its limit of 600 lines, so new code goes in another.
- The limit of five a week stops a loop, where a slow build leads to a fix ticket whose own build is slow. It matches the five answers the director may give one initiative.
- `makeFixTicket` gives the draft priority 0, so once ready it builds before everything else. The brief should tell the director so.
- 0821 has `speck set <id> status ready` refused from the director's and the watch agent's runs (`checkUserReady` in `scripts/owner-ready.mjs`). That stays, and so does the one exception there: a build may set a fix ticket for a broken base branch ready.
- 0828 shows how to add a kind of run: a name of its own (`stuckName` in `scripts/director-stuck.mjs`), what starts it in `scripts/director-stuck-run.mjs`, what it does in `scripts/director-stuck-act.mjs`, and one line each in `directorQueue` and `directorAct`. Give this one a name of its own too, and the same time limit. It goes after owners' questions and before changed criteria. Its cost goes on the fix ticket, and must count towards the weekly total. 0828 has shipped as described here. In `scripts/director-run.mjs`, `check` applies the time limit only to the kinds of run it names, `finish` puts the cost on the ticket it works out from the run's name, and `named` words the log lines, so each needs this kind too.
- 0828 also has `takeAskFacts` in `scripts/watch-ask.mjs` read the flags of `speck watch ask`. `--criterion` can be given more than once, and the new flags must be refused with any action but `fix`. A run looking into a build that's still going may use `fix` too. `foremanBrief`, the command's usage line and what it prints once the draft is made all describe `fix`, so bring all three into line.
- Tell a draft that has changed by a fingerprint of its text, as `readyArg` and `cantReady` in `scripts/director-ready.mjs` do. Like `setReady` there, run the ready check again with the director's reason in the Notes, and change nothing if the commit fails.
- One run for each draft, ever: one you've put back to draft after the director set it ready is yours, and isn't given to it again. It still counts towards the five.
- Section 3 of the director's skill is word for word the version that passed the exam, and a test fails when they differ (0831). Put this ticket's guidance in another section. The skill's description says what the director is started for, so it needs this too, as do its Rules, which say it never sets a ticket ready apart from a draft a question names, and the `director` setting's explanation in `templates/config.yml`.
- Examples in tests are made up: this repository is public.
- Made by the owner of initiative "director" in its round of 2026-12-29 17:03 UTC.
- Set ready by the owner of initiative "director" under its standing approval (2026-12-30 06:13 UTC).
- Failing before this build: none
- Self-check: added a test that runs `speck director ready` and `hand-over` as commands, in the run and outside it.

## In plain words
When speck looks into stuck or slow work and finds something else broken, it can now write a complete fix ticket, saying what will be true once it's fixed and how to check it. If you've turned the project's director on, the director reads that ticket and either sets it ready, so it gets built, or leaves it for you with a reason.

To see it, look at Decided for you in the panel: each ticket the director set ready is listed there with its reason. The ones it left to you show the reason under the ticket in speck status.

Worth watching: these fixes are built before all other work. The director can set five ready in any seven days, never a high-risk one, and none while your weekly total is used up. A ticket gets one look only, so one you put back to a draft stays yours. With the director off, nothing changes.


## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): approve.

## Delivery log
- Review rounds: 1
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 465,732
- Elapsed since build started: 29 min
- Changed lines: 409 (limit 5000)
Follow-ups:
- Steady "0384 AC2: a round that finished before the wait command ran is printed then, and only once", which failed once under load in this build's related run: saved to the inbox as `speck/ideas/2026-12-30-steady-the-0384-finished-round-test.md`.
- The panel's Plan doesn't show the director's reason on a draft it handed over; `speck status` does. Not saved, as this ticket asked only for `speck status`.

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
    "reviewed_sha": "711290334713288faefc6d8cea02ed76315f9b1a",
    "session": "fresh",
    "thread_id": "01a2c5af-7731-7080-ad7e-ccbf30b304af",
    "builder_response": "- Tests run: test/director-fix-0829.test.mjs test/director-fix-refuse-0829.test.mjs test/review-wait-0384.test.mjs (the output given). Before that, once, `speck test --related` with the first two, which ran every test file naming a changed file: 4,775 tests, 4,769 passed, 5 skipped, 1 failed. The failure was \"0384 AC2: a round that finished before the wait command ran is printed then, and only once\" (exit 12 instead of 10), a timing race while the machine was busy. This branch changes nothing it tests, and it passed in the rerun given here.\n- Order of runs: a fix ticket's run is started after questions as 0830's is, so a question that can't have a run yet (its build or its owner's round is still running) doesn't hold it.\n- While the weekly total holds new work, or five have been set ready in seven days, no run starts, as it could only hand over: the draft keeps its one run for when there's room, and `speck status` says so.\n- No pictures: the panel's Decided for you list shows a new entry in its existing layout.\n",
    "seconds": 41,
    "usage": {
      "input_tokens": 464528,
      "cached_input_tokens": 376727,
      "cache_write_input_tokens": 0,
      "output_tokens": 1204,
      "reasoning_output_tokens": 232
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 87801,
      "cached": 376727,
      "write": 0,
      "output": 1204
    },
    "cost_usd": 0.2253147,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-30T06:43:01.482Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "scripts/watch-fix.mjs parses repeated criteria, validates complete drafts and removes refused tickets. Passing AC1 tests cover flags, validation, legacy drafts and running builds. The watch skill explains testable criteria."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "director-fix-run.mjs supplies the draft, source ticket and committed page. director-run.mjs queues it after questions and records each attempt. Passing AC2 tests cover command authorisation, isolated commits, hand-over reasons, ordering and cost accounting."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "director-fix.mjs checks the run target, fingerprint, draft status, risk, ready check, weekly spending and five-ticket limit. commitReady rechecks the reason and restores the ticket on commit failure. Passing refusal tests exercise these safeguards."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "fixesDecided feeds statusData and the existing panel list. Passing AC4 tests verify one director entry with its reason, director-off behaviour, unsuccessful runs, timeouts and no reconsideration after returning a ticket to draft."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "AGENTS.md, install.mjs, relevant skills and docs/brief.md name the exception; the brief includes director ready. Passing AC5 tests check these facts. Reported final run: 179 passed, 4 skipped, no failures; the earlier timing failure passed on rerun."
      }
    ],
    "findings": [],
    "escalation_question": "",
    "summary": "Complete fix drafts written by the watch agent can now receive one director decision, with spending, risk and frequency limits enforced. The tests exercise the commands, refusal paths and panel entry. No blocking issues found."
  }
}
```

</details>
