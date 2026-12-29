# Agent guide

1. Read `docs/brief.md` for the full design: workflow, ticket size rules and the review loop protocol. The code, the tickets and the tests are the record of what speck does today.
2. Work only from a `ready` ticket in `speck/tickets/`. If no ticket exists for the change, create one or ask.
3. Keep changes within the ticket's size limits (`speck/config.yml`). If the work is bigger, stop and propose a split.
4. Never merge or ship unless the user runs `/speck-ship` or clicks the Ship button in an approved ticket's review pack in the panel, except for `speck run`'s ship queue, which ships an approved ticket only when `auto_ship` in `speck/config.yml` allows it. Never approve your own work. Review is done by the configured reviewer.
5. Change `docs/brief.md` only when a ticket changes the workflow, the ticket size rules or the review loop protocol, or adds or removes a command or a setting. Otherwise write no criterion that the brief describes the change, and add no sentence about it to a command's row. Each row of the brief's commands table is one long line, so two tickets that add to the same row can't both ship without a conflict, and a ticket that changes the brief brings every test that reads it into its `speck test --related` run. A release's changelog entry is where a change is described.

Use British English in docs.

## Quick tests

Test each criterion the quickest way that really checks it. Quick: the fake page from `fakePage()` in `test/support/panel.mjs` for the panel's page script, calling the functions in `scripts/` directly, and running a speck command with `speck()` from `test/support/cli.mjs`, which runs it in the test's own process. Slow: a real browser from `browserPage()`, a real panel from `startPanel()`, starting `speck run`, and starting a speck command as a process of its own (about 0.2 seconds each time, and a test file can run a hundred), each of which starts a real process. A slow one is worth it only when the criterion is about what only the real thing does, such as selecting text in a browser or a build process starting and stopping.

## speck

This repo uses speck. Work only from a `ready` ticket in `speck/tickets/` (use `/speck-build <id>`). Never approve your own work, and never merge or ship unless the user runs `/speck-ship` or clicks the Ship button in an approved ticket's review pack in the panel, except for `speck run`'s ship queue, which ships an approved ticket only when `auto_ship` in `speck/config.yml` allows it. Set a ticket ready only when the user's latest message tells you to set that ticket ready: nothing else counts, not choosing an option, approving wording, answering a question or agreeing to a plan. There are two exceptions. One is an initiative's standing approval (`owner.ready`), which only the user turns on: in that initiative's own rounds, its owner sets the drafts it wrote for it ready with `speck owner ready`, of any kind and risk, within the limits the user set. The other is the project's director (`director`), which only the user turns on: when an initiative's owner asks for a draft it wrote to be built, with `speck owner ask`, and the director chooses that, speck sets the draft ready, within the same limits.
