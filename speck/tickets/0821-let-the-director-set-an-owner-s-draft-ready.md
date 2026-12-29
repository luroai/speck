---
id: "0821"
title: "Let the director set an owner's draft ready"                # one outcome, no "and"
status: building            # draft | ready | building | reviewing | blocked | approved | done | cancelled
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
after: ["0820"]                # ticket ids that must be done first
created: 2026-12-29
started: "2026-12-29T15:16:59.581Z"
waited_seconds: 9221
blocked_at: ""

---
# 0821 · Let the director set an owner's draft ready

**Status:** 🔨 building

## Problem
When an initiative has no standing approval, every draft its owner writes waits for you to set it ready, even with the director on. The work stops until you look.

## Outcome
When an owner asks for one of its drafts to be built and the director agrees, that draft is set ready.

## Acceptance criteria
1. In a round, `speck owner ask` takes `--sets="ready=<ticket>"`: choosing the recommended option sets that ticket ready. It's refused, and no question is saved, unless the ticket is a draft this initiative's owner created and it passes the ready check. Wherever the question's options are shown, that option says it sets the ticket ready when the director chooses it.
2. When the director answers such a question with its recommended option, the ticket becomes `ready` on the base branch, with a line in its Notes saying the director did it and why, committed alone. Any other option, or handing it over, leaves it a draft. If it can't be set ready, the question still waits, the ticket is as it was, and speck says why.
3. The code refuses it, whatever the director was told: when the ticket is no longer that owner's draft, fails the ready check or differs from what it said when the question was asked; and when `owner.max_open`, `owner.max_per_week`, the initiative's budget or the weekly total would stop its owner setting it ready. A ticket the director set ready counts towards both limits. No director's run starts for the question until the round that asked it has ended and its tickets are committed.
4. `speck set <id> status ready` is refused from the director's run, the watch agent's run and a build `speck run` started, as it already is from an owner's round. You can still set any draft ready.
5. Each ticket set ready this way is in `decided` in `speck status --json` once, as the director's, and in the panel's Decided for you list. The rule on who may set a ticket ready names this second exception wherever speck gives it: `AGENTS.md`, the section `speck init` writes, the skills and the brief. The director's brief for such a question gives the draft's text. No test that passed before this change fails.

## Out of scope
- Drafts nobody's owner wrote, such as the watch agent's fix tickets and your own: a later ticket.
- Turning a standing approval on, which stays yours. With one on, the owner sets its drafts ready itself and needn't ask.
- Setting it ready when you give the answer yourself: you still use `speck set <id> status ready`.
- What ships: `auto_ship` and the review decide that as they do today.

## Notes
- The user asked for this in the initiative: the director sets tickets ready. It works only while the director is on, which only the user can turn on.
- It's the third change an owner's question can name, after a limit (0816) and closing the initiative (0820). `setsArg`, `cantChange` and `makeChange` in `scripts/director-close.mjs` are the way in to both, and `actOnAsk` in `scripts/director-answer.mjs` makes the change. They take anything that isn't a closing as a raised limit, as do `setsText` and `setsSays` in `scripts/owner-questions.mjs`, so this one needs a branch and words of its own in each. `applyChange` in `scripts/director-raise.mjs` writes an initiative's file, not a ticket's.
- `ownerReady` in `scripts/owner-ready.mjs` has every check criterion 3 names, but it works only inside a round and needs `owner.ready` on. Share its checks rather than copy them. `ownerReadies` reads the Notes lines that count towards `owner.max_per_week`, and `ownerDecided` lists the same lines as the owner's, so the director's line must count in the first and stay out of the second.
- A question can be answered while its round is still running, before speck has committed the draft. Hence the last part of criterion 3. An owner that edits the draft after asking makes the director's answer refused, so the `speck-owner` skill should say to ask last.
- Check first which of criterion 4's refusals already exist: `notTheUser` names who isn't the user, and `checkRoundSet` in `scripts/owner.mjs` covers only a round. A build must still be able to change its own ticket's status in every other way it does now.
- One question names one ticket. The director's five answers to an initiative in seven days then also limit how many it can set ready.
- `AGENTS_SECTION` in `scripts/install.mjs` is the section `speck init` writes.
- Examples in tests and the skills are made up: this repository is public.
- Made by the owner of initiative "director" in its round of 2026-12-29 13:44 UTC.
- Set ready by the owner of initiative "director" under its standing approval (2026-12-29 15:16 UTC).
- Failing before this build: none
- Self-check: the tests no longer inherit the session of the build they run in (`test/support/tmp.mjs`), as `speck set <id> status ready` is now refused there and eleven older tests use it.
- Still to do once the question below is answered: pictures of the two changed panel views, then the first review round. Every test file that names a changed file has been run, in parts, and passes.
- speck (2026-12-29 16:26 UTC) told you: The build is moving again and main is fine, so it needs nothing from you. It lost about 32 minutes queueing for the test workers this machine shares, about 16 minutes when it was cut off as the machine restarted, and 10 minutes to a related-test run that hit its time limit. One thing may slow other builds: a paused test run from carbon's ticket 0373 (process 99349, still paused at 16:22) was first in the queue for small test runs, and those behind it can't start until it carries on or ends. If it's still paused, resume or end it. Why: The build's log shows four 8-minute waits that ran no tests, first behind full suites and carbon's 0411, then behind the paused run while only 3 of 7 workers were in use; its own 17 tests pass, it is now fixing one script that went over 600 lines and running the last related tests, and the full suite passed on main at 16:13.
- Went with the recommendation: Keep it for fix tickets only (chosen by the user in the panel, 2026-12-29 18:59 UTC).

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
Criterion 4 stops a build from setting any ticket ready. But when the main branch's own tests are failing, a build today writes a fix ticket and sets it ready without asking you, so the repair starts by itself. You asked for that in 0116 and 0252, and this ticket doesn't mention it. Should a build still be able to do that? If so, only for a fix ticket, and every other ticket is refused as criterion 4 says. If not, a fix ticket a build writes stays a draft until you set it ready, and tickets that can't ship until the main branch is mended wait with it. The fix tickets speck run writes itself aren't affected. I recommend keeping it, because losing it would leave a broken main branch waiting for you.

Recommended: Keep it for fix tickets only
Other options: Refuse builds every ticket, fix tickets included
Changes what you'd notice: yes
Clear winner: yes

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
