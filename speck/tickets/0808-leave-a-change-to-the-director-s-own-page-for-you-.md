---
id: "0808"
title: "Leave a change to the director's own page for you to ship"                # one outcome, no "and"
status: building            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 2              # 1 (highest) to 5, or 0 on a fix ticket
size: S                  # S | M  (L is never ready; split it)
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
after: 806                # ticket ids that must be done first
created: 2026-12-29
started: "2026-12-29T05:46:12.947Z"
blocked_at: ""
waited_seconds: 11604

---
# 0808 · Leave a change to the director's own page for you to ship

**Status:** 🔨 building

## Problem
The director's weekly total and what must never happen are the user's to set. But a build can edit any file in its branch, so with `auto_ship` on, a ticket could raise the total or turn the director on, and ship, without the user seeing it.

## Outcome
A ticket that changes what the director may do ships only when the user ships it.

## Acceptance criteria
1. An approved ticket whose branch adds, changes, renames or removes `speck/director.md` never ships by itself, whatever `auto_ship`, `auto_ship_risk` and its own risk say. The user can still ship it with `/speck-ship` or the panel's Ship button.
2. The same goes for a ticket whose branch changes the value of `director` in `speck/config.yml` to `on`. A change to any other setting there, or to `off`, holds nothing.
3. Only the ticket's own changes count: one whose branch has merged in the base branch's own changes to the page or the setting, and made none itself, isn't held.
4. The reason, naming the file or the setting, is given wherever speck says why an approved ticket won't ship by itself: `auto_ship_why` in `speck status --json`, the review pack and what `speck run` prints.
5. The brief says such a ticket waits for the user to ship it. No test that passed before this change fails.

## Out of scope
- Stopping a build editing the page in its branch: the user sees the change in the review pack before shipping it.
- A commit made straight to the base branch by hand.

## Notes
- `autoShipBlocker` and `autoShipWhyNot` in `scripts/ship.mjs` give the reasons a ticket waits, and `scripts/criteria-changed.mjs` already tells a ticket's own change from one the base branch brought in (0802). `scripts/ship.mjs` has 599 of its 600 lines (0078).
- Made by the owner of initiative "director" in its round of 2026-12-29 05:44 UTC.
- Set ready by the owner of initiative "director" under its standing approval (2026-12-29 05:46 UTC).
- The user's answer to the blocked question (2026-12-29): go with the recommendation. 0806 has shipped, so the build carries on.
- Failing before this build: none
- Self-check: the remote's base branch, merged in before the local one catches up, isn't counted as the ticket's own change; when git can't tell, the ticket waits; `speck run` says so in pull request mode too.
- speck (2026-12-29 09:38 UTC) told you: 0808 isn't stuck in its own code: the change and its tests are written, but its quick test run couldn't get a turn. The machine shares 7 test workers, and two background full suites (speck's and carbon's) held 6, while this run needs at least 2. It gave up after 8 minutes without running a test, and the build then queued two more runs in the background, which had shown no result when I looked at about 09:39 UTC. Draft fix ticket 0813 already covers this, so I made no second one: setting it ready is what would stop it happening again. The build should carry on by itself once its tests get a turn. Why: The build's session shows the run giving up at 09:18 UTC with those two suites named as holding the workers, and nothing new since 09:18:53, when it said it was waiting for its queued runs. 0811 was held up the same way this morning, which is why 0813 exists.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
This ticket says 0806 (the director's setting and page) must be done first, but 0806 is still being built. speck started this one anyway because its `after: 806` isn't written as a list (`after: ["0806"]`), so speck ignored it. Should this build wait until 0806 has shipped, or go ahead now? I recommend waiting: this ticket protects a page and a setting that 0806 makes, and going ahead means it could ship first, with the brief describing a setting that doesn't exist yet. No code has been written. To wait, leave this question unanswered until 0806 has shipped, then answer "0806 has shipped, carry on".

Recommended: Wait until 0806 has shipped, then carry on
Other options: Build it now from what 0806's ticket says the page and setting will be, and risk it shipping first
Changes what you'd notice: yes
Clear winner: yes

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->

Follow-ups:
- speck ignores an `after:` that isn't a list, such as `after: 806`, without saying so, so the ticket starts before the one it depends on. The ready check could refuse it, or speck could read it as a list of one.
