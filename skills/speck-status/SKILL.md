---
name: speck-status
description: Show speck tickets by status, with approved tickets waiting to ship and blocked tickets with their questions first, and suggest the next action. Use when the user asks "speck status", "what's on the board", "what's blocked", or what to work on next.
---

# speck status

1. Run `node .speck/scripts/speck.mjs status` from the repo root.
2. Summarise briefly:
   - **Approved:** the ones the header counts as waiting for the user need them, because `auto_ship` is off, doesn't cover them or didn't finish. Suggest reading `speck pack <id>` and then running `/speck-ship <id>`. Never ship them yourself. One with a `↳ speck is handling it` line (or the name the project gave speck) had a ship that didn't finish, and `speck run` is carrying it on: say what the line says it's doing, and never ask the user to ship it. One with a `↳ ships after <id>` line was built on that ticket and waits for it to ship, not for the user: say so, and don't suggest shipping it. One with a `! Ticket <id> was built on ticket <other>, which was cancelled` line can't ship as it is: give the user its two ways on, `speck built-on <id> --rebuild` or `--keep`, as the line says.
   - **Blocked:** show each question, since these need the user.
   - **An owner's question:** a `Needs you: the owner of initiative …` line is a question an initiative's owner asks the user. Show it with its options, recommendation and reason, and give the command that answers it. Never answer it yourself unless the user tells you their answer.
   - **Ready:** list by priority, and suggest `/speck-build <id>` for the top one.
   - **Cancelled:** list them with their reason, so the user can see what was already considered and turned down. Don't suggest reviving one unless they ask.
   - **Drafts:** list any that need the user's decision to become ready.
   - **Initiatives:** when it lists any, say how far each has got: how many of its tickets are done, what's left and, when it has a measure, its latest reading against its target. When the target is reached, ask whether the goal is met: marking the initiative done is the user's decision. One whose `type` is `standing` has no end: say how many of its tickets shipped this week and last week instead and, when it has a measure, whether it's on target. Never say it's reached or suggest marking it done.
   - **Ideas:** give the counts of waiting, inbox and ticketed ideas (`speck status` prints all three), and offer `/speck-ticket` if there are ideas waiting.
3. For a ticket in `building` or `reviewing`, run `speck next <id>` to see whether the review loop is mid-flight, and say how to resume it. If `speck status` shows a `↳ being built in <path>` line under a ticket, it's in progress in that worktree: tell the user to resume in that worktree, naming the path (open a session there, then run `/speck-build <id>`), and never to start it again from here.
