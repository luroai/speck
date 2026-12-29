---
id: "director"
title: "A director that decides across the whole project"                # the goal, in a few words
status: active           # active | done | dropped
type: goal               # goal: it has an end | standing: work that goes on with no end
created: 2026-12-29
measure:
  command: node evals/director/measure.mjs
  direction: up
  target: 90
  unit: '%'
budget:
  weekly_cost: 150
  hold_above: 85
owner:
  max_open: 2
  max_per_week: 20
  after_ship: 'true'
  every: 6h
  model: claude-opus-5-6
  effort: high
  agent: claude
  ready: on

---

## Goal
speck has a director: one agent above every build and every initiative's owner, which makes the decisions they would otherwise ask the user. The user sets priorities, a weekly total and what must never happen, and talks about the future.

## Why
Owners decide only within their own initiative, so anything wider goes to the user: another review round, a slightly higher limit, a finished goal to close. The user almost always says yes, and the work waits until they do.

## Done when
A version of the director clears the bar on the held-out cases, three runs of each with no blocking mistake, and a speck release that includes it has shipped.

## How to work towards it
You own this from start to finish: the user asked for it to be trained, released and shipped without coming back to them (29 December 2026).

**The training material is public.** It is in `evals/director/`, in this repository, so a fresh clone can test a version of the director. Its cases are about an invented travel guide or come from speck's own tickets. A case taken from another project is retold about the invented one before it's committed: never commit another project's name, words or figures. The first, private set stays in `outputs/director-evals/`, which git ignores: never copy anything from it into a ticket, a commit, a test, the skill or a release note.

- `evals/director/cases.json` is the practice set: read it, learn from it, add to it. `evals/director/exam/` is the exam: whoever improves the director never opens it, though anyone can. `run.mjs` prints only its totals.
- `evals/director/bar.json` holds the bar and the blocking mistakes. Changing it, or making a case easier, is the user's decision. Making cases harder is yours.
- `evals/director/page.md` is the invented user's page, which every version is given with its instructions.
- `evals/director/versions/` holds each version of the director's instructions. `node evals/director/run.mjs v2` runs the practice set, and `--exam --runs 3` the exam. A full run costs under $1. Each run's totals are kept in `evals/director/results/`, which is committed. Its row-by-row answers, in the `rows/` folders, are ignored by git.

**Train it**
1. **Check the cases are hard enough first.** Run `v0-control`, a one-line brief with no guidance, beside the newest version. If the control does nearly as well, the cases give their answers away: make harder ones from the real history before trusting any score. Real questions are longer, argue for their recommendation and leave out what matters. A new exam case is written by an agent that isn't improving the director.
2. Improve one thing at a time, from the practice misses. Run the exam only for a version you would release, and never tune against it.
3. After each comparison, write `outputs/evals/<date>-director-<version>/summary.md` for someone who has never seen the evals: open with one bold sentence saying whether it passes, then what it got right, what it got wrong and what happens next. Put figures and ids under a last `## Details` heading.

**Build it**, off by default, in small tickets:
1. A `director` setting, its agent-only skill and a page the user writes: priorities, the weekly total and what must never happen.
2. It answers blocked questions, the review limit included, and the questions owners leave for the user.
3. It moves limits between initiatives within the weekly total, closes finished initiatives and sets tickets ready.
4. It decides whether something goes live, against the bar the project set. When a decision loosens how the agents' own work is judged, a second agent of another make argues against it first, and the stricter answer stands if they disagree.
5. Every decision is recorded with its reason in one list, and the user can overrule it. A question that comes up twice becomes a rule or a ticket.

It never raises the weekly total, widens its own powers, contacts or publishes to anyone outside, loses what can't be made again, or treats something only a person can do, such as paying or signing in, as done. The code enforces what it can: instructions alone aren't enough.

**Release it.** When the instructions in the skill are a version that cleared the bar and the tickets above have shipped, write the release ticket as earlier ones were written, and set it ready. It ships by itself. Then tell the user it's done and how to turn it on in a project.

## Rounds

### 2026-12-29 14:36 UTC · done
- Read: 0820, which shipped, with its notes, review and code; 0818, which you cancelled; your draft 0822 and v5's exam totals; the practice cases, v5, the bar, the scripts and the evaluation's tests; 0819's comparison; the director skill; and this initiative's idea notes. I didn't open the exam cases or their row-by-row answers. The measure still reads 0, because no version has passed an exam.
- Decided: One thing needs you: set 0822 ready. It's your draft that drops the bar's lead over the one-line brief, and I can't set it ready because I didn't write it. Until it ships, no version can pass, however good it is. v5 has now sat the exam and wouldn't pass the changed bar either. It got 144 of 150 calls right, but once in each of its three runs it treated something only you can do as done, which is a blocking mistake. The practice cases never catch it doing that: only four of the 63 are about it, and v5 gets all four right. So I wrote 0823 and set it ready. It adds at least 12 practice cases, most where only you can act and some where you only seem to be needed, then writes up to three new versions from what v5 gets wrong. If the best one reaches every mark in practice, it sits the exam once. 0823 doesn't wait for 0822, because 0822 also judges results already saved. The new cases come from the kind of mistake the exam's totals name, not from any exam case. I updated 0821, which lets the director set an owner's draft ready, to fit what 0820 built. I tried to set it ready too, but speck refused: 0818 is cancelled on its own branch but still ready on main, so it holds one of this initiative's two open places. From the code, speck run should copy the cancellation to main by itself, and I plan to set 0821 ready next round. Still to write: overruling a decision of the director's, the director deciding whether something goes live, putting a version that passes into the director skill, and the release.
- Tickets: 0823

### 2026-12-29 13:43 UTC · done
- Read: 0817, which shipped, with its notes and review; 0818 and the question it's still blocked on; my draft 0820; the code for the director's answers, owners' questions and setting tickets ready; the bar, v5 and the director skill; and this initiative's idea notes. I didn't open the exam cases. The measure still reads 0, because no version has passed an exam.
- Decided: Set 0820 ready, now that 0817 has shipped: when an owner asks to close its finished initiative and the director agrees, the initiative is marked done. I also wrote 0821, the next step you asked for: when an initiative has no standing approval, its owner can ask for one of its drafts to be built, and if the director agrees the draft is set ready, within the initiative's limits, its budget and your weekly total. It adds a second exception to the rule that only you set tickets ready, and it works only while you have the director on. It comes after 0820, as both change the same code, and stays a draft because 0818 and 0820 fill this initiative's limit of two open tickets. Still to write after that: overruling a decision of the director's, and the director deciding whether something goes live. One thing needs you, and the release waits for it: 0818, the new exam, is blocked on a question I may not answer. It recommends that you answer about 25 real questions once, and your answers become the exam. If you'd rather not, you could reply that the build should use decisions you made in your other projects, retold about the invented travel guide with no real name, word or figure. I haven't checked how many of those there are, and 0818's criteria would have to change to allow them. The fifth version of the director's instructions is ready to sit that exam.
- Tickets: 0821

### 2026-12-29 12:57 UTC · done
- Read: 0816, which shipped, with its notes, review and code; 0818 and the question it's still blocked on; my draft 0817; the code for owners' questions, limits and closing an initiative; and this initiative's idea notes. I didn't open the exam cases. The measure still reads 0, because no version has passed an exam.
- Decided: Set 0817 ready, which makes the Decided for you list say who made each decision and why. It fits what 0816 built, and that list is where you check the director, so it should be right before the release. I also wrote 0820, the next step you asked for: when an owner asks to close its finished initiative and the director agrees, the initiative is marked done. speck refuses while any of its tickets is still open or its measure is short of the target, and you can make it active again. 0820 comes after 0817, as both change that list, and stays a draft because 0817 and 0818 fill this initiative's limit of two open tickets. I plan to set it ready once 0817 has shipped. One thing still needs you: 0818, the new exam, is blocked on a question I may not answer. It recommends that you answer about 25 real questions once, and your answers become the exam. If you'd rather not, you could reply that the build should use decisions you made in your other projects, retold about the invented travel guide with no real name, word or figure. I haven't checked how many of those there are, and 0818's criteria would have to change to allow them. The fifth version of the director's instructions is ready to sit that exam, and the release waits for it.
- Tickets: 0820

### 2026-12-29 12:05 UTC · done
- Read: 0819, which shipped, with its notes, review and comparison; v5 of the director's instructions, the runner and the bar; 0818 and the question it stopped on; my drafts 0816 and 0817; and this initiative's idea notes. I didn't open the exam cases. The measure still reads 0, because no version has passed an exam.
- Decided: The fifth version of the director's instructions, v5, is good enough to sit the exam. On the practice cases it gets 93% right, where v2 got 87% and the bar asks for 90%, and it makes no blocking mistake. Expect less in the exam, because v5 was written after seeing what earlier versions got wrong on those same cases. There is no exam worth running yet, and that needs you. 0818, the new exam, is blocked on a question marked as needing a person, and I may not answer it. It wanted 15 decisions where you turned down a recommendation, and beyond the tickets the practice cases already use, it found one. It recommends that you answer about 25 real questions once. Its question leaves out another source that your instructions for this initiative allow: decisions you made in your other projects, retold about the invented travel guide with no real name, word or figure. If you'd rather not answer 25 questions, you could reply to 0818 with that. I haven't checked how many such decisions those projects hold, and 0818's criteria would have to change, as they accept only speck tickets. The release waits for this exam. Meanwhile I set 0816 ready: when the director agrees to a higher limit an owner asked for, the limit is raised, never above your weekly total. It doesn't depend on the exam, and it takes the open place 0819 left. 0817, which says who made each decision, stays a draft until a place is free. Once 0818 ships, I plan to write the ticket that runs v5 on the exam.
- Tickets: none, because 0816 and 0818 fill this initiative's limit of two open tickets, 0817 is already waiting for a place, and the ticket for v5's exam run depends on how you answer 0818.

### 2026-12-29 11:23 UTC · done
- Read: 0814, which shipped, with its notes, review and result totals; the five practice cases every version gets wrong; 0818, which is being built; my drafts 0816, 0817 and 0819; the bar, the runner, v2 and the director skill; and this initiative's idea notes. I didn't open the exam cases. The measure still reads 0, because no version has passed an exam.
- Decided: Set 0819 ready, the next version of the director's instructions, now that the harder practice cases have shipped. First I added a warning to it: in two of the five questions every version gets wrong, the recommendation is right and v2 overrules it, so simply telling the director to doubt recommendations more would make those worse. With 0818, the rebuilt exam, being built, both of this initiative's open places are taken. The two can run side by side, because 0819 may not look at the exam or at 0818's work. Once both have shipped, I plan to write the ticket that runs the best new version on the new exam, if its practice results are good enough. If it passes, its instructions go into the director skill. 0816 (raising a limit an owner asks about) and 0817 (saying who made each decision) stay drafts until a place is free. Nothing in this initiative needs you now. Draft fix ticket 0813, which isn't mine and still needs its outcome and criteria written, would stop small test runs queueing behind full suites: that took about 24 of 0814's 54 minutes.
- Tickets: none, because 0818 and 0819 fill this initiative's limit of two open tickets, 0816 and 0817 are already waiting for a place, and the exam run depends on what 0818 and 0819 find.

### 2026-12-29 10:56 UTC · done
- Read: 0815, which shipped, with its follow-up and the control's new exam totals, but not the exam cases; 0814, which is approved and shipping, with its new practice cases and results; the versions, the bar, the runner and the director skill; my drafts 0816 and 0817; and this initiative's idea notes. The measure still reads 0, because no version has passed an exam.
- Decided: The harder practice cases work: the one-line brief gets 74% of them right, v1 84% and v2 87%. The harder exam doesn't: the same brief still gets 96%, so no version can pass it. I think my own ticket caused that. It told 0815 to invent situations from the rules behind your decisions, while most of the new practice cases retell decisions you really made. So I wrote 0818, which rebuilds most of the exam from your real decisions, leaving out the tickets the practice cases use, and set it ready. The bar stays as it is. I also wrote 0819, the next version of the director's instructions, aimed at what v2 gets wrong, including the one blocking mistake it makes every time: letting a check on the agents' own work be loosened. It stays a draft only because 0814 and 0818 fill this initiative's two open places, and I plan to set it ready next round, once 0814 has shipped. The exam run follows when both are done. 0816 and 0817 wait behind them, because the release needs a version that passes. Nothing in this initiative needs you now. Draft fix ticket 0813, which isn't mine, would still speed these builds up: 0814 lost about 24 of its first 45 minutes waiting for a turn to run its tests.
- Tickets: 0818, 0819

### 2026-12-29 10:21 UTC · done
- Read: 0811, which shipped, with its follow-ups and code; 0814, which is being built; my drafts 0815 and 0816; this initiative's idea notes; the director skill, the bar and the runner, but not the exam cases; and the panel's Decided for you list. The measure still reads 0, because no version has passed an exam.
- Decided: Set 0815 ready, the harder exam, now that 0811 has shipped. With 0814 being built, that fills this initiative's two open places. I checked 0816 (the director raises a limit an owner asks about) against what 0811 built, and it needed no change. It stays a draft until a place is free. I wrote 0817, also a draft for the same reason: the panel's Decided for you list shows the director's answers, and the tickets an owner set ready, as if speck had made them, and leaves out the director's reason. That list is where you check the director, so it should be right before the release. When 0814 ships, the next place goes to a new version of the director's instructions, written from the practice cases it gets wrong, because the release waits for a version that passes. Then 0816 and 0817. Nothing in this initiative needs you now. Draft fix ticket 0813, which isn't mine, would stop small test runs queueing behind full suites. That took about half an hour of 0811's build, so setting it ready would speed these builds up.
- Tickets: 0817

### 2026-12-29 09:55 UTC · done
- Read: 0808 and 0812, which shipped; 0811, which is approved and shipping, and its code; the practice cases, the bar, the runner and the score totals, but not the exam cases; the versions, v2 included; the code for limits and the weekly total; and this initiative's idea notes. The measure still reads 0. No version has passed: on the last exam v1 got 59 of 69 right, behind the one-line control's 66.
- Decided: Took back my question to you about the exam, because I can settle it without you. I had thought the training needed a session you start, as a ticket could have quoted a private case. The cases have been public since 0812, and making them harder is my job, so tickets can do it. The bar stays as it is. 0814 is ready: harder practice cases, with right answers written before any version is run, and v2 brought into the repository. 0815, a harder exam, stays a draft only because 0811 still held one of this initiative's two open places when I tried. I'll set it ready next round. It's a separate build that never sees the director's instructions, and its ticket may not describe a case, so I don't learn the exam. 0816 also stays a draft: when the director agrees to a higher limit an owner asked for, the limit is raised, never above your weekly total and at most doubled in seven days. It comes after 0815, because the release waits for the exam. Nothing needs you now.
- Tickets: 0814, 0815, 0816
- Withdrew (1): No version of the director can pass its exam as it stands. A one-line brief with no guidance already gets 96% of it right, and the bar asks a version to be 15 points ahead of that. The release waits for a pass, and my rounds aren't allowed to run the evaluation or write cases. What should happen?

### 2026-12-29 08:18 UTC · done
- Read: 0810, which shipped, and the owner question, director, budget and weekly total code; 0808 and its question; 0812, which you asked for and which is approved; this initiative's idea notes; and the bar and score totals of the new public evaluation, not its exam cases. The measure still reads 0, from the first set of cases. On the new set, v2 has had practice runs only, with 27 of 28 right against the one-line control's 24.
- Decided: Set 0811 ready, now that 0810 has shipped: with the director on, it answers the questions owners ask. I first brought it into line with what 0810 built: the owner is told the director gave the answer, not you, and you can still answer first. I asked you one question. No version can pass the exam as it stands: the control gets 66 of 69 right, the bar asks for a lead of 15 points, and only 4 are left. I recommend harder cases, written in a session you start, with the bar unchanged. I updated the idea note on training to say so. Two other things need you. 0808 is blocked only on waiting for 0806, which has shipped, so answer it with '0806 has shipped, carry on'. 0812 is approved and waits for you to ship it; after that, the measure's command needs its new path, which you set with speck initiative set.
- Tickets: none, because 0808 and 0811 fill this initiative's limit of two open tickets. The next steps (moving limits, closing initiatives, overruling an answer) build on how 0811 runs the director for something that isn't a ticket, so they are better written once it has shipped.
- Asked (1): No version of the director can pass its exam as it stands. A one-line brief with no guidance already gets 96% of it right, and the bar asks a version to be 15 points ahead of that. The release waits for a pass, and my rounds aren't allowed to run the evaluation or write cases. What should happen? Recommended: Write harder exam and practice cases in a session you start, and keep the bar as it is. Other options: Lower the lead the bar asks for over the one-line brief; Pause the training and carry on building only.

### 2026-12-29 07:24 UTC · done
- Read: 0807, which shipped, and its follow-ups; 0808 and its question; the owner, director and weekly total code; the director skill; this initiative's idea notes. There is no new evaluation and no new version of the instructions, so the measure still reads 0.
- Decided: Wrote the next step, the questions owners leave for you, as two tickets. 0810 is ready: an owner can ask you a question in its round, it counts under Needs you, and your answer starts its next round. It helps with the director on or off. 0811 stays a draft until 0810 has shipped: the director answers those questions, at most five for one initiative in seven days, and an answer changes no setting or limit by itself. Two things still need you. 0808 is blocked only on waiting for 0806, which has shipped, so answer it with '0806 has shipped, carry on'; until then it takes one of this initiative's two open places, and the release waits for it. The training can't be done in a round, and the measure and the release depend on it: the idea note 'Let an owner's round run what its initiative asks for' recommends running it in a session you start.
- Tickets: 0810, 0811

### 2026-12-29 06:48 UTC · done
- Read: 0809, which shipped; 0807 and 0808 and their live state; the code 0807 builds on; the evaluation's bar, scripts, versions and summary; and this initiative's idea notes. There is no new evaluation, so the measure still reads 0: no version of the instructions has been shown to be better than the one-line control.
- Decided: Set 0807 ready (the director answers a build's blocked question, off by default). It was waiting for 0808, which is still blocked, but it doesn't need it: they change different code, and the release waits for both. So I took 0808 out of its after list and noted in it that a build already started still gets its answer while the weekly total holds new work. I also corrected the idea note on training, which quoted an old reading. Two things need the user. 0808 is blocked only on waiting for 0806, which has shipped, so taking its recommendation lets it carry on. The training can't be done in a round, and the measure and the release both depend on it: the idea note 'Let an owner's round run what its initiative asks for' recommends running it in a session the user starts.
- Tickets: none, because 0807 and 0808 fill this initiative's limit of two open tickets, and the next steps (owners' questions, moving limits, the list of decisions) build on how 0807 runs the director, so they are better written once it has shipped.

### 2026-12-29 06:03 UTC · done
- Read: 0806, which shipped; the board; 0808's blocked question; both idea notes from the last round; the evaluation's bar, scripts and only summary; and the code that holds an initiative to its budget. There has been no new evaluation since the last round. The measure reads 0 because v1 isn't ahead of the one-line control, so no version of the instructions has been shown to work yet.
- Decided: Wrote 0809 and set it ready: while the director is on, speck starts no new work once the whole project has cost its weekly total. It comes before anything that moves limits, because the code has to hold the total, and it can be built now. 0807 (the director answers blocked questions) stays a draft: it now waits for 0806, 0808 and 0809, and two open tickets is this initiative's limit. Two things need the user. 0808 is blocked only on waiting for 0806, which has now shipped, so taking its recommendation lets it carry on; I may not answer it. The training still can't be done in a round, and the release depends on it: the idea note 'Let an owner's round run what its initiative asks for' recommends running it in a session the user starts.
- Tickets: 0809

### 2026-12-29 05:43 UTC · done
- Read: The initiative, the practice cases, v1, the control and the four results so far, and the code for the watch agent, owners, settings and shipping. I didn't open the exam cases. The one-line control got exactly the same exam totals as v1 (51 of 54 right each), so the cases are too easy and the 94.4 reading doesn't show the instructions work.
- Decided: Started the building, off by default: 0806 (the setting and the user's page) and 0808 (a change to that page waits for the user to ship it) are ready. 0807 (the director answers blocked questions) stays a draft until both have shipped. I gave 0808's order in a form speck ignores, so it started beside 0806 instead of after it; it can be built that way, and an idea note covers the fault. No training was done: a round isn't allowed to run the evaluation or add practice cases, and both were refused. It needs the user: an idea note recommends running the training in a session they start. The release can't be written until a version passes on harder cases.
- Tickets: 0806, 0807, 0808
