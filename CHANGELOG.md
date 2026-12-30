# Changelog

## 1.14.0 · 30 December 2026

What's new since 1.13.0. A minor release that gives a project a director: an agent that answers the questions that would otherwise wait for you, going by a page you write. It's off until you turn it on. With it off, an initiative's owner can now ask you a question, Decided for you says who made each call, and a build's quick test check no longer waits behind whole suites on a machine with few cores. Costs speck works out itself are still estimates at API list prices.

### Getting started

- Install this release with `npx github:luroai/speck#v1.14.0 init`.

### The director

- `speck config set director on` turns it on and makes `speck/director.md` from a template. Write in it your priorities, what must never happen and `weekly_total`, the most the whole project may cost in any seven days, in US dollars. Then commit it with `speck/config.yml`. Only the page as committed on your base branch counts, and the director decides nothing until all three are there. Only you can turn it on, and it's off by default.
- `speck director` shows what the page says, what the project has cost against the total and anything wrong with the page.
- `speck run` starts the director, one run at a time, on the watch agent's agent, model and effort. What each run costs counts towards the weekly total.
- Once the project has cost its weekly total, speck starts no new builds and no owners' rounds until enough of that cost is over seven days old. Builds already started carry on, and approved tickets still ship. `speck status` says when work can start again.
- A ticket that changes `speck/director.md` or turns the director on never ships by itself: it waits for you to ship it.

### What the director decides

- It answers blocked builds' questions, whatever the ticket's risk, with any of the options, up to 3 times on one ticket. It does this in place of `watch`, so a project on `watch: decide` no longer has speck take each recommendation once the director is on. A question that needs a look at the running app stays with `watch`.
- It answers the questions initiatives' owners ask, up to 5 for one initiative in seven days. When an owner asks for it, its answer can raise that initiative's weekly budget or its limits on how many tickets are open at once and set ready in a week. None of the three goes above twice its lowest value in the last seven days, and the budget never goes above the project's weekly total. It can also mark the initiative done, or set one of that owner's drafts ready, whatever that draft's risk.
- With `watch` set to `fix` or `decide`, it answers the questions speck asks about stuck work, and can set ready the complete fix tickets speck writes, up to 5 in seven days and never a high-risk one. With `watch` on `tell`, the default, speck asks and writes none of these.
- With `auto_ship` on, an approved ticket held back only because its acceptance criteria changed ships once a second agent and the director have both let it.
- An answer that changes how the work is checked, such as dropping a test or relaxing a limit, counts only once a second agent agrees.
- The second agent has to be of another make than the director, such as Codex beside Claude. Without one set up on your machine, those two wait for you.
- At most once a day it sorts the ideas inbox, up to ten notes at a time. It drops notes that a ticket or another note already covers, and makes up to three draft tickets from ones worth building, with none while ten it made are still drafts. Only you set those drafts ready. It never touches ideas you captured yourself.
- When it answers a question it has settled before, it can leave one idea note suggesting what would stop it coming up again.
- It leaves with you any question marked as needing a payment, a password or signing in as you, and any it hands over or doesn't answer, with the reason in `speck status`.

### Overruling it

- Each decision is in the panel's Decided for you for seven days, with its reason.
- `speck owner answer <initiative> <number> "<answer>"` replaces its answer to an owner with yours, and puts back what its answer changed unless things have moved on, such as a build that has started.
- `speck restore <note>` brings back an inbox note it dropped.
- No command takes back its answer to a build's question or about stuck work, or a ticket it let ship. While such a ticket is approved and waiting to ship, you can still ask for changes.

### Questions from initiatives' owners

- With the director off too, an initiative's owner can ask you a question when its work waits on a decision that's yours. It counts under Needs you in `speck status`, the panel and All projects, with its options, the owner's recommendation and why. Answer with `speck owner answer <initiative> <number> "<answer>"`, giving an option or your own words, and the owner's next round starts with it, within its hours and budget.
- An owner can have three questions waiting at once. Your answer changes no setting or ticket: you still do that yourself. Questions and answers are committed with the initiative, so put nothing private in one in a public repository.

### Decided for you

- Each call says who made it: the director, an initiative's owner or speck. The words at the top of the list no longer claim every call as speck's when some weren't.

### Test runs

- On a machine that shares 5 to 9 test workers, such as one with 8 cores, speck now keeps 2 of them back for small test runs, so a build's check of its own test files can start while whole suites run. Before, it could wait 8 minutes and give up. A whole suite there may get one worker fewer. Other machines work as before.

### speck's watch agent

- With `watch` set to `fix` or `decide`, speck's questions about stuck work now give options and a recommendation, shown in `speck status`, the panel and the ticket's Notes. You can still answer in your own words.
- The draft fix tickets it writes now come with an outcome and acceptance criteria that pass the ready check. Without the director they still wait for you to set them ready.

### What agents may change

- speck now refuses `speck set <id> status ready` from a build `speck run` started and from the watch agent, as it did from an owner's round. A build may still set ready the fix ticket for a broken base branch.
- It also refuses them raising or clearing an initiative's budget, or marking an initiative done or dropped.

### Prices

- The shipped price table has been refreshed with this release's rates, taken on 30 December 2026.


## 1.13.0 · 28 December 2026

What's new since 1.12.0. A minor release about speck leaving you alone when it doesn't need you. The full suite can keep to set hours, such as overnight, so daytime ships don't share the machine with it. A private word can apply to only some of your projects. With `watch: decide`, speck settles two more kinds of low-risk question itself, so a project already on `decide` behaves differently after updating. `speck status` no longer asks you to ship a ticket speck is already handling. Costs speck works out itself are still estimates at API list prices.

### Getting started

- Install this release with `npx github:luroai/speck#v1.13.0 init`.

### If you already use `watch: decide`

These two change what speck does as soon as you update, without any setting to turn on. To keep being asked, set `watch` to `fix`, `tell` or `off`, where neither applies.

- When a low-risk ticket runs out of review rounds, speck now goes with its build's recommendation and allows it 2 more review rounds itself. Before, that question always waited for you. It counts towards the 3 recommendations speck may take for one ticket: after the third, or when the ticket isn't low risk or its question has no recommendation, it waits for you as before. The ticket's Notes, its review pack and its review log say speck allowed the rounds, not you.
- With `auto_ship` on, a low-risk ticket whose acceptance criteria changed now ships by itself when every change came after a recorded decision to go with a build's recommendation, whether speck or you made it. Before, any change to the criteria made it wait for you. A change with no such decision before it still waits, and so does a ticket anything else holds back. The review pack still shows what each criterion was and is now, and says whether the ticket ships by itself.

### The full suite's hours

- `full_suite_hours` keeps the full suite, `commands.test_full`, which `speck run` runs on the base branch after ships, to a span of hours in the machine's local time. Set it with `speck config set full_suite_hours 01:00-06:00`. The span may cross midnight, such as `22:00-06:00`.
- A run starts only within the hours, and one still going when they end carries on. Once a run has a result, passed or failed, no other starts until the hours next come round, even when newer work ships or `speck run` restarts. A run that ends without a result is tried again within the hours. With `watch: fix` or `decide`, a failure still gets its fix ticket as before.
- Blank or missing, as it is until you set it, full runs start at any time. `speck config show` lists the setting under Shipping.

### Private words for some projects

- In `~/.config/speck/private-words`, words under a line `[<project>]`, giving the name of a project's folder, now apply only in that project, up to the next such line. The ready check, the commit check, ships and saved review rounds ignore them in every other project. Words before the first such line apply in every project, so a list you don't change works as before.
- Each project needs this version before it understands these lines: an older one still applies every word. If you edited a project's `.speck/scripts/private-words.mjs` to get round this, updating replaces your edit, so move its words under a `[<project>]` line first.
- Saved test logins' passwords still count as private words in their own project, whatever the list says.

### `speck status`

- An approved ticket whose ship didn't finish, and which `speck run` is carrying on, is no longer counted as waiting for you. Its line says speck is handling it and what it's doing: its build is working on it, or it will be shipped again when `main` or its branch has a new commit. One that nothing is carrying on is still listed as waiting for you.
- `/speck-status` now tells your agent never to ask you to ship a ticket speck is handling.

### Prices

- The shipped price table has been refreshed with this release's rates, taken on 28 December 2026.


## 1.12.0 · 21 December 2026

What's new since 1.11.0. A minor release about running several builds on one machine. Test runs from every project on the machine can now share its cores rather than each taking all of them, so builds going at once stop slowing each other down and stop failing tests that only fail on a busy machine. A ship that can't merge says so straight away, an approved task can ship by itself if you let it, and an initiative's owner can use its standing approval when it triages the inbox. Costs speck works out itself are still estimates at API list prices.

### Getting started

- Install this release with `npx github:luroai/speck#v1.12.0 init`.

### Sharing the machine's test workers

- Put `{workers}` in a test command, `commands.test`, `commands.test_full` or `commands.test_files`, where it says how many test files or processes to run at once, such as `node --test --test-concurrency={workers} {files}`, `vitest run --maxWorkers={workers}` or `pytest -n {workers}`. Each run then takes a share of the machine's test workers, and `{workers}` stands for how many it got.
- Every such run, in every project of yours on the machine, draws on one budget, so the runs going at once never start more test processes together than the machine has cores for. The budget is one fewer than the machine's cores, or `machine_test_workers` when you set it with `speck config set machine_test_workers <number>`, which is saved in your home folder for every project and changes nothing in the repo. `speck config show` lists it.
- A `speck test --files` or `--related` run of up to 40 test files, such as a build's check of its own files, is a small run: it takes a few workers, and a fifth of the budget, rounded down, is always kept back for small runs, so a build's check never waits behind a whole suite. A suite, or a run of many files, is a big run: it takes what's free of the rest once that's at least half of it, a ship's first, so one runs at a time, or two with half each. The full suite `speck run` runs on the base branch takes half a big run's share, so a ship or a build can run beside it.
- A run that has to wait says once how many workers it needs and which runs hold them, and each run says how many it got when it starts. A share held by a run that has died is freed.
- A test command with `{workers}` takes a share instead of a turn, so `max_parallel_tests` and `machine_parallel_tests` don't hold it back. A command without it takes a turn as before, and nothing changes until you add it.

### Shipping

- A ship whose merge into the base branch conflicts now refuses at the merge, without running the tests on the ticket's branch first. The tests run once the ticket comes back with the conflicts resolved.

### Tasks that ship by themselves

- `auto_ship_tasks`, off by default, lets `auto_ship` cover a task as it does a code ticket: a task the reviewer approved then ships without you reading its result first. Every other reason a ticket waits for you still applies. Off, or missing from an older `speck/config.yml`, a task waits for you as before.

### An owner's triage

- When an initiative's owner triages the ideas inbox in a round, the triage steps in `/speck-ticket` now say it sets the drafts it wrote ready with `speck owner ready` when its initiative has a standing approval, as the owner's own instructions already did. Without one, it still sets none ready.

### Prices

- The shipped price table has been refreshed with this release's rates, taken on 21 December 2026.


## 1.11.0 · 20 December 2026

What's new since 1.10.0. A minor release that lets an initiative move while you're away. An initiative can be standing work with no end, and can have an owner: an agent speck starts in rounds to read what shipped and write the next tickets. With a standing approval you give it, the owner sets those tickets ready itself, within limits, a budget and the hours you choose. Every setting can be changed with one command or in the full-screen board. Costs speck works out itself are still estimates at API list prices.

### Getting started

- Install this release with `npx github:luroai/speck#v1.11.0 init`.

### Changing an initiative's settings

- `speck initiative set <id> <key> <value>` changes one of an initiative's settings, such as `title`, `status` or `measure.target`, checks the value first, changes only that line of its file and commits it. Run it with the base branch checked out. A key or value it doesn't allow is refused, with a message naming the ones it does, and nothing changes.
- Setting a measure field on an initiative with no measure adds one, and speck says what it still needs: a measure is used once it has both a command and a target. `speck initiative set <id> measure ""` removes it.
- `speck status --json` lists each initiative's `settings`, every key `speck initiative set` accepts with its value, the values it allows and a line about it, so a tool can offer them without knowing them beforehand.

### Standing initiatives

- An initiative can be standing: work that goes on with no end, such as keeping the ideas inbox triaged. `speck initiative new "<title>" --standing` makes one, which needs a Goal and a Why but no Done when, and `speck initiative set <id> type standing` changes one you have.
- speck never says a standing initiative is reached or suggests marking it done. `speck status`, `speck initiative show` and the full-screen board show how many of its tickets shipped this week in place of how many are done, and, with a measure, whether the latest reading is on target or off it. Weeks start on Monday.

### An initiative's owner

- An initiative can name an owner, one of your agents, with `owner.agent`, and choose when its rounds run: `owner.after_ship` for a round after each of its tickets ships, and `owner.every`, such as `1d`, for one on a timer. `owner.model` and `owner.effort` choose its model and effort. `speck run` starts a round when one is due, and `speck initiative round <id>` starts one now.
- In a round, the owner works from the agent-only `speck-owner` skill. It reads the initiative's file, its measure's readings, its tickets and what shipped since its last round, and writes the next tickets as drafts linked to the initiative, of any kind and risk. An optional `## How to work towards it` section in the initiative's file is its own instructions. Every ticket it writes waits for you to set it ready, unless you give it a standing approval (below).
- Each round adds a dated entry to the initiative's `## Rounds` section: what it read, what it decided and the tickets it wrote, or why it wrote none. speck commits the round's tickets and entry. One round runs at a time in a project, with a time limit of 30 minutes. One that fails or times out is tried again when next due, one stopped by a usage limit waits for the reset, and none of them stops `speck run` or a ship.
- `speck status` and `speck initiative show` say when the owner's last round ran and when the next is due, and `speck status --json` gives each initiative an `owner` with the same.
- While an initiative has an owner, only its rounds link tickets to it: `speck new --initiative` and `speck set <id> initiative` for it are refused. Leave the owner an idea note instead, which it reads at its next round, or clear `owner.agent` first.

### A standing approval

- `owner.ready` set to `on` gives an initiative a standing approval: its owner sets the drafts it wrote for that initiative ready itself with `speck owner ready <ticket>`, of any kind and risk, once each passes the ready check. It's the one exception to you setting tickets ready, and only you can turn it on.
- Two optional limits keep it in check: `owner.max_open`, how many of its tickets may be ready or being built at once, and `owner.max_per_week`, how many it may set ready in a week.
- A ticket set ready this way says so in its Notes, and is listed in what speck decided for you, with its initiative.
- speck refuses to turn a standing approval on, or to widen its limits, from within an owner's round, the watch agent's run or a build `speck run` started. Turning it off, or the initiative no longer being active, stops it at once, and tickets already ready stay ready. Shipping still follows `auto_ship` and `auto_ship_risk`, and the reviewer still approves every ticket.

### A budget

- `budget.weekly_cost` caps what an initiative's work may cost in the last seven days: every ticket linked to it and every round of its owner. `budget.hold_above` holds its new work while the weekly usage window of its owner's agent, or of the builder, is used above that share.
- While either holds an initiative, its owner can't set tickets ready, and `speck run` starts no round of it and no build of its tickets: they stay ready and say what they wait for. A build that has started carries on, and a ticket of no initiative is never held.
- `speck owner budget` prints what's left: the usage windows with when each resets, the initiative's cost in the last seven days against its cap and its average cost for a shipped ticket. Each round's brief gives the owner the same. `speck status` and `speck initiative show` say whether it's held, and `speck status --json` gives each initiative a `budget`.
- When an agent's usage can't be read, or its latest reading is over a day old, `budget.hold_above` holds nothing, the cap still applies and `speck status` says the usage is unknown.

### Keeping rounds to set hours

- `owner.hours`, such as `22:00-06:00` in the machine's local time, `owner.days`, such as `mon-fri`, and `owner.when_idle`, set to `true` for rounds only while nothing is being built or reviewed, keep an owner's rounds to the times you choose. A round due outside them waits and starts when they next allow, and `speck status` says when that is and what it waits for.
- `speck initiative round <id>` still starts a round whatever the hours, and says so when they'd have held it back.
- The triage steps in `/speck-ticket` say what an owner does in place of asking you, and the brief's example is a standing initiative whose owner triages the ideas inbox each night.

### The initiative's view on the board

- Choosing an initiative on the full-screen board now opens its view beside the board, or over the whole screen on a phone: its goal and measure, its owner and schedule, its last round and when the next is due or what it waits for, its standing approval with how much of its limits is used, and its budget, with the cost so far, the cap and whether it's held and why.
- The view lists every one of the initiative's settings with what it means and a control to change it, which runs `speck initiative set`. A change speck refuses is explained beside the control, which goes back to the setting as it was. Turning a standing approval on asks you first, saying what the owner will then do without asking.
- It lists the initiative's last ten rounds, each with what it decided and links that open its tickets in the panel, and has a button that starts a round now. Times in the view are in your own time zone.

### Prices

- The shipped price table has been refreshed with this release's rates, taken on 20 December 2026.


## 1.10.0 · 19 December 2026

What's new since 1.9.0. A minor release for goals that take many tickets. A project can define initiatives, each a goal with an end, link its tickets to them and see how far each has got. An initiative can also have a measure, a number that speck records as its tickets ship, so you can see whether the work is getting anywhere. Costs speck works out itself are still estimates at API list prices.

### Getting started

- Install this release with `npx github:luroai/speck#v1.10.0 init`.

### Initiatives

- `speck initiative new "<title>"` makes an initiative, a file of its own at `speck/initiatives/<id>.md` with a Goal, a Why and a Done when to fill in. Its status is `active`, `done` or `dropped`, and you change it in the file. `speck initiative list` lists them all. Commit the file as you do your tickets.
- Link a ticket to one with `speck new "<title>" --initiative=<id>` when you make it, or `speck set <id> initiative <initiative>` afterwards, with `""` to take it out. Both refuse one that isn't active. `/speck-ticket` links each ticket that works towards an active initiative, or that you say does.
- `speck status` lists the active initiatives with their tickets counted by status. `speck status --json` gives every initiative under `initiatives`, and each ticket's own as `initiative`.
- The full-screen board lists the active initiatives above its columns, each with how many of its tickets are done out of all of them, cancelled ones included. Choosing one shows only its tickets. With no initiatives, the board is as it was.
- `speck check <id>` checks an initiative's file too, and `speck check` on its own checks them all. The ready check refuses a ticket whose initiative doesn't exist, and warns about one that is done or dropped.
- An initiative changes nothing about when or how its tickets are built, and a ticket can have a work stream as well. `docs/brief.md` has a full example.

### An initiative's measure

- An initiative can have a `measure`: a `command` that prints a number, the `target` to reach, a `direction`, `up` or `down`, and, if you like, a `unit`. The file `speck initiative new` makes has an example to uncomment.
- `speck run` takes a reading after each of the initiative's tickets ships, and once a day when none has. `speck initiative measure <id>` takes one now. The command runs where the base branch is checked out and has 5 minutes to finish. A reading that fails never stops a ship, and is tried again after the next one or a day later.
- `speck initiative show <id>` prints the goal, the latest reading against the target, every reading with the ticket that shipped before it, the tickets by status and, for each of the last eight weeks, how many shipped and what they cost.
- The full-screen board shows the latest reading against the target beside the initiative's ticket count, and `speck status` shows it too. `speck status` also says when the target is reached. speck never marks an initiative done: that's yours to decide.
- The readings are kept in `speck/initiatives/<id>.measures.jsonl`. speck doesn't commit them, so commit the file when you want them in the project's history. Left uncommitted, they don't stop a build or a ship.

### Prices

- The shipped price table has been refreshed with this release's rates, taken on 19 December 2026.


## 1.9.0 · 19 December 2026

What's new since 1.8.1. A minor release that puts a project's board on a screen of its own. The panel has a full-screen board, made for a wall display or a tablet beside your desk, that shows every ticket in play at once and keeps itself up to date. A project with several kinds of work going at once can also group its tickets into work streams, which the full-screen board shows as rows. Costs speck works out itself are still estimates at API list prices.

### Getting started

- Install this release with `npx github:luroai/speck#v1.9.0 init`.

### The full-screen board

- `/board` at the panel's address, or the Full-screen board link at the end of the panel's Settings, opens a board that fills the screen, with no settings or menus around it. It has a column for each status, Draft, Ready, Building, Reviewing, Blocked and Approved, with a card for every ticket in play. Finished and cancelled tickets aren't shown. At `speck serve`'s address, use the link in the project's panel.
- Each card shows the ticket's number, title, status, how long it has been in that status and, in orange, Needs you when it's waiting for you. Those come first in their column. The text grows with the screen, so it can be read from a distance.
- On a landscape screen from 1280×800 to 2560×1600, every column fits without sideways scrolling. A column with more tickets than fit scrolls on its own, and an empty one shrinks to a thin strip.
- It updates by itself as tickets change, and says so if it loses touch with the panel. It works the same at the panel's `--url` address, behind a private tunnel.
- It asks the browser to keep the screen awake. Browsers allow that only on the same computer or over https, and can still refuse, such as on a low battery.
- It follows the light or dark look chosen in that browser. Moving the mouse or touching the screen brings up Full screen, where the browser has it, and Back to the panel, which fade away after a few seconds. The board only shows tickets: nothing on it changes one.

### Work streams

- `streams:` in `speck/config.yml` lists a project's own kinds of work, such as product code, data runs and test runs, each with an id, a name and, if you like, a colour: blue, green, yellow, cyan or purple. A new project's `speck/config.yml` has an example of three to uncomment, and `docs/brief.md` has the same one.
- With streams set, the full-screen board shows a row for each, in the order you list them, with the status columns and its own counts. A last row, Other, has the tickets with no stream. The panel's Build lane starts with a small table of the same counts. Without streams, the board has no rows and Build has no table.
- Put a ticket in a stream with `speck new "<title>" --stream=<id>` when you make it, or `speck set <id> stream <stream>` afterwards, with `""` to take it out. `/speck-ticket` puts each ticket in the stream its work belongs to, or the one you name. A stream the project doesn't list is refused, and the ready check refuses it too.
- `speck status` shows a ticket's stream in square brackets after its title, and `speck status --json` gives it as the ticket's `stream`. A stream only groups tickets: it changes nothing about when or how they're built.

### Prices

- The shipped price table has been refreshed with this release's rates, taken on 19 December 2026.


## 1.8.1 · 27 November 2026

What's new since 1.8.0. A patch release that makes `speck serve` easier to live with and fixes a few rough edges. `speck serve` now switches to new code by itself when speck is updated, so a new release reaches its address without a restart, and `speck serve --stop` really stops an installed service. Test summaries work again on Node 24, `speck test --related` picks far fewer tests when a page changes, and a ticket waiting on approved work says so. Costs speck works out itself are still estimates at API list prices.

### Getting started

- Install this release with `npx github:luroai/speck#v1.8.1 init`.
- A `speck serve` started before this release doesn't switch to new code by itself yet: restart it once after updating (see the release notes).

### speck serve

- When the code `speck serve` runs from changes, for example when you update speck in the project it runs from or ship a change to speck itself, it switches to the new code by itself within a few seconds of the change settling. Its address keeps answering throughout, so open pages and your phone stay connected and live updates reconnect, and the project panels it started keep running, looked after by the new code rather than started again. If the new code can't start, it carries on with the old, says why in its log and tries again at the next change. After its first switch, `speck serve` shows as two processes: the one you started, which stays so that `speck serve --stop` and the service still find it, and the one running the new code.
- With the service `speck serve --install` makes, `speck serve --stop` now stops the service itself, with `systemctl --user stop` on Linux or `launchctl bootout` on a Mac, so `speck serve` stays stopped rather than being started again a few seconds later. It still stops every panel it started and leaves each project's `speck run` on, and it says how to start the service again. The service stays installed and starts again at the next boot (or next login on a Mac), and `speck serve --uninstall` still removes it. If the service manager can't be reached, `--stop` refuses and says why rather than stopping `speck serve` only for a moment. Without the service, `--stop` works as before.

### Tests and builds

- On Node 24, where `node --test` prints its results in a new layout by default, speck reads that layout as well as the old one. So a failing `speck test --related` run again ends with the failing files and the command to run only them, the reviewer gets a short summary of the run rather than the whole output, and the full suite's failing tests are named again.
- `speck test --related` no longer follows a test support module's comments: a support module brings in the tests that import it only for files its code names. In speck's own repo, a change to the factory floor's page now picks 8 test files rather than nearly 500, so a build's related run fits well inside its agent's command limit.

### The panel

- When a ticket waits on one that's approved and waiting to ship, its Waits for fact, on its card and in its full view, says approved rather than building, so you know to chase the shipping rather than the build. Building, reviewing and blocked tickets still read as building.

### Tests

- Several of speck's own tests are steady on a busy machine: two checks on the panel restarting after its code changes, three browser tests around jumping to a ticket, a test browser closing and swiping between lanes, and tests that read records the stand-in agents write.

### Prices

- The shipped price table has been refreshed with this release's rates, taken on 27 November 2026.


## 1.8.0 · 26 November 2026

What's new since 1.7.0. A minor release that gives `speck serve` a factory floor: a page for a laptop or desktop window, at `speck serve`'s address under `/floor`, that shows every project at once. It has a station for each project, the line showing which ticket each builder, reviewer and QA is on and on which agent, model and effort, Virgil's dial with everything that needs you, your subscriptions' use, and a chosen project's whole board side by side. Pressing a ticket on it opens that ticket in its project's panel. The panel itself is unchanged, apart from a link to the floor on All projects. Costs speck works out itself are still estimates at API list prices.

### Getting started

- Install this release with `npx github:luroai/speck#v1.8.0 init`.

### The factory floor

- `/floor` at `speck serve`'s address opens the factory floor, in a dark look like an instrument panel, and All projects has a Factory floor link to it. It updates by itself within a few seconds of a change in any project. In a window narrower than 1024 px it lays a project's lanes out two by two and its stations in two rows, with no sideways scroll.
- A station for each project on the list that isn't turned off, numbered in the order `speck projects` lists them, with its name, its state, how many tickets are building, queued, need you and shipped in the last 7 days, and a small line of tickets shipped each day over the last 14 days. Choosing a station shows that project's Capture, Plan, Build and Shipped side by side underneath, each with its count and its cards, and the page remembers your choice when you reload it.
- The line: a row for each project through Queue, Builder, Reviewer, QA and Ship, with the builder's, reviewer's and QA's faces on their headings. A station with a ticket on it lights up with the ticket, how long it's been there, its agent as a stripe in that agent's colour, its model and effort, and why it's on them: its level, its own choice, your settings, or a stand-in while an agent is at its usage limit. An idle station shows faintly what it would use next, and QA says so when a project hasn't got it set up. Queue shows how many tickets are ready and which come next, and Ship lists what's waiting there, marking what waits for you. A quiet project's row is faint, one whose `speck run` is off is dimmer still, and in a narrow window the line scrolls sideways in its own box.
- Virgil's dial: the engineering manager drawn large inside a ring dial, in the busiest mood among all your projects, over a big count of everything that needs you across all of them and one line for each, saying which project, which ticket and why. Pressing a line opens that ticket in its project's panel. With nothing needing you, the count is 0 and it says so.
- Subscriptions: for each agent speck has a usage reading for, a panel with the share used of its tightest limit, as a number and a bar in that agent's colour, when that limit resets, and how many stations across all your projects are running on it now. At 90% or more, or once it's limited, the number and bar turn orange and it says Nearly used up or Limited. The readings are the ones speck saves when a build or review ends, so they can be a little behind.
- Pressing a card on a project's board, or a lit ticket on the line, opens that ticket in its project's panel at the same address. Its back link then reads Factory floor and takes you back to the floor with the same station chosen, as the browser's Back does. Every card and lit ticket can be reached with Tab and opened with Enter or Space.
- Each project needs this release for the floor to show its line, and for its tickets to lead back to the floor. A project still on an older speck shows "No line from this project" in its row, and its tickets' back links go to its own lane.

### Prices

- The shipped price table has been refreshed with this release's rates, taken on 26 November 2026.


## 1.7.0 · 26 November 2026

What's new since 1.6.1. A minor release that runs every project on your machine from one speck service. `speck projects` keeps a list of your projects, and `speck serve` starts a panel for each one, keeps it and its `speck run` going, and shows them all at one address that opens on All projects, from this machine or from your phone. It can start by itself when the machine starts, and you can turn a project off without taking it off the list. Costs speck works out itself are still estimates at API list prices.

### Getting started

- Install this release with `npx github:luroai/speck#v1.7.0 init`.

### One speck service for every project

- `speck projects` lists the speck projects on this machine, with each one's folder, the speck version it's on and whether its panel and its `speck run` are on, and shows a project whose folder has gone as missing. `speck projects add` puts the project you're in, or the folder you name, on the list, and `speck projects remove <name or folder>` takes one off. The list lives in your home folder, never in a project, and adding or removing a project changes nothing inside it.
- `speck serve` starts a panel for every project on the list, each on that project's own copy of speck, from 1.5.0 on, so a project doesn't need updating to join. A project whose panel you already have running is left as it is. While it runs, a panel that stops is started again within seconds, and a project added to or taken off the list has its panel started or stopped within 10 seconds. `speck serve --background` keeps it running after you close the terminal, with its output in `~/.config/speck/serve.log`, and `speck serve --stop` stops it and the panels it started, leaving any panel you started yourself alone. Only one runs on a machine at a time.
- `speck serve` answers at one address, `http://127.0.0.1:4777` unless `--port` gives another, and with `--url` at your private tunnel's https address too, so you can reach every project from your phone. It opens on All projects, listing every project and what needs you across them, with a project whose panel isn't answering marked Not answering. Choose a project and its usual panel opens at the same address, where everything works as on its own: setting tickets ready, priorities, answers, shipping, the Auto-build switch, Settings and the live updates. The project menu, the browser's Back or the address itself takes you back to All projects. If the port is already taken, it says so and starts nothing.
- `speck serve` keeps each project's `speck run` going. As it starts, for example after a restart, it turns Auto-build back on in every project that had it on and leaves the rest off. A run that stops without anyone turning it off is started again within a few seconds, up to 3 times an hour, and the project's Pipeline log says so. Turning Auto-build off in a project's panel keeps it off, even after `speck serve` restarts, and `speck serve --stop` leaves every project's run going and says which are still on.
- `speck serve --install` makes `speck serve` start by itself and start again if it stops, with the `--port` and `--url` you give it: on Linux as a systemd user service that starts at boot, and on a Mac as a launch agent that starts when you log in. It prints how to check it's running and where its log is. Running it again replaces the service with the new options, and `speck serve --uninstall` removes it and nothing else. While it's installed, `speck serve --stop` stops it only until the service starts it again. Windows isn't covered.
- `speck projects off <name or folder>` keeps a project on the list but leaves it out of `speck serve`: within a few seconds the panel `speck serve` started for it stops, its panel and its `speck run` aren't started again, and All projects, the project menu and their totals leave it out, even with a panel you started yourself running. `speck projects on <name or folder>` brings it back, with its panel, and its `speck run` if Auto-build was on. `speck projects` says which projects are off. A panel or `speck run` you started by hand keeps running.

### Builds and review

- When a ticket has used up its review rounds and the reviewer's last round asked you a question, answering it lets the build carry on with the 2 extra rounds your answer gives, rather than stopping again straight away.

### The panel

- On a phone, the Capture, Plan, Build and Shipped lists only scroll up and down, so a sideways swipe on a list always changes lane. An open ticket's long facts, such as its builder, wrap inside their boxes rather than running past the card's edge, and code blocks in an open ticket still scroll sideways on their own.

### Prices

- The shipped price table has been refreshed with this release's rates, taken on 26 November 2026.


## 1.6.1 · 25 November 2026

What's new since 1.6.0. A patch release that keeps the line moving on a busy machine and finishes off the new Settings. A ticket waiting on approved work that no longer fits main waits for it to ship rather than stalling, a test run steps out of the queue before a builder's command limit cuts it off, and a fix ticket names only the tests that really still fail. Settings shows the machine-wide build limit, lets you swap the builder's and the reviewer's agents in one step and names each control for screen readers. speck tells you under Needs you when the main checkout stops being a working checkout, and builds file far fewer duplicate notes in Capture. Costs speck works out itself are still estimates at API list prices.

### Getting started

- Install this release with `npx github:luroai/speck#v1.6.1 init`.

### Builds and shipping

- When a ticket waits for another ticket that's approved but not shipped, and that approved work no longer merges cleanly into main, `speck run` no longer starts the ticket on it, where the build couldn't start and the ticket sat stuck until someone set it ready again. It waits for the other ticket to ship, then starts from main by itself. Meanwhile `speck status` and the panel's Build lane say which ticket it's waiting for and that its approved work clashes with main. A ticket already stuck this way starts by itself once it can. Approved work that still merges cleanly is built on as before.
- When `speck test` has waited 8 minutes for a turn behind other builds' test runs, it gives up its place, says no tests ran and prints the same command to run again, and the build runs it again. So a busy machine no longer stops a build partway because its agent's command limit cut off a test run that was still queuing. Shipping and the full suite still wait as long as they need to.
- When the full suite fails on main and its retry passes some of the failed tests, the panel's note about the failing suite and the fix ticket `speck run` writes name only the tests that failed again. A busy machine no longer turns one real failure into a fix ticket listing twenty. When everything fails again, they're all named, as before.
- When the main checkout stops being a working checkout, because git's `core.bare` setting was switched on there, speck now says so even while `speck run` is off. `speck status` lists it first under what needs you, the panel shows it as the first Needs you row in Build and counts it in the bar, and All projects counts it for that project, each with the one command that sets it back, `git -C <main checkout> config core.bare false`. It goes once that's done.
- When speck ships through pull requests and the main checkout has been switched to bare, `speck run` holds merging, says so once with the command that sets it back, and counts no try against any ticket. Once it's set back, waiting tickets merge on the next check, rather than sitting stuck until something about them changed.

### Settings

- A "Builds at once on this machine" row, right under "Builds at once", shows and sets `machine_parallel_builds`, the limit on builds across every project on this machine, which you could only set from the command line before. It saves to your home folder when you press Enter or leave the box, changing nothing in the project, and clearing the box removes the limit. A value speck can't use, such as 0, is refused with the reason the command line gives.
- You can swap the builder and the reviewer between agents, such as from a Claude Code builder and a Codex reviewer to the other way round. Pick the new agent for one of them: when it's the other's family, Settings asks whether to give the other the first one's old agent and model, and on yes saves both at once. Say no and nothing changes. Each keeps its own effort, so check it after a swap. A clash a swap can't fix is refused, saying why, as before.
- Screen readers and voice control know each list, box and switch by the plain name Settings shows for it, such as "Name" or "Builds at once", rather than its key. Where one row has two controls, each says which it is, such as "Builder" and "Builder effort". Nothing on screen looks different.

### The panel

- On a touch screen, a tap anywhere on a closed Plan row's title opens the ticket, rather than sometimes landing on the priority tag under it. The tags keep their 44 px tap targets.

### Follow-up notes

- Builds save far fewer notes to Capture. A build saves a note only for something you'd notice using speck, a bug or a change in how it behaves, or for a test that fails or is unsteady on main, and keeps tidy-ups, missing checks and wording in the ticket's Delivery log. Before saving one, it checks the notes and tickets on main and in the other builds running beside it, so the same problem isn't saved several times over, and a failing test a note or open ticket already names is never saved again.

### Tests

- Several of speck's own tests are steady: a check that failed on every build on newer versions of Node, and three that failed now and then on a busy machine, around a killed Codex build, a test browser closing after a time limit, and swipes in the panel.

### Prices

- The shipped price table has been refreshed with this release's rates, taken on 25 November 2026.


## 1.6.0 · 24 November 2026

What's new since 1.5.0. A minor release that makes the panel look and work like part of Cursor. Settings is laid out like Cursor's own settings, with switches and compact menus, and saves each change as soon as you make it. A hovered ticket's chain lights with a soft fill, and you can try an approved ticket's app from its review pack before you ship it. You can cap builds across every project on your machine, the bridge warns when an agent nears its usage limit, and tickets built on others stall less. Choosing Sonnet now really means Sonnet. Costs speck works out itself are still estimates at API list prices.

### Getting started

- Install this release with `npx github:luroai/speck#v1.6.0 init`.

### Settings

- Settings is laid out like a page of Cursor's own settings. Each setting has a plain name, such as Name, Watch or Bench, with a short grey line under it saying what it does, and its control on the right, or under the name on a narrow screen. Resting the pointer on a row shows the setting's technical name. Settings are grouped on soft grey rounded blocks under small grey labels, and each member of Your team has a block of its own starting with its picture, name and job. The ⓘ buttons are gone: press a setting's name or its short line to read its full explanation, and press again to hide it.
- On/off settings, Auto-build and Auto-ship among them, are green-and-grey switches. Menus are compact, with a small chevron and no box until you hover or focus them, and text boxes and small buttons are rounded in the interface's own font. Every control keeps its 44 px tap target.
- Settings has no Save button. A switch, a menu or a tick saves as soon as you change it, and a box you type in saves when you press Enter or leave it. The row says it saved. A change speck refuses, such as a value it can't use, or a project setting while your checkout isn't on the base branch or `speck/config.yml` has uncommitted changes, goes back to the saved value and says why under it. Turning on auto-ship, or adding a risk to it, still asks first, and closing Settings never asks about unsaved changes. Each project setting you change is a commit of its own.
- A "Test runs at once on this machine" row under "Test runs at once" shows and sets `machine_parallel_tests`, the limit on test runs across every project on this machine, which you could only set from the command line before. It's saved in your home folder, so nothing in the project changes, and a value speck can't use, such as 0, is refused with the same reason the command line gives.
- In every list that offers Claude Code's models, Fable, Opus, Sonnet and Haiku each save their own name, so choosing Sonnet saves `sonnet` and builds really run on it. A separate "Claude Code · its own default" leaves the choice to Claude Code, and the panel shows it in those words wherever it names a builder or level, rather than calling it Sonnet. A setting saved with no Claude model before this release reads "its own default": if you meant Sonnet, choose Sonnet again.

### The panel

- An approved code ticket's review pack has a Try it button. It starts the app from that ticket's copy of the code and shows the app's address as a link, so you can try the change before you ship it. While the app runs, the button offers Stop, and opening the pack again still shows the address and Stop. If the app can't start, the pack says why in the same words as `speck app`.
- Hovering a ticket lights it and every ticket chained to it with the same soft raised fill a hovered row has, rather than a heavy dark ring. Tapping a linked id lights that ticket for a moment. On a computer, a hovered closed row's fill reaches a little past its text on each side, as an open row's does.
- Closed drafts in Plan no longer show Set ready on the row, so their titles have more room. Open a draft, or its full view, to set it ready.
- An open Plan card shows what the ticket waits for and what waits on it in the same plain two-part layout as the full view, rather than a boxed chain of circles. Its ticket numbers take the same room with a mouse as on a touch screen.
- A ticket waiting on a ticket in its `after:` list that was cancelled says so, in the warning colour, on its Plan card, its Build row and its full view, and says to take it out of `after:`.
- Shipped's figures keep their full labels on narrower screens, wrapping onto a second line rather than ending in dots. Four figures to a row start at 800 px wide.
- Build timers count one second at a time, without skipping or repeating a number.
- The Pipeline log's lines that had a gap where it hides a path or a command now read as whole sentences.
- With your device's more-contrast setting on, the panel's borders and small grey text are much stronger in both looks.

### Tickets built on others

- An approved ticket built on another ticket that hasn't shipped sits under Building, with a line saying it's approved and ships after that ticket, rather than under Needs you as Ready to ship. It isn't counted in Needs you, on the bridge or in `speck status`'s list of what waits for you.
- When the ticket another was built on is cancelled, `speck ship` and auto-ship no longer say to ship the cancelled ticket first. They say it was cancelled and give two ways on, each with its command: build the ticket again from the base branch, or keep the cancelled ticket's work in it and have the reviewer look at all of it. The status and the panel say the same.

### Builds, agents and usage limits

- `speck config set machine_parallel_builds <n>` caps the builds running at once across every project's `speck run` on this machine. `machine_parallel_builds` is saved in your home folder, beside `machine_parallel_tests`, and `speck config show` shows it after `max_parallel_builds`. Ready tickets wait while the machine is full, and each project's `max_parallel_builds` still applies within it. Unset, nothing changes.
- When an agent is at 90% or more of a usage window, or has hit its limit, All projects on the bridge shows a line naming the agent, the window, how much is used and when it resets. The line goes once speck's newest reading for it is under 90% again.
- After a Claude Code review round, speck updates Claude's usage reading as it does after a Claude build, so `speck agents` and Settings show the fresher figure.
- When a build `speck run` handed back, for example to settle a clash at ship, stops on a usage limit that resets more than an hour away, it carries on on the next free agent on `builder_bench`, told what the hand-back was for. It doesn't spend another hand-back, and the ticket doesn't ship while the new agent works.
- When a builder hands work to Codex and a later build carries that Codex conversation on, the ticket's spend counts the later work too, once.
- An idle `speck run` reads a finished ticket's build log again only when it has changed, so it uses less of the machine as a project's history grows.

### Checks in the app

- While speck is checking a blocked ticket's question in the running app, or will check it, the ticket says "speck is checking it in the app" rather than "Waiting for you", sits under Building and isn't counted under Needs you.
- speck's messages say QA checked the app even when none of QA's settings are set.
- When a check in the app needs an account with no saved test login, the watching agent leaves it for you. When a saved login fails, it asks you, and you can fix the login with `speck logins set`.

### Commands

- `speck set <id> level ""` takes a ticket's level off, as the panel's Default choice does, and says it's now blank. The same works for its builder, reviewer, models and efforts.
- `speck logins set` warns when a test password is shorter than 8 characters or appears in a file in the project, as any commit holding it would be refused. It never shows the password and still saves the login.
- At the review limit, the build says to answer with `speck answer` or the panel's Answer, which is what allows 2 more rounds, rather than by editing the ticket.

### Shipping

- speck's own tests always stay inside their own throwaway folders, however they're started. If the main checkout is ever left without its working files, `speck ship` refuses, says what's wrong and gives the one command that puts it right, and `speck run` holds every ship until it's fixed.

### Tests

- Several of speck's own tests that failed now and then on a busy machine, around browsers, swipes and waited time, are steady, and the README's terminal install command is checked against the setup prompt.

### Prices

- The shipped price table has been refreshed with this release's rates, taken on 24 November 2026.

## 1.5.0 · 15 November 2026

What's new since 1.4.0. A minor release that finishes "picks the crew" and makes the line steadier. The ticket writer now suggests a build level for each ticket, and Shipped compares builder models by their results, so you can see whether a cheaper model holds up. Review rounds carry on through more usage limits, a handed-back build carries on after one, a ticket cancelled during its build no longer leaves others waiting, and fix tickets may fix the tests they were made for. Costs speck works out itself are still estimates at API list prices.

### Getting started

- Install this release with `npx github:luroai/speck#v1.5.0 init`.

### Picking the crew

- `/speck-ticket` now suggests a level for each ticket it writes. It lists the project's levels with the builder, model and effort each gives, and sets one with `speck set <id> level <name>` when it fits the work better than the settings: less effort or a cheaper model for small, low-risk changes such as wording, docs or a test fix, more for M tickets, high-risk ones or ones that need careful reasoning, and a level you've named for a kind of work for tickets of that kind. Otherwise it leaves `level` blank. When it presents the tickets, it gives each one's level, or "Default", with a one-line reason, and says you can change it in the panel's Level menu or by asking. Setting a level never sets a ticket ready.
- Shipped has a By model table under its figures, for the same tickets they count: one row per builder model, with how many tickets it built, the median minutes from start to approval, the median review rounds, the share approved in the first round and the median builder cost per ticket. A ticket counts under the builder model that cost most across its builds, and tickets with no recorded model count in an Unknown row at the bottom. A row with fewer than 5 tickets says "few tickets" beside its count. At phone width the table fits the lane without scrolling sideways.
- A shipped ticket's full view has a Built with fact naming the builder model or models its builds ran on, or "Not recorded". Most tickets built before this release show "Not recorded" and sit in the Unknown row.

### Usage limits

- When the reviewer is held by a usage limit and a stand-in from `reviewer_bench` takes a round, the limit stays on record until it resets. Every round meanwhile, on any ticket, goes straight to the stand-in without asking the limited reviewer first, and `speck run`'s status and the panel keep saying the reviewer is waiting for its reset, and when. Once it resets, rounds go back to the reviewer.
- When the stand-in is limited too, the round goes to the next agent on `reviewer_bench`, in bench order, that's ready, free of a usage limit and of another family from the ticket's builder. Only when none can take it does the build wait, and it carries on after the earliest reset among the reviewer and its bench. Each agent's limit is recorded as its own, so a stand-in's limit no longer replaces the reviewer's.
- When `speck run` hands an approved ticket back to its build, for example to resolve a clash at ship, and that build stops on a usage limit before its review round, `speck run` carries it on after the reset in the same session, as it does other builds. It doesn't count as another hand-back, and the ship queue leaves the ticket alone while it waits.

### Tickets that don't get stuck

- A ticket cancelled on its own branch during its build, for example when speck takes a recommendation to cancel it, is now cancelled on the base branch too when `speck run` takes up the build's end, with the same reason and date, moved to `speck/tickets/done/` and committed. A ticket with it in `after:` is then reported as waiting on a cancelled ticket that should be taken out of `after:`, rather than waiting for it for ever. If the main checkout has uncommitted changes to that ticket, `speck run` says so once in its log and tries again at its next check.
- A `type: fix` ticket, the kind speck makes when the base branch's tests fail, may now change or fix the failing tests its acceptance criteria name, even though they're listed as failing before its build. The build skill, the review skill and the reviewer's prompt say so, and every other test failing before a build stays off limits, as before. So the reviewer no longer escalates a fix ticket for doing its job.

### Tests

- `speck test --related` now brings in every test that loads the panel's page when a branch changes a file the page loads, such as the panel's script or styles, so breakages that used to surface only at ship show up before review. A support module that names a file by joining its parts now counts as naming it. Such a run is longer, as about 400 test files load the panel.
- Several of speck's own tests that failed now and then on a busy machine, around `speck run`'s ship queue, its timing and starting builds outside `speck run`, are steady.

### Prices

- The shipped price table has been refreshed with this release's rates, taken on 15 November 2026.

## 1.4.0 · 15 November 2026

What's new since 1.3.1. A minor release that keeps work moving with less waiting: tickets wait for each other only when one needs the other's work, a ticket can start on the approved work of the one it waits for, and builds and merge rounds re-run and re-read less. With `watch: decide`, speck also carries on past a check in the app it can't make, and your answer at the review limit now lets a build take two more rounds. You can set several tickets ready with one command, and cap test runs across every project on your machine. Costs speck works out itself are still estimates at API list prices.

### Getting started

- Install this release with `npx github:luroai/speck#v1.4.0 init`.
- The README says you can set several tickets ready at once, and that speck can leave a check in your app it can't make for you at the end.

### Tickets that wait less

- `/speck-ticket` now chains a new ticket after another with `after:` in two cases only: it can't be built or tested until something the other makes exists, such as a command, a setting or a part of a document it adds to, or both are likely to rewrite the same lines. Two tickets changing different lines of the same function, style rules or section, or adding lines in the same place, build side by side. When it isn't sure, it leaves them unchained and names the file and part they share when it presents the tickets, so you can chain them yourself.
- `speck start <id>` starts a ticket whose `after:` tickets have all shipped but one that's approved. Its branch starts from that ticket's branch, so the work it needs is there, and its review rounds and `speck diffstat` count only its own change. With an `after:` ticket in any other state, or more than one not shipped, it refuses as before. If the approved work clashes with newer work on the base branch, it refuses and changes nothing.
- `speck run` starts such a ticket by itself, as soon as the one ticket it still waits for is approved.
- A ticket built on another ships after it. `speck ship <id>` refuses while the ticket it was built on hasn't shipped, naming it. Auto-ship leaves it approved, giving that as its reason, and ships it on `speck run`'s first check after the other has shipped. Until then `speck status --json` still names the other in its `waiting_on`, and `speck run` says once that it's approved and waiting to ship after it.

### Less re-testing and re-reading

- When an approved ticket's ship is refused and the build merges the base branch in, the merge round shows the reviewer only what changed since it approved: how each conflict was resolved, anything else changed by hand in the merge, and every change committed after. Its prompt names the commit the reviewer approved, says the base branch has been merged in since, and gives the command that prints the whole change. Every other round is given what it was in 1.3.1.
- A failing `speck test --related` run ends with one line giving the command to run next: `speck test --files` with only the files it was given and the files of the failing tests. The build skill says to run that after fixing the failure, and to run `--related` once per build.
- A passing `speck test --files` or `--related` run is recorded against the code as it stands, the test command and the test files. A later run in any worktree of the repo that would run the same files with the same command on the same code prints that result, saying it's reused and when it ran, instead of running them or waiting for a turn. A change to any file outside `speck/`, different test files or a failing run means the tests run again, and `--fresh` always runs them.
- An idle `speck run` reads a ticket again only when its file has changed, in the main checkout or a build's worktree, rather than every ticket on every check, so it uses less of the machine as a project's history grows. Everything it does still happens on the same check as before.

### Test turns across your projects

- `speck config set machine_parallel_tests <n>`, run in any project, caps how many test runs speck starts go at once across every project of yours on this machine, the full suite's run included. It's saved in `~/.config/speck/config.yml`, not in the repo, `speck config show` shows it in any project, and `speck config set machine_parallel_tests ""` removes it. A run beyond the cap waits, saying once that it's waiting for a turn on this machine, and starts when one ends. Each project's own `max_parallel_tests` still holds within it. Without the setting, nothing changes.

### Questions speck can't answer itself

- With `watch: decide` and a low-risk ticket, when a build asks for a check in the app that speck's agent can't make, such as how something sounds, or a device, browser or account it can't use, the agent can now leave the check for you with `speck watch leave <id> --saw "<why>"`. speck goes with the build's recommendation, as it does when it decides, and the build and its reviews carry on. It counts towards the 3 recommendations speck may take for a ticket. The check is written in the ticket's Notes as left for you, auto-ship leaves the approved ticket for you, giving the check as its reason, and its review pack lists each check left for you above its changes. Make the check, then ship it. The agent still asks you when what it saw disagrees with the recommendation, or when it could have made the check.
- A build that runs out of review rounds now adds `Review limit: yes` under its question, and `speck status --json` gives it as `blocked_review_limit`. Once you answer it, with the panel's Answer or Go with the recommendation, or with `speck answer`, the ticket may have 2 more review rounds instead of blocking again at once. If neither approves, it asks again, and your next answer allows 2 more. The ticket's review rounds, its review log and the review pack mark each round you allowed, and `limits.max_review_rounds` in `speck/config.yml` stays as it is. speck never takes the recommendation of such a question itself, even with `watch` set to fix or decide: it waits for you and says why once.

### Setting tickets ready

- `speck set <id> <id>… status ready` sets several tickets ready at once, checking and committing each as `speck set <id> status ready` does, in the order given. A ticket that fails the ready check, or that would be refused for any other reason, is left as it was while the others go ahead, and the command names each one it left, with the reason, and exits with a failing code. Several ids with any other field or value are refused. `speck help` shows the form.

### Prices

- The shipped price table has been refreshed with this release's rates, taken on 15 November 2026.

## 1.3.1 · 15 November 2026

What's new since 1.3.0. A bug-fix release that makes 1.3.0's build levels easier to set and to read: the Builder's card sets each level with labelled lists instead of a free-text model box, a ticket's Level menu says what each level builds with, and a ticket in the panel shows, and lets you change, the builder and model it will be built with. Costs speck works out itself are still estimates at API list prices.

### Getting started

- Install this release with `npx github:luroai/speck#v1.3.1 init`.
- The README says a ticket's facts in the panel show what it will be built with, and that you can pick its builder and model there.

### Build levels on the Builder's card

- Each level, and the Add a level form, now has a Builder list offering the same agent and model choices as the Builder's own row, in the same words, such as "Claude Code · Opus". Its first choice, "Default", names what the Builder uses now, such as "Default (Claude Code · Opus)", and leaves the level's builder and model to it. Before, each level's model was a free-text box, and "settings" filled every box and list without saying what it meant. A level whose saved builder and model aren't among the choices still shows them as its choice.
- Each level, and the Add a level form, has an Effort list, starting with "Default" and the Builder's effort now, such as "Default (medium)", then the efforts the picked builder and model offer.
- Every list and box in Build levels has a label: Builder, Effort, and Name on the add form. The line above each level that repeated its builder, model and effort is gone, each level's Remove is a small text button, and the Add a level form's button comes after its fields. At phone width, Build levels fits without scrolling sideways.
- What's saved to `speck/config.yml` is unchanged: picking a choice saves the level's `builder` and `builder_model`, "Default" blanks them, and the Effort list saves its `builder_effort`. Adding and removing levels, and the refusals, work as in 1.3.0.

### A ticket's Level menu

- The choice that takes a ticket's level off is now called "Default", in the menu and in the ticket's Level fact. In 1.3.0 it was called "Settings", which read like a way into the Settings page.
- Under each choice, the menu shows the builder, model and effort it builds with, worked out as a build would, such as "Claude Code · Fable · high" or "Codex · default model · low". "Default" shows the Builder's own.
- The menu ends with "Change levels", which opens Settings at Build levels on the Builder's card without changing the ticket's level.

### A ticket's builder in the panel

- A ticket's facts, in an open draft in Plan and in a ticket's full view, show a Builder fact: the agent, model and effort its next build would use, worked out as a build would, with "default model" or "default effort" for one nobody sets. A smaller line under it says where they come from: "This ticket", its level, such as "Deep level", or "Default". In 1.3.0 a ticket's own model could be set only in the ticket file or with `speck set`.
- Pressing it opens a menu with "Default", then the same agent and model choices as the Builder's row in Settings. Picking one sets the ticket's `builder` and `builder_model` as `speck set` does, and "Default" blanks both, so its level or Settings decides. The menu scrolls when the list is long.
- A ticket that's building, reviewing, blocked or waiting to ship refuses the change with the message `speck set` gives, and so does a pick the ready check would refuse, such as the same model as the ticket's reviewer. A done or cancelled ticket shows its builder without the menu.

### Tests

- Several of speck's own tests that failed on `main` when the machine was very busy now wait as long as a busy machine needs, and one check of Cursor's usage screen that started failing once its fixed date had passed no longer goes stale. Nothing changes in speck itself.

## 1.3.0 · 12 November 2026

What's new since 1.2.0. A minor release in which speck picks the crew for each ticket: a ticket can be built on a model and effort of its own, or at a build level, such as quick, balanced, deep or one of your own, that you set up on the Builder's card in Settings and pick for each ticket in the panel. speck also fixes `main` itself when its full test suite fails there, instead of waiting for you. Costs speck works out itself are still estimates at API list prices.

### Getting started

- Install this release with `npx github:luroai/speck#v1.3.0 init`.
- The README says you can build a ticket at a level, or on a model of its own.

### A crew for each ticket

- A ticket can name its own `builder_model` and `builder_effort`. Each build of that ticket is started, resumed after a stop and handed back after a refused ship on them, passed to the builder as the settings' values are, in place of those. This works when the ticket's `builder` names a different agent from your settings, too. Leave them blank and the ticket builds on your settings, as in 1.2.0. Set them with, for example, `speck set <id> builder_model sonnet`, or in the ticket.
- `levels:` in `speck/config.yml` names build levels, each a saved builder, `builder_model` and `builder_effort`, any of which it can leave out. A project without `levels:` has three: `quick` (low effort), `balanced` (your settings as they are) and `deep` (maximum effort). One with `levels:` has exactly the levels it lists, so you can add your own, such as one for graphics work on a particular model. `speck init` writes the three into a new project's `speck/config.yml`.
- A ticket names a level in its `level` line, set with `speck set <id> level <name>`, in the ticket or in the panel. For each of the builder, model and effort, a build uses the ticket's own value first, then its level's, then your settings', so a blank `level`, or `balanced`, builds as your settings say.
- `speck check` refuses a ticket whose level the project doesn't have, naming the levels it does, and refuses an effort, on a ticket or a level, that it would refuse in your settings. The rule that the builder and reviewer mustn't be the same model uses the model a ticket's own value or its level gives it.
- A ticket `speck new` makes has blank `level`, `builder_model` and `builder_effort` lines, each with a comment saying what blank means.
- When a usage limit moves a build to a stand-in on `builder_bench`, the stand-in isn't given the ticket's or its level's model or effort, as they're in the first builder's own format, and speck clears the ticket's level when it records the stand-in as its builder.

### The panel

- The Builder's card in Settings lists the project's build levels in the order `speck/config.yml` gives them, each with its builder, model and effort, or "settings" for one it leaves out. You can change any of them, add a level of your own or remove one there, and each change is saved to `speck/config.yml` straight away. A new level's name must be lowercase letters, digits and hyphens, and not one already there. A level that a ticket not yet shipped or cancelled names can't be removed, and the card names those tickets. If the project has no `levels:` yet, your first change saves all three standard levels with it.
- A ticket's facts show its Level beside its Priority: Quick, Balanced, Deep, a level of your own, or Settings when it has none. On a ticket that hasn't started building, press it to pick another level, or Settings to take it off, and the facts show the change at once. A ticket that's building, reviewing, blocked or waiting to ship refuses the change and says why. An open draft in Plan now has seven facts, so Type sits on a row of its own.
- In the Full suite fails view, the commit, time, log and failing tests' names are set a touch smaller, at the panel's usual size for small details.

### When the full suite fails on main

- With `watch` set to fix or decide, when `speck run`'s full test run fails on the base branch and no open fix ticket covers it, speck makes a priority-0 fix ticket naming the failing tests and the commit, sets it ready, commits it and builds it next. While that fix is on its way, Build shows the failure under Building, saying some of the tests broke on main and that it's fixing it in that ticket, and it doesn't count under Needs you. `speck run`'s log says when it made the ticket.
- It's back under Needs you, as in 1.2.0, if the fix ticket is blocked or cancelled, or a fix has shipped and the next full run still fails. With `watch` set to tell or off, nothing changes from 1.2.0.

### Prices

- The shipped price table has been refreshed with this release's rates, taken on 12 November 2026.

## 1.2.0 · 11 November 2026

What's new since 1.1.0. A minor release in which you set up your team: Settings opens on a card for each member, your engineering manager, the Builder, the Reviewer and QA, each with its own character, the agent it runs on and its bench, the agents that take over when its own runs out of usage. speck now reads how much of each subscription you've used, shows it in Settings, and moves builds, reviews, the watch agent's looks and QA's checks to the next agent on the bench while one is limited, instead of waiting for the reset. Costs speck works out itself are still estimates at API list prices.

### Getting started

- Install this release with `npx github:luroai/speck#v1.2.0 init`.
- The README says you set up your team once, and speck keeps it working when an agent runs out of usage.

### Your team

- Settings opens on Your team: a card for your engineering manager (under the name you gave it), the Builder, the Reviewer and QA. Each card shows the member's character, its job in a line, the agent, model and effort it runs on, and its bench in order. You change them on the card and save them with Save, as before, and they're kept for your machine only. While a member's agent is limited, its card says so and names the bench agent standing in. Your subscriptions comes next, then the rest of Settings, unchanged.
- Each member has a character of its own: the Builder an ivory prompt and cursor, the Reviewer a cyan magnifying glass and QA violet viewfinder corners, on the same device as your engineering manager's face. Only your engineering manager's face moves.
- `builder_bench`, `reviewer_bench` and `watch_bench` are new settings of your own: the agents, in order, that each member switches to while its own agent is held by a usage limit, skipping any that isn't installed and signed in or is limited itself. Set one with, for example, `speck config set reviewer_bench "claude, cursor"`. A blank bench is your agents in the order `speck agents` lists them, leaving out the member's own agent and any model provider on an API key, as those bill per token. speck refuses a bench naming an agent it doesn't know or the member's own agent, and `speck config show` shows each bench with what it does.
- QA is a team member of its own for checks in the running app, with the new settings of your own `qa_agent`, `qa_model`, `qa_effort` and `qa_bench`. Once any is set, each check runs on QA's agent, model and effort, moves to the first ready agent on `qa_bench` while that agent is limited, and the ticket's Notes, `speck run`'s log and the Pipeline log say QA checked it. `qa_agent` blank uses the watch agent's agent, and `qa_model` and `qa_effort` blank use that agent's defaults. With all four blank, checks run and read as they did in 1.1.0.

### Usage

- After every build, review round and watch run on Claude Code or Codex, speck keeps that agent's latest usage for this machine: how much of each window (five hours and the week) is used, when it resets and whether it's refused. A review round on Claude Code doesn't report it, so Claude's reading comes from builds and watch runs.
- speck reads Cursor's usage from its own usage screen, by opening Cursor's agent in an empty folder of its own, showing `/usage` and closing it, so no model runs and nothing is spent. It does so only when the last reading is more than 10 minutes old or a Cursor run speck started has ended, and needs the system's `script` command. If the screen can't be read within 20 seconds, speck says why in one line and keeps the last reading. It's been checked on Linux, not yet on a Mac.
- `speck agents` shows, under each agent with a reading, its plan when known, each window's percentage used and when it resets, and how long ago it was read. `speck agents --json` gives the same as data.
- Settings has a Your subscriptions group listing each of your agents with a bar and a figure for each window speck read, such as 5 hours and Week for Claude Code and Codex and Month, Auto and API for Cursor, with when each resets. A bar at 90% or more is orange, and a window you've hit says Limited with when it lifts. A model provider on an API key shows this week's spend from what speck recorded instead, as it has no limit to show. It's read afresh each time Settings opens, without holding up the rest of Settings.

### When an agent runs out of usage

- A Codex or Cursor build that stops on its usage limit is now waited out and carried on after the reset, as a Claude build already was. While an agent's limit is recorded, `speck run` starts nothing on it, and `speck status` and the panel say which agent is limited and until when. Cursor doesn't say in a fixed way when its limit resets, so speck often tries again every 30 minutes.
- While the builder's agent is limited, `speck run` starts each new build on the first agent on `builder_bench` that's ready and not limited, and the ticket's `builder` records it. An agent from the same family as the ticket's reviewer is passed over, so the review can still run, and `builder_model` and `builder_effort` aren't passed to it, as they're in the builder's own format. `speck run`'s log and the Pipeline log say once which agent builds instead, and once more when new builds go back to your builder. A ticket moved to a stand-in keeps that agent for its whole build.
- A build that stops partway on its usage limit, with the reset more than an hour away or unknown, is carried on by the first free agent on `builder_bench`, in the same worktree and on the same branch, told to read the ticket's Notes and the branch's commits first. The ticket's Notes say who took over, why and when. With the reset an hour away or less, or no bench agent free, speck waits and carries on the build's own session after the reset, as before.
- While the reviewer's agent is limited, each review round runs on the first agent on `reviewer_bench` that's ready, not limited and allowed to review the build under the same-model rule, on that agent's own default model, in a fresh session with the full history. The review pack and the round's line in the review log say it ran on a stand-in and why. With none free, the build waits for the reset, as in 1.1.0, and once the limit has reset, rounds go back to your reviewer.
- The watch agent's stand-in, while its own agent is limited, now comes from `watch_bench`, in order. A blank `watch_bench` leaves out model providers on an API key, which 1.1.0's stand-in could take.

### The panel

- When the full suite fails on the base branch, Build's Needs you group shows it as a row of its own, with the orange dot, the commit and how many tests fail, so the Needs you count always matches something you can see. Pressing it opens a view naming each failing test, when the suite reports in TAP, the commit, when it ran and where its log is. The row goes once a full run on a newer commit passes.
- Two trackpad swipes the same way, one straight after the other, now change lane twice, as in Cursor's browser pane, where the second swipe used to need a pause first. One swipe still changes lane only once, however long it glides.

### Prices

- The shipped price table has been refreshed with this release's rates, taken on 11 November 2026.

## 1.1.0 · 11 November 2026

What's new since 1.0.0. A minor release in which speck checks the work: when a build asks for something to be checked in the running app, speck can start the app, sign in with a test login kept on your machine, look for itself and carry on, with its screenshots in the review pack. It also carries on by itself after a usage limit, ships only what its own reviewer run approved, and lets ships wait for just your quick tests. Costs speck works out itself are still estimates at API list prices.

### Getting started

- Install this release with `npx github:luroai/speck#v1.1.0 init`.
- Running `speck init` again in a project also adds the new commit message check (see Keeping private words out), and `speck doctor` now shows one line for each check.
- The README describes what speck does as of 1.1: checking in the running app, test logins, starting your app, carrying on after usage limits, auto-ship's receipts and the full suite. Its commands table gains `speck logins` and `speck app`.

### Checking the work in the running app

- A build that wants something checked in the running app, such as how a page looks or that signing in works, now asks for it only as a blocked question with a `Check in the app:` line beside its other facts, saying where to go and what to look for. The ticket's full view shows the line under the question, and `speck status --json` gives it.
- With `watch: decide`, speck checks such a question itself on a low-risk ticket, once per question: it starts the app, signs in with a saved test login if it needs to, takes a screenshot of each thing it checked and then either goes with the build's recommendation, when what it saw agrees with it, or asks you, saying what it saw. With `watch: fix` it goes with the recommendation only when the check clearly passes. Its line in the ticket's Notes says what it checked and what it saw, the review pack shows its screenshots with their captions, and the app is stopped afterwards. With `watch: tell` or `off`, or a high-risk ticket, the question waits for you as before.
- While speck is checking, the ticket still says it's waiting for you.

### Starting your app

- `commands.start` is a new setting: the command that starts your app, with `{port}` where the port goes. `app_url` is where to open it once it's running, `http://127.0.0.1:{port}/` by default, and `app_start_seconds` how long to wait for it to answer, 60 by default. Set them with `speck config set`, and `speck config show` explains them.
- `speck app <id>` starts the app from that ticket's copy of the code (its worktree, or the main checkout when it has none) on a free port, waits until it answers and prints the address to open. The app keeps running after the command returns. If it doesn't answer in time, speck stops everything it started and prints the last lines the app wrote. `speck app <id> --stop` stops the app it started for that ticket, with every process the app started, and nothing else.
- `speck app <id> --start "<command>"`, optionally with `--url "<address>"`, starts the app with that command and address for that run only.
- You don't have to set `commands.start` first. The first time speck needs the app with it blank, with `watch: fix` or `decide`, it works out a likely start command from the project's README, package or build files and scripts, and tries it. Once one answers, speck saves it as `commands.start` (and `app_url` when it gave one) with a commit of only `speck/config.yml` on the base branch, `speck: set how to start the app`. It never changes a start command that's already set, and saves nothing while `speck/config.yml` has uncommitted changes of yours. If nothing it tries answers, it asks you how to start the app, naming each command it tried and the last lines it wrote.

### Test logins

- `speck logins set <name>` saves a login for testing your app on this machine: it asks for the username, then the password without showing it, or reads both piped in, and refuses a password on the command line. They're kept in the main checkout's `speck/.cache/machine/logins.json`, which git ignores and only you can read or write.
- `speck logins` lists each login by name and username, never its password, `speck logins show <name>` prints one, and `speck logins remove <name>` deletes it.
- Each saved password counts as a private word: a commit or ship that would publish one is refused, naming the file and line without the password, and speck writes it as `[private]` in the review rounds it saves. A very simple password, such as `test`, refuses any commit holding that word anywhere.

### Carrying on after usage limits

- When Claude's usage limit stops a build while `speck run` is on, speck waits until the limit resets, then resumes the build where it stopped and starts new work again, without you doing anything. When a review round stops on the reviewer's limit, it does the same and runs the round again. While it waits, the black bar reads "Waiting: usage limit until" the time it resets (for a reviewer's limit, once nothing else is building), and the stopped build doesn't count under Needs you. If the agent doesn't say when its limit resets, speck tries again every 30 minutes. Codex's and Claude's limit messages are understood; a Cursor limit may still stop a build as before.
- The watch agent can book a build's resume for a set time with `speck watch resume <id> "<instruction>" --at <time>`, taking a time such as `12:30` in UTC or a full ISO date and time, up to 31 days away. It notes in the ticket and `speck run`'s log what it will do and when. Until it runs, `speck status` and the top of the Pipeline log list it, and a booked ticket doesn't count under Needs you. If the ticket has moved on by then, speck drops the resume and says so.
- A look the watch agent couldn't finish because it hit its own usage limit no longer counts as a look: speck looks into the ticket again once the limit resets.
- While the watch agent's own agent is held by a usage limit, speck runs its looks on the next of your agents that's installed, signed in and free, in the order `speck agents` lists them, and goes back to its own agent, model and effort once the limit resets. `speck run`'s log and the Pipeline log say once when it moves and once when it moves back. Builds and reviews stay on their own agents. speck can't yet tell when Codex or Cursor hit their own limits.

### Shipping

- A ticket ships by itself only when its approving round was recorded by speck's own run of the reviewer, unchanged since. `speck review` keeps a receipt for each round it runs in the main checkout's `speck/.cache/`, outside the ticket's branch, and `speck ship <id> --auto` refuses, changing nothing and saying why in one line, when the latest round has none that matches. That covers a round saved with `speck record`, and so every round from the `claude-subagent` reviewer, and a round whose record in the ticket was edited after it was saved. Such a ticket stays approved and waits for you at Ship, with that reason, and the review pack says when a round has no matching receipt.
- `commands.test_full` is a new setting for your full suite, set with `speck config set commands.test_full "<command>"`. With it set, ships wait only for the quick tests in `commands.test`, and while `speck run` is on it runs the full suite on the base branch's newest commit after ships, in a checkout of its own, without holding up any ship or build. Its output is in `speck/.cache/full/run.log`. While the latest full run failed, and until a run on a newer commit passes, `speck status` and the black bar count it under Needs you, naming the failing tests when the suite reports in TAP, and `speck run`'s log says so once. With it blank, nothing changes.
- A build's list of tests that were failing before it started now covers the full suite when `speck run` has run it on the same code: `speck test --recorded` prints the full suite's result then, and says so.
- speck itself now ships on its quick tests, and runs its whole suite on `main` after ships.

### Keeping private words out

- The commit check now looks at every line a commit adds, in every file rather than only under `speck/`, and at the commit message, and refuses the commit when one holds a private word or your home folder's path, saying which file and line, or which line of the message, without repeating the word. The price table speck copies from LiteLLM is left out, as a model's name can match a private word by chance. `git commit --no-verify` still skips both checks for one commit. With `git commit --verbose`, the diff in the message can get the message refused, so take the word out or commit without `--verbose`.
- When a reviewer quotes a private word, speck writes it as `[private]` in the saved review round, in any case, as it already writes your home folder as `~`. A ship is no longer refused for a private word in a review round, and a ticket that would ship by itself still does.

### The panel

- A ticket's facts in its full view are soft grey tiles like Shipped's figures, two to a row on a phone and three from 480 px wide, with the last one stretched so no row ends with a gap.

### Prices

- The shipped price table has been refreshed with this release's rates, taken on 11 November 2026.

## 1.0.0 · 10 November 2026

What's new since 0.22.0. A major release in which speck becomes your engineering manager: you decide what gets built, and speck gets it shipped, makes the obvious calls, gets stuck work moving and tells you what it did. You can give it a name of your own, and the panel is redesigned around it, with a black bar where the LCD screen was, speck's new face, tabs and short rows for the lanes, a full view for each ticket, and the bridge across every project on your machine. Costs speck works out itself are still estimates at API list prices.

### Getting started

- Install this release with `npx github:luroai/speck#v1.0.0 init`.
- The README tells speck's 1.0 story: speck as your engineering manager, how to have it take the obvious calls (choose `decide` for `watch` in Settings) and how to name it. Its demo pictures, and the brief's description of the panel, show the redesigned panel.

### Your engineering manager

- `speck_name` is a new project setting, `speck` by default, which names your engineering manager. Set it with `speck config set speck_name "<name>"` or in Settings, where the group that was Watching is now headed Your engineering manager, with the name as its first setting. A name is 1 to 24 letters, digits, spaces, hyphens and apostrophes, starting with a letter. The brief has a section on what the engineering manager does, and the `watch` settings are its settings.
- speck uses that name wherever the engineering manager speaks or acts: the explanations of the `watch` settings, a blocked ticket that it will answer ("<name> will answer"), its questions to you, Decided for you, `speck status` and `speck run`'s log. Where speck means the tool itself, such as its commands, the panel's title and the Notes lines it writes into tickets, it still says speck.
- `speck run`'s log reports what the engineering manager did in the first person, such as "I'll look into it" and "I went with the recommendation". Lines about the tool's own work, such as a build starting or a ticket shipping, read as before. In a terminal the manager's lines start with a small » mark.
- When speck makes a call for you, it keeps the question, the option it went with and the options it turned down. A build's blocked question has a new `Other options:` line beside `Recommended:`, and `speck status --json`'s list of calls gives each one's question and other options. Calls made before this have them blank.

### The black bar and speck's face

- The LCD screen at the top of the panel is gone, with its clock, speck's old animations and the dot-matrix font. In its place is a black bar, the same in both looks, with speck's face and three lines: what speck is doing, such as "Shipping 0599", the project's name with its base branch, and what's queued and how many things need you, in orange. Pressing the status opens the Pipeline log. On a phone the status is never cut short, and a project name of up to 20 characters shows in full.
- speck has a new character: a small dark device whose red visor is its eye. Its mood follows the pipeline: asleep when Auto-build is off, asking when something needs you, focused while work is building, in review or shipping, and watching otherwise. It looks pleased, its visor arched upwards, for 10 seconds after a ticket ships or it takes a recommendation, and sheepish beside a ticket whose criteria changed. Only the red light moves, and it stays still if you've asked your computer for less motion.
- speck's app icon, in a browser tab and on a phone's home screen, is the new character on a black rounded square. If you added the panel to a phone's home screen before, add it again to pick up the new icon.

### The lanes

- The lanes are four tabs, Capture, Plan, Build and Shipped, each with how many it holds. Press one, swipe or use the arrow keys. Build's tab no longer shows a separate number for what needs you, as the black bar says that.
- Each lane lists its items as short rows rather than cards, every closed row the same height: one line of title and one of details, cut short with "…" when too long, and shown whole when you hover over it. Opening a row in Capture or Plan shows the whole title and the item inside a shaded fill.
- Build groups its rows under Needs you, Building and Queued, each with its count and an orange, blue or grey dot. A build that stopped partway, which speck won't resume or look into, is listed under Needs you as "Build stopped", and the bar's count of what needs you includes it.
- In Plan, a draft's Set ready button is on its row, greyed out with the reason when the draft fails the ready check. A ticket waiting on two or more others lists each one under "Waits on" with whether it has shipped, is building or is queued.
- Shipped opens with a grid of figures: shipped today, the median build time, the median review rounds and the share approved in the first round, with All figures for the other four: the median builder cost, the total cost and the median reviewer and builder tokens. Each shipped ticket is a row with when it shipped, its review rounds and how long it took.
- An empty lane shows speck asleep with a line saying what lands there.

### A ticket's full view

- A ticket's full view has a new layout: a back link to the lane you came from, a coloured status pill, four bars for how far it has got, its facts, what it should achieve, its acceptance criteria with a tick on each one the reviewer passed, and rows that open its review pack and build log. A shipped ticket's view also shows what it cost and how many tokens it used.
- While a ticket builds, its full view shows what the build is doing, which step it's at, its live log, and the Full log and Stop build buttons. A blocked ticket shows its question with Go with the recommendation, or the engineering manager's question with Answer and Dismiss.
- An approved ticket's view ends in a bar with Ask for changes and Ship, and a draft's ends in a bar with Set ready, greyed out with the reason when it fails the ready check.
- A ticket whose acceptance criteria changed during its build says so on its Build row ("waiting at Ship: a criterion changed"), and its full view has a callout, with speck looking sheepish, giving each changed criterion's old and new wording.
- A ticket's build log opens as a page like the Pipeline log, one row per line, rather than a dark pop-up. The review pack opens with a back link to its ticket and marks the verdict and each criterion with a blue tick or an orange cross instead of emoji. A ticket's chain is two plain lines: what it waits on and what waits on it.

### Decided for you and the Pipeline log

- When speck has made calls for you in the last week, a line under the bar shows its pleased face, says how many and offers Review. Decided for you reads as speck's own report, with each call under Today or Earlier: the question, what it went with, what it didn't choose and when. Its back link names the lane it returns to. Change works as before.
- The Pipeline log is a full view: a line with speck saying whether `speck run` is on, since when and how many build slots are in use, filters for Everything, Decisions, Ships and Builds, and one row per line with its time and its log file or agent. The engineering manager's lines carry speck's face, and every line shows whole, wrapping instead of ending in "…", including a refused ship's reason.

### The bridge

- With panels running for two or more projects, the project menu on the black bar lists All projects first. It opens the bridge: speck in the busiest mood among your projects, how many are building, how many projects are busy and how many things need you, with shipped this week, the median build time and this week's spend across them all. Each thing that needs you is a card that takes you to that ticket in its own project, and each project is a row you can press to switch to it. A project whose panel doesn't answer within 2 seconds is marked Not answering and left out of the figures.

### The new look

- The panel has new colours and type in both looks: white or near-black pages, soft grey surfaces, one blue accent and orange for anything that needs you. Text is in Inter, with ticket numbers, timers and figures in JetBrains Mono. The fonts come with the panel, so it looks the same with no network.
- Settings is plain sections with a heading and a line under each, and its Save turns blue once you've changed something. Every button has the same rounded corners, none is left with the old small text, and the thin lines between rows and round boxes are a little darker.

### speck run

- A resume the watch agent asked for while every build slot was busy is dropped if the ticket has moved on before a slot frees up, meaning its status changed, its branch got a new commit, or its build's session changed or is in use. `speck run` says so once in its log.
- A panel that a build `speck run` started opens, for example to take pictures, stays out of your project menu, and `speck run` stops it when that build ends, or the next time `speck run` starts if it was off. Your own panels are never touched. The build skill now says to stop a panel by its port and never to stop programs by name.

### Prices

- The shipped price table has been refreshed with this release's rates, taken on 10 November 2026.

## 0.22.0 · 9 November 2026

What's new since 0.21.1. A minor release in which speck can decide for you and tell you what it chose: `watch: decide` takes the recommendation on a blocked question and carries on, the panel lists what it decided, and a ticket whose acceptance criteria changed waits for you at Ship. The `watch` setting still starts at `tell`, so none of this happens until you choose it. Costs speck works out itself are still estimates at API list prices.

### Getting started

- Install this release with `npx github:luroai/speck#v0.22.0 init`.
- `speck doctor` now says whether the commit check is on, the check that refuses a commit adding a private word or your home folder's path under `speck/`. If there's no pre-commit hook, it says to run `speck init` again to add it. If the hook isn't speck's, or `core.hooksPath` points git at another folder, it says which, and doesn't tell you to replace your own hook. The line is a warning, never a failure, so it doesn't change `speck doctor`'s exit code.

### Deciding for you

- `watch` has a new value, `decide`, in `speck config set`, `speck/config.yml` and under Watching in the Settings view. With `watch: decide`, speck takes the recommendation of any blocked question that has one and resumes the build, whatever the question's "Changes what you'd notice" and "Clear winner" lines say, as the Go with the recommendation button does. It notes each choice in the ticket's Notes. It waits for you when the question has no recommendation, when the ticket's risk is high, or when it has already taken 3 recommendations for that ticket. It never takes a recommendation to raise the size limit. Everything `watch: fix` does still happens, a ticket speck will decide doesn't count under Needs you, and its card says speck will take the recommendation.
- With `watch: decide`, the watch agent acts on its own recommendation instead of asking, through a new `speck watch decide` action, and carries the build on. It asks only when it has no recommendation or the ticket's risk is high. `speck watch decide` refuses, changing nothing, when `watch` isn't `decide` or the ticket is high risk. A decision doesn't count under Needs you.
- When speck has taken a recommendation in the last 7 days, the panel shows a line under speck's status saying how many. Pressing it opens the Decided for you list, with each one's ticket, the option, when, and whether its criteria changed. A decision whose ticket is approved and not yet shipped has a Change button, which opens Ask for changes for that ticket. `speck status --json` lists the same decisions, newest first. The list fits a phone-width screen and closes with its Close button or Escape.
- With `watch: fix` or `decide`, a build that goes over the size limit and recommends a split no longer waits for you. speck takes the split, notes it in the ticket's Notes and resumes the build with the first part. The rest becomes a new ready ticket that runs straight after it and says which ticket it came from. With `fix` this happens once per ticket, and with `decide` it follows the limits above, so a high-risk ticket's split waits for you. With `tell` or `off`, a size-guard block waits for you as before.

### Holding back changed criteria

- A ticket whose acceptance criteria differ from the ones it was set ready with no longer ships by itself. `speck run`'s ship queue leaves it approved and `speck ship <id> --auto` refuses, saying why. You can still ship it yourself with `speck ship <id>` or the panel's Ship button. Its Build card says it waits for you because a criterion changed, and its review pack has a "Criteria changed" part above the criteria, with the old and new text of each one changed, added or removed. That part needs the ticket's work to still be separate, so it isn't there once the ticket has shipped. `speck status --json` gives each open ticket `criteria_changed`, true or false.

### Watching

- speck asks about a ticket's stop once. While its question is waiting for you and the ticket's status hasn't changed, new commits no longer start the watch agent for that ticket again. Before, the same question could be asked again and again. Once you answer or dismiss it, or the status changes, speck looks into new stops as before. The question counts once under Needs you.
- speck notices a build that runs long, meaning more than twice the median build time of the last 20 shipped tickets and at least 20 minutes, with paused builds left out. With `watch: fix` or `decide`, it starts the watch agent once per build to find out why: the agent reports what it found with the new `speck watch tell` action, in the ticket's Notes and `speck run`'s log, or makes a draft fix ticket when the base branch is broken. A report needs no answer and doesn't count under Needs you, and the agent never stops or restarts the build. With `watch: tell`, `speck run` says once in its log that the build is running long and starts no agent. With `watch: off`, nothing happens.

### Names

- The check that a ticket is ready to build is now called the ready check, and you run it with `speck check <id>`. `speck lint <id>` still works, with the same results and exit codes. speck's own messages, the skills, the docs and the ticket template use the new name, and the panel's Readiness list is headed Ready check. The `lint` fields in `speck status --json` keep their names.

### Prices

- The shipped price table has been refreshed with this release's rates, taken on 9 November 2026.

### Tests

- Two more of speck's own tests that could fail by chance no longer do, so fewer tickets are handed back at ship for a failure they didn't cause: the check that Enter and Space work on the `speck run` switch now gives the Settings view up to a minute to load, and tests that stand in for a running build use names no other test run shares. Each still fails when what it checks breaks.

## 0.21.1 · 29 October 2026

What's new since 0.21.0. A bug-fix release, with a friendlier review pack for tasks. Costs speck works out itself are still estimates at API list prices.

### Getting started

- Install this release with `npx github:luroai/speck#v0.21.1 init`.

### Running builds

- When the panel's switch turns `speck run` on and it doesn't start watching within 10 seconds, the panel now stops it, and anything it had started, before showing the error. Before, it was left running and could start building a moment later while the switch showed it off. The error says it was stopped and where its output is; if it can't be stopped, it gives its process number and asks you to stop it yourself. `speck run --background` behaves as before.
- In pull request mode, a ticket that `speck run` couldn't merge because its files under `speck/` hold one of your private words or your home folder's path now goes back to its build to take them out, as it already did when shipping locally. Before, it only said the ticket didn't ship and left it waiting for you. The build's new commit still has to reach the pull request, so the next try asks for `speck pr` to be run, as it does after a conflict.
- When a build ends, speck reads only the Codex sessions that changed since the ticket's first build started, to count what Codex work started in its folder spent. Before, it read every session Codex had ever saved, so each build's end got slower as Codex's history grew. The spend it counts is the same. A ticket whose build started before speck kept a start time still has every session read.

### Reviewing

- When Codex fails during a review round, speck's message now gives Codex's own reason, such as a usage limit and when it resets, or a model it doesn't offer. Before, the message stopped after "codex exited 1:". If Codex gives no reason, the message says so.
- The "Reviewer tokens" figure in a ticket's review pack, and the one written into its Delivery log when it's approved, now matches the figure the panel and `speck status --json` give for the same ticket, counting each round as it saved its tokens. Tickets already shipped keep the figure they were given.

### Tasks

- A task's build now writes a `summary.md` at the top of its output folder, saying what it found or made, which of its files to read and which are only supporting material. The task's review pack opens with it, as a Start here button, with Ship straight under it and the rest of the files below. Tasks built before this have no summary, so their packs look as they did.
- A task's review pack names the files at the top of its output folder from inside that folder, such as `memo.md`, rather than by their path from the project root, and folds each subfolder into one row saying how many files it holds, such as `imports/ · 48 files`. Pressing the row shows its files, and pressing it again folds them away. Hovering over a file shows its full path.

### Tests

- Several of speck's own tests that failed now and then on a busy machine no longer do, so fewer tickets are handed back at ship for a failure they didn't cause: the check that `speck run` stays cheap while it waits, the check that the panel looks exactly as before, `speck review` run twice at once, and the tests of `speck run` switching to new code, which now wait up to 30 seconds and say what they were waiting for. Each still fails when what it checks breaks.
- The check that the Settings view's stylesheet loads in the page's head looks for the address the page now uses, so it really checks again.

## 0.21.0 · 28 October 2026

What's new since 0.20.0. A minor release that makes Capture easier to work through, with a count, same-day notes in the order you captured them and a star for the notes you like, lets you turn `speck run` on from the command line, keeps private words out of every commit under `speck/`, and makes changes to the builder's settings apply without restarting `speck run`. Costs speck works out itself are still estimates at API list prices.

### Getting started

- Install this release with `npx github:luroai/speck#v0.21.0 init`.
- Setup asks fewer questions. It no longer goes through shipping, how many builds and test runs happen at once, or the ticket size and review round limits one at a time: it leaves them at speck's defaults, says that `auto_ship` is off so nothing ships without you, and that you can change any of them later in the panel's Settings view or with `speck config set`. It still asks about the builder, the reviewer and speck's watch agent and their models, and still offers pull request mode when your base branch needs pull requests.
- `speck run --background` turns `speck run` on in its own process, as the panel's switch does, adding its output to `speck/.cache/runs/run.log`. It returns once `speck run` is watching, with one line saying it's on and where its log is. If it's already running, it starts nothing and says so; if `speck run` refuses to start, for example off the base branch, it prints why and leaves nothing running. Setup now turns `speck run` on with it.

### Capture

- The Capture lane says how many notes it holds, such as "35 notes", at the right of its title, as Build and Shipped do. It counts the idea and inbox notes it lists, changes with the next board update, and is hidden when Capture is empty.
- A note's `Captured:` line can give a 24-hour time after the date, as `Captured: 2026-10-27 14:32 · Status: idea`, and the capture and build skills now write it. Notes from the same day are listed latest time first; notes with no time, or a time that isn't real, follow them in the order they were listed before. Cards still show only the day.
- Every note in Capture has a star. Pressing it marks a note you like by adding a `Starred: yes` line straight after its `Captured:` line, and pressing it again removes that line. Nothing else in the note changes, it doesn't move, and nothing is committed. The star is read from the note, so it shows after a reload and on any device. If the note was ticketed or dropped in the meantime, its card says why it couldn't be starred.

### Building

- Changes to `builder`, `builder_model`, `builder_effort`, `build_command`, `resume_command` and `max_parallel_builds` now apply from the next build `speck run` starts or resumes, without restarting it. Builds already running keep the settings they started with. If a change means a build can't start, such as a quote left open in `build_command`, `speck run` says why in its log once and waits until it's fixed.
- An open ticket in Build has a Full log button that opens its build log in a pop-up over the whole panel, like the Pipeline log, titled with the ticket's number, such as "0548 build log". New lines appear as the build writes them, and it keeps your place when you've scrolled up.
- A ticket's Builder fact names the model its builds run on beside the agent, such as `Claude · opus`, when one is set in `builder_model` or comes from a model provider you added. `speck status --json` gives it as each ticket's `builder_model`, null when none is set.

### Spend

- Each review round's `tokens` in `speck status --json`, the panel's "Reviewer tokens" and the Shipped lane's median of it now count the tokens the round saved, as the ticket's `total_tokens` does. A resumed Codex round no longer counts the session's earlier rounds again, a Claude round includes its cached input, and a Cursor round no longer shows 0. Rounds saved without their own tokens, as before 0.19.0, keep their figure.

### Private words

- `speck init` installs a git pre-commit hook, shared by all the repository's worktrees, that refuses a commit adding a line under `speck/` that holds a word from `~/.config/speck/private-words`, in any case, or your home folder's path. It names each file and line without repeating the word. `git commit --no-verify` skips it for one commit. If the repository already has its own pre-commit hook, or `core.hooksPath` is set, `speck init` leaves it alone and says the check isn't installed.

### The panel

- The panel links its stylesheets, scripts, font, icon and manifest relative to the page, so behind a proxy that serves it under a path, its header lettering, styles and home-screen app details load from the panel. Opened directly, it works as before.

### Tests

- Four of speck's own tests that failed now and then on a busy machine now wait for what they check, with a time limit: the review step showing a running round, `speck run` carrying on when its new code can't start, the look staying after a reload and changing lane with the trackpad and arrow keys. The first of them found a real cause: on a busy machine, the panel could briefly show nothing while a review round was starting. `speck review` now records the round as running as soon as it starts it, so the panel shows it from the start.

## 0.20.0 · 27 October 2026

What's new since 0.19.0. A minor release that makes a ticket's spend complete when its build hands work out to other agents: helper agents a build starts, and Codex runs started in a ticket's own folder, now count in what the ticket cost. Costs speck works out itself are still estimates at API list prices.

### Getting started

- Install this release with `npx github:luroai/speck#v0.20.0 init`.

### Recording spend

- A Codex build's tokens and cost now include the sub-agents it started, and the sub-agents they started in turn, each read from its own session file in `~/.codex/sessions/` (or `$CODEX_HOME/sessions/`) and priced at the model it ran on. Before, only the build's own thread counted, so such builds looked cheaper than they were. When a sub-agent's model has no rates, the build's cost is unknown rather than too low. speck's watch agent, when it runs on Codex, is counted the same way.
- A Claude Code build's spend is now checked against a real build that started sub-agents: its recorded tokens already included them, and still do.
- When a build ends, `speck run` also counts each Codex session started in the ticket's worktree, however it was started, for example by a Claude Code builder running `codex exec` itself to hand off some research. Each session counts once, with its sub-agents, and one already counted as the ticket's build, review round or watch agent run isn't counted again. A ticket built with `worktrees` off has no worktree, so none is counted.
- `speck status --json` gives each ticket's `delegated_tokens` and `delegated_cost_usd` for those sessions, null when it has none. Its `total_cost_usd` and `total_tokens` include them, and `total_cost_unknown` names `delegated` when one of them has no known cost.

### Adding up spend

- `speck spend` counts those sessions as a part of their own, `delegated`, and shows a Delegated column when any ticket listed has some. A ticket's total cost in the panel includes them.

## 0.19.0 · 27 October 2026

What's new since 0.18.0. A minor release about what your AI work costs: speck now records the tokens and cost of every build, review round and watch agent run, on any agent and model, shows each shipped ticket's total cost in the panel, and adds spend up for you with a new `speck spend` command. Costs speck works out itself are estimates at API list prices.

### Getting started

- Install this release with `npx github:luroai/speck#v0.19.0 init`.

### Prices

- speck ships a price table with each release, taken from LiteLLM's public list of model prices on the day of the release, so it can put a cost on agents that report only tokens, such as Codex and Cursor. speck never goes online for prices: they change only with a release.
- `speck prices <model>` prints the rates speck would use for a model per million tokens, the entry it matched and the date the table was taken, or says it found none. A model with no rates, or Cursor's `auto`, gets an unknown cost, never $0.

### Recording spend

- Every review round now saves the model it ran on, its tokens and its cost. Claude rounds use the cost Claude reports; Codex and Cursor rounds are priced from the table.
- Every build now saves which model or models did the work, with each model's tokens and cost. Codex and Cursor builds get a cost for the first time, and a Cursor build's tokens no longer count reused prompt text twice, so they're lower and more accurate.
- A ticket that `speck run` builds more than once now adds up every build's spend, rather than showing only the last one's.
- What the watch agent spends looking into a stopped ticket is now kept against that ticket.
- `speck status --json` gives each ticket's `reviewer_cost_usd`, `watch_tokens`, `watch_cost_usd`, `builder_models`, `total_cost_usd` and `total_tokens`.

### The panel

- A shipped ticket's facts show `Reviewer cost` and `Total cost` beside `Builder cost`, and its closed card shows its total cost where it showed the builder's. When part of the spend has no known price, the total says "at least", and its tooltip names the part left out.
- The stats above Shipped add the total cost of the shipped tickets the list shows, beside the median builder cost.

### Adding up spend

- `speck spend` lists each ticket with recorded spend: its builder, reviewer and watch agent cost, its total cost and its tokens, then a line of totals. A cost speck couldn't price shows as "unknown".
- `--by=model`, `--by=week` and `--by=month` add the same spend up by model, by week or by calendar month instead. `--since=<YYYY-MM-DD>` and `--until=<YYYY-MM-DD>` narrow it to a range of days, and `--json` prints it as JSON.
- `speck spend --backfill` recovers spend from before this release: builds and watch agent runs from the conversation records Claude Code keeps on your machine, and each earlier review round's cost from the tokens it saved. Running it again adds nothing.

## 0.18.0 · 26 October 2026

What's new since 0.17.0. A minor release that tidies the panel: ideas and the inbox move out of Plan into a Capture lane of their own, ideas an agent raised are labelled as an agent's, and every closed card is the same height.

### Getting started

- Install this release with `npx github:luroai/speck#v0.18.0 init`.

### The panel

- A new Capture lane sits left of Plan, so the lanes are Capture, Plan, Build and Shipped. It lists every idea and inbox note together, newest captured first, and a note opens to its whole text when you tap it. Notes that have become tickets or been dropped aren't listed. With none, it says "Nothing captured." Capture has no buttons: you still change notes by talking to your agent. The panel still opens on Build, and swiping, the arrow keys and the strip move between all four lanes.
- Plan lists only draft tickets. Its Tickets, Ideas and Inbox buttons are gone, so its list starts straight under its title.
- In Capture, an idea an agent raised by itself, such as a build's follow-up, has a small `agent` tag on its card, explained on hover or tap. Your own ideas have no tag. Notes saved before this release are labelled too: one that came from a ticket counts as an agent's, and the rest as yours.
- Every closed card in Plan, Build and Shipped is the same height. Its title stays on one line, cut short with `…` when it's too long, and its second line never wraps.
- A closed Plan card's second line shows only its priority, size and risk, and its type when it has one (bug, fix or task), as small boxed labels side by side. Its criteria count and lint result show once you open it. The priority label still changes the priority, and the others still explain themselves on hover or tap.

### Ideas

- Each new idea note says who raised it, on a `Raised by:` line under its `Captured:` line: `you` when you asked for it to be captured, `agent` when an agent raised it itself. `/speck-capture` and `/speck-build` write it.

## 0.17.0 · 26 October 2026

What's new since 0.16.1. A minor release that joins up your projects: when more than one speck project has its panel running on the same computer, you can switch between them from any panel's header, at the address you already have open. Swiping between lanes is also quicker.

### Getting started

- Install this release with `npx github:luroai/speck#v0.17.0 init`.

### The panel

- While two or more speck panels are running on the same computer, each panel's header has a small arrow beside the project's name. It lists every running project by its folder name, with the one you're looking at marked. With only one panel running, there's no arrow.
- Picking another project shows its panel at the address you're already on, including the phone's home-screen app and a `--url` address, where the other project's panel needs no `--url` of its own. Its board, live updates, review packs, buttons and Settings all work as if you'd opened it directly, and change only that project. Each project is still run entirely by its own `speck panel`.
- The list keeps itself up to date: a panel that starts appears within 10 seconds, and one that stops, with `speck panel --stop`, Ctrl+C or otherwise, leaves within 10 seconds, with no reload. If the project you're looking at stops, a notice under the header says so, and the arrow still takes you to the others.
- Only the running panels in the list can be reached through another panel, and each still needs its own key, as when you open it directly.
- Lane swipes are snappier. A sideways trackpad swipe changes lane after 20 px rather than 40 px, and the new lane comes to rest in 120 ms rather than 200 ms, whether you swipe, use the arrow keys or tap a lane's name. On a touch screen, the card follows your finger sooner, and a slow drag changes lane past a quarter of the card rather than a third. The panel no longer redraws the lists while the card slides, so the slide starts straight away even with a long Shipped list. With reduced motion, a lane still changes without sliding.

## 0.16.1 · 26 October 2026

What's fixed since 0.16.0. A bug-fix release: speck watches your builds more calmly, trackpad swipes between lanes keep working without a click in between, the dot by speck's name goes grey while Auto-build is off, and Settings can turn same-model review on or off.

### Getting started

- Install this release with `npx github:luroai/speck#v0.16.1 init`.

### speck's TVs

- speck now mostly sits and watches. After each thing it does, it spends 15 to 35 seconds just watching, breathing and blinking, and moves its gaze from one build's TV to the next about every 6 seconds. Before, one thing followed straight after another, so with several builds running it never kept still.
- The comic moments and TV tricks (the bubble, the spider, balancing its clipboard, the dance, tuning the snow, the tiny speck on the screen, Pong, the rolling picture, the peek and the drumroll) come at most once every 2 minutes, and nothing comes round again until at least 5 other things have played.
- Each TV's bar takes 20 to 40 seconds to fill, rather than 10 to 18. When one fills, speck looks over at that TV, and hops only if it hasn't hopped in the last 30 seconds.
- What each thing speck does looks like, and the still picture with reduced motion on, are unchanged.

### The panel

- Swiping sideways on a laptop trackpad keeps changing lane, swipe after swipe, including in a narrow Cursor browser pane. Before, one swipe changed lane, then the next did nothing until you clicked the panel. A swipe the other way changes lane at once, and a swipe the same way changes it again after a short pause. One long glide still changes lane only once, and the arrow keys and the lane strip work as before.
- The dot before "speck" in the header is red while Auto-build (`speck run`) is on and grey while it's off, like a power light, in the light and dark looks. It changes at the next refresh when you turn Auto-build on or off, from Settings or a terminal, with no reload. Before, it was red whether or not anything would build.

### Settings

- `allow_same_model_review` is now an on/off switch under Building and reviewing, beside the reviewer's settings, rather than read-only. It's saved for this machine only, as `speck config set --machine` saves it. Turning it on asks first, because a reviewer running the same model as the builder is no longer an independent review, and nothing is saved if you cancel. With it on, Save accepts a reviewer running the same model as `builder_model`. Turning it off doesn't ask, but Save refuses it while the builder and reviewer would run the same model, unless the same Save picks another reviewer. `speck config set allow_same_model_review` works as before.

## 0.16.0 · 25 October 2026

What's new since 0.15.0. A minor release that gives speck something to watch. While builds run, speck now stands beside a little retro TV for each build and does something different every few seconds, from ticking off its checklist to Pong and a drumroll. Shipping now refuses to publish your private words or your home folder's path in a ticket, the panel can run on its own in the background, and setup ends with the panel open and `speck run` on.

### Getting started

- Install this release with `npx github:luroai/speck#v0.16.0 init`.
- Setup now finishes by starting the panel with `speck panel --background` and opening it: in your agent's own browser when it has one, such as Cursor's browser or Claude Code desktop's browser pane, otherwise in your computer's browser, or, on a machine with no screen, by giving you its address and pointing to the README's private tunnel section. It also turns `speck run` on, so a ticket starts building as soon as you set it ready, and tells you the switch at the top of Settings turns it off. If either won't start, setup says why and finishes anyway. Its next steps mention setting a ticket ready from the panel as well as with `speck set`.

### speck's TVs

- While builds run or a ticket ships, speck stands to the right of a little retro TV for each build, up to three, or one while shipping, with its clipboard. Each TV scrolls a pretend log over a progress bar that fills at its own pace. When a bar fills, the TV shows a tick and speck hops round to look at it. The TVs are decoration: they don't show a build's real progress.
- Between watching one TV and the next, speck does one of 21 things, picked at random and never the same twice running:
  - keeping an eye on the builds, ticking lines off its checklist (four, then a fresh page) and leaning in for a closer look;
  - small habits: popcorn tossed into the top of its head, checking the clock with a `!`, a yo-yo, humming, following a speck of dust onto its ear, a sneeze with `ACHOO`, nodding off until a build finishing makes it jump, and three hiccups with `HIC`;
  - comic moments: a bubble that pops in its face, a spider lowering itself on a thread, balancing its clipboard on its head until it slides onto the floor, and a little dance until it notices you watching;
  - TV tricks on the nearest TV, which speck reacts to: snow that speck tunes by waggling its ear while the aerials waggle along, a tiny speck on the screen copying its every move, Pong with speck's eye following the ball, a rolling picture it tilts to follow, hiding behind its clipboard and peeking as a bar nears full, and a drumroll with `DRRR`, then `TA-DA` as the tick lands.
- During a beat with its own reaction, such as nodding off, the spider or a TV trick, speck doesn't hop when a bar fills. In the peek and the drumroll, that TV's bar jumps to nearly full and goes back to its own pace afterwards. With reduced motion turned on, the screen holds one still picture of speck beside the TVs.

### Shipping

- `speck ship` refuses, changing nothing, when a file under `speck/` that the ticket adds or changes holds one of the words in `~/.config/speck/private-words` or your home folder's path. It names each file and line without repeating the word, and says to take it out. Without a private-words file, it checks only for your home folder's path. When `speck run` ships the ticket, it hands the ticket back to its build to take them out, then ships it once that's done. In pull request mode the refusal waits for you.
- When speck writes a review round's verdict and findings, the changes you asked for, or a build's logs into a ticket, it writes any path in your home folder as a `~/` path.
- A "Merged, but not pushed" warning in Shipped now goes away once the remote, as git last fetched it, has the ticket marked as done, even when the history was rewritten or the remote squashed the commit it recorded.

### The panel

- `speck panel --background`, with `--port` and `--url` as before, starts the panel on its own, prints its address once it answers and gives you your terminal back. It keeps running after you close that terminal. If this project's panel is already running on that port, it starts nothing and prints the address. `speck panel --stop` stops it, or says none is running. What the panel would have printed goes to `speck/.cache/panel.log`. `speck panel` without them runs in the foreground until Ctrl+C, as before.

## 0.15.0 · 25 October 2026

What's new since 0.14.0. A minor release that rebuilds the panel round speck itself. What used to be called the Foreman is now just speck: it lives on a little LCD screen at the top of the panel and acts out what the pipeline is doing, and pressing the screen opens the pipeline log. Under it, Plan, Build and Shipped are cards you swipe between, each ticket is two short lines until you open it, and the panel takes Cursor's colours, fonts and corners. Settings now sets up your agents and any API provider, builds run fewer tests before their first review, and a ticket that isn't code is now called a task. Old setting names, commands and ticket lines keep working.

### Getting started

- Install this release with `npx github:luroai/speck#v0.15.0 init`.

### speck's screen

- The top of the panel is speck's own LCD screen in a dark, rounded frame, in place of the old name row and scrolling notice board. The frame's top row says "speck" in large dot-matrix letters with a red dot before it, then the project and base branch, with the Settings button at the right. The screen's top row gives the pipeline's status, such as Idle, Building 2 or Needs you 1, and its top right shows the time, with a blinking colon. When something needs you, the frame's edge turns red.
- speck acts out the pipeline under that row. It plays a short animation with a caption when a ticket starts shipping, ships, gets a question or is ready for you to ship, and when it asks you something or starts looking into a ticket. It sits at its laptop while tickets are written, watches with a clipboard while builds run, is grumpy while the pipeline waits, sleeps while `speck run` is off, and takes a short break, such as tea, chess or a sweep, every few minutes of a long build or wait. When nothing happens, it changes pastime every few minutes and dozes off after 15.
- The line under speck adds to the top row instead of repeating it: the tickets with questions, the tickets building, the branch a ticket is shipping to, why speck is waiting, or to turn Auto-build on.
- When you come back to a panel that was hidden, speck plays at most the latest event, and only if it happened in the last minute, rather than every event it missed.
- With reduced motion turned on, speck holds still and the clock's colon doesn't blink, but the captions still change.

### The pipeline log

- Pressing speck's screen opens the Pipeline log: a dark framed card that fills the screen, with "Pipeline log" in dot-matrix letters and Close at the top. Only the log scrolls. It shows what `speck run` has been doing as a terminal of short, timed lines, such as "0457 build started" or "0457 shipped", newest at the bottom, with failed builds and tickets that didn't ship in red. It follows new lines as they arrive, and stays put while you've scrolled up.
- The old Right now list is gone from the pop-up. Questions and their Answer and Dismiss buttons stay on the tickets' cards, and `speck status` still lists everything Right now did.
- Every line `speck run` writes, in a terminal and in the panel's log, now starts with the time it was written, such as `14:32:05`.

### Plan, Build and Shipped

- The panel is one column at every width, 720 px wide at most, the same in a phone, a narrow side pane or a wide window. Only one lane shows at a time, and Build opens first. The page doesn't scroll: only the open lane's list does.
- Plan, Build and Shipped are cards side by side. Swipe left or right on a phone, scroll sideways on a trackpad, use the left and right arrow keys, or tap a lane's name in the strip under speck's screen. The open lane's name is darker, with a short line under it, and Build's count of things that need you sits beside its name all the time.
- Each lane is a light card with its name in dot-matrix letters, a coloured dot (grey for Plan, blue for Build, purple for Shipped) and its count, such as "1 in flight · 8 queued", beside it.
- When nothing is building or waiting, Build says "Nothing building", which ticket shipped last and when, and how many shipped today, with a Go to Plan button or a hint to capture an idea or make a ticket.
- Shipped lists the latest ten tickets instead of five. Its stats are one line, such as "34 today · median 10 min, $1.85", with More stats at the end.
- In Plan, the list you have open (Tickets, Ideas or Inbox) is filled in solid, and a screen reader says which is selected.

### Tickets in the lanes

- Every closed ticket is two short lines: its title, cut short with "…" when it's long, and a short status line. Priority, size and risk are plain words, and the dots between the parts have a clear gap either side. A ticket says what it's doing in words, such as "Writing tests and code", "Ready to ship" or "Has a question", with the full sentence when you hover. While a builder or reviewer works on it, the status line starts with a small grid of moving lights, and shows the stage, the reviewer's model and one time. On a phone, a bug, fix or task tag stays whole and the words are shortened instead.
- Idea and inbox notes in Plan are two lines too: the title, then when it was captured. The file path shows only once you open one.
- A ticket waiting for you to ship it is now green, so you can tell it from one that needs you, which stays red. A ticket that's shipping has a purple edge.
- A closed ticket's dependencies show as a small chip at the end of its title row: how many unshipped tickets it waits on, or how many wait on it.
- An open ticket, in any lane, shows its steps as a row of five bars (Build, Self-check, Review, Approve and Ship) and its facts in a small table under them. A ticket in flight colours each step it's passed, and its table says what it's doing, who's working on it and its timer. One that hasn't started has grey steps, with its status, how many of its dependencies haven't shipped, its lint result and its priority, size and risk. A shipped one has every step coloured, with when it shipped, how long it took, its review rounds and its cost and tokens.
- An open ticket shows what it depends on in a box: a "Waits on" box with a count, a bar and the tickets still to ship, or a "Chain" box with the tickets before and after it. Pressing a number takes you to that ticket.
- A shipped ticket opens in place, as Plan and Build tickets do, with Full ticket and Review pack buttons. The Details button is gone.
- An open Build ticket's Full ticket, Review pack and Stop build are small buttons on one line, and the worktree folder line is gone. Its build log looks like a terminal: a black box with each line's time in a column of its own, and tool calls, messages and failures in their own colours.

### The full ticket and review packs

- The full ticket and a review pack open over the whole panel, as Settings does, with the text in a centred column. Close it with Close or Escape.
- They read like a document: a large title, the same step track and facts table as the open card, clear section headings, and bigger, more widely spaced text. A task's result opened from its review pack is set out the same way. A review pack's Result column is wide enough to read.

### The look

- Appearance has three choices: System, Light and Dark. System follows your computer's setting and switches when it does. When the panel runs as an app on a phone's home screen, the phone's top bar matches the look you chose.
- The panel uses Cursor's colours, fonts and rounded corners, so it sits beside Cursor as if it were part of it: Cursor's greys, your computer's own interface font, Cursor's monospace for ticket numbers, logs and figures, and labels in sentence case. Every button has an outline on all four sides.
- With a mouse or trackpad, the panel has the same roomier layout as on a phone or touch screen: taller cards, and bigger tabs and Settings button, so it looks the same in a desktop pane.

### Settings

- Appearance and Auto-build are switches at the top. A setting's explanation opens from its "i" button, closes on a click outside it, and says what speck uses when it isn't set and whether a change is saved for your machine only or for the whole project, with a commit.
- A new Your agents group lists the agents you use on this machine, whether each is installed and signed in or has its key, and lets you add or remove one. Add an agent offers the agents you haven't added, and an Add an API provider form takes any provider's name, web address, API style (OpenAI or Anthropic), key and model names. Anthropic-style providers build, review and run as DeepSeek does. OpenAI-style ones are saved and listed, but can't run yet. To add DeepSeek, type DeepSeek as the name and paste your key. The old API keys box is gone.
- The builder, reviewer and speck's own agent each have one list of the models of your agents, grouped by agent, with each agent's default named, such as "Claude Code · Sonnet (default)". Picking one sets the agent and its model together, for your machine only. One "i" button explains the role and its effort together.
- The builder now has an effort list too, while it's Claude Code or Codex, saved for this machine as `builder_effort`. Every build `speck run` starts or resumes then thinks that hard.
- Parallel builds and test runs, and the ticket size limits, sit at the end of the Building and reviewing box. The Foreman group is now called Watching.
- Settings opens at once with your values. Your agents and the model lists fill in as the agents answer, without moving anything.

### Your agents on the command line

- `speck agents` shows every agent speck knows, whether it's yours, whether it's installed and signed in (or has its key) and its models. `speck agents add <agent>` and `speck agents remove <agent>` change this machine's list, without a commit. speck won't add one that isn't installed or has no key, or remove one a role uses.
- `speck init` and the setup fill the list with the agents they find, when this machine has none yet. Until you have a list, every agent that's ready counts as yours, as before.

### speck watches the pipeline

- The Foreman is now speck itself, everywhere: in the panel, in `speck run`'s and `speck status`'s messages, and in the docs.
- Its settings are now `watch` (`off`, `tell` or `fix`), `watch_agent`, `watch_model` and `watch_effort`, in place of `foreman_fixing`, `foreman`, `foreman_model` and `foreman_effort`. The old names still work, and the new name wins where a file has both. Nothing rewrites your config until you change one of these settings, which then saves it under the new name.
- Answer speck's questions with `speck answer <id> "<answer>"` and dismiss them with `speck dismiss <id>`. The old `speck foreman answer` and `speck foreman dismiss` still work.
- With `watch: fix`, `speck status` says "watch: fix" in place of Fixing.

### Tasks

- A ticket whose build does a job rather than changing code, such as drafting an email or writing a plan, is now called a task. New tickets say `kind: code`, and you write `kind: task` for a task. A ticket that still says `task: document` keeps working as a task, and speck never rewrites it. In the panel, its tag reads "task", and its finished card reads "Read the result".

### Tickets and builds

- A shipped ticket's status can no longer be changed by mistake: `speck set` and the panel's buttons refuse, saying it's done and shipped. Its other details can still be changed.
- Before a build's first review, it now runs the existing tests that name a file it changed, as well as its own, so a change that breaks an older test is caught before review rather than at shipping. `speck test --related` runs them, listing each test it chose and the changed file that brought it in.
- When you shape tickets, speck makes one wait for another only when both are likely to change the same part of a file, so more tickets build side by side.

### The README

- The README is half as long, with a new tagline, "Plan in ten minutes. Come back to it shipped.", a new opening about planning in short bursts then walking away, a picture of the new panel in light and dark, and advice on which agents to use: Claude Code to build and Codex to review, so far.

### Behind the scenes

- The panel's styles and script are split into a file for each area, so changes to different parts of the panel build side by side. Nothing looks different.
- speck's own test suite is quicker, its panel tests use an ordinary proportional font, and fewer of its checks fail by chance on a busy machine.

## 0.14.0 · 23 October 2026

What's new since 0.13.1. A minor release that adds model providers, through your own API key for each. DeepSeek is the first, and the only one tested with speck so far. Save this machine's DeepSeek key once, and DeepSeek can build your tickets, review them and run the Foreman, chosen from the command line or in Settings. Nothing changes unless you choose it.

### Getting started

- Install this release with `npx github:luroai/speck#v0.14.0 init`.

### API keys

- `speck keys set deepseek` saves this machine's DeepSeek API key. It asks for the key without showing it as you type, or you can pipe it in, as in `speck keys set deepseek < key.txt`. A key given on the command line is refused. The key is kept in `speck/.cache/machine/keys.json` in the main checkout, which git ignores and only you can read or write, so every worktree of the repo uses the same key.
- speck never prints or logs a key, and never writes one to a ticket, a review pack, a run record or `speck/config.yml`. `speck keys` lists each provider speck knows and whether its key is set, and nothing more. `speck keys remove deepseek` deletes the key. A provider speck doesn't know is refused, naming the ones it does.

### Reviewing with DeepSeek

- With `reviewer: deepseek`, each review round runs on DeepSeek's model named in `reviewer_model`, `deepseek-v4-pro` or `deepseek-v4-flash`, or `deepseek-v4-pro` when that's blank. `reviewer_effort` isn't passed. It's read-only, as the Claude reviewer is, later rounds carry on the same session, and the round is recorded like any other.
- DeepSeek counts as a family of its own, so it can review any builder's work, Claude Code's included.

### Building with DeepSeek

- With `builder: deepseek`, in `speck/config.yml` with `build_command` blank or on one ticket, `speck run` builds the ticket on DeepSeek's model named in `builder_model`, or `deepseek-v4-pro` when that's blank. The build follows `/speck-build` as a Claude Code build does: stopping, resuming and handing a ticket back all work the same, and the panel names the builder as DeepSeek.
- `speck config set builder deepseek` now sets `build_command` blank in the same change, as switching the builder in Settings does.

### The Foreman on DeepSeek

- With `foreman: deepseek`, the Foreman runs on DeepSeek's model named in `foreman_model`, or DeepSeek's default when that's blank, and `foreman_effort` isn't passed. A blank `foreman` uses DeepSeek while DeepSeek builds, as it does for Codex and Cursor builders. It may do only what the Claude Code Foreman may: read files, and run speck's commands and read-only git commands.

### How speck runs DeepSeek

- speck runs a provider's models through Claude Code, so Claude Code must be installed. Claude Code gets only the provider's address and this machine's key for it: it never sends a request to Anthropic, and it doesn't use your Claude sign-in, your own Claude Code settings or your connectors. A build still reads the repo's own `CLAUDE.md`, `AGENTS.md` and speck's skills, and the commands it runs still run as you, as any build's do.
- Without the key, or without Claude Code, nothing starts: a review round fails before it begins and records nothing, `speck run` leaves the ticket ready and says why, and the Foreman isn't started, with `speck run` saying why. Each says how to fix it, and `speck doctor` checks both when DeepSeek builds or reviews.

### Settings

- The builder, reviewer and Foreman lists offer DeepSeek by its own name, and choosing it lists DeepSeek's models for the model setting.
- While DeepSeek is chosen for any of them, a new API keys box says whether this machine has a DeepSeek key, with a field to enter or replace it. The field never shows a saved key, and saving one keeps it for this machine as `speck keys set` does, without a commit. With no key saved, it says DeepSeek can't run until you enter one. While Claude Code isn't installed, Settings doesn't offer DeepSeek and says why.

## 0.13.1 · 23 October 2026

What's fixed since 0.13.0. A bug-fix release: a stopped build starts again without restarting `speck run`, a test that fails once by chance no longer sends a ticket back, `speck doctor` checks a Cursor reviewer, and a pop-up's Close button stays in view. Nothing changes in your config or the commands.

### Getting started

- Install this release with `npx github:luroai/speck#v0.13.1 init`.

### Builds and shipping

- After `speck stop` ends a build that `speck run` started, setting its ticket ready again and committing that change is enough: the same `speck run` starts the build again on its next check. Until the change is committed, it still says the build was stopped and asks you to set the ticket ready and commit it. You no longer need to restart `speck run`.
- When a ship's tests fail, speck runs the failing tests' files once more. A test that passes on that second try is now treated as a chance failure: the ship's refusal no longer names it, and `speck run` no longer hands the ticket back to its build to fix it. A test that fails both times is still named, and still hands the ticket back as before.

### Checking your setup

- With `reviewer: cursor` and no command of your own under `reviewer_options.cursor`, `speck doctor` now checks that Cursor's CLI, `agent` or `cursor-agent`, is installed, and says how to install it when neither is. Before, a missing Cursor CLI only showed up when the first review failed. With a command of your own there, doctor checks that command, as before.

### The panel

- A document's pop-up keeps the file's path and Close at the top while the document scrolls under them, at every width and in both looks. The Settings pop-up keeps its heading and Close in view, and the Foreman's pop-up keeps its Close in view, while the rest scrolls. On a phone, with no Escape key, you no longer have to scroll back to the top to close one. Ship and Ask for changes still sit above the document and scroll with it.

## 0.13.0 · 22 October 2026

What's new since 0.12.0. A minor release that reworks Settings and the header, and keeps your own settings out of git. Settings opens in a pop-up over the whole panel, an agent's models show as soon as you choose it, and changing a setting leaves the view where it was. Light and dark move into Settings, and the header shows the dot-matrix "speck" word again, with the base branch beside it. Who builds and reviews, and how, are now your own settings, saved for this machine without a commit, and new tickets leave them to your settings.

### Getting started

- Install this release with `npx github:luroai/speck#v0.13.0 init`.

### Settings

- Settings opens in a pop-up that covers the whole panel window, in the same look as a document's pop-up, with the settings in a centred column at most 760 px wide, rather than in a pane down the right. Nothing behind it can be clicked or reached with Tab while it's open, and a long view scrolls inside it. Close, Escape and a click on the backdrop close it, still asking first when there are unsaved changes, and the focus goes back to the Settings button.
- If Auto-build refuses to start or stop, the reason shows beside its switch in Settings.
- The builder, the reviewer and the Foreman each have one row with two dropdowns: the agent, then the model it runs on. Choosing another agent fills its model list straight away, before you save, so you no longer need to save and open Settings again. While the list is being read, the setting says so in one line. When it can't be read, you get a box to type the model's name in, with why. A model already chosen that the new agent doesn't offer stays, marked "not offered", until you change it.
- Changing a setting no longer draws the whole view again: it stays where you scrolled it, the control you changed keeps the keyboard focus, and only what the change affects updates.
- A setting's explanation floats in a box over its row, so nothing else moves. Resting the pointer on its info button for half a second shows it. Clicking the button, or reaching it with the keyboard, shows it straight away, and Escape hides it.
- Light and dark are chosen in a new Look group in Settings. The choice is still remembered in this browser only: it isn't written to `speck/config.yml`, and Save doesn't count it as a change.
- On a phone, 320 to 430 px wide, the Settings pop-up only scrolls up and down: a sideways swipe no longer moves it, and long text wraps inside the column.

### The header

- The light/dark button has left the header, giving the Foreman's notice board its room.
- The header shows speck's mark and the word "speck" in its dot-matrix lettering at every width, followed by "base <branch>", such as "base main". The "<project> · base <branch>" line is gone. When there isn't room, the base branch is cut short with an ellipsis and shows in full in a tooltip. At 700 px and wider, "control panel" still follows.
- The Foreman's notice board scrolls at about 10 dots a second, a third of its old speed, so a long message can be read as it goes past.

### Your own settings

- `builder`, `builder_model`, `build_command`, `resume_command`, `reviewer`, `reviewer_model`, `reviewer_effort`, `allow_same_model_review`, `auto_ship`, `auto_ship_risk`, `foreman`, `foreman_model`, `foreman_effort`, `foreman_fixing`, `max_parallel_builds` and `max_parallel_tests` are now your own settings. `speck config set <key> <value>` saves one of them for this machine only, in `speck/.cache/machine/config.yml` in the main checkout, which git ignores. It leaves `speck/config.yml` as it is and commits nothing.
- Every speck command, in the main checkout and every worktree, uses this machine's value over `speck/config.yml`'s, and a build already running picks it up the next time it reads its settings. A setting this machine has no value for uses `speck/config.yml`'s, as before.
- `speck config set --repo <key> <value>` changes `speck/config.yml`'s value, the default for anyone without their own. `speck config set --machine <key> ""` removes this machine's value, and `speck config show` marks each value that comes from this machine.
- Saving your own settings in the panel's Settings works the same way: no commit, no question about where the change goes, and it works even while `speck/config.yml` has uncommitted changes. Each is marked as this machine's or the repo's, and one this machine holds can be cleared back to the repo's. The project's own settings, such as the size limits, are still committed when you save them, and the line at the top of Settings says which those are.

### Tickets and reviews

- New tickets leave `builder`, `reviewer`, `reviewer_model` and `reviewer_effort` blank. A ticket with one blank uses what your settings give when its build starts and when each review round starts, so changing the reviewer reaches every such ticket at once. A ticket that names its own still uses it. When the reviewer or its model changes between rounds, the next round starts a fresh session with the full history of the earlier ones. The panel and `speck status` show the builder and reviewer a ticket would use now.
- While a ticket is in review, its card names the model doing the review, as it's written in the settings, such as "grok-4.7-high is reviewing · round 2". With no model set, it names the reviewer as before.
- A reviewer such as Cursor or Claude that writes a line of prose before or after its JSON verdict no longer stops the build: speck finds the verdict and records the round, taking the last JSON object with a `verdict` in it. `speck record` reads such a reply the same way.
- A review round that runs longer than 9 minutes is no longer cut off by the builder's shell. `speck review` exits with code 12, saying the round is still running, and `speck review <id> --wait` waits for that same round, as many times as it takes. The reviewer carries on meanwhile, still ended at `review_timeout_minutes`, and the panel shows the round as running throughout. Stopping a build mid-review no longer ends its reviewer straight away.

## 0.12.0 · 22 October 2026

What's new since 0.11.0. A minor release that reworks the panel for a narrow pane, such as the browser pane in Cursor or the Claude desktop app. A finished document task is a short row, its document opens in a pop-up over the whole panel that you can ship it from, the header stays on one row with the project always in view, and the Foreman's status scrolls across a dot-matrix notice board whose detail opens in a pop-up too.

### Getting started

- Install this release with `npx github:luroai/speck#v0.12.0 init`.

### Document tasks in the panel

- When a document task's build has finished and it's waiting for you, its row in the queue is short and calm. It says "Finished · read the document", with a Review pack button you can press without opening the row, which opens the pack with the document's files at the top. The "Build finished without shipping" line and the box with the end of the build's log are gone, and opening the row shows the log once. The row stays purple, as it's still waiting for you.
- Code tickets waiting to ship, and document tasks that are blocked, still being built, reviewed or shipped, or that stopped part way, look as before.
- Pressing a Markdown document's button in a review pack opens it in a pop-up that covers the whole panel window, rather than in the side pane. It shows the file's path, a Close button and the document formatted as before, tables included, in a centred column at most 760 px wide. A long document scrolls inside the pop-up, and nothing behind it can be clicked or reached with Tab while it's open. Close or Escape takes you back to the review pack as you left it. A file that isn't Markdown still opens in a new tab.
- When the ticket is approved, the pop-up has Ship and the box and button for Ask for changes above the document, so you can read it and decide in one place. They work exactly as the review pack's do, with the same messages, and a note you start typing in one shows in the other.

### The header

- Under 700 px wide, the header is always one row: speck's mark, the project and base branch, the Foreman's button, Settings and light/dark. It no longer changes height or hides the project as you scroll. When the project and base branch don't fit, they're cut short with an ellipsis, and hovering over them shows them in full.
- Under 700 px wide, the "speck" word beside the mark is hidden, and the mark stays. At every width, the Foreman's button no longer shows the builder character, so speck's logo shows once.

### The Foreman's notice board

- The Foreman's button is now a dot-matrix notice board, in the style of the panel's other LCD screens. It shows the Foreman's word, then what each ticket in flight is doing, such as "Building 2 · 0362 building · 0358 blocked". When that's wider than the board, it scrolls from right to left and loops round; when it fits, it stays still. It keeps the button's colour, so Needs you still shows in red, and screen readers hear the whole text.
- With `prefers-reduced-motion: reduce`, the board never scrolls and shows the Foreman's word alone.
- When the page is out of date, the board says Reload page, as the button did.
- Pressing the board opens the Foreman's detail in a pop-up over the whole panel, in the same look as a document's pop-up, rather than under the header, where it scrolled away. It says the same things as before and keeps itself up to date while it's open, keeping an answer you're typing to one of the Foreman's questions. Close or Escape shuts it, with the focus back on the board.
- None of this changes what `speck run` or `auto_ship` do.

## 0.11.0 · 21 October 2026

What's new since 0.10.3. A minor release that adds document tasks: a ticket can now have its build write a document, such as an email, a plan or a report, instead of changing code. It's reviewed against the ticket like code is, and it waits for you to read it before it ships. You can also send an approved ticket back with a note saying what to change, from the panel or the command line.

### Getting started

- Install this release with `npx github:luroai/speck#v0.11.0 init`.
- Setting speck up, or updating it, adds `/outputs/` to the project's `.gitignore`, making the file if there isn't one. It adds the line only once, and leaves a line that already ignores `outputs/` as it is.

### Document tasks

- Each ticket now says what its build makes: `task: code`, as before, or `task: document`. New tickets start as `task: code`, and a ticket with no `task` counts as code, so existing tickets need no change.
- To make one, ask `/speck-ticket` for a ticket that writes a document. It sets `task: document` and adds an `output:` line naming the folder the document goes in, inside `outputs/` at the project root, such as `output: emails` or `output: strategy-2027/pricing/`. `speck lint` won't let a document ticket be set ready without an `output`, or with one that is an absolute path or leads outside `outputs/`.
- In the panel, a document ticket's card has a "document" tag, as a bug ticket has its "bug" tag.
- A document task's build writes no tests. It writes the document from the sources the ticket names into the ticket's folder in `outputs/`, in your own copy of the project even when the build runs in a worktree of its own, where the document would be lost. `speck output <id>` prints that folder, making it if it's missing. The build only adds new files there or changes the files the ticket names: it never deletes, moves or overwrites any other file in it.
- `outputs/` isn't in git, so what's written there can't be undone with git.

### Reviewing a document

- The reviewer is told where the document is and which files are in it, and judges each criterion by reading the document, quoting the passage it relies on as its evidence. Having no tests doesn't count against any criterion. Code tickets are reviewed as before.
- The reviewer reads the folder as it is during its round, so a change made there after a review isn't covered by it.
- A document task's review pack opens with a button for each file in its folder, above Ship and Ask for changes. Pressing a Markdown file's button shows it formatted in the panel's side pane, with a way back to the pack, and opens nothing else. Any other file, such as a PDF, opens in a new tab, served by the panel, and a web page the build wrote opens with its scripts switched off. The panel only opens files inside that ticket's own folder.
- `speck pack <id>` lists the document's files, by their path from the project root, straight after the summary.

### Shipping a document

- A document task never ships by itself, whatever `auto_ship` and `auto_ship_risk` say: once it's approved, it waits for you to read it and ship it. The auto-ship message says so.
- Shipping one runs no tests: it files the ticket as done. If its branch changes any file outside `speck/`, `speck ship` refuses and names those files.

### Asking for changes

- When you've read an approved result and want something changed, `speck changes <id> "<note>"` sends the note back to the ticket's build, rather than you writing a new ticket. This works for code tickets as well as documents. The note is added, dated, to the ticket's Review log.
- With `speck run` on, the build session that made the work picks the note up, makes the changes and runs the review loop again. The reviewer checks them against your note as well as the acceptance criteria. Until it's approved again, nothing ships it, automatically or by hand.
- In the panel, an approved ticket's review pack has a box for your note and an "Ask for changes" button beside Ship. The button can't be pressed while the box is empty. The panel shows what speck said, and if speck turns the note down, it shows why and keeps your note in the box.
- `speck changes` refuses, changing nothing and saying why, for a ticket that isn't approved, an empty note, a ticket that already has changes waiting, or one whose build session can't be resumed, such as a ticket `speck run` didn't build.

## 0.10.3 · 20 October 2026

What's fixed since 0.10.2. A bug-fix release: a build's time no longer counts the hours a laptop spends asleep, and `speck run` no longer restarts a build each time the Foreman asks about its ticket. Setup and the panel's Settings view get small additions too.

### Getting started

- Install this release with `npx github:luroai/speck#v0.10.3 init`.
- In a folder that already has code but no tests, setup now offers a first ticket that sets up tests for that code, and says why: without it, the first feature ticket has to set up testing itself, which makes it slow. It's left as a draft for you to approve, and saved only if you agree. A folder that holds only documents isn't offered one.

### Build times

- Time the machine spends asleep during a build, such as with a laptop's lid closed, no longer counts towards the build's time while `speck run` is on. `speck run` notices the sleep at its first check after waking, adds it to the ticket's waited time once and says in its log how long the machine was asleep. The panel's timers and Shipped figures leave it out.
- This works on Linux. On a Mac, speck reads the sleep and wake times the Mac records, which haven't been tried on a real Mac yet.
- Builds started by hand with `speck run` off aren't covered, and tickets already recorded with time asleep in them stay as they are.
- The README's "Built with speck" figures now leave out the time a build waited for you or the machine was asleep, as the panel's Shipped median does.

### speck run and the Foreman

- When a build ends with its ticket still ready, a note or question the Foreman adds to the ticket no longer makes `speck run` start the build again. Before, each question the Foreman asked about such a ticket restarted its build, which stopped at the same unanswered question, so the Foreman asked again. Setting the ticket ready again, or editing it yourself, still starts it again.

### Settings view in the panel

- `cursor` is offered as a reviewer when Cursor is installed and signed in. With it saved as the reviewer, `reviewer_model` is a list of Cursor's models, each by its display name, as `builder_model` is for a Cursor builder.
- `foreman_model` is a list of the models of the agent the Foreman runs on: Claude's for `claude`, the models Codex lists for `codex` and the models Cursor lists for `cursor`. With `foreman` blank, it lists the models of the agent the Foreman runs on then.
- When those models can't be read, the setting is a box to type in, with one line saying why. Choosing Cursor as the reviewer, or another agent for the Foreman, while a different one is saved says to save it, then open Settings again to pick from its models.

## 0.10.2 · 20 October 2026

What's fixed since 0.10.1. A bug-fix release: a build's log in the panel now reads the same whichever agent builds the ticket, with times on its lines and the same names for the steps Claude Code, Cursor and Codex take.

### Getting started

- Install this release with `npx github:luroai/speck#v0.10.2 init`.

### Build logs in the panel

- A Cursor build's log shows the time each message and each command started, as `HH:MM:SS` in the panel machine's local time, as a Claude Code build's does. A line Cursor gives no time for, such as its final summary, shows without one.
- A Codex build's log shows the time of each message, command and file change too. Codex doesn't say when things happen, so speck notes the time each line arrives. Logs from Codex builds made before 0.10.2 still have no times.
- The steps a Cursor or Codex build takes show under the names a Claude Code build uses: `→ Bash` for a command, `→ Read`, `→ Edit` and `→ Write` for files, and `→ Grep` and `→ Glob` for searches. Before, a Cursor build's log showed only its messages and its commands, as `→ Shell`, and a Codex build's left out its file edits. Any other tool shows under its own name.
- A Codex command no longer shows with the `/bin/bash -lc "…"` wrapper Codex puts round it.
- A Cursor file edit shows once it has finished, so one cut off partway shows no line.
- When the `codex` command can't be found, a Codex build now starts and ends straight away, with the reason in its log, rather than `speck run` saying the build couldn't start.

## 0.10.1 · 20 October 2026

What's fixed since 0.10.0. A bug-fix release: a ticket whose automatic ship failed no longer asks you to ship it yourself while `speck run` is already dealing with it.

### Getting started

- Install this release with `npx github:luroai/speck#v0.10.1 init`.

### The panel

- When an automatic ship fails and `speck run` has handed the ticket back to its build, the ticket's row in the Build list is no longer red and no longer tells you to ship it from its review pack. While the build is running, it says the ticket was handed back to its build, which is working on it. Once the build has ended, with the ticket still approved, it says the ticket will be shipped again when main or its branch has a new commit. It says that only while `speck run` is on and another ticket is ready, building, reviewing or approved. Otherwise the row is red, with the hint to ship it yourself, as before.
- The failed ship's own message stays on the row in each of these cases, and now also on a ticket that was blocked after its automatic ship failed. A blocked ticket is red and asks its question, as before.
- `speck status --json` gives each ticket a `handed_back` field: when `speck run` last handed it back to its build after a ship it started, or null.

## 0.10.0 · 20 October 2026

What's new since 0.9.1. A minor release that lets you set speck up to run entirely in Cursor from setup's questions alone: Cursor builds, a Cursor reviewer on a model you pick, the Foreman on Cursor, and a test command that lets tickets ship in a folder with no tests yet.

### Getting started

- Install this release with `npx github:luroai/speck#v0.10.0 init`.
- When you pick Cursor as the builder, setup offers an all-Cursor setup in one question: builds on Cursor's `auto`, the reviewer on Cursor with a model you pick, and the Foreman on Cursor or another agent you have installed. It offers only models from your own account's list, as `speck agents --json` reads them, never a made-up name, and makes every setting with `speck config set`, so you don't edit `speck/config.yml` by hand or turn on `allow_same_model_review`. With the builder on `auto`, any reviewer model is accepted; with a builder model set, it recommends a reviewer model from another provider.
- When setup runs in an agent's chat that walls off the network, as Cursor's does, and so can't read your agents' models, it runs `speck agents --json` again outside that sandbox, asking you first if its tool needs your approval. If that doesn't work either, it asks you to run `agent models` in your own terminal and paste the list, and offers models only from that. Builds that `speck run` starts aren't affected.
- In a folder with no tests, such as a folder of documents, setup recommends `node --test` as `commands.test` rather than leaving it blank, after running it once to check it passes. It passes while there are no tests and runs the tests later tickets add, so tickets can ship from the start. Setup says that with `commands.test` blank nothing can ship, and that changes to documents are checked by the reviewer instead. If you still want it blank, it offers a draft ticket to add a test runner, as before.

### Reviewing with Cursor

- `reviewer: cursor` needs no command of your own. speck runs Cursor's CLI, `agent`, or `cursor-agent` when only that is installed, in its read-only ask mode, on `reviewer_model`, or Cursor's own default when that's blank. Later rounds carry on the same Cursor chat. It passes `--trust`, so a review no longer stops at Cursor's Workspace Trust prompt in a folder Cursor hasn't been told to trust. A `reviewer_options.cursor.command` of your own is still used instead, and the README's example of one now has `--trust` too.
- A Cursor build reviewed by Cursor passes the same-model check without `allow_same_model_review`, when the reviewer has a model of its own: with `builder_model` set and a different `reviewer_model`, or with `builder_model` blank, so the build runs on Cursor's `auto`, and `reviewer_model` set to anything but `auto`. `speck lint`, setting a ticket ready and saving the Settings view all accept it. It's still refused when both are given the same model, when `reviewer_model` is blank or `auto`, or when `build_command` is set, as speck then can't tell what model the build runs on.

### The Foreman

- The Foreman can run on Cursor: set `foreman` to `cursor` with `speck config set` or in the Settings view's Foreman group. It runs on `foreman_model` when that's set, and Cursor's own default otherwise. `foreman_effort` isn't passed, as Cursor's model names carry the effort. With `foreman` blank and Cursor as the builder, the Foreman now runs on Cursor rather than Claude Code. A Cursor Foreman can run any command, as Cursor builds can, and only its instructions keep it to speck's own commands.

## 0.9.1 · 19 October 2026

What's fixed since 0.9.0. A bug-fix release: setup suggests the right test command for pnpm, yarn and bun projects, tickets keep their builder after you switch back to Claude Code, a pull request that clashes on GitHub goes back to its build, and `speck run`, `speck status`, the Foreman and the panel each say or do what they should in a few more cases.

### Getting started

- Install this release with `npx github:luroai/speck#v0.9.1 init`.
- `speck detect`, which setup reads, now suggests the test command for the package manager the project uses: `pnpm test`, `yarn test` or `bun run test`, and `npm test` otherwise. Before, it suggested `npm test` for every project with a test script. It goes by the `packageManager` field in `package.json` when there is one, and by the lockfile otherwise, and the install command it suggests always names the same package manager. A project without a test script gets the same suggestion as before.

### Building

- Switching the builder back to Claude Code no longer has Claude Code build the tickets you made with Codex or Cursor. With `build_command` set to speck's own command for Claude Code, each ticket is built by the builder in its `builder:` field, as with `build_command` blank. A `build_command` you've written yourself is still used for every ticket, and the Settings view now says so under the builder, with how to go back to each ticket keeping its builder.
- When a build stops before it has started its ticket, for example to ask about the ticket, `speck run` no longer needs restarting to try it again. Once you set the ticket ready again, or commit a change to it such as a corrected criterion, `speck run` starts it on its next check. Until then, `speck run`'s log says it won't start it again until the ticket is set ready again and committed.

### Shipping through pull requests

- With `ship_mode: pr`, a pull request that GitHub says conflicts with the main branch is now refused as a conflict, and `speck run` hands the ticket back to its build to bring in the newer work and be reviewed again, as it does with a conflict it finds itself. Before, it was refused with an ordinary error and the ticket sat approved until someone noticed. Pull requests GitHub can't merge for other reasons, such as failing checks or a review it needs, are refused as before. Once the build has been approved again, the next ship asks you to run `speck pr` for the ticket to send the new work up to its pull request.

### speck status and the Foreman

- The `IDEAS` line in `speck status` no longer counts ideas that triage has dropped. It now gives three counts, ideas waiting to be shaped, notes in the inbox and ideas ticketed, and they match the panel's Ideas and Inbox tabs. `speck status --json` gives the same counts as `idea_counts`.
- A question the Foreman asked now says, in its recent actions in `speck status` and the panel's Foreman detail, what became of it: that you dismissed it and when, that you answered it, when and with what, or that it no longer waits for you and why. Before, an answered or dismissed question still read as if it were waiting for you. A question still waiting for you, and the Needs you count, are as before.

### The panel

- Closing a ticket's full view, with Close, Escape or a click outside it, puts the keyboard focus back on that ticket's Full ticket button, or on the top of its section when the ticket has left the board, so you can carry on with the keyboard from where you were. Opening the full view from a Shipped ticket's title or a Review pack button still leaves the focus on the page when it closes.

## 0.9.0 · 19 October 2026

What's new since 0.8.0. A minor release that gives the panel the look of the speck design, a dot-matrix LCD screen, lets you answer the Foreman's questions and see what it will do, builds each ticket with the agent it was made for, and ships through pull requests to a main branch that only takes them.

### Getting started

- Install this release with `npx github:luroai/speck#v0.9.0 init`.
- `speck detect`, which setup reads, now finds Cursor's command-line tool under its new name, `agent`, as well as its old one, `cursor-agent`, as `speck agents` already did. Before, setup could say Cursor wasn't installed when it was.
- When the project's main branch only takes pull requests, or you say your team works through them, setup explains pull request mode and offers to turn it on, instead of warning that speck can't work there. Otherwise it asks whether you want it, recommending local shipping for someone working alone.
- The README describes speck as it is now, with new pictures of the panel in its light and dark looks.

### The panel's new look

- Every builder badge on the Build list is drawn on a small green dot-matrix LCD screen by the design's own renderer. When a ticket moves on, its builder hops and blinks into its new pose instead of jumping. A badge waiting for you has a purple frame, and a blocked one a crimson frame. A badge scrolled off screen pauses until you scroll back to it.
- The Foreman's button shows a small builder on its own LCD screen. It hops while builds are running and stands still otherwise, and with reduced motion turned on it doesn't move.
- The header shows the design's logo, a hand-drawn ring with two ears and the red speck, beside "speck" in Doto, the design's dot-matrix lettering. Both are larger than the old mark and title. The panel serves the font itself, so it looks the same with no internet connection. On a phone, the small "control panel" label no longer shows, so the name and your project's name both fit.
- In the light look, the LCD screens are a paler green-grey, so they don't look heavy on the white cards. The dark look is as the design draws it.
- The browser tab's icon is the logo, and it follows your browser's light or dark look by itself. The icon on a phone's or computer's home screen is a small handheld with the logo on its screen, in the design's own colours. A browser may keep showing the old icon until it clears its stored copy.

### The Foreman

- With Fixing set to `fix`, the Foreman's status in the header says "Fixing on" beside its status word, and its detail says which setting Fixing has.
- Each blocked ticket says on its card either that the Foreman will take its recommendation or that it's waiting for you, and only the ones waiting for you count under Needs you.
- Once a recommendation has been taken, the ticket's card says who took it, the Foreman or you with the "Go with the recommendation" button, which option and when, until the ticket moves on. The Foreman's detail lists what it took in the last 24 hours. `speck status` shows the same.
- A question the Foreman agent asked about a stuck ticket shows on the ticket's card and in the Foreman's detail, with an Answer box and a Dismiss button. `speck foreman answer <id> "<text>"` and `speck foreman dismiss <id>` do the same from the command line. Answering writes your answer in the ticket's Notes and picks the work up again with it, carrying the build on or trying the ship again. Dismissing notes that you did and leaves the ticket as it is. Each question can be dealt with once: a second try says it already has been. An answer is carried out only while `speck run` is on, and only if the ticket hasn't moved on since.

### Building with Claude Code, Codex or Cursor

- With `build_command` blank, `speck run` builds each ticket with the builder in its own `builder:` field, rather than whichever one `speck/config.yml` names today, and passes `builder_model` only when that's the builder in `speck/config.yml`. A ticket with no `builder:` field uses the one in `speck/config.yml`. A ticket whose builder isn't installed isn't started, and the Foreman's detail says why. A build carried on after a stop or a hand-back carries on with the builder it started with. With `build_command` set, every ticket still uses it, and `speck run` says once, as it starts, that the tickets' own builders are ignored.
- Switching the builder, in the Settings view or with `speck config set builder`, clears `builder_model` when the new builder doesn't offer that model, or when its models can't be read, and tells you why. A model the new builder does offer is kept.
- A Codex builder and a Codex reviewer on two different models are now accepted without `allow_same_model_review`, as a Claude Code pair already was, when `build_command` is blank and `builder_model` is set. The same model on both, or either left blank, is still refused unless `allow_same_model_review` is on.

### Reviewing

- The built-in Claude reviewer (`reviewer: claude`) now runs with no MCP servers or claude.ai connectors, such as Gmail or Google Drive, in every round. It keeps its other limits, model and effort, and its verdict is recorded as before.

### Shipping through pull requests

- With `ship_mode: pr`, the ticket's move to done is now part of its pull request, so merging the pull request is what files the ticket away. speck no longer pushes anything straight to your main branch, so a main branch that only takes pull requests works, whether speck merges the pull request or you merge it yourself on GitHub. A pull request opened before this change gets that extra commit the first time you ship it, and is merged on a later try once GitHub has run its checks.
- `/speck-ship` explains that with `ship_mode: pr` shipping merges the ticket's pull request on GitHub, and what to do when GitHub can't merge it. The brief lists `ship_mode` with the other settings.

### speck run

- Only one `speck run` works in a repo now, before or after it has switched to new code. Starting another, from a terminal or the Settings view's switch, is refused with a message naming the one that's running. A `speck run` that finds it has lost the repo's lock stops starting builds and ships, says so once in its log and exits, and the builds and any ship it had going carry on and are picked up by the one that remains. Only the `speck run` holding the lock writes the Foreman's status, so the header no longer flickers between two.
- Turning `speck run` off in the Settings view stops all of it, including the copy running newer code after a switch, and the switch shows it off only once all of it has stopped.
- `speck run` no longer says a build it launched or resumed is "being built outside speck run". Builds you start from a conversation, or resume by hand, are still reported that way, once.

## 0.8.0 · 18 October 2026

What's new since 0.7.0. A minor release that gives speck a Foreman, one status for the whole pipeline that can also clear technical blockages itself, shows pictures of a visual change before you ship it, and can ship through GitHub pull requests.

### Getting started

- Install this release with `npx github:luroai/speck#v0.8.0 init`.

### The Foreman

- The button at the top of the panel no longer turns `speck run` on or off. It's now the Foreman: what `speck run` is doing, in a word or two and a colour: Off, Idle, Building and how many, Shipping and which ticket, Waiting with a short reason such as "on hold" or "new code", or Needs you and how many, when tickets are blocked. When the panel's server is running newer code than the page you have open, it says so and offers to reload the page.
- Pressing it opens its detail. Each ready ticket that isn't building says why: the tickets in its `after:` list that aren't done yet, all build slots in use, `speck run` off, or `speck run` switching to new code. Something that holds up everything, such as switching to new code or shipping being on hold, is said once at the top rather than on every line. Under Shipping, every approved ticket that `auto_ship` covers and hasn't shipped yet is listed with why, or that it's next, so "Nothing is waiting to ship" shows only when nothing is. Blocked tickets are listed with their questions.
- `speck status` starts with the same status and reasons, as `speck run` records them as it works.
- The on/off switch for `speck run` is now the first thing in the Settings view, in a new Foreman group, and works as before.

### Blocked questions

- A build that stops to ask you something now also says which option it recommends, whether any option would change something you'd notice, and whether its pick is a clear winner or a close call. The panel shows "Changes what you'd notice" or "Doesn't change what you'd notice", and "Clear recommendation" or "Close call", under the question. `speck status --json` gives them as `blocked_recommendation`, `blocked_noticeable` and `blocked_clear`. This first came in 0.7.0 without being listed there. Questions asked without them look as they did, with neither label.
- A blocked question with a recommendation has a "Go with the recommendation" button in the panel, when `speck run` built the ticket and can resume it. Pressing it asks first, notes your choice and the time in the ticket, sets it building again and has `speck run` carry its build on where it stopped, told which option you chose. Otherwise the question still says how to resume it by hand.
- A new setting, `foreman_fixing`, says what the Foreman does with blocked questions: `off`, `tell` (the default) or `fix`. With `tell`, blocked tickets wait for you as before and the Foreman counts them under Needs you. `off` is the same without the count. With `fix`, `speck run` takes the recommendation itself when no option changes anything you'd notice and it's a clear winner, notes in the ticket that the Foreman chose it, and starts the build again. It does this once per ticket: if the same ticket blocks again, it waits for you, as does every question that would change what you'd notice, is a close call or doesn't say.

### The Foreman agent

- With `foreman_fixing: fix`, when work stops for a reason speck has no steps for, a ship refused for a reason it doesn't hand back to the build or a build that ends with its ticket neither approved nor blocked, `speck run` starts a Foreman agent with a short brief: the ticket, what happened and the last lines of its log.
- The agent does one thing: resumes the build with an instruction, has `speck run` try the ship once more, makes a draft fix ticket for you to shape, or asks you one question. It never sets a ticket ready, approves work, ships anything `auto_ship` doesn't cover or changes code.
- What it did, and why, goes in the ticket's Notes and under Looked into in the Foreman's detail. A question it asks you also counts under Needs you. Only one Foreman agent runs at a time, and it looks into a ticket once until the ticket has new commits.
- New settings `foreman`, `foreman_model` and `foreman_effort` choose the agent it runs on (`claude` or `codex`; blank uses the builder when that's Codex, and Claude Code otherwise), its model and its effort, blank for the agent's own defaults. They're in the Settings view's Foreman group and setup. With Codex, only its instructions keep it from changing files; Claude Code is limited to reading and running speck's own commands.

### Pictures in review packs

- When a ticket changes how something looks, the build now takes pictures of the result in a real browser, in the light and dark looks where both exist, before review, and keeps them with `speck picture`.
- They're kept on this computer in `speck/.cache/`, which git ignores, so they're never committed. `speck pack <id>` lists them with what each shows, and the panel's review pack shows each with its caption, full size when you press it. A pack with no pictures looks as it did.

### Shipping through pull requests

- A new setting, `ship_mode`, takes `local`, the default, which ships as before, or `pr`.
- With `pr`, once a ticket is approved, speck pushes its branch and opens a GitHub pull request into the base branch with `gh`, titled with the ticket's id and title, with its plain review pack as the description. The review pack in the panel links to it. Asking again finds the same pull request rather than opening another. If `gh` isn't installed or signed in, or can't open it, the ticket stays approved, nothing is merged, and the panel and `speck run` say why in one line.
- Shipping such a ticket, with the Ship button, `/speck-ship` or `speck run`'s queue when `auto_ship` covers it, runs the same checks as a local ship, including the whole test suite on the change as it would land, then merges the pull request on GitHub, brings your base branch up to date, files the ticket as done and removes its worktree and branch. If you merged it on GitHub yourself, shipping only tidies up, and `speck run` notices it and tidies up by itself.
- When the pull request can't be merged, because of failing or unfinished checks, a conflict or a review GitHub requires, nothing changes on your machine and speck says why in one line. `speck run` tries again once the pull request changes. On a base branch that only takes pull requests, the "done" commit can't be pushed, and the panel says so.

### speck run

- `speck run` now sees every build of your tickets, however it was started. A build you start with `/speck-build` in a conversation, or a stopped build you carry on by hand, counts towards `max_parallel_builds`, isn't started a second time, shows in the panel as building rather than stopped, and is resumed by `speck run` if it stops partway, as its own builds are. It's noticed the next time the build runs one of speck's commands, with nothing to do by hand. Once its ticket is approved or blocked, it stops taking up a build slot, even if the conversation stays open.
- When a shipped ticket changes speck's own code, `speck run` switches to the new code as soon as no ship is running, rather than waiting for every build to end. Builds that were running carry on untouched, still counted, shown and watched, and each is handled as usual when it ends. While it waits for a ship, it says so once, naming it, and new builds can still start. A carried-over build that crashes partway is resumed once rather than handed to the Foreman, as `speck run` can't tell how it ended.

## 0.7.0 · 18 October 2026

What's new since 0.6.0. A minor release that lets Codex or Cursor build your tickets as well as Claude Code, lets Claude Code review whichever agent builds, and shows which agents and models are really on your machine.

### Getting started

- Install this release with `npx github:luroai/speck#v0.7.0 init`.
- A new command, `speck agents`, says for each of Claude Code, Codex and Cursor whether it's installed and signed in, and lists the models it offers, with their display names and descriptions where the agent gives them. `speck agents --json` gives the same for programs. A list that can't be read within 10 seconds is left empty, with the reason.
- Setup uses it to say which agents are ready, offers each installed and signed-in builder, recommending Claude Code, and offers their models.

### Building with Codex or Cursor

- With `builder: codex` and `build_command: ""`, `speck run` starts each build with Codex itself, on `builder_model` when it's set. It reads each build's Codex session from its log, so a build it resumes after a stop, or a ticket a ship hands back, carries on in that same session, and the panel shows `codex exec resume …` as the command that reopens it. A build stopped before Codex named its session can't be resumed by itself: `speck run` says so in one line.
- With `builder: cursor` and `build_command: ""`, `speck run` opens a new Cursor chat for each build and runs the build in it, on `builder_model`, or on Cursor's Auto model when that's blank, the only one a free Cursor plan allows. Resumed and handed-back builds carry on in the same chat. If Cursor can't open a chat, for example because you're not signed in, `speck run` says why in one line, leaves the ticket ready and tries again shortly after. speck finds Cursor's command as `agent`, or as `cursor-agent` when only that is installed.
- A `build_command` you've set yourself is still used as it is, and Claude Code builds start and resume as before.
- The panel's live log of a Codex or Cursor build now reads like a Claude Code one: the agent's messages, and one line for each command it runs. Once such a build ends, its tokens are recorded and shown wherever a Claude Code build's are. Codex and Cursor don't say what a build cost, so no cost is shown for them rather than $0.

### Switching the builder

- The Settings view's `builder` can now be changed. It offers the builders that are installed and signed in, and saving one sets `build_command` to match in the same commit: Claude Code's own command for `claude`, and blank for `codex` or `cursor`, so `speck run` uses that builder's own. `speck config set builder <name>` does the same from the terminal, and setup uses it.
- If you'd written your own `build_command`, the view says it will be replaced and asks first, and `speck config set builder` refuses without `--replace`.
- Saving a builder from the reviewer's own family is refused with a message suggesting a reviewer from another family, such as `claude` for a Codex builder, unless `allow_same_model_review` is true or, for a Claude builder and reviewer, `builder_model` and `reviewer_model` are both set and differ. `speck config set builder` saves it and notes the clash instead, as setup chooses the reviewer next.
- Tickets already made keep the builder written in them, and the view says so. `speck run` builds every ready ticket with the builder in `speck/config.yml`.

### Reviewing

- `reviewer: claude` is a new built-in reviewer: `speck review` runs Claude Code itself, without a person, so any builder can be reviewed by Claude. It can read files and run read-only commands but not change files, even when your own Claude Code settings would allow it. Later rounds resume the same session, and `reviewer_model` and `reviewer_effort` are passed to it when set. `speck doctor` checks Claude Code is installed for it.
- The Settings view's `reviewer` offers only reviewers whose agent is installed and signed in, plus the current one, and says in one line why any other is missing. `builder_model` and `reviewer_model` show each model's display name and description, and a Cursor builder's models are listed too.

## 0.6.0 · 18 October 2026

What's new since 0.5.4. A minor release that gives speck a Settings view in the panel, lets you choose the models that build and review, and makes shipping cope better when `main` fails or has moved on.

### Getting started

- Install this release with `npx github:luroai/speck#v0.6.0 init`.
- Setting speck up now also goes through seven more settings: `auto_ship`, `auto_ship_risk`, `max_parallel_builds`, `max_parallel_tests` and the three ticket size limits. For each, setup explains it in the same words as the panel's Settings view, shows its value, recommends one and asks. It turns on shipping without you, or lets high-risk tickets ship that way, only if you say yes to that setting by itself. Running setup again on a project that's already set up asks only about the settings you want to change.
- `speck config show` lists those settings by group, with each one's value, whether it's the default and what it does.

### Settings in the panel

- The panel's header has a Settings button. It opens a view of the settings people tune, in four groups: shipping, building and reviewing, how much runs at once, and ticket size limits. Each shows its value, marked "default" when `speck/config.yml` doesn't set it, and an "i" button that shows what the setting does and what changing it would mean.
- You can change the settings there. One Save button at the bottom saves every change together, checking each first and refusing anything speck wouldn't accept with a message saying what's allowed. Shared changes are committed together. Saving a shared change is refused while the panel's checkout is on another branch or `speck/config.yml` has unsaved edits of your own, so those are never swept up with it.
- Switching `auto_ship` on, or letting it cover another risk, first asks you, naming the approved tickets that would then be merged and pushed by themselves. Nothing changes until you say yes.
- Closing the view with unsaved changes asks whether to save them, discard them or keep editing.
- The view is laid out like the rest of the panel, with each group in its own box, every "i" button in one column, and every box and button drawn with its border on all four sides on a phone.

### Settings for this machine only

- `speck config set --machine max_parallel_builds 3` sets how many builds this computer keeps going, without changing the project's shared settings: a small laptop can run one build while a bigger machine runs four. `max_parallel_tests` works the same way. The value is kept in `speck/.cache/machine/config.yml`, which git ignores, and is used from every worktree. Setting it to `""` goes back to the shared value.
- The Settings view says whether each of those two values is this machine's own or the shared one. Saving one asks whether it's for this machine only or for everyone, and a button clears this machine's value.

### Building and reviewing

- A new setting, `builder_model`, chooses the model every build `speck run` starts, resumes or hands back runs on, passed to Claude Code as `--model`. With Claude Code building, the Settings view offers Fable, Opus, Sonnet and Haiku, each meaning the newest model of that kind, and with Codex building, Codex's models. Blank, the default, leaves the model to Claude Code. With another builder, `speck run` says in one line that the setting is only used for Claude Code builds.
- With Codex as the reviewer, the Settings view lists the models Codex offers for `reviewer_model`, and `reviewer_effort` lists the efforts the chosen model supports, including efforts beyond `max` such as `ultra`, which speck now accepts. With a Claude reviewer it offers Fable, Opus, Sonnet and Haiku. A saved model the list doesn't include still shows, marked as not offered. When Codex can't be asked, you get a text box as before, with one line saying why.
- A reviewer from the builder's own family, such as a Claude subagent reviewing a Claude build, is now allowed without `allow_same_model_review` when `builder_model` and `reviewer_model` are both set and differ. If they don't, the refusal says which models it compared and what to change.
- A new setting, `commands.checks`, lists quick test files that check rules for the whole repo. `speck test --files` runs them with the files it's given, so every build runs them before each review round and finds out straight away when it breaks one. A listed file that doesn't exist fails the run, naming it. Blank, the default, runs none.
- A criterion about how a document reads ends with "(checked by review)": the reviewer checks it by reading the document, and the build writes no test for it. Facts in documents, such as a command, a setting's name, a version or a link, are still tested.

### Shipping

- While `speck run` has paused shipping because `main`'s own tests are failing, an approved fix ticket still ships, so the fix no longer waits for someone to ship it by hand.
- When a ticket's ship fails tests while `main`'s own tests fail too, the message names just the tests that pass on `main`, and `speck run` hands the ticket back to its build to fix them, instead of blaming `main` and pausing shipping. Only when every failing test also fails on `main` is shipping paused, as before.
- When `main` on your remote has commits your own `main` doesn't, and yours has commits the remote doesn't, `speck ship` merges the remote's in, says which commits it brought in and carries on. It still stops, changing nothing, when both changed the same lines, or the merge would overwrite edits you haven't committed or files git doesn't track, and it names them.

### Working on speck

- Editing speck's README, brief, changelog or release notes by hand no longer fails its tests, as long as the commands, settings, versions, links and names in them stay right.
- Three of speck's fullest scripts were split up to give each room to grow, and speck's own test runner now spots slow tests by what they start, instead of from a list kept by hand.

## 0.5.4 · 16 October 2026

What's changed since 0.5.3. A patch release so that every install command gets the newest release, agents set a ticket ready only when you tell them to, and the README says plainly what speck is.

### Getting started

- Install this release with `npx github:luroai/speck#v0.5.4 init`.
- The README's setup prompt, its "Without an agent" section, the brief, `/speck-setup` and the message from a copy of speck that can't install itself now all install the newest release, whichever that is, instead of a fixed release that had to be updated by hand or whatever was on `main` at the time. The command is in single quotes, so it works the same in zsh, the default shell on a Mac, as in bash. Until a new release has been tagged, they install the release before it.

### Planning tickets

- An agent working with speck sets a ticket ready only when your latest message tells it to set that ticket ready. Picking an option, approving wording, answering a question or agreeing to a plan that includes it doesn't count, and the agent asks whether to set the ticket ready once any other change is done. Projects get the same rule in their agent guide the next time speck is installed or updated there. Fix tickets for a broken base branch are still set ready by the build that finds the failure, as before. This is guidance to the agent, not a lock: the panel and `speck set` still let you set a ticket ready.

### The README

- speck has a new tagline, "Ship code you can't read, and still trust it.", in the README, `speck help` and the package description.
- The README opens by saying plainly who speck is for, what you do, where you do it, what happens while you're away, why speck exists and why you can trust the result.
- A picture near the top shows speck at work: a conversation with your agent on one side and speck's panel beside it, in GitHub's light or dark theme.
- The README tells the landing page's story in the same order, with the setup prompt straight after it, then adds the technical detail behind each part in a new "Under the hood" section.
- Each section starts with one plain sentence saying what it tells you or what you do with it.

## 0.5.3 · 16 October 2026

What's changed since 0.5.2. A patch release so that `speck run` runs its newest code by itself.

### Getting started

- Install this release with `npx github:luroai/speck#v0.5.3 init`.

### Building and shipping

- While it's on, `speck run` notices when speck's own code changes, for example when a ticket that changes speck ships, and switches to its new code once nothing it's building or shipping is still running. Until then it starts no new build or ship, and says once which ones it's waiting for. It carries on in the same terminal or panel log, the panel's Auto-build switch stays on throughout, and Ctrl+C still stops it. Before, a change to `speck run` wasn't live until someone turned it off and on. If the new code can't start, `speck run` says why once and carries on with its old code until the next change.
- A `speck run` that's already on when you upgrade is still running 0.5.2's code, which can't switch, so turn it off and on once after upgrading.

## 0.5.2 · 16 October 2026

What's changed since 0.5.1. A patch release that cuts needless stops in builds and ships, so tickets that are nearly done no longer wait for you.

### Getting started

- Install this release with `npx github:luroai/speck#v0.5.2 init`.

### Building and reviewing

- Any re-review after a ticket was approved, for example after a small fix to its own code when its ship was refused, gets rounds of its own instead of using up the ticket's ordinary review rounds, as a re-review after a merge already did. Such rounds show as a merge round in the ticket's review history and review pack, even when nothing was merged.
- A ticket that reaches the review round limit with no more than one blocking finding left gets one extra round by itself, instead of stopping to ask you. If the extra round doesn't approve it, it stops as before. The review pack names it (for example "round 4 of 3, an extra round"), and the ticket's delivery log says when it had one.
- Builds that `speck run` starts with Claude Code can't run commands in the background, so a build can no longer end partway, with its ticket left building or reviewing, by leaving a test run or review round running when its turn ends.

### Shipping

- When a ship is refused because the tests fail on the ticket as it would land, while the base branch's own tests pass, the message says the failure may come from the ticket's own change or from it together with the base branch's newer changes, instead of blaming only the base branch's newer changes.

### Working on speck

- A check in speck's own test suite that sometimes failed by chance, when the clock ticked over a second while it ran, now gives the same result every time.

## 0.5.1 · 16 October 2026

What's changed since 0.5.0. A patch release of fixes to what 0.4.0 shipped: the ship queue's messages, stopping and restarting builds, build timers, the reviewer's test summary, review packs and the panel.

### Getting started

- Install this release with `npx github:luroai/speck#v0.5.1 init`.

### Stopping and restarting builds

- Stopping a build ends it within about five seconds, even on a busy machine, instead of waiting twice as long for a build that ignores the request.
- A build stopped before it started its ticket can be built again with `/speck-build <id>`, with no tidying up by hand. The message you see when you stop it says it was stopped before it started, instead of wrongly saying its branch and work were kept.
- When a build stops before it finishes, its ticket's timer stops too, and the time it waits for you is left out of its shipped minutes, as blocked and paused time already were.

### Shipping and reviewing

- When `speck run` ships a ticket that merged but couldn't be pushed, its log says it was merged but not pushed and how to push it, instead of saying it didn't ship and would be tried again.
- When a test fails on both tries of a full run, the reviewer's test summary lists it once, with the whole run's totals rather than those of the few files run again.
- The plain review pack (`speck pack <id> --plain`) says when the reviewer could see only the change, not the rest of the code, in any round.
- The review pack's build time stops when the reviewer approves, so it agrees with the panel however long the ticket waits to be shipped.

### The panel

- A ticket under review says which round the reviewer is running, or, between rounds, that the builder is fixing the last round's findings.
- When you turn `speck run` on and it refuses to start, the panel shows only the reason it gave, without lines another `speck run` wrote at the same moment.
- A P0 priority tag, which marks the urgent fix for a broken base branch, is red wherever the panel shows it.
- In Plan, idea and inbox cards have the same larger title as ticket cards.
- On a phone, a queued ticket's tags answer a tap anywhere on them, even with a linked ticket id just below.

### Docs

- The brief says plainly that one build at a time is the default, and that raising `max_parallel_builds` is supported, with approved tickets still shipped one at a time. The README's `run` command says the same.

## 0.5.0 · 15 October 2026

What's changed since 0.4.0. A ticket now gets one run of the whole test suite, when it ships, instead of several while it's built, and test runs take turns and give way to your own programs, so the computer stays usable while builds run.

### Getting started

- Install this release with `npx github:luroai/speck#v0.5.0 init`.
- Each new version of speck gets its tag and GitHub release page as soon as it lands, so the README's setup prompt works straight away.

### Building and reviewing

- A build no longer runs the whole suite. Before it changes anything, it lists the tests already failing from the result speck recorded for the same code, or writes `not checked` when there's none. After that it runs only test files: the ticket's own, any existing ones it changed and those of any test that failed in its last run.
- The whole suite runs once per ticket, in `speck ship`, on the ticket as it would land. A ticket that breaks a test elsewhere is caught there and handed back to its build to fix.
- The reviewer is told which test files the build ran, and judges "no test that passed before fails" from those and the change, leaving the whole-suite check to `speck ship`.
- `speck test --recorded` prints the test result speck has recorded for this code, without running any tests.
- The builder is told to wait for every test run and review round it starts to finish, so a build started by `speck run` doesn't stop partway, leaving its ticket stuck as building.

### Test runs

- `speck test --files` now waits its turn like a full run, sharing `max_parallel_tests`, so builds side by side no longer run their tests all at once.
- Every test run speck starts runs at a lower priority than normal, through `nice` when the system has it, so your own programs stay responsive.
- A test run that waited its turn reuses a result recorded for the same code while it waited, instead of running the suite again. A ship reuses only a passing result, and `speck test --fresh` always runs the tests.
- The second try at failing tests leaves out tests that already fail on the base branch, once a result is recorded for its latest code. When those are the only failures, there's no second try, and speck says so in one line.

### Working on speck

- speck's own test suite runs faster: it starts the slowest files first, copies its practice repos instead of making each from scratch, runs most commands inside the test process, shortens the waits in its slowest tests, runs its heaviest files 2 at a time on machines with 8 cores or fewer, and shares one panel across each of two browser test files.

## 0.4.0 · 15 October 2026

What's new since 0.3.0. Builds now stop at approved and `speck run` ships what's left in one queue, every ship tests exactly what will land, and the panel has become somewhere you can steer speck from, on your phone as well as your computer.

### Getting started

- Install this release with `npx github:luroai/speck#v0.4.0 init`.
- `speck run` only starts Claude Code for builds when Claude Code is your builder, and setup leaves a build command that matches the builder you chose.

### Tickets and review packs

- Every ticket the builder takes to approval has an "In plain words" section: what's different for someone using the product, how to see it and what to keep an eye on.
- `speck pack <id> --plain` prints a short review pack in plain English, for deciding whether to ship without reading code.
- The review pack counts a ticket's changed lines correctly wherever you run it from.
- When your agent makes tickets that would change the same files as another open ticket, it makes them wait for that ticket with `after:`.

### Building and reviewing

- A reviewer that runs longer than `review_timeout_minutes` (30 by default) is stopped, and the round fails with a message saying so, leaving the ticket as it was.
- A test run that prints nothing for `test_stall_minutes` (5 by default) is stopped, with everything it started, and fails as stalled, so a build or ship never waits for ever.
- When a full test run fails and `commands.test_files` is set, speck runs the failing tests' files once more. Tests that pass the second time don't fail the run: they're listed on a "Flaky:" line, and the reviewer's test summary says which ones they were.
- A build runs the whole suite once before each review round, and only the ticket's own tests the rest of the time. Builders are asked to write each new test the quickest way that still really checks its criterion.
- Stopping a build, ship or test run ends the tests it started too, and a ticket's scratch files are removed once it has shipped or been cancelled.

### Shipping

- Builds end at approved. While `speck run` is on, its ship queue ships each approved ticket that `auto_ship` covers, one at a time, and tries again by itself once whatever stopped a ship has changed.
- When a ship needs work on the ticket, because it clashes with newer work on the base branch or the tests only fail together with it, `speck run` hands the ticket back to its build to sort out and have reviewed again.
- `speck ship` tests the ticket merged with the latest base branch, and lands exactly what it tested. A ticket that merges cleanly and passes ships without another review.
- A ship that was stopped partway no longer gets the ticket stuck: the next ship tidies up and carries on.

### The panel

- An Auto-build switch in the header shows whether `speck run` is on and turns it on or off. While a build runs, it names the ticket and the stage it's at.
- Read the review pack of any approved or shipped ticket, and ship an approved one with the Ship button in its review pack.
- Each ticket being built is a card showing its stage, with speck's builder acting out what the build is doing. A ticket keeps its place in the list until it has shipped, and its card says when it's shipping, when its ship merged but couldn't push, and when it's waiting for Auto-build to be turned on.
- Move a queued ticket back to Plan, open a shipped ticket by tapping its title, tap a tag to see what it means, and tap a linked ticket's id to go to it.
- A new look, in light and dark, that follows your computer's setting until you choose, and is easy to read for people with low vision.
- Use it on your phone: it fits the screen, can be added to your home screen as an app, and `speck panel --url <https address>` serves it at a private address through a tunnel that makes you log in.
- Changes reach every open page as they happen, an open build log shows new lines as they're written, and the panel stays quick however many tickets you have.
- A build's time counts only the time an agent was working on it: from the start of its build to its approval, leaving out time spent blocked or paused.

## 0.3.0 · 11 October 2026

What's new since 0.2.0. Most of it makes builds that run while you work safer and quicker, and makes shipping cope on its own when something gets in the way.

### Getting started

- Install this release with `npx github:luroai/speck#v0.3.0 init`.
- Setup spots another ticket workflow, or rules that clash with speck, in your project. It explains each one in plain words and asks what to do, without removing or editing anything itself.
- Re-running `speck init` brings an old speck section in AGENTS.md up to date.
- The setup skill no longer shows in the `/` menu. The prompt in the README still starts it.
- The README, `speck help`, `speck init` and `package.json` describe speck the same way.

### Tickets

- `speck start` waits for every ticket in a ticket's `after:` list to ship, and says which ones it's still waiting for.
- Setting a ticket ready commits it, and a build starts only from a ready status that's committed.
- speck refuses to change or cancel a ticket from your main checkout while it's being built.
- `speck lint` refuses a ticket that contains one of your private words, listed in `~/.config/speck/private-words`, and warns when a criterion asks for the whole test suite to pass.

### Building and reviewing

- `speck run` builds one ticket at a time by default. A build that was killed shows as stopped, and `speck run` resumes it once by itself.
- Tests that already fail before a build starts are recorded and left alone. The builder doesn't fix them, and the reviewer treats a fix to one as out of scope.
- Builds run only the ticket's own tests while they work, and the whole suite where it counts. Full test runs take turns across builds, as many at a time as `max_parallel_tests` allows.
- `speck test` and `speck ship` reuse a test result for code that's already been tested. `speck test --fresh` runs the suite anyway.
- The reviewer gets a short summary of the test output instead of all of it.
- The panel shows what each build's builder spent, beside what its reviewer spent.

### Shipping

- When a ship conflicts, the build sorts each file by the kind of conflict, with `speck merge-check`, and resolves it. Merge review rounds have their own limit, `max_merge_rounds`, and the ticket is blocked with a plain question if it still conflicts after two merges.
- When a ship's tests fail, `speck ship` checks your base branch too and says plainly when it's the base branch that's failing. The build then opens a fix ticket for it, at priority 0, ahead of everything else.
- When staged changes in your main checkout are all that stops a ship, `speck ship` waits up to `ship_wait_minutes` for them to clear, then ships.

## 0.2.0 · 10 October 2026

The first public release, a preview. It covers what you can do now that the private 0.1.0 build couldn't. That build had the ticket, idea and config formats, the capture, ticket, build, review, ship and status skills, the Codex and Claude subagent reviewers, and `speck init`.

### Getting started

- Set speck up by talking to your agent: paste the prompt from the README into Claude Code, and the `speck-setup` skill explains each choice and asks before it changes anything.
- Install a fixed release with `npx github:luroai/speck#v0.2.0 init`.
- See what setup needs to know about a folder and machine with `speck detect`, and change one setting with `speck config set <key> <value>`, which checks it first.
- Use Codex, Cursor or another agent that reads skills from `.agents/skills/` as the builder, and have `speck doctor` check the builder you set.
- On Windows, `speck doctor` and `speck init` say plainly that speck doesn't support it yet and suggest WSL.

### Tickets and ideas

- Cancel a ticket with `speck cancel <id> "<reason>"`, and the reason is kept.
- Mark a ticket as a bug fix, and leave priority blank until you choose one.
- Before writing an idea or a ticket, your agent checks for overlapping ideas and tickets and asks you what to do.
- Before a ticket goes to you for approval, your agent checks its criteria for more than one reading and checks the facts it relies on.
- Triage the inbox from chat. A build saves follow-ups worth their own ticket to the inbox, and ideas that became tickets move to `speck/ideas/done/`.
- `speck lint` warns when a ticket contains your home folder's path.

### Building and reviewing

- Each ticket builds in its own git worktree, so several builds can run side by side.
- `speck run` starts a build for each ticket as it becomes ready. `speck pause`, `speck play` and `speck stop` control a running build.
- The builder checks its own work before the first review round, and `speck close` writes the review and delivery logs once the reviewer approves.
- Set the reviewer's model and effort for every ticket or for one, or run any agent with a non-interactive mode as the reviewer from a command in `speck/config.yml`. The reviewer keeps its session between rounds where it can.
- Review rounds are kept in the ticket file.

### Shipping

- `speck ship` merges an approved ticket into your base branch and pushes it if you have a remote. No pull request or GitHub needed.
- Turn on `auto_ship` to ship whatever the reviewer approves, for the ticket risks you choose.
- If the merge conflicts, the build brings its branch up to date and has it reviewed again before shipping.
- A refused ship leaves your uncommitted changes alone, and finished tickets move to `speck/tickets/done/`.

### Seeing what's going on

- `speck panel` opens a control panel in your browser: read your ideas and tickets in full, set a ticket ready or its priority, follow each build's log as it runs, pause, play or stop it, and see what's shipped, with times and review stats.
- `speck status --json` prints every ticket and idea for other programs to read.

### Licence

- speck is MIT licensed.
