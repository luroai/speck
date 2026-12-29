---
id: "0811"
title: "Let the director answer an owner's question"                # one outcome, no "and"
status: building            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 2              # 1 (highest) to 5, or 0 on a fix ticket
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
after: ["0810"]                # ticket ids that must be done first
created: 2026-12-29
started: "2026-12-29T08:19:29.505Z"

---
# 0811 · Let the director answer an owner's question

**Status:** 🔨 building

## Problem
An owner's question (0810) waits for you even with the director on, though most of them ask for something you'd say yes to, and the initiative waits until you do.

## Outcome
With the director on, it answers the questions owners ask, going by the page you wrote.

## Acceptance criteria
1. While the director is on and its page has no problem, `speck run` starts it on each waiting question from an active initiative's owner, once per question. One director runs at a time in the project, and a blocked build's question goes first. Its brief gives the question with its options, recommendation and reason, the initiative's file, budget and limits, and the page as committed on the base branch. A question marked as needing a person gets no run and stays with you. None starts while the weekly total holds new work, as no round could act on the answer.
2. In that run, `speck director answer <initiative>#<number> "<option>" --why="<why>"` takes one of the question's options, recommended or not, and saves it as the director's answer, which makes the owner's next round due and reaches it as yours would (0810). That round's brief and its entry say the director gave it, never that you did, and the brief gives the reason. `speck director hand-over <initiative>#<number> --why="<why>"` leaves it with you, with the reason shown beside it. A run that ends with neither, or can't start, leaves it with you and says so.
3. These are refused by the code, changing nothing: either command from anything but the run started for that question, or a second time in one run; an option the question doesn't have; a question that has been answered or withdrawn since; and a sixth answer from the director to one initiative in seven days, after which its questions wait for you. An answer changes no setting, limit, ticket or initiative.
4. A question the director is to answer, or is answering, isn't counted under Needs you, on the same terms as a blocked build's question (0807). One left with you is. You can still answer any waiting question yourself, and yours stands if it comes first.
5. Each answer is in `decided` in `speck status --json`, `by` the director, with its initiative, question, reason and the options it didn't choose. What each run costs counts once towards the initiative's budget and the weekly total. The brief and the `speck-director` skill cover owners' questions. No test that passed before this change fails.

## Out of scope
- Carrying an answer out: moving limits between initiatives, closing one or setting a ticket ready come in later tickets, each with its own checks in the code.
- Overruling an answer, and showing the director's list in the panel: a later ticket.
- New guidance on how to decide: that section of the skill is replaced by a version that has passed its evaluation.

## Notes
- The limit of five answers in seven days stops an owner and the director starting each other's runs without end, as an answer makes the owner's next round due.
- The nearest code is 0807's: `directorQueue` and `directorBrief` in `scripts/director-run.mjs`, `directorAct` in `scripts/director-answer.mjs`, and `directorBoard` and `directorDecided` in `scripts/director-board.mjs`. Its run record is keyed by ticket id, so an owner's question needs a key that can't be taken for one.
- From 0810: `scripts/owner-questions.mjs` keeps the questions. `update` with `changeWaiting` saves an answer safely while something else writes, and refuses one that isn't waiting. `briefQuestions` and `entryQuestions` say "The user answered" and "Given your answer" for every answer, so a saved answer needs to say who gave it. `waitingQuestions` and `questionsOf` feed Needs you. `speck owner answer` stays the user's only: it goes on refusing the director's run.
- The round's entry is committed, and public in a public repository, so the skill should say the director's reason holds nothing private.
- A run's cost is kept on its ticket now (`recordWatchSpend`), and an owner's question has none. `budgetView` in `scripts/budget.mjs` and `costsOf` in `scripts/weekly-total.mjs` both count an initiative's rounds already, so the cost belongs beside those.
- The director's run has no time limit (a follow-up noted in 0807), so one that hangs holds up every question after it. Give the runs for owners' questions one, as a round has.
- Examples in tests and the skill are made up: this repository is public.
- Made by the owner of initiative "director" in its round of 2026-12-29 07:25 UTC.
- Set ready by the owner of initiative "director" under its standing approval (2026-12-29 08:19 UTC).
- Failing before this build: none
- Self-check: a run past its time limit is ended by the token it was given, never by its process id, which may belong to another program by then; a question you answer while the director runs is no longer reported as waiting for you; and an owner's question waits for a blocked build's even while that build is still ending.
- speck (2026-12-29 08:58 UTC) made draft fix ticket 0813: Keep enough test workers free for a small test run to start on an 8-core machine. Why: 0811's code is written, but its quick test runs gave up four times after about 8 minutes each in the queue without running a test, about 32 of its 38 minutes: this machine shares 7 test workers and speck keeps only 1 back for small runs, while a small run of two or more files needs 2, so when I looked two background full suites (speck's and carbon's) held 6 and 0811 couldn't start on the 1 left, though speck's own rule in scripts/test-workers.mjs says a quick check never waits behind a whole suite. I saw the holders for the current wait only, so the earlier waits may have had other runs in the way too.

## In plain words
When you have the project's director turned on, it now also answers the questions an initiative's owner asks, going by the page you wrote. The owner's next round then starts by itself with the answer and the reason, and always says the director gave it, not you.

You'll see fewer questions under Needs you. `speck status` still lists the ones the director is about to answer, and you can answer first if you want to. A question that needs you to pay, give a password or sign in always comes to you. So does any the director hands over or doesn't manage to answer, with the reason shown beside it.

Each answer appears in the panel's Decided for you list. Keep an eye on that list at first: an answer only tells the owner what to go by and changes no settings or limits, but there's no button to overrule one yet. The director gives one initiative at most five answers in seven days, and then its questions come to you. With the director off, nothing changes.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
