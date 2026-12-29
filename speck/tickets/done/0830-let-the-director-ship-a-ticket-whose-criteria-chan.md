---
id: "0830"
title: "Let the director ship a ticket whose criteria changed"                # one outcome, no "and"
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
after: []                # ticket ids that must be done first
created: 2026-12-29
started: "2026-12-29T20:09:40.078Z"
waited_seconds: 2407
approved: "2026-12-29T21:41:53.443Z"
finished: "2026-12-29T22:06:00.579Z"

---
# 0830 · Let the director ship a ticket whose criteria changed

**Status:** ✅ done

## Problem
When a build changes its ticket's acceptance criteria, the approved ticket waits for you to ship it, even with the director on. The work that comes after it waits too.

## Outcome
With the director on, an approved ticket held back only because its criteria changed ships by itself once the director and a second agent of another make both agree to it.

## Acceptance criteria
1. While the director acts, an approved ticket that would ship by itself if its criteria hadn't changed first gets one run of a second agent, on another make than the director's. Its brief gives the criteria as set ready and as they are now, the ticket, its latest review and your page, and tells it to argue against shipping: to look for anything the new criteria ask less of, or no longer check. It ends with `speck director let-ship <id> --why="<why>"` or `speck director hand-over <id> --why="<why>"`.
2. If the second agent lets it ship, the director gets one run with the same facts and that agent's reason, and ends with one of the same two commands. Only when both let it ship does the change of criteria stop holding the ticket, and `speck run`'s ship queue ships it. If either hands it over, ends without a command or can't start, or no agent of another make is set up on this machine, it waits for you as today, and `speck status` and the panel give the reason.
3. What both agreed to is those criteria only: if the criteria change again, the ticket is held again and both are asked again. Everything else that stops a ticket shipping by itself still does, `auto_ship`, `auto_ship_risk` and a change to the director's own page included. The code refuses `let-ship`, changing nothing, from anything but the run started for that ticket, and when the ticket is no longer approved or its criteria aren't the ones the run was given.
4. Each ticket let through is in `decided` in `speck status --json` and the panel's Decided for you list once, as the director's, with both reasons and marked as having changed criteria. The review pack still shows what changed, and says who let it ship. The ticket's Notes have a line for each agent's answer.
5. The `speck-director` skill says how to decide this and what the second agent does, and the brief describes the two commands and when such a ticket ships by itself. With the director off, nothing changes. No test that passed before this change fails.

## Out of scope
- An approved ticket held for any other reason, such as a check in the app, being a task, or a risk `auto_ship_risk` leaves out: those stay yours.
- A second agent for the director's other decisions, such as an answer to a build's question that loosens a check: a later ticket.
- Tickets that ship by themselves today after a recorded decision, with `watch: decide` (0802): they get no run.

## Notes
- The user asked for this in the initiative: the director decides whether something goes live, and when a decision loosens how the agents' own work is judged, a second agent of another make argues against it first, and the stricter answer stands. A ticket's criteria are how its work is judged, so every change to them gets the second agent, and nobody has to decide first whether it's a loosening.
- It needs nothing from 0827, 0828, 0829 or 0831, so it waits for none of them. 0831 is being built beside it and may replace section 3 of the director's skill word for word with a version that sat the exam, checked by a test: put this ticket's guidance in another section, and leave section 3 alone.
- 0821 has shipped. The director's own runs are told apart by `SPECK_DIRECTOR_RUN` and the record in `run.director.json`, which `directorAct` in `scripts/director-answer.mjs` checks first. The second agent's run needs the same proof of which run it is, and mustn't pass for the director's, nor the director's for it.
- `autoShipWhyNot` in `scripts/ship.mjs` lists what holds a ticket, and its `criteria` argument is this hold: a run is due when that's the only reason. `criteriaHeld` and `criteriaDecided` in `scripts/criteria-changed.mjs` decide it, while `statusData` in `scripts/speck.mjs` and `scripts/pack.mjs` work it out for themselves, so change them together. `scripts/ship.mjs` is at its limit of 600 lines.
- Tie the agreement to the text of the criteria, not to a commit: merging the base branch in before the ship mustn't undo it. `criteriaChange` already compares text.
- A line in the Notes can't be what lets a ticket ship, as a build writes its own ticket's Notes. Keep the agreement in the main checkout's run records, written by the two commands.
- `receiptWhyNot` and the ship queue's check for anything new since its last try (`foremanOnly`) look at the branch's commits: check that the two Notes lines upset neither.
- Another make: the director runs on `foremanAgentOf`'s agent. Use the `reviewer` setting's agent when it's another make, and otherwise `codex` or `claude`, whichever the director isn't. The same company's models through another tool aren't another make.
- `directorQueue` in `scripts/director-run.mjs` starts one run at a time, for a blocked question or an owner's. These come after both. Its state names a run by the ticket's id, so these need a name of their own, as one ticket can have a question and later this.
- The idea note `speck/ideas/2026-12-29-let-the-director-s-answer-cover-a-criteria-change.md` asks whether the director's answer to a build's question should be enough to ship changed criteria. This ticket says no: these two runs decide it.
- Examples in tests are made up: this repository is public.
- Made by the owner of initiative "director" in its round of 2026-12-29 19:00 UTC.
- Set ready by the owner of initiative "director" under its standing approval (2026-12-29 20:08 UTC).
- Failing before this build: none
- Self-check: the queue no longer starts a run again from a board read before the last run ended, stops a run at its time limit once, and puts each agent's reason in a sentence of its own in the panel.
- speck (2026-12-29 20:59 UTC) told you: Nothing is broken in this build. About 20 of its 49 minutes went on waiting for a turn to run its tests: it gave up twice after 8 minutes, then waited about 5 more. The second time, ticket 0813's tests and a full test run held 6 of the machine's 7 test workers. Another 10 minutes went on a run of all 646 related test files that the build's shell cut off at its time limit; run again in five parts, they all passed in about 5 minutes. 0813, which has since shipped, is meant to keep workers free for small runs like these, so that wait should be rarer. The build has now finished its work and ended, but it isn't reviewed yet: the Codex reviewer is at its usage limit until 21:38 UTC, and speck run should carry it on after that. Why: The build's log shows the two waits that gave up, the cut-off run and the later passes with their times, and its last message says the review is waiting for the Codex limit to reset.

## In plain words
When a build changes what its own ticket is judged by, the approved ticket used to wait for you to ship it. With the project's director on, two agents now look at it first. A second agent, running on another company's model than the director, argues against shipping. If it finds nothing you'd miss, the director decides. Only when both agree does the ticket ship by itself. If either has doubts, or something goes wrong, it waits for you as before, with the reason.

To see it, open such a ticket in the panel: it shows what changed, whether the two agents are still deciding, and what each said. Tickets they let through are in Decided for you, with both reasons, and the review pack says who let it ship.

Worth knowing: you need two agents from different companies set up on this machine, such as Claude and Codex. If speck can't tell whose model an agent runs on, it doesn't count that agent as different, and the ticket waits for you. Their agreement covers only the exact wording they saw, so another change means both are asked again. Turning the director off stops all of this.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): changes requested: F1 makeOf() treats a custom provider's user-chosen name as its model's make when the model and host are unrecognised.
Round 2 (codex): approve.

## Delivery log
- Review rounds: 2
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 607,725
- Elapsed since build started: 92 min
- Changed lines: 403 (limit 5000)
Follow-ups, none saved to the inbox:
- `speck test --related` chose 646 test files here and couldn't finish within the shell's 10-minute limit, so the rest were run in parts with `speck test --files`. Close to speck/ideas/2026-10-15-let-a-build-s-full-suite-run-past-ten-minutes.md, which was dropped.
- Known limit: a ticket left with the user because no agent of another make was set up isn't asked about again when one is set up later, unless its criteria change. It still ships from its review pack.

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
    "reviewed_sha": "9b3bdfc54e3d3a4683d2f40e4cdd75a5d2d33446",
    "session": "fresh",
    "thread_id": "01a2c3be-2033-7f50-8ad8-6de103ebaa04",
    "builder_response": "- Tests run: test/director-ship-0830.test.mjs test/director-ship-agreed-0830.test.mjs test/related-0696.test.mjs (this output, on the reviewed commit).\n- Before that, `speck test --related` chose 646 existing files. My shell's 10-minute limit cut that run off after about 477 of them, with one failure, test/related-0696.test.mjs (my test helper imported scripts/ship-queue.mjs, now fixed). The files it hadn't reached, that one and the panel's decided-list tests then ran with `speck test --files` in five parts, and all passed.\n- Pictures of the panel, light and dark, are kept with the review pack.\n",
    "seconds": 62,
    "usage": {
      "input_tokens": 445700,
      "cached_input_tokens": 371364,
      "cache_write_input_tokens": 0,
      "output_tokens": 2078,
      "reasoning_output_tokens": 645
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 74336,
      "cached": 371364,
      "write": 0,
      "output": 2078
    },
    "cost_usd": 0.2065884,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-29T21:40:08.062Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "changes_requested",
    "criteria": [
      {
        "id": 1,
        "status": "fail",
        "evidence": "director-ship-run.mjs supplies the required brief and sequencing, covered by the passing AC1 tests. However, agent-make.mjs makeOf() can classify two aliases for the same model endpoint as different makes; see F1."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "director-run.mjs, director-ship-act.mjs and director-ship.mjs implement the two answers and handovers. Passing AC2 tests exercise shipping only after both answers, missing commands, failed starts, unavailable agents, timeouts and displayed reasons."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "criteriaKey(), actOnShip() and letShip() bind agreement to criteria text and validate the active run. Passing AC3 tests cover changed criteria, merge preservation, other shipping holds, wrong tokens, repeated commands and changed approval status."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "shipsDecided(), criteriaChangedLines(), actOnShip() and panel-popups.js expose both reasons and record Notes. Passing AC4 tests cover status, the panel, both review packs and Notes."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "The director skill's section 4 describes both agents' decisions; docs/brief.md describes both commands and automatic shipping. Passing AC5 tests cover command documentation and director-off behaviour. The recorded test output confirms 174 passes, four skips and no failures."
      }
    ],
    "findings": [
      {
        "id": "F1",
        "severity": "blocking",
        "file": "scripts/agent-make.mjs:23",
        "issue": "makeOf() treats a custom provider's user-chosen name as its model's make when the model and host are unrecognised. I reproduced this with two valid providers named 'Primary gateway' and 'Review gateway', both pointing at https://gateway.example.com/anthropic with model 'production'. They receive different makes, and secondAgent() selects Review gateway for Primary gateway's director. Both runs therefore can use exactly the same model while satisfying the supposed different-make safeguard.",
        "suggested_fix": "Return an unknown make when the underlying model maker cannot be established, rather than using the provider alias. Only select agents with a known different make; otherwise leave shipping with the user. Add a regression test using differently named providers pointing at the same endpoint and opaque model name.",
        "state": "open"
      }
    ],
    "escalation_question": "",
    "summary": "The two-agent shipping flow and its safeguards are well covered by passing tests. One safeguard needs fixing: two names for the same model service can count as independent makes, allowing automatic shipping without the required independent check."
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
    "reviewed_sha": "c00c9a31eb3d5af5d6c6ab449ad56307c6463b96",
    "session": "continued",
    "thread_id": "01a2c3be-2033-7f50-8ad8-6de103ebaa04",
    "builder_response": "- Tests run: test/director-ship-0830.test.mjs test/director-ship-agreed-0830.test.mjs\n- F1: fixed. makeOf() in scripts/agent-make.mjs no longer falls back to the provider's name. A provider's make comes only from its model's name, or from an address at Anthropic or OpenAI; otherwise, or when the name points to more than one make, it's null. secondAgent() leaves the ticket with the user when the director's make is unknown, and never picks an agent whose make is. The new regression test has two differently named providers at one address with the model 'production'. A few more makers are recognised by model name (such as Qwen and Mistral), so those providers still count, and the brief says an unknown maker doesn't.\n",
    "seconds": 18,
    "usage": {
      "input_tokens": 604977,
      "cached_input_tokens": 524629,
      "cache_write_input_tokens": 0,
      "output_tokens": 2748,
      "reasoning_output_tokens": 645
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 6012,
      "cached": 153265,
      "write": 0,
      "output": 670
    },
    "cost_usd": 0.0340505,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-29T21:41:43.188Z"
  },
  "verdict": {
    "round": 2,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "shipRun(), shipBrief() and secondAgent() implement the second-agent selection and adversarial brief. Passing AC1 tests cover sequencing, model and effort, required facts and commands, and rejection of unknown makers, including the two-gateway regression."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "directorQueue(), actOnShip() and shipBoard() require both answers and retain handover reasons. Passing AC2 tests cover shipping after agreement, handovers, missing commands, failed starts, unavailable agents and timeouts, with status and panel explanations."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "criteriaKey(), letShip() and actOnShip() bind agreement to criteria text and validate the active run. Passing AC3 tests cover changed criteria, base merges, other shipping holds, invalid tokens, repeated commands and tickets no longer approved."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "shipsDecided(), criteriaChangedLines(), actOnShip() and panel rendering preserve both reasons and the changed-criteria marker. Passing AC4 tests cover one agreement entry, both review packs, Notes and the panel's Decided list."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "The director skill's section 4 explains both roles, and docs/brief.md describes the commands and shipping conditions, including unknown makers. Passing AC5 tests cover command facts and director-off behaviour. The latest recorded run has 169 passes, four skips and no failures."
      }
    ],
    "findings": [
      {
        "id": "F1",
        "severity": "blocking",
        "file": "scripts/agent-make.mjs:23",
        "issue": "Custom provider aliases previously counted as different model makes even when both pointed at the same model endpoint. The provider-name fallback has been removed; unknown makers now return null and cannot establish independence.",
        "suggested_fix": "Implemented and covered by the passing regression test using two differently named gateways with the opaque model name 'production'.",
        "state": "resolved"
      }
    ],
    "escalation_question": "",
    "summary": "The independence safeguard is fixed. Changed-criteria tickets now require both agents' agreement, retain the other shipping safeguards and show both reasons. All criteria pass, with no blocking findings remaining."
  }
}
```

</details>
