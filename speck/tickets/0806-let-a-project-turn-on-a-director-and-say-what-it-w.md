---
id: "0806"
title: Let a project turn on a director guided by a page you write                # one outcome, no "and"
status: reviewing            # draft | ready | building | reviewing | blocked | approved | done | cancelled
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
started: "2026-12-29T05:46:12.702Z"

---
# 0806 · Let a project turn on a director guided by a page you write

**Status:** 🔍 reviewing

## Problem
An initiative's owner decides only within its own initiative, so anything wider waits for the user, who almost always says yes. Before one agent can make those decisions, a project needs a way to turn it on, and a place where the user writes what they want, what it may spend and what must never happen.

## Outcome
A project can turn on a director and give it a page saying what the user wants.

## Acceptance criteria
1. `speck/config.yml` has a `director` setting, `off` (the default, and what a missing value means) or `on`. `speck config set director <value>` changes it and refuses any other value, and `speck config show` lists it with an explanation.
2. Turning it on with `speck config set` makes `speck/director.md` from a template when the project has none, and never changes one that's there. The page has `weekly_total` in its frontmatter (US dollars for the whole project in any seven days, blank in the template), a `## Priorities` section and a `## Never` section, each with a hint saying what to write. The template says the page is committed with the project, so anyone who can read the repository can read it.
3. `speck director` prints whether the director is on, the page's weekly total, its priorities and what must never happen, and names each thing wrong with the page: the file is missing, `weekly_total` isn't a number above 0, or a section is missing or has nothing but its hint. It reads the page as last committed on the base branch, and says so when the file in the checkout differs from that. While the director is on and the page has a problem, `speck status` says the director does nothing until the page is fixed, and names the problem.
4. Only the user turns the director on: `speck config set director on` is refused, changing nothing, in an owner's round, in the watch agent's run and in a build `speck run` started. Turning it off is allowed anywhere.
5. The brief names the `director` setting, `speck director`, `speck/director.md` and `weekly_total`, and says who may turn the director on. No test that passed before this change fails.

## Out of scope
- The agent itself: with the setting on, nothing makes any decision until 0807 ships.
- Holding a ticket that changes the page for the user to ship: 0808.
- Enforcing the weekly total, and moving limits between initiatives within it: a later ticket.
- Showing or editing the page in the panel, beyond what every setting in `speck config show` gets there.

## Notes
- `director` is the project's setting, kept in `speck/config.yml` only. It isn't one of the settings saved for one machine (`MACHINE_SETTINGS` in `scripts/machine.mjs`).
- `notTheUser` in `scripts/owner-ready.mjs` already tells a round, the watch agent and a build from the user, for `owner.ready`. Use the same check.
- The page is read from the base branch's last commit so that an edit nobody has committed, or one in a ticket's branch, never counts as the user's word.
- `scripts/settings.mjs`, `scripts/speck.mjs` and `scripts/run.mjs` are at the 600-line limit (0078), so the new code goes in a module of its own.
- Made by the owner of initiative "director" in its round of 2026-12-29 05:44 UTC.
- Set ready by the owner of initiative "director" under its standing approval (2026-12-29 05:46 UTC).
- Failing before this build: none
- Self-check: added tests that a page committed on the base branch but missing from the checkout isn't replaced by a template, and that a hand-written value that is neither off nor on counts as off.
- Pictures: none, because nothing in the panel changes: the setting shows in `speck config show` only.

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
    "reviewed_sha": "b1c0b069a580da95b7b90e1dd2871b56be8672ad",
    "session": "fresh",
    "thread_id": "01a2c05d-2658-7ed3-ab4f-81a966ca7fce",
    "builder_response": "- Tests run: test/director-0806.test.mjs, with `speck test --related`, which also ran commands.checks and every test file naming a file this branch changed. 3911 passed, 0 failed, 5 skipped.\n- `director` is shown in `speck config show` only, as `full_suite_hours` and the app settings are, so the panel's Settings view is unchanged.\n- The config comment, the setting's explanation and the brief say the director decides nothing yet, because 0807 brings the agent.\n",
    "seconds": 34,
    "usage": {
      "input_tokens": 106375,
      "cached_input_tokens": 66049,
      "cache_write_input_tokens": 0,
      "output_tokens": 1167,
      "reasoning_output_tokens": 165
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 40326,
      "cached": 66049,
      "write": 0,
      "output": 1167
    },
    "cost_usd": 0.0989269,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-29T05:54:53.575Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "changes_requested",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "config.mjs validates off/on and routes changes through setDirector; directorRow supplies the default and explanation. The AC1 tests passed."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "setDirector preserves existing pages and creates templates/director.md exclusively when absent. The template contains the required fields, hints and visibility warning. The AC2 tests passed."
      },
      {
        "id": 3,
        "status": "fail",
        "evidence": "The AC3 tests cover output, committed base-branch content, checkout differences and status warnings. However, readPage uses moneyOf, which rejects numbers above 1e9 despite the criterion requiring only a number above zero. A direct readPage check with 1000000001 reproduced the incorrect warning."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "setDirector uses the existing notTheUser check before creating or writing files. The AC4 test exercises all three agent environments, both repository flag forms and turning off."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "The brief's director section and command row document the required names and user-only activation. The AC5 test checks the names; the reported test run had 3911 passes and no failures."
      }
    ],
    "findings": [
      {
        "id": "F1",
        "severity": "blocking",
        "file": "test/director-0806.test.mjs:61",
        "issue": "The new template test asserts a specific prose phrase about repository visibility. This is an exact-wording test of a document, which the review rules explicitly prohibit. An equivalent rewrite of the warning would fail it.",
        "suggested_fix": "Remove the prose-wording assertion and verify the warning by review. Retain structural tests for frontmatter, section names and hints.",
        "state": "open"
      },
      {
        "id": "F2",
        "severity": "blocking",
        "file": "scripts/director.mjs:46",
        "issue": "Reusing moneyOf introduces an undocumented maximum of one billion dollars. A weekly_total of 1000000001 is a positive number but is reported as not a number above zero, causing an incorrect status warning.",
        "suggested_fix": "Validate weekly_total as a finite positive number without the initiative helper's upper limit, and add a regression test for a positive value above that limit.",
        "state": "open"
      }
    ],
    "escalation_question": "",
    "summary": "The setting, template, committed-page reading and user-only activation are implemented and covered by passing tests. Two fixes are needed: remove a test tied to the template's exact prose, and stop rejecting valid positive weekly totals above an undocumented limit."
  }
}
```

</details>
