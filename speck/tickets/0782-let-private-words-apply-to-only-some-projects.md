---
id: "0782"
title: "Let private words apply to only some projects"                # one outcome, no "and"
status: building            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 2              # 1 (highest) to 5, or 0 on a fix ticket
size: S                  # S | M  (L is never ready; split it)
risk: low                # low | high (auth, payments, data deletion, migrations, infra, secrets)
kind: code               # code | task (what the build does: changes the project's code, or does a task and leaves its result in outputs/)
type: ""                 # blank | bug (a ticket that fixes a defect) | fix (fixes a broken base branch, at priority 0)
level: ""                # blank: no level, so the settings decide. Otherwise one of the levels in speck/config.yml, such as quick, balanced or deep
builder: ""              # blank: the builder your settings give when the build starts
builder_model: ""        # blank: your settings' builder_model, given only to the builder they name
builder_effort: ""       # blank: your settings' builder_effort. Otherwise low | medium | high | xhigh | max
reviewer: ""             # blank: the reviewer your settings give when each review round starts
reviewer_model: ""       # blank: your settings' reviewer_model (blank there too: the reviewer's default)
reviewer_effort: ""      # blank: your settings' reviewer_effort. Otherwise low | medium | high | xhigh | max
source: ""               # e.g. speck/ideas/2026-10-08-csv-export.md
after: []                # ticket ids that must be done first
created: 2026-11-28
started: "2026-12-28T20:45:01.900Z"

---
# 0782 · Let private words apply to only some projects

**Status:** 🔨 building

## Problem
Every word in `~/.config/speck/private-words` applies to every project on the machine. A word kept out of one project, such as another project's name, is all over that other project's own files, so its commits are refused. A project worked round this with a local edit to its `.speck/scripts/private-words.mjs`, which the 1.8.0 update overwrote on 2026-11-26 and broke its main branch's tests.

## Outcome
A private word can be limited to the projects it's private in, so no project needs a local edit to speck to work.

## Acceptance criteria
1. In `~/.config/speck/private-words`, words under a line `[<project>]` apply only in the project of that name (its folder's name), until the next such line; words before any such line apply in every project, as today.
2. In a project a scoped word doesn't apply to, the ready check, the commit check, ships and review-round redaction all ignore it.
3. Saved test logins (`speck logins`) still count as private words in their own project, whatever the list says.
4. The brief's section on private words describes the `[<project>]` lines.
5. No test that passed before this change fails.

## Out of scope
- Moving the list out of the home folder.

## Notes
- Found 2026-11-28: another project had a local edit to `privateWordList` with the comment "Re-apply after each speck update"; the 1.8.0 update overwrote it and its own fix ticket put it back.
- `privateWordList(repo)` in `scripts/private-words.mjs` reads the file; `test/luro-0082.test.mjs` reads it for speck's own repo, which keeps every word that applies to speck.
- Once shipped, the user can put that project's name under `[speck]` and the other project can drop its local edit.
- Failing before this build: 0585 AC4: at 320 px wide a row is at least 44 px tall and a long title is cut off on one line (0599); 0586 AC4: at 320 px wide each row is at least 44 px tall, long titles are cut off on one line (0599), and an empty lane shows the real face; 0587 AC4: at 320 px wide each row is at least 44 px tall, long titles are cut off on one line (0599), and the tiles fit; 0599 AC1, AC3, AC4: at 320 and 1280 px, every closed row is one title line and one details line; an open one wraps. (The recorded output is cut short, so the names come from fix ticket 0804, made for the same commit's failed run.)
- Self-check: added a test that the installed git hooks find the project's name in a worktree, and made the words after an empty `[]` line apply in every project, so a slip never leaves a word unchecked. `test/panel-0626.test.mjs` and the tests' own reader of the list now read the words that apply to speck, as the list can hold other projects' words.
- speck (2026-12-28 21:16 UTC) told you: Nothing looks stuck, and you don't need to do anything. The code is written and the ticket's own tests pass, but about 20 of the build's minutes went on two runs of the related tests that were each cut off by the 10-minute limit on one command. The first never started, because ticket 0804's tests were using the shared test workers. The second also met that queue, then ran out of time partway through. A third run, started at 21:13 UTC without relying on that limit, is moving. The related run is large, 189 test files, mostly because this ticket changes docs/brief.md, which many tests read. Why: The build's log shows the two runs cut off at 21:03 and 21:13 UTC and the messages about waiting for 0804's workers, and the test output being written since 21:13 had reached about 500 tests by 21:16 with no failures.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
