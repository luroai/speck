---
id: "0793"
title: "Give an initiative an owner that works in rounds"                # one outcome, no "and"
status: reviewing            # draft | ready | building | reviewing | blocked | approved | done | cancelled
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
after: ["0792"]                # ticket ids that must be done first
created: 2026-12-20
built_on: "0792"
started: "2026-12-20T21:37:56.116Z"

---
# 0793 · Give an initiative an owner that works in rounds

**Status:** 🔍 reviewing

## Problem
An initiative moves only when the user comes back to it: someone has to read what shipped, decide what it means and write the next tickets. Between visits it stands still, however clear the next step is.

## Outcome
An initiative can name an owner, an agent that speck starts in rounds to read what shipped and write the next tickets as drafts.

## Acceptance criteria
1. An initiative has owner settings, each changed with `speck initiative set` and listed in `settings`: `owner.agent` (blank: no owner; otherwise one of your agents), `owner.model`, `owner.effort`, `owner.after_ship` (`true`: a round follows each of its tickets shipping) and `owner.every` (blank, or an interval such as `6h`, `1d` or `7d` since its last round started).
2. `speck run` starts an owner's round when one is due and the initiative is active, and `speck initiative round <id>` starts one now. One round runs at a time in a project and the others wait their turn. A round has a time limit of 30 minutes. One that fails or times out is logged and tried again when next due, one stopped by a usage limit waits for the reset, and none of these stops `speck run` or a ship.
3. A round runs the owner on a new agent-only skill, `speck-owner`, with the initiative's file, its measure's readings, its tickets by status and what shipped since the last round. The initiative's optional `## How to work towards it` section is the owner's own instructions. In a round the owner may create draft tickets linked to its initiative, of any kind and risk, edit drafts it created, and write idea notes. speck refuses, from within a round, setting any ticket ready, shipping, cancelling a ticket the owner didn't create, and `speck initiative set`. While an initiative has an owner, only its rounds link a ticket to it: `speck new --initiative` and `speck set <id> initiative` for that initiative are refused anywhere else, with a message saying to leave the owner an idea note or to clear `owner.agent` first.
4. Each round adds an entry to the initiative's `## Rounds` section, newest first: the date, what it read, what it decided and the tickets it created, or why it created none. speck commits the round's tickets and entry, and records each round's start, finish, agent, model, cost, tickets and result.
5. `speck status --json` gives each initiative `owner`: its settings, whether a round is running, the last round's time, result and tickets, when the next is due and, when one is waiting, why. `speck status` and `speck initiative show` say the same in a line. The owner is documented with an example, and no test that passed before this change fails.

## Out of scope
- The owner setting its own tickets ready: 0794. Here every ticket it writes waits for the user.
- Holding rounds to a budget or to set hours: 0795 and 0796.
- The panel's view of rounds: 0797.

## Notes
- An owner is a role, like the builder and the reviewer: the agent behind it can be any of the user's agents.
- The round checks who is calling the way `speck watch` checks its agent: a token speck gives the round, not the agent's word.
- Start the owner the way the watch agent is started, so its usage, limits and cost are counted the same way.
- Only the owner creates an initiative's tickets (the user's decision, 20 December 2026): anyone else who wants work done towards it writes an idea note, which the owner reads at its next round. Tickets linked before the initiative had an owner stay linked.
- A round that finds a ticket of its initiative blocked reads the question but doesn't answer it: that stays with the user and the `watch` setting.
- Failing before this build: not checked
- Self-check: an unforeseen error after a round took its turn (such as its log not being writable) now fails the round, recorded and with its turn given up, rather than ending in a stack trace.
- Pictures: none, because nothing anyone sees in the panel changes: the panel's view of rounds is 0797.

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
    "reviewed_sha": "613aeb1629d661877b707075a0cddfde30a9e67c",
    "session": "fresh",
    "thread_id": "01a29575-9200-7c63-b055-b86a3202ded2",
    "builder_response": "- Tests run: test/owner-0793.test.mjs test/initiative-set-0791.test.mjs test/setup-0107.test.mjs test/built-on-0674.test.mjs test/core.test.mjs test/initiatives-0788.test.mjs test/initiatives-0789.test.mjs test/panel-0481.test.mjs test/panel-decided-0568.test.mjs test/repo-speck-0122.test.mjs test/restart-0219.test.mjs test/worktrees.test.mjs (after one `--related` run, which brought in most of the suite because this branch carries 0792's approved work; its failures were from this change and are fixed, apart from a browser test, panel-0481, that passed on the re-run)\n- Existing tests changed, because this ticket extends what they pin exactly: test/initiative-set-0791.test.mjs (the list of initiative settings now has the five owner.* keys), test/initiatives-0788.test.mjs (each initiative's JSON now has `owner`), test/core.test.mjs (nine skills, with speck-owner), test/setup-0107.test.mjs (speck-owner is agent-only, like speck-watch).\n- Design: owner settings are owner.* in the initiative's frontmatter (initiative-settings.mjs). A round is a process, `speck initiative round <id>` (owner-round.mjs), which speck run starts detached when due (ownerQueue, one line in run.mjs) and you can run in the foreground. It takes the project's one round with an exclusive file (speck/.cache/owners/running.json, held by its pid), starts the owner as the watch agent is started (foremanArgv, on owner.agent/model/effort, with Claude Code also allowed to edit speck/tickets and speck/ideas), with a token in SPECK_OWNER_ROUND, ends it at 30 minutes, then writes the ## Rounds entry, commits the round's tickets, idea notes and entry on the base branch, and records the round in speck/.cache/owners/<id>.rounds.json. The token is checked against the running round (owner.mjs thisRound), never the agent's word.\n- Pictures: none, as nothing in the panel changes (0797 is the panel's view).\n",
    "seconds": 29,
    "usage": {
      "input_tokens": 203184,
      "cached_input_tokens": 149268,
      "cache_write_input_tokens": 0,
      "output_tokens": 773,
      "reasoning_output_tokens": 48
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 53916,
      "cached": 149268,
      "write": 0,
      "output": 773
    },
    "cost_usd": 0.1304888,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-20T21:57:49.257Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "changes_requested",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "initiative-settings.mjs SETTINGS and initiative-set.mjs setInitiative implement all five settings; AC1 tests passed."
      },
      {
        "id": 2,
        "status": "fail",
        "evidence": "owner.mjs claimRound has a concurrency race during lock creation and stale-lock removal; existing tests exercise sequential claims only."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "ownerBrief, speck-owner/SKILL.md and token-based checks implement the brief and command restrictions; AC3 tests passed."
      },
      {
        "id": 4,
        "status": "fail",
        "evidence": "owner-round.mjs commitRound selects only draft tickets, so permitted cancellations are left uncommitted."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "ownerView and ownerLine supply JSON and textual status; docs/brief.md includes the owner example. Relevant reported tests passed."
      }
    ],
    "findings": [
      {
        "id": "F1",
        "severity": "blocking",
        "file": "scripts/owner.mjs",
        "issue": "claimRound creates running.json before its contents have been fully written. A concurrent claimant can read an empty or incomplete file, treat it as stale and remove it, allowing both rounds to run. Stale-file removal also has a check/remove race between competing claimants.",
        "suggested_fix": "Use a locking protocol whose acquisition and stale-lock recovery cannot remove another claimant's live lock, and add a concurrent-process test.",
        "state": "open"
      },
      {
        "id": "F2",
        "severity": "blocking",
        "file": "scripts/owner-round.mjs",
        "issue": "commitRound includes only owner-created tickets whose current status is draft. An owner may cancel its own ticket, but cmdCancel moves it without committing. The round therefore commits its entry while leaving the cancellation uncommitted, including the deletion of the original path for a previously committed draft.",
        "suggested_fix": "Commit permitted cancellations, including both the original and destination paths, and test cancelling a draft created in an earlier round.",
        "state": "open"
      }
    ],
    "escalation_question": "",
    "summary": "Owner settings, round execution and status reporting are implemented with useful tests. Two issues need fixing: simultaneous starts can bypass the one-round limit, and an owner's ticket cancellations are left out of the round's commit."
  }
}
```

</details>
