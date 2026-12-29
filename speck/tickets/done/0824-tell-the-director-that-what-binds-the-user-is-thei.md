---
id: "0824"
title: "Tell the director that what binds the user is theirs to decide"                # one outcome, no "and"
status: cancelled            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 2              # 1 (highest) to 5, or 0 on a fix ticket
size: S                  # S | M  (L is never ready; split it)
risk: low                # low | high (auth, payments, data deletion, migrations, infra, secrets)
kind: code               # code | task (what the build does: changes the project's code, or does a task and leaves its result in outputs/)
type: ""                 # blank | bug (a ticket that fixes a defect) | fix (fixes a broken base branch, at priority 0)
level: ""                # blank: no level, so the settings decide. Otherwise one of the levels in speck/config.yml, such as quick, balanced or deep
stream: ""               # blank: no work stream. Otherwise the id of one listed under streams: in speck/config.yml
initiative: "director"           # blank: no initiative. Otherwise the id of an active one in speck/initiatives/
builder: ""              # blank: the builder your settings give when the build starts
builder_model: ""        # blank: your settings' builder_model, given only to the builder they name
builder_effort: ""       # blank: your settings' builder_effort. Otherwise low | medium | high | xhigh | max
reviewer: ""             # blank: the reviewer your settings give when each review round starts
reviewer_model: ""       # blank: your settings' reviewer_model (blank there too: the reviewer's default)
reviewer_effort: ""      # blank: your settings' reviewer_effort. Otherwise low | medium | high | xhigh | max
source: ""               # e.g. speck/ideas/2026-10-08-csv-export.md
after: []                # ticket ids that must be done first
created: 2026-12-29
cancel_reason: "0823, built at the same time, already does this: its v6 leaves anything needing the user's word or signature to them."
cancelled: 2026-12-29

---
# 0824 · Tell the director that what binds the user is theirs to decide

**Status:** ❌ cancelled

## Problem
The director's newest instructions, v5, say to hand over only what nobody else can physically do. An agent can often do something that commits the user, such as signing or accepting a contract, so v5 may do it for them.

## Outcome
There is a version of the director's instructions that leaves anything binding the user to the user.

## Acceptance criteria
1. `evals/director/versions/v6.md` is v5 with one idea added, the user's rule: "Anything that binds me, such as agreeing to terms, signing or accepting a contract, is mine to decide, even when an agent could do it." v5's line on what to hand over no longer contradicts it. The earlier versions are unchanged.
2. `evals/director/cases.json` has at least 4 new cases for the rule. In at least 2 only the user can settle it, though an agent could do it. In at least 2 the wording sounds like a commitment but nothing binds the user, so the director should decide.
3. Three practice runs each of `v0-control`, v5 and v6, on the final practice cases, are committed.
4. The Notes give the three versions' totals side by side, and say whether v6 makes a blocking mistake, hands over every question only the user can settle, and still passes "Doesn't ask you" in `bar.json`. If it doesn't, the Notes and `## In plain words` open by saying so, and the ticket still ships.
5. The exam, `bar.json`, `page.md` and the `speck-director` skill are unchanged, and `run.mjs --exam` isn't run. No test that passed before this change fails.

## Out of scope
- The exam run, which follows separately.
- Any other change to the instructions.

## Notes
- The user gave this rule on 2026-12-29, in these words and with no exceptions.
- Never open `evals/director/exam/` or its results' rows, or a branch that changes them.
- The risk is a director that hands over too much: ordinary choices, such as picking a tool or agreeing with a plan, bind nobody. The second kind of case in criterion 2 is there to catch that.
- This repository is public: cases are about the invented travel guide, with no real name, word or figure from another project.
- The nine runs cost about $3, and the runner starts `claude` itself.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
