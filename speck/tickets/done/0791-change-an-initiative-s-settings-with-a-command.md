---
id: "0791"
title: "Change an initiative's settings with a command"                # one outcome, no "and"
status: done            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 2              # 1 (highest) to 5, or 0 on a fix ticket
size: S                  # S | M  (L is never ready; split it)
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
after: []                # ticket ids that must be done first
created: 2026-12-20
started: "2026-12-20T15:28:00.154Z"
blocked_at: ""
waited_seconds: 9
approved: "2026-12-20T21:35:23.933Z"
finished: "2026-12-20T21:35:30.212Z"

---
# 0791 · Change an initiative's settings with a command

**Status:** ✅ done

## Problem
An initiative's settings can be changed only by editing its file by hand. The panel, or any tool that shows speck's work, has no checked way to change one, and a slip in the file is found only by `speck lint`.

## Outcome
`speck initiative set <id> <key> <value>` changes one setting of an initiative, checked first.

## Acceptance criteria
1. `speck initiative set <id> <key> <value>` sets `title`, `status`, `measure.command`, `measure.target`, `measure.direction` or `measure.unit`. It changes that setting's line in the file's frontmatter and nothing else in the file, and commits the file.
2. It refuses, changing nothing, an initiative that doesn't exist, a key it doesn't know and a value the key doesn't allow (a `status` other than `active`, `done` or `dropped`, a `measure.direction` other than `up` or `down`, a `measure.target` that isn't a number). The message names the keys or values it does allow.
3. Setting a measure field on an initiative with no measure adds the measure, and `speck initiative set <id> measure ""` removes it. A measure left without a command or a target is refused.
4. `speck status --json` gives each initiative `settings`: every key `speck initiative set` accepts, each with its current value, the values it allows and a one-line explanation, so a tool can list and change them without knowing them beforehand.
5. The command is documented beside the other initiative commands, and no test that passed before this change fails.

## Out of scope
- Settings for an initiative's owner: 0793 to 0796 add theirs to this command.
- Changing an initiative's Goal, Why or Done when sections.
- The panel's controls: 0797.

## Notes
- Later tickets add keys: write the list of keys so one entry gives a key its check, allowed values and explanation.
- A dotted key (`measure.target`) names a field inside a block.
- Failing before this build: none
- Criterion 3, as built: one command sets one field, so the first field set on an initiative with no measure makes a measure that still lacks a command or a target. The command says what it still needs, `speck check` and `speck initiative measure` refuse it until it's whole, and clearing either of the two is refused. A new measure's direction starts as `up`.
- Self-check: compares every other frontmatter field before writing, replaces a list written by hand where text belongs, and a blank unit that isn't there adds no line.
- Went with the recommendation: Save the first field and say what's still needed (chosen by speck, as watch is decide, 2026-12-20 15:37 UTC).
- speck (2026-12-20 15:47 UTC) asked you: This machine's /tmp is full (no free inodes), so every test fails to make its temporary folder. Can you clear the old speck-test and other leftover folders from /tmp, then ship 0791 again? I recommend that, as nothing is wrong with the ticket itself.. Why: The ship's tests did not fail on the ticket's work: the ship log shows every test stopping with 'no space left on device' when making a folder under /tmp, and shipping again would fail the same way until /tmp has room.
- speck (2026-12-20 15:52 UTC) asked you: This machine's /tmp is still full, so the second ship's tests stalled the same way as the first. Can you clear the leftover speck-test folders from /tmp, then ship 0791 again? I recommend that, as nothing is wrong with the ticket itself.. Why: The ship log again shows every test stopping with 'no space left on device' when making its folder under /tmp, and /tmp is still full now, so shipping again would stall the same way until it has room.
- You answered speck (2026-12-20 21:31 UTC): I've cleared the leftover speck-test folders from /tmp (inodes now at 76%). Ship 0791 again. Its question: This machine's /tmp is still full, so the second ship's tests stalled the same way as the first. Can you clear the leftover speck-test folders from /tmp, then ship 0791 again? I recommend that, as nothing is wrong with the ticket itself.

## In plain words
You can now change an initiative's title, status or measure with one command instead of editing its file. speck checks the new value first, changes only that setting, and saves the change to the project's history. If something isn't allowed, it says what is and changes nothing.

To see it, run `speck initiative set <id> status done` on one of your initiatives, or give it a made-up setting name to see the full list.

Worth knowing: a measure is added one setting at a time, so after the first one it isn't complete. speck tells you what it still needs and takes no readings until it has both a command and a target. Run the command with your main branch checked out, as it refuses anywhere else.

## Blocked question
When an initiative has no measure, may its first measure setting be saved before the rest are there? Criterion 3 says setting one field adds the measure, and also that a measure without a command or a target is refused. The command sets one field at a time, so both can't hold for the first field.
- Save it (as built): the first field is saved, speck says what's still needed, and it takes no readings until there's both a command and a target. `speck check` reports the initiative until then. Neither can be blanked afterwards.
- Refuse it: nothing is saved until both are there, so adding a measure needs a form of the command that takes the command and the target together, and the panel needs the same.

I recommend saving it: each setting can then be changed on its own, which is how the panel ticket (0797) plans to change them.

Recommended: Save the first field and say what's still needed
Other options: Refuse until the command and target are given together
Changes what you'd notice: yes
Clear winner: yes

## Review log
Round 1 (codex): escalate: F1 The implementation permits and commits incomplete measures, contrary to criterion 3's explicit refusal requirement.
Round 2 (codex): approve.
Round 3 (codex, merge round): approve.

## Delivery log
- Review rounds: 3, 1 of them a merge round
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 226,639
- Elapsed since build started: 367 min
- Changed lines: 180 (limit 5000)
- Follow-ups, none saved to the inbox:
  - Wording: when a measure reaches its target, `speck status` still says to mark the initiative done by editing its file. It could name `speck initiative set <id> status done`.
  - The first run of the related tests failed because this machine's `/tmp` had run out of inodes, not because of a test. The same files passed with temporary files on another disk.

## Review rounds
<!-- Written by speck after each review round. Don't edit it by hand. -->

<details><summary>Round 1 · codex · escalate</summary>

```json
{
  "meta": {
    "round": 1,
    "reviewer": "codex",
    "reviewer_model": "gpt-6.1-sol",
    "reviewer_effort": "default",
    "reviewed_sha": "6736b40e1d6cd6a68c0d0fc1371564e83bb9601c",
    "session": "fresh",
    "thread_id": "01a29419-5332-7ae2-9d91-a658e44ad90e",
    "builder_response": "- Tests run: first `speck test --related test/initiative-set-0791.test.mjs test/initiatives-0788.test.mjs` (267 related files). 319 tests failed in that run, most of them reporting ENOSPC: /tmp, a small in-memory disk shared with other work on this machine, had run out of inodes. Then, with TMPDIR on a disk with room and no change to the code, `speck test --files` with the ticket's own files and every file that had failed: 1283 passed, 0 failed, 3 skipped. The test output given is that second run. Its files: test/initiative-set-0791.test.mjs test/initiatives-0788.test.mjs test/build-take-over-0711.test.mjs test/built-on-0674.test.mjs test/core.test.mjs test/criteria-0565.test.mjs test/docs-0267.test.mjs test/first-person-0591.test.mjs test/foreman-0285.test.mjs test/foreman-0317.test.mjs test/foreman-agent-0287.test.mjs test/foreman-answer-0318.test.mjs test/go-with-0284.test.mjs test/pr-ship-0296.test.mjs test/priority-0075.test.mjs test/pull-request-0295.test.mjs test/related-0676.test.mjs test/repo-copy-0230.test.mjs test/results-0677.test.mjs test/review-0280.test.mjs test/review-cursor-0332.test.mjs test/review-limit-0680.test.mjs test/review-model-0382.test.mjs test/review-provider-0390.test.mjs test/review-running-0223.test.mjs test/review-running-0540.test.mjs test/review-stand-in-0649.test.mjs test/review-wait-0384.test.mjs test/review.test.mjs test/reviewer-limit-0623.test.mjs test/reviewing.test.mjs test/round-cost-0529.test.mjs test/round-tokens-0546.test.mjs test/run-0193.test.mjs test/run-0194.test.mjs test/run-0245.test.mjs test/run-after-0675.test.mjs test/run-builder-0312.test.mjs test/run-builder-0324.test.mjs test/run-cancelled-0686.test.mjs test/run-codex-0289.test.mjs test/run-cursor-0290.test.mjs test/run-lock-0321.test.mjs test/run-provider-0391.test.mjs test/run-reads-0682.test.mjs test/run-settings-0549.test.mjs test/same-model-0313.test.mjs test/same-model-0330.test.mjs test/seen-builds-0300.test.mjs test/seen-builds-0319.test.mjs test/serve-0756-old.test.mjs test/serve-0756.test.mjs test/serve-0757.test.mjs test/serve-front-panel-0757.test.mjs test/set-0074.test.mjs test/set-0114.test.mjs test/set-0681.test.mjs test/settings-same-model-0511.test.mjs test/ship-0048.test.mjs test/ship-0196.test.mjs test/ship-0212.test.mjs test/ship-0355.test.mjs test/ship.test.mjs test/size-guard-0563.test.mjs test/sleep-0344.test.mjs test/speck-name-0575.test.mjs test/speck-name-0576.test.mjs test/spend-0527.test.mjs test/spend-0528.test.mjs test/spend-0530.test.mjs test/spend-0534.test.mjs test/split-0078.test.mjs test/status-0325.test.mjs test/stopped-needs-0616.test.mjs test/stopped-wait-0217.test.mjs test/streams-0784.test.mjs test/tagline-0255.test.mjs test/ticket-builder-0659.test.mjs test/ticket-builder-0660.test.mjs test/ticket-file.test.mjs test/tmp-cleanup.test.mjs test/total-cost-0526.test.mjs test/turns-0239.test.mjs test/type-0049.test.mjs test/waiting-0166.test.mjs test/waiting-0724.test.mjs test/watch-0486.test.mjs test/watch-at-0625.test.mjs test/watch-decide-0564.test.mjs test/watch-decide-0567.test.mjs test/watch-fallback-0637.test.mjs test/watch-resume-0618.test.mjs test/watch-spend-0525.test.mjs test/worktrees.test.mjs\n- test/initiatives-0788.test.mjs changed only because its exact list of an initiative's keys in `speck status --json` gained `settings` (criterion 4).\n- Criterion 3: one command sets one field, so a first field must be able to make a measure that isn't whole yet, or no measure could ever be added. The command says what it still needs, `speck check` and `speck initiative measure` refuse it until it has both, and clearing the command or the target is refused. See the ticket's Notes.\n",
    "seconds": 19,
    "usage": {
      "input_tokens": 66008,
      "cached_input_tokens": 31168,
      "cache_write_input_tokens": 0,
      "output_tokens": 617,
      "reasoning_output_tokens": 73
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 34840,
      "cached": 31168,
      "write": 0,
      "output": 617
    },
    "cost_usd": 0.0789668,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-20T15:37:16.403Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "escalate",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "scripts/initiative-set.mjs setInitiative and withSetting preserve other fields and commit only the initiative. Passing AC1 tests cover individual lines, comments, CRLF, values and commits."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "refusalOf in scripts/initiative-settings.mjs validates keys' values; setInitiative checks existence. Passing AC2 tests verify refusals leave the file and history unchanged."
      },
      {
        "id": 3,
        "status": "unclear",
        "evidence": "setInitiative deliberately writes an incomplete measure and prints what is missing. The passing AC3 creation test requires this behaviour, whereas the numbered criterion says a measure left without a command or target is refused. The builder-added Notes change that requirement."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "settingsOf and initiativesView expose all accepted keys with values, types, choices, blank permission and explanations. The passing AC4 test exercises the metadata and command together."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "docs/brief.md documents the command beside other initiative commands; the AC5 test checks command and setting facts. Reported verification has 1283 passes and zero failures."
      }
    ],
    "findings": [
      {
        "id": "F1",
        "severity": "blocking",
        "file": "scripts/initiative-set.mjs",
        "issue": "The implementation permits and commits incomplete measures, contrary to criterion 3's explicit refusal requirement. The builder's rationale explains the conflict but does not establish product-owner approval to change the requirement.",
        "suggested_fix": "Obtain the owner's decision on whether incomplete measures may be committed, then align criterion 3, implementation and tests with that decision.",
        "state": "open"
      }
    ],
    "escalation_question": "May setting the first measure field commit an incomplete measure, with a warning and validation refusing its use until both command and target exist?",
    "summary": "The command, validation, file preservation and settings metadata are well covered by passing tests. One product decision blocks approval: adding a measure currently commits an incomplete configuration, while the acceptance criterion says to refuse it."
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
    "reviewed_sha": "21a8ef18afda87f583308b018d17b602c009722e",
    "session": "continued",
    "thread_id": "01a29419-5332-7ae2-9d91-a658e44ad90e",
    "builder_response": "- Tests run: test/initiative-set-0791.test.mjs test/initiatives-0788.test.mjs (with the files in commands.checks, which every run adds)\n- F1: settled by a product decision, with no code change. The question was put as the ticket's blocked question and answered: \"Save the first field and say what's still needed\". speck chose it under the project's `watch: decide` setting, which the owner set so that speck answers such questions, and recorded it in the ticket's Notes (\"Went with the recommendation\", commit 21a8ef18). The implementation and its AC3 tests already do exactly that: setInitiative saves the first field and prints what the measure still needs, `speck check` and `speck initiative measure` refuse it until it has both, and blanking the command or the target is refused. The criterion's own text is left as it was set ready, since a builder shouldn't reword it; the Notes say how it is read.\n",
    "seconds": 22,
    "usage": {
      "input_tokens": 141289,
      "cached_input_tokens": 102807,
      "cache_write_input_tokens": 0,
      "output_tokens": 1174,
      "reasoning_output_tokens": 73
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 3642,
      "cached": 71639,
      "write": 0,
      "output": 557
    },
    "cost_usd": 0.0200179,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-20T15:38:21.853Z"
  },
  "verdict": {
    "round": 2,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "setInitiative and withSetting in scripts/initiative-set.mjs change the selected field, verify other frontmatter values and commit the initiative alone. Passing AC1 tests cover line preservation, comments, CRLF, values and commits."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "setInitiative checks existence and supported keys; refusalOf validates values. Passing AC2 tests verify clear refusals with no file or history changes."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "Commit 21a8ef18 records the authorised watch decision to save the first field and report missing fields. setInitiative implements this; measureOf rejects incomplete measures and takeMeasure refuses their use. Passing AC3 tests cover creation, completion, removal and refusing blank command or target."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "settingsOf in scripts/initiative-settings.mjs supplies every accepted key, current value, type, choices, blank permission and explanation through initiativesView. The passing AC4 test checks metadata and accepted values."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "docs/brief.md documents the command beside the other initiative commands; the passing AC5 test verifies command and setting facts and CLI help. This round reports 172 passed, zero failed and three skipped; the previous broader run also had zero failures."
      }
    ],
    "findings": [
      {
        "id": "F1",
        "severity": "blocking",
        "file": "scripts/initiative-set.mjs",
        "issue": "The conflict over saving incomplete measures has been settled by the recorded watch decision in commit 21a8ef18.",
        "suggested_fix": "No further change required: the implementation and tests match the recorded decision.",
        "state": "resolved"
      }
    ],
    "escalation_question": "",
    "summary": "The command validates and commits initiative settings while preserving the rest of the file, and exposes settings for other tools. The recorded decision resolves the incomplete-measure question. Tests pass, and no blocking concerns remain."
  }
}
```

</details>

<details><summary>Round 3 · codex · approve · merge round</summary>

```json
{
  "meta": {
    "round": 3,
    "reviewer": "codex",
    "reviewer_model": "gpt-6.1-sol",
    "reviewer_effort": "default",
    "reviewed_sha": "aea4d17d0886884309fe75d57889cd0f076b223d",
    "merge": true,
    "session": "continued",
    "thread_id": "01a29419-5332-7ae2-9d91-a658e44ad90e",
    "builder_response": "- Merge of main after approval, because the ship queue hit a conflict.\n- Resolved: speck/tickets/0791-change-an-initiative-s-settings-with-a-command.md (class: ticket), one conflict in its Notes. Kept the branch's notes and main's note from speck at 15:47 UTC about /tmp, in time order. The branch's status and review rounds are unchanged. No other file needed resolving: git merged main's other changes (other tickets' files) cleanly, and no code changed.\n- Tests run: test/initiative-set-0791.test.mjs test/initiatives-0788.test.mjs (with the files in commands.checks, which every run adds)\n",
    "seconds": 19,
    "usage": {
      "input_tokens": 224941,
      "cached_input_tokens": 144144,
      "cache_write_input_tokens": 0,
      "output_tokens": 1698,
      "reasoning_output_tokens": 73
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 42315,
      "cached": 41337,
      "write": 0,
      "output": 524
    },
    "cost_usd": 0.0940037,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-20T21:35:21.952Z"
  },
  "verdict": {
    "round": 3,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "The merge leaves the approved setInitiative implementation and AC1 tests unchanged. Tests cover changing only the selected line, preserving comments and line endings, and committing only the initiative."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "Existence checks and refusalOf validation are unchanged. Passing AC2 tests verify invalid requests leave the file and history unchanged and name allowed keys or values."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "The merge preserves the recorded decision to save the first measure field and report missing fields. Implementation and passing AC3 tests remain unchanged; incomplete measures cannot be used, and command or target cannot be cleared individually."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "settingsOf and initiativesView remain unchanged. The passing AC4 test verifies every accepted key, its current value, allowed values and explanation."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "The command remains documented alongside other initiative commands. AC5 passes; supplied test results show 172 passed, zero failed and three skipped. The merge introduces no changes to the approved implementation or tests."
      }
    ],
    "findings": [
      {
        "id": "F1",
        "severity": "blocking",
        "file": "scripts/initiative-set.mjs",
        "issue": "The incomplete-measure question remains settled by the recorded decision, which the merge preserves.",
        "suggested_fix": "No further change required.",
        "state": "resolved"
      }
    ],
    "escalation_question": "",
    "summary": "The merge preserves the approved implementation and both sides of the ticket’s Notes, including the decision about incomplete measures. All criteria still pass, and no new blocking concerns were found."
  }
}
```

</details>
