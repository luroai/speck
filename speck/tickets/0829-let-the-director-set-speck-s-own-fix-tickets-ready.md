---
id: "0829"
title: "Let the director set speck's own fix tickets ready"                # one outcome, no "and"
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
after: ["0828"]                # ticket ids that must be done first
created: 2026-12-29
started: "2026-12-30T06:14:05.901Z"

---
# 0829 · Let the director set speck's own fix tickets ready

**Status:** 🔨 building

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
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
