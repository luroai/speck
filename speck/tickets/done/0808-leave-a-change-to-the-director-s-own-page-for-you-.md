---
id: "0808"
title: "Leave a change to the director's own page for you to ship"                # one outcome, no "and"
status: done            # draft | ready | building | reviewing | blocked | approved | done | cancelled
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
approved: "2026-12-29T09:47:51.237Z"
finished: "2026-12-29T09:54:52.368Z"

---
# 0808 · Leave a change to the director's own page for you to ship

**Status:** ✅ done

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
A ticket that changes the page saying what your project's director may do, or that turns the director on, now always waits for you to ship it. It doesn't matter how low its risk is or what your automatic shipping settings say. You ship it the usual way, with the Ship button or the ship command.

To see it, look at such a ticket once it's approved: its review pack and its "Ships by itself" fact say it's waiting for you and why, and speck's running log says so once.

Turning the director off doesn't make a ticket wait, and nor do changes to the page that had already shipped before the ticket picked them up. If speck can't work out whether a ticket changes either one, the ticket waits for you.

## Blocked question
This ticket says 0806 (the director's setting and page) must be done first, but 0806 is still being built. speck started this one anyway because its `after: 806` isn't written as a list (`after: ["0806"]`), so speck ignored it. Should this build wait until 0806 has shipped, or go ahead now? I recommend waiting: this ticket protects a page and a setting that 0806 makes, and going ahead means it could ship first, with the brief describing a setting that doesn't exist yet. No code has been written. To wait, leave this question unanswered until 0806 has shipped, then answer "0806 has shipped, carry on".

Recommended: Wait until 0806 has shipped, then carry on
Other options: Build it now from what 0806's ticket says the page and setting will be, and risk it shipping first
Changes what you'd notice: yes
Clear winner: yes

## Review log
Round 1 (codex): approve.

## Delivery log
- Review rounds: 1
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 146,510
- Elapsed since build started: 242 min
- Changed lines: 84 (limit 5000)
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->

Follow-ups:
- speck ignores an `after:` that isn't a list, such as `after: 806`, without saying so, so the ticket starts before the one it depends on. The ready check could refuse it, or speck could read it as a list of one. Already in the inbox: `speck/ideas/2026-12-29-refuse-an-after-that-isn-t-a-list.md`.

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
    "reviewed_sha": "d444aa1c6615688f0c49b2d87e7a3ee5db0024e6",
    "session": "fresh",
    "thread_id": "01a2c132-4905-7d73-ad89-9adf0203300d",
    "builder_response": "- Tests run: `speck test --related test/director-hold-0808.test.mjs` (the ticket's own test file, the checks files and every existing test file that names a changed file): 3349 passed, 0 failed, 5 skipped. No existing test file was changed.\n- Before the change, 13 of the 14 new tests failed; the other checks that turning the director off holds nothing. One of the 13 (the user can still ship it) failed then because of its fixture, since fixed, not because of the missing behaviour.\n- What counts as the ticket's own change is the net difference between its branch and the newest base commit it contains (`baseIn` in scripts/director-hold.mjs), so a change made and undone on the branch holds nothing, as it ships nothing.\n- `speck run` printed nothing before for an approved ticket it wouldn't ship, so both its queues now say why a held one waits, once per approval.\n",
    "seconds": 31,
    "usage": {
      "input_tokens": 145469,
      "cached_input_tokens": 100697,
      "cache_write_input_tokens": 0,
      "output_tokens": 1041,
      "reasoning_output_tokens": 179
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 44772,
      "cached": 100697,
      "write": 0,
      "output": 1041
    },
    "cost_usd": 0.1100237,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-29T09:47:38.956Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "scripts/director-hold.mjs directorHold compares the committed page entries. autoShipBlocker enforces the hold; manual shipping bypasses it. Passing AC1 tests cover adding, editing, renaming, removing and manually shipping the page."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "directorHold compares directorOn values parsed from both committed configurations. Passing AC2 tests cover enabling the director, disabling it and changing another setting."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "baseIn compares against the newest incorporated local or upstream base commit. Both passing AC3 tests exercise inherited base changes and distinguish subsequent ticket edits."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "statusData supplies auto_ship_why; both review packs use directorHoldLines; both run queues use holdSayer. Passing AC4 tests exercise these outputs, including pull request mode."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "The brief's 'Humans hold two gates' passage says changes to the director page or enabling its setting wait for the user to ship. The document test checks a file-name fact. The recorded test output confirms 3349 passed, zero failed and five skipped."
      }
    ],
    "findings": [],
    "escalation_question": "",
    "summary": "Changes to the director's page or tickets that enable the director now wait for you to ship them. Changes inherited from the base branch remain eligible for automatic shipping. The reasons appear in status, review packs and run output. The tests exercise the intended behaviour, and I found no blocking issues."
  }
}
```

</details>
