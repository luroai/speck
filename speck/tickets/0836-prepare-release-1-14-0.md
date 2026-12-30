---
id: "0836"
title: "Prepare release 1.14.0"                # one outcome, no "and"
status: building            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 3              # 1 (highest) to 5, or 0 on a fix ticket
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
after: ["0827", "0829", "0830", "0831", "0832", "0833", "0834", "0835"]                # ticket ids that must be done first
created: 2026-12-29
built_on: "0835"
started: "2026-12-30T10:13:40.608Z"

---
# 0836 · Prepare release 1.14.0

**Status:** 🔨 building

## Problem
Since 1.13.0, speck has gained a director, which answers the questions that builds and initiatives' owners would otherwise leave for you. Until there's a release, anyone installing or updating speck gets a version without it.

## Outcome
speck is ready to be released as 1.14.0, the first version with the director.

## Acceptance criteria
1. `package.json` has version `1.14.0`, and `speck init` prints `speck 1.14.0`.
2. `CHANGELOG.md` has a 1.14.0 section above the 1.13.0 one. It describes, in plain English, what someone using speck will notice is new or changed since the `v1.13.0` tag, from the commits on `main` since that tag (checked by review). The 1.13.0 and earlier sections are unchanged.
3. The README's and the brief's status lines say 1.14.0, the setup prompt still installs the latest release, and the shipped price table has been refreshed with `npm run prices` on the day this is built, its date saying so. The README says in a sentence or two what the director is, that it's off by default and how to turn it on.
4. `docs/releases/v1.14.0.md` holds the notes for the GitHub release page: a short paragraph on what the release is about, each change and why it matters, how to update (running the install command again in each project), and a link to the 1.14.0 section of `CHANGELOG.md`. For the director it says how to turn it on and write its page, what it decides, what it never does, where to see and overrule its decisions, and how it did in its exam, mistakes included. Every claim matches a commit on `main` since the `v1.13.0` tag, and it uses no one's name.
5. The README's "Built with speck" figures are worked out again from `speck/tickets/done/` when this is built, as 0598 did, and match it. No test that passed before this change fails, and the test that checks the version in `package.json` and the newest changelog section match passes with 1.14.0.

## Out of scope
- Creating the `v1.14.0` tag and publishing the GitHub release: the release workflow does both from `docs/releases/v1.14.0.md` when this lands on `main`.
- Turning the director on, in this project or any other. Only the user does that.
- The landing page, which lives in its own repo.
- Updating any project to 1.14.0.

## Notes
- The user asked for the director to be trained, released and shipped without coming back to them (initiative "director", 29 December 2026).
- Follows 0803, the 1.13.0 release. Read what each change really did with `git log v1.13.0..main`, not only its ticket.
- Waits for every ticket the release needs. If another ticket that changes what people see has shipped by then, it's in the release too.
- To turn the director on: `speck config set director on` makes `speck/director.md` from a template, and the director does nothing until that page has a weekly total, priorities and what must never happen, and is committed on the base branch. Check these steps against the code before writing them.
- Say plainly what works only with two agents of different makes set up on the machine, such as Claude and Codex: shipping a ticket whose criteria changed (0830), and an answer that changes a check (0834). Without them, those wait for the user.
- Say plainly what changes for a project that uses `watch: decide` and then turns the director on: the director answers blocked questions in its place.
- Say plainly what needs `watch` set to `fix` or `decide`, as speck's watch agent runs only then and the default is `tell`: the director answering questions about stuck work (0828), and setting ready the fix tickets that agent writes (0829).
- Say plainly that turning the director on also has it sort the ideas inbox, up to once a day: it drops notes that something else covers (0832) and makes draft tickets from good ones (0833), which stay drafts until the user sets them ready. Say how to bring a dropped note back: `speck restore <note>`, which Decided for you gives with each drop. Say too that it never touches ideas the user captured themselves (status `idea`), and that each sorting run's cost counts towards the weekly total.
- 0833 has shipped: a sorting run is given up to ten notes and makes at most three draft tickets, and none while ten the director made are still drafts. A draft's Notes, `speck status` and the panel say the director made it and why.
- Don't promise that every decision can be undone. What the code has: `speck owner answer` overrules the director's answer to an owner and puts back what it changed, unless things have moved on, such as a build that has started (0827); `speck restore` brings back a dropped note (0832); and a fix ticket it set ready can be put back to draft before its build starts. No command takes back its answer to a build's question or a ticket it let ship: Decided for you shows those with the reason. Check each against the code, and say what can't be taken back.
- Some changes since 1.13.0 can be noticed with the director off, such as an owner asking a question in its round (0810) and room kept for small test runs (0813).
- The exam's figures are in `evals/director/results/`, and v9 is the version in the skill. Its cases are made up or come from speck's own tickets, so don't present the score as a promise about anyone's project. v9 got 141 of 150 calls right with no blocking mistake, but its totals also say `leads_control_by: -0.02`: a one-line brief with no guidance scored 2 points higher. So don't say or suggest that the exam shows its instructions beat a plain brief, and say how the two compared wherever the score is given. Read the totals only, never the cases in `evals/director/exam/`. Take nothing from `outputs/director-evals/`, the private set, and don't open it.
- `npm run prices` runs `scripts/update-prices.mjs`, and `.github/workflows/release.yml` is the release workflow.
- Made by the owner of initiative "director" in its round of 2026-12-29 21:52 UTC.
- Set ready by the owner of initiative "director" under its standing approval (2026-12-30 10:01 UTC).
- Failing before this build: not checked
- Self-check: the release notes and changelog now say the director may set an owner's draft ready whatever its risk, and three README lines that became untrue with the director on (what holds a changed ticket at Ship, twice, and where tickets come from) now say so.
- The related tests ran as `speck test --files` in 27 parts, not one `--related` run, which gave up its place in the queue three times and would have outlasted the shell's time limit: the same 628 files `--related` chose. One failed (0267 AC1, AC3), because a test of this ticket pinned words around the exam's figures, and is fixed.
- Pictures: none, because the change alters no view: only the README's text, status line and figures.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
