---
id: "0794"
title: "Let an initiative's owner set its own tickets ready"                # one outcome, no "and"
status: done            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 2              # 1 (highest) to 5, or 0 on a fix ticket
size: M                  # S | M  (L is never ready; split it)
risk: low                # low | high (auth, payments, data deletion, migrations, infra, secrets)
kind: code               # code | task (what the build does: changes the project's code, or does a task and leaves its result in outputs/)
type: ""                 # blank | bug (a ticket that fixes a defect) | fix (fixes a broken base branch, at priority 0)
level: ""                # blank: no level, so the settings decide. Otherwise one of the levels in speck/config.yml, such as quick, balanced or deep
stream: ""               # blank: no work stream. Otherwise the id of one listed under streams: in speck/config.yml
initiative: ""           # blank: no initiative. Otherwise the id of an active one in speck/initiatives/
builder: ""              # blank: the builder your settings give when the build starts
builder_model: ""        # blank: your settings' builder_model, given only to the builder they name
builder_effort: ""       # blank: your settings' builder_effort. Otherwise low | medium | high | xhigh | max
reviewer: ""             # blank: the reviewer your settings give when each review round starts
reviewer_model: ""       # blank: your settings' reviewer_model (blank there too: the reviewer's default)
reviewer_effort: ""      # blank: your settings' reviewer_effort. Otherwise low | medium | high | xhigh | max
source: ""               # e.g. speck/ideas/2026-10-08-csv-export.md
after: ["0793"]                # ticket ids that must be done first
created: 2026-12-20
built_on: "0793"
started: "2026-12-20T22:03:31.921Z"
approved: "2026-12-20T22:37:37.546Z"
finished: "2026-12-20T22:40:39.481Z"

---
# 0794 · Let an initiative's owner set its own tickets ready

**Status:** ✅ done

## Problem
An owner writes its initiative's next tickets, but each one waits for the user to set it ready. For routine, low-risk work the user would always approve, the initiative stops whenever they're away.

## Outcome
The user can give an initiative a standing approval, so its owner sets its own tickets ready, whatever their kind or risk.

## Acceptance criteria
1. An initiative has `owner.ready` (`off`, the default, or `on`) and two optional limits, each blank by default for no limit: `owner.max_open` (how many of its tickets may be ready or being built at once) and `owner.max_per_week` (how many it may set ready in a week). Each is changed with `speck initiative set` and listed in `settings`.
2. In a round, `speck owner ready <ticket>` sets a draft ticket ready when the standing approval is on, the ticket is linked to the round's initiative and was created by an owner's round, it passes the ready check and no limit that is set would be passed. Code and task tickets, low-risk and high-risk, are all covered. Otherwise it refuses with the reason and the ticket is unchanged. A ticket of another initiative, or of none, is never set ready this way.
3. A ticket set ready this way says so in its Notes and is listed in what speck decided for you (`decided` in `speck status --json`), with the initiative it belongs to.
4. Only the user turns a standing approval on or widens its limits: speck refuses those changes from within an owner's round, the watch agent's run and a build. Turning it off, or the initiative no longer being active, stops the owner setting anything ready, and tickets already ready stay ready.
5. The brief, the agent guide's rule on setting tickets ready and the skills that repeat it name the standing approval as the one exception, and say what it covers (checked by review). No test that passed before this change fails.

## Out of scope
- A budget for what those tickets cost: 0795.
- Shipping: `auto_ship` and its risk setting decide that, as now, so a high-risk ticket still waits for the user to ship it unless `auto_ship_risk` covers it.
- Approving work: the reviewer still approves every ticket.

## Notes
- This changes Gate 1 for the tickets it covers, on the user's decision of 20 December 2026: a standing approval is the user saying yes beforehand to whatever its owner writes for one initiative, high-risk tickets included. The user governs what those tickets may do with their own guards, outside speck.
- A week is the last seven days.
- `speck owner` commands check the round's token, as 0793's refusals do.

- Failing before this build: not checked
- Self-check: a build is told apart from the user only when `speck run` started it, so the brief now says so.

## In plain words
You can now give an initiative a standing approval, so its owner sets the tickets it writes ready itself instead of waiting for you. It covers every kind of ticket the owner writes for that one initiative, high-risk ones included, and you can cap it: how many of its tickets may be waiting or being built at once, and how many it may set ready in a week. Shipping still follows your auto-ship settings, and the reviewer still checks every ticket.

To try it, run `speck initiative set <id> owner.ready on`, and optionally `owner.max_open 3` and `owner.max_per_week 10`. At its next round, the owner sets its finished drafts ready. Each one says so in its Notes, and shows up in the panel's Decided for you list.

Worth keeping an eye on: only you can turn it on or loosen its limits, from your own terminal or the panel. Builds, the watch agent and owners are refused. Turning it off, or finishing or dropping the initiative, stops it at once, but anything it has already set ready stays ready.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): approve.
Round 2 (codex, merge round): approve.

## Delivery log
- Review rounds: 2, 1 of them a merge round
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 364,639
- Elapsed since build started: 34 min
- Changed lines: 172 (limit 5000)
- Follow-up (inbox): speck/ideas/2026-12-20-say-in-decided-for-you-which-calls-an-owner-made.md. The panel's Decided for you list shows the owner's readies as speck's own calls.
- Follow-up for 0797: initiative settings now have a `count` type (owner.max_open, owner.max_per_week), which its controls need to handle.
- Known limit: only a build `speck run` started is told apart from the user. A build run by hand has no mark, so it isn't refused.
- Three timing tests (0177 AC3, 0476 AC2, 0622 AC1–3) failed once under the load of `speck test --related`, then passed on their own.
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->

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
    "reviewed_sha": "8f1801df559706a0e7c4bc7957414c0c94319e4e",
    "session": "fresh",
    "thread_id": "01a29592-a3a8-7db0-9a44-ed5c5a550bfa",
    "builder_response": "- Tests run: test/owner-ready-0794.test.mjs test/owner-0793.test.mjs test/initiative-set-0791.test.mjs test/panel-0177.test.mjs test/panel-0476.test.mjs test/usage-limit-0622.test.mjs (the first run was `speck test --related` on the first three, which brought in every test naming a changed file; three timing tests, 0177, 0476 and 0622, failed under that load and pass on their own, in this run)\n- test/owner-0793.test.mjs and test/initiative-set-0791.test.mjs list every initiative setting exactly, so they now include the three new ones.\n- test/support/panel.mjs: the tests' `env` drops SPECK_BUILD_SESSION, SPECK_FOREMAN_RUN and SPECK_OWNER_ROUND inherited from the process, so a test that turns owner.ready on isn't refused when the suite runs inside a build speck run started.\n",
    "seconds": 29,
    "usage": {
      "input_tokens": 174560,
      "cached_input_tokens": 127819,
      "cache_write_input_tokens": 0,
      "output_tokens": 729,
      "reasoning_output_tokens": 38
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 46741,
      "cached": 127819,
      "write": 0,
      "output": 729
    },
    "cost_usd": 0.1135539,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-20T22:29:33.917Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "initiative-settings.mjs defines the three settings, defaults and validation; setInitiative writes them. Passing 0794 AC1 exercises CLI changes and status settings."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "owner-ready.mjs ownerReady validates the live round token, initiative, provenance, draft status, ready check and both limits before writing. Passing AC2 tests cover successful code/task and low/high-risk tickets, refusals and rolling weekly limits."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "ownerReady adds readyLine to Notes; statusData includes ownerDecided with initiative. Passing AC2/AC3 test verifies both."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "checkWidening rejects enabling or widening from build/watch environments; setInitiative refuses round changes. ownerReady checks current approval and active status. Both passing AC4 tests exercise these restrictions and preservation of ready tickets."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "Reviewed docs/brief.md's Gate 1 and 'A standing approval' passages, AGENTS.md, install.mjs's generated guide and the updated owner, setup and ticket skills: they describe the exception and its scope. Reported targeted run passed 231 tests, with no failures and three skips; changed tests retain meaningful behaviour checks."
      }
    ],
    "findings": [],
    "escalation_question": "",
    "summary": "The change lets initiative owners ready their own drafts under the user's standing approval, including high-risk work, while enforcing limits and recording decisions. The tests cover the main success and refusal paths. Shipping and independent review remain separate gates. No blocking issues found."
  }
}
```

</details>

<details><summary>Round 2 · codex · approve · merge round</summary>

```json
{
  "meta": {
    "round": 2,
    "reviewer": "codex",
    "reviewer_model": "gpt-6.1-sol",
    "reviewer_effort": "default",
    "reviewed_sha": "f8fb9ce18601996622fa921f15749f5d0a16746a",
    "merge": true,
    "session": "continued",
    "thread_id": "01a29592-a3a8-7db0-9a44-ed5c5a550bfa",
    "builder_response": "Merge round: main brought in 0796 (an owner's rounds kept to set hours), which added owner.hours, owner.days and owner.when_idle beside this ticket's owner.ready, owner.max_open and owner.max_per_week. Every conflict was both sides adding to the same list; merge-check classed each `logic`.\n- scripts/initiative-settings.mjs (logic): SETTINGS keeps 0796's three entries, then this ticket's three. refusalOf keeps 0796's hours and days checks and this ticket's count check. ownerOf returns both sets of fields.\n- scripts/speck.mjs (logic): imports keep 0796's busyOf and this ticket's owner-ready imports; statusData keeps this ticket's decided (with ownerDecided) and 0796's initiativesView(…, new Date(), busyOf(entries)); COMMANDS keeps 0796's cmdInitiative(args, statusTickets, busyTickets) and adds owner: cmdOwner.\n- docs/brief.md (logic): the setting types list names hours, days and count; the owner's YAML example has both sets of fields; the keys sentence lists all eleven owner keys.\n- test/initiative-set-0791.test.mjs (logic): KEYS, the values and the types list have 0796's three settings, then this ticket's three.\n- test/owner-0793.test.mjs (logic): the owner object has both sets of fields; the key-order check keeps 0796's slice form.\n- Tests run: test/owner-ready-0794.test.mjs test/owner-0793.test.mjs test/initiative-set-0791.test.mjs test/owner-hours-0796.test.mjs (184 pass, 0 fail, 3 skipped)\n",
    "seconds": 20,
    "usage": {
      "input_tokens": 363258,
      "cached_input_tokens": 297115,
      "cache_write_input_tokens": 0,
      "output_tokens": 1381,
      "reasoning_output_tokens": 48
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 19402,
      "cached": 169296,
      "write": 0,
      "output": 652
    },
    "cost_usd": 0.0622536,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-20T22:37:35.888Z"
  },
  "verdict": {
    "round": 2,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "scripts/initiative-settings.mjs retains all three standing approval settings, their defaults, count validation and settingsOf output alongside the scheduling settings. Passing 0794 AC1 and updated initiative-set-0791 tests exercise setting and listing them."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "scripts/owner-ready.mjs ownerReady retains token, provenance, initiative, draft, ready-check and limit checks before writing. All three AC2 tests passed, covering successful code/task and low/high-risk examples, unchanged refusals and seven-day counting."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "ownerReady records readyLine in Notes; scripts/speck.mjs statusData retains ownerDecided entries with initiative while also passing scheduling information to initiativesView. The AC2/AC3 test passed."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "scripts/initiative-set.mjs still calls refuseInRound and checkWidening; ownerReady checks current active status and approval. Both AC4 tests passed, including refusal to widen limits and preservation of already-ready tickets."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "Reviewed AGENTS.md, the generated guide in scripts/install.mjs, docs/brief.md's Gate 1 and standing approval passages, and the owner/setup/ticket skills. The exception remains documented; the merged brief preserves scheduling settings too. Reported combined run: 184 passed, zero failed, three skipped."
      }
    ],
    "findings": [],
    "escalation_question": "",
    "summary": "The merge preserves both standing approval and owner scheduling behaviour. Owners can still ready only their own eligible drafts within the user's limits, and decisions remain recorded. The combined tests passed with no failures. No blocking issues found."
  }
}
```

</details>
