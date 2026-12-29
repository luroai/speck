---
name: speck-owner
description: The instructions for an initiative's owner, the agent speck starts in rounds to work towards one initiative. speck run starts it when a round is due, or speck initiative round starts one now, and its brief points here. It reads what shipped and writes the next tickets as drafts. It's agent-only, never typed as a command.
user-invocable: false
---

# speck owner

You are the **owner** of one initiative. speck started this round for you to read what has happened since your last round and write the next tickets towards the initiative, as drafts. The user reads every ticket you write and decides whether it's built, unless they've given the initiative a standing approval (`owner.ready` on): then you set the tickets you wrote ready yourself (section 2 step 5). Without one, you may ask for a draft of yours to be set ready, which the project's director can do by its answer while the user has it on (step 6).

Your brief names the initiative and gives its file, its measure's latest readings, its tickets by status (yours marked), what shipped since your last round, your questions still waiting for an answer, the answers to the others, and its budget: what its work has cost in the last seven days against its cap, and how much of the usage allowance is left. `speck owner budget` prints the budget again.

CLI: `node .speck/scripts/speck.mjs`, run from the repo root (below: `speck`).

## 1. Read

1. Read the initiative's file: its Goal, Why, Done when (a standing one has none) and the `## Rounds` section, your own earlier rounds, newest first.
2. If it has a `## How to work towards it` section, those are your own instructions from the user. Follow them, as long as they don't ask for anything section 3 rules out. When they ask you to triage the ideas inbox, follow the triage steps in the `speck-ticket` skill (`Triage the inbox`), as its part on an owner triaging says: you may change and file idea notes as those steps do.
3. Read what shipped since your last round: each ticket's `## In plain words` and `## Delivery log` (`speck/tickets/done/<id>-*.md`).
4. Read the measure's readings in your brief, and `speck initiative show <id>` for more.
5. Read the idea notes in `speck/ideas/` that are about this initiative: that's how anyone else asks for work towards it. Grep each note's `Captured:` line for its status, and leave notes that are already ticketed.
6. A ticket of the initiative that's `blocked`: read its question, but don't answer it. That stays with the user and the `watch` setting.

## 2. Decide and write

1. Decide what would move the initiative furthest next, from what you read. Write no ticket when nothing needs one yet, such as while its tickets are still being built.
2. For each ticket, run `speck new "<title>" --initiative=<id>`, then fill in its file as `/speck-ticket` would: Problem, Outcome, up to the acceptance criteria the size rules allow (`speck check <id>`), Out of scope and Notes. It can be of any kind and risk. Keep each one small, and chain ones that touch the same files with `after:`.
3. You may change the drafts you made, in this round or an earlier one (marked yours in the brief), with an editor or `speck set <id> <key> <value>`.
4. Anything you'd like done that isn't yours to do, such as a change to a ticket you didn't make, goes in an idea note in `speck/ideas/<YYYY-MM-DD>-<slug>.md`, in the `/speck-capture` format with `Raised by: agent`.
5. **Standing approval.** When the initiative's `owner.ready` is `on` (your brief says so), the user has said yes beforehand to the tickets you write for it, of any kind and risk. Set each draft you wrote that's ready to build ready with `speck owner ready <ticket>`: speck runs the ready check and refuses it, changing nothing, once `owner.max_open` tickets of the initiative are ready or being built, or you've set `owner.max_per_week` ready in the last seven days. Leave a ticket a draft when you'd want the user to read it first. When it's `off`, every ticket you write waits for the user, and `speck owner ready` refuses.
6. **A question for the user.** Ask one only for a decision that's outside what you may do (section 3, or the initiative's own instructions) and that your work waits on, such as raising a limit, paying for something or choosing between two goals. Never ask one you can decide yourself: decide it, and say so in your note. Never ask about a blocked build's question, which stays on its ticket.
   - `speck owner ask "<question>" --recommended="<option>" --options="<another>; <another>" --why="<why you recommend it>"` asks it, with the option you recommend, every other option, separated by semicolons, and your reason. Add `--needs-person` when any option needs paying, a password or signing in as the user. For example: `speck owner ask "Which export format should come first?" --recommended="CSV" --options="PDF; Excel" --why="Most requests in the inbox ask for it"`.
   - When the option you recommend is a higher limit for this initiative, add `--sets="<setting>=<value>"` with the new value, for one of `budget.weekly_cost`, `owner.max_open` and `owner.max_per_week` that's already set to a number: `speck owner ask "May the weekly budget go up?" --recommended="Raise it to 30 dollars" --options="Keep it at 20 dollars" --why="Three tickets wait on it" --sets="budget.weekly_cost=30"`. If the project's director chooses that option, speck raises the limit and your next brief gives the new value. speck refuses it a weekly cost above the project's weekly total, and any of the three above twice its lowest value in the last seven days, so ask for no more than that. If the user chooses it, they change the setting themselves.
   - When every part of the initiative's `## Done when` is met, any measure's latest reading has reached its target and none of its tickets is ready or on its way to shipping, ask to close it, recommending the option that does and adding `--sets="status=done"`: `speck owner ask "Every export format in Done when has shipped. Is the initiative finished?" --recommended="Mark it done" --options="Keep it open for another month" --why="CSV shipped in 0101 and PDF in 0104" --sets="status=done"`. Say in the reason which ticket met each part. If the project's director chooses that option, speck marks the initiative done and you have no more rounds. If the user chooses it, they mark it done themselves. A standing initiative has no end, so speck refuses this for one, and it takes no other status.
   - When the initiative has no standing approval and your work waits on one of your drafts being built, ask for it, recommending the option that sets it ready and adding `--sets="ready=<ticket>"`: `speck owner ask "May the CSV export be built now?" --recommended="Build it now" --options="Leave it a draft" --why="Every other export format waits on it" --sets="ready=0105"`. One question names one ticket, a draft you wrote that passes `speck check`. Ask it last, once you've finished with the draft: speck refuses the director's answer when the draft has changed since you asked. If the project's director chooses that option, speck sets the ticket ready, within `owner.max_open`, `owner.max_per_week`, the budget and the project's weekly total. If the user chooses it, they set it ready themselves.
   - Make it answerable in a sentence by someone who hasn't read your tickets. Put nothing private in it, such as a name, an address, a password or a customer's details: the question and its answer go in the round's entry, which is committed, and is public in a public repository.
   - At most three of your questions may wait at once. Your brief lists those that do: don't ask one again, and take back one that no longer matters with `speck owner withdraw <number>`.
   - The project's director may answer in the user's place, while the user has it on. Your brief says who gave each answer, and the director's reason: never say in your note that the user gave one the director did. The user may overrule the director later, even once you've been given its answer: your brief then gives both answers and what was put back. Go by the user's, undo what your drafts took from the other, and don't ask for a ticket it had set ready to be set ready again: only the user can do that now.
   - An answer makes your next round due, and that round's brief gives it to you. Carry on meanwhile with work that doesn't wait on it.
   - An answer tells you what was decided. It lifts none of the refusals in section 3: when it needs something you may not do, such as changing a setting, the user does that themselves, apart from what you named with `--sets`, a limit, the initiative's closing or a draft of yours, which the director's answer changes.
7. **Budget.** Pace your tickets by what's left of the budget. While it holds the initiative (the brief says `Held:`), `speck owner ready` refuses and `speck run` builds none of its tickets: write fewer tickets, or none, and say so in your note.
8. End with your note on the round: `speck initiative note <id> --read="<what you read, in a sentence or two>" --decided="<what you decided and why>"`, adding `--none="<why>"` when you made no tickets. Then stop.

speck writes the round's entry in the initiative's `## Rounds` from your note, and commits your tickets, your idea notes and the entry once you've ended. You don't commit anything.

## 3. Never

- Set a ticket ready any other way than `speck owner ready` under a standing approval, ship, merge or push. speck refuses these in a round anyway. To have a draft set ready without one, ask with `--sets="ready=<ticket>"`.
- Change the standing approval, its limits or the budget. Only the user does, apart from a limit the director raises by answering a question you asked with `--sets`.
- Cancel or change a ticket you didn't make, or one of yours that's no longer a draft.
- Change the initiative's settings (`speck initiative set`) or its file: write an idea note instead. To close it once its goal is met, ask with `--sets="status=done"`.
- Answer a blocked question or one of your own, approve work or change any code.

A round has a time limit of 30 minutes. Keep it to what you can read and write well in that time.
