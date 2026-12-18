---
id: "0783"
title: "Show the panel full screen on a wall or tablet display"                # one outcome, no "and"
status: done            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 2
size: M
risk: low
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
after: []
created: 2026-12-17
started: "2026-12-18T19:01:25.440Z"
approved: "2026-12-18T22:42:13.719Z"
blocked_at: ""
waited_seconds: 23
finished: "2026-12-18T22:49:16.604Z"

---
# 0783 · Show the panel full screen on a wall or tablet display

**Status:** ✅ done

## Problem
People running speck all day want the board on a dedicated screen, such as a wall display or a landscape tablet beside their desk, to see where everything is at a glance. The panel is laid out for a browser window beside other work: its chrome takes space, it needs scrolling on a wide screen, and it doesn't keep itself current without interaction.

## Outcome
The panel has a full-screen board view that fills a wide or tablet screen, shows every ticket in play at once, and keeps itself up to date untouched.

## Acceptance criteria
1. A full-screen view, opened from the panel and by its own address, shows the board with no settings or side chrome, using the whole width and height of the screen.
2. On a landscape screen from 1280×800 up to 2560×1600, every status column with tickets shows without sideways scrolling; a column with more tickets than fit scrolls on its own, and empty columns collapse.
3. Each ticket card shows its id, title, status, how long it has been in that status, and whether it needs the user, readable from arm's length (at least 16px text at 2560×1600 on an 11-inch tablet's scaling).
4. The view refreshes itself as tickets change, without a reload, and keeps the screen awake where the browser allows it; it works the same through `--url` behind a private tunnel.
5. Pictures of the view at 1280×800 and 2560×1600, in the light and dark looks, are kept with the review pack (checked by review).

## Out of scope
- Grouping tickets into work streams (0784); editing tickets from this view.

## Notes
- Requested 17 December 2026 for a dedicated tablet beside a desk.
- Failing before this build: none
- Every ticket in play means every status but done and cancelled: those have no column. A shipping ticket stays under Approved until its ship ends.
- The link to the board is at the end of the panel's Settings, as the header has no room for another button on a phone.
- Two tests fail on main as it is too, though the recorded result from 27 November passed: 0721 AC1 (test/run-reads-0721.test.mjs) every time, as it relies on 24 November 2026 being within the last 7 days, and 0476 AC2, the swipe test (test/panel-0476.test.mjs), now and then, as the browser drops the end of its touch (1 run in 3 on main, 1 in 3 here, run alone). Neither is changed here.
- Each ticket's time in its status is answered on its own, at /api/status-times, so the board data and speck status are unchanged.
- Self-check: added a test that a stream which dies without an error is started again.
- Went with the recommendation: Wait for 0786 to ship, then ship this ticket as it is (chosen by speck, as watch is decide, 2026-12-18 22:39 UTC).

## In plain words
speck now has a full-screen board for a wall display or a tablet beside your desk. It has a column for each status, with a card for every draft and every ticket on its way: its number, title, status, how long it has been there, and "Needs you" in orange when it's waiting for you. Columns with nothing in them shrink to a thin strip, and finished tickets aren't shown.

To see it, open the panel's Settings and press Full-screen board at the very end, or add /board to the panel's address. It follows the light or dark look you chose in that browser. Move the mouse or touch the screen to bring up two buttons, Full screen and Back to the panel, which fade away again after a few seconds.

It updates by itself, says so if it loses touch with the panel, and asks the browser to keep the screen awake. Browsers only allow that on the same computer or over a secure (https) address, so it's worth checking that your tablet stays on the first time you use it.

## Blocked question
This ticket is finished and approved, but it has been stopped from shipping three times by the same failing test: "0721 AC1: a second board check with nothing changed reads no done or cancelled ticket's build log and starts no git for them". This ticket didn't break it. The test relies on a date in November that is now too old, so it fails on main by itself as well, and speck missed that because it reused main's pass from 27 November. Ticket 0786 fixes the test, and was being shipped when this was written. Should this ticket wait for 0786 to ship and then ship as it is, or should it change that test itself? I recommend waiting: the fix is already on its way, and nothing in this ticket needs to change.

Recommended: Wait for 0786 to ship, then ship this ticket as it is
Other options: Change the failing test in this ticket as well, which repeats 0786's work and needs another review; Cancel this ticket
Changes what you'd notice: no
Clear winner: yes

## Review log
Round 1 (codex): approve.

## Delivery log
- Review rounds: 1
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 329,485
- Elapsed since build started: 221 min
- Changed lines: 446 (limit 5000)
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->

Follow-ups:
- Saved to the inbox: the 0721 AC1 test fails on main every time, as it has a fixed date (speck/ideas/2026-12-18-stop-the-0721-board-check-test-failing-as-time-passes.md).
- Skipped as a duplicate: the 0476 AC2 swipe test fails now and then on main, as the browser drops the end of its touch. Same test file and cause as speck/ideas/2026-11-27-steady-the-0476-ac4-swipe-test-under-heavy-load.md.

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
    "reviewed_sha": "b8e8cd792d7fbd7f1ad96b1c51580b6e7deffe33",
    "session": "fresh",
    "thread_id": "01a28a98-9ac4-7360-90d8-2a90dbe809bb",
    "builder_response": "- Tests run: test/board-view-0783.test.mjs test/board-view-browser-0783.test.mjs test/run-reads-0721.test.mjs test/panel-0476.test.mjs test/settings-layout-0729.test.mjs test/settings-team-0652.test.mjs\n- Before this, `speck test --related` ran once. Every failure it found that this change caused is fixed in this change's own code, with no existing test changed.\n- Two tests still fail, and both fail on main without this change (checked by running them in the main checkout, see the ticket's Notes): 0721 AC1 every time, as it has a fixed date that must be within the last 7 days, and 0476 AC2 now and then, as the browser drops the end of its touch. Neither is changed here.\n- AC5: pictures at 1280×800 and 2560×1600 in both looks, and of the link in Settings, are kept with the review pack (`speck pack 0783` lists them). They show a demo project on a real panel run from this branch.\n- \"Every ticket in play\" is read as every status except done and cancelled, which have no column.\n",
    "seconds": 30,
    "usage": {
      "input_tokens": 328667,
      "cached_input_tokens": 270737,
      "cache_write_input_tokens": 0,
      "output_tokens": 818,
      "reasoning_output_tokens": 19
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 57930,
      "cached": 270737,
      "write": 0,
      "output": 818
    },
    "cost_usd": 0.1511137,
    "tests": {
      "failing": 2,
      "second_try": []
    },
    "saved_at": "2026-12-18T19:20:15.955Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "panel.mjs serves /board; panel-settings.js boardLink opens it. Passing AC1 browser tests verify the board fills the viewport and controls fade away."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "board.css uses flexible columns and independently scrolling lists. Passing browser tests exercise 1280×800 through 2560×1600, collapsed empty columns and overflow."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "board.js cardOf renders the required facts; status-since.mjs derives status times. Passing AC3 tests cover recorded and committed times, needs-user states and minimum browser text sizes."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "board.js follows events, retries lost streams and requests screen wake locks. Passing AC4 tests cover updates, reconnection, wake-lock loss and --url Host handling."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "The shared review-pack pictures/0783/pictures.json lists both requested sizes in light and dark looks (1.png, 2.png, 4.png, 5.png), alongside Settings pictures. The inspected board picture shows the intended full-screen layout."
      }
    ],
    "findings": [],
    "escalation_question": "",
    "summary": "The dedicated board fills the screen, keeps active tickets visible in status columns, shows their age and highlights those needing attention. Tests cover layout, live updates and keeping the screen awake. The requested pictures are saved. The two reported test failures concern existing behaviour outside this change."
  }
}
```

</details>
