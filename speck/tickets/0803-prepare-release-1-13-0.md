---
id: "0803"
title: "Prepare release 1.13.0"                # one outcome, no "and"
status: building            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 2              # 1 (highest) to 5, or 0 on a fix ticket
size: S                  # S | M  (L is never ready; split it)
risk: low                # low | high (auth, payments, data deletion, migrations, infra, secrets)
kind: code               # code | task (what the build does: changes the project's code, or does a task and leaves its result in outputs/)
type: ""                 # blank | bug (a ticket that fixes a defect) | fix (fixes a broken base branch, at priority 0)
level: ""                # blank: no level, so the settings decide. Otherwise one of the levels in speck/config.yml, such as quick, balanced or deep
stream: ""               # blank: no work stream. Otherwise the id of one listed under streams: in speck/config.yml
initiative: ""           # blank: no initiative. Otherwise the id of an active one in speck/initiatives/
builder: ""              # blank: the builder your settings give when the build starts
builder_model: ""        # blank: your settings' builder_model, given only to the builder they name
builder_effort: ""       # blank: your settings' builder_effort. Otherwise low | medium | high | xhigh | max
reviewer: ""             # blank: the reviewer your settings give when each review round starts
reviewer_model: ""       # blank: your settings' reviewer_model (blank there too: the reviewer's default)
reviewer_effort: ""      # blank: your settings' reviewer_effort. Otherwise low | medium | high | xhigh | max
source: ""               # e.g. speck/ideas/2026-10-08-csv-export.md
after: ["0781", "0782", "0800", "0801", "0802"]                # ticket ids that must be done first
created: 2026-12-28
built_on: "0802"
started: "2026-12-28T23:22:10.732Z"

---
# 0803 · Prepare release 1.13.0

**Status:** 🔨 building

## Problem
Since 1.12.0, five tickets change what people see and set in speck: the full suite can keep to set hours, private words can apply to only some projects, `watch: decide` settles more low-risk questions itself, and `speck status` stops asking for ships speck is already handling. Until there's a release, anyone updating speck still gets 1.12.0.

## Outcome
speck is ready to be released as 1.13.0.

## Acceptance criteria
1. `package.json` has version `1.13.0`, and `speck init` prints `speck 1.13.0`.
2. `CHANGELOG.md` has a 1.13.0 section above the 1.12.0 one. It describes, in plain English, what someone using speck will notice is new or changed since the `v1.12.0` tag, from the commits on `main` since that tag (checked by review). The 1.12.0 and earlier sections are unchanged.
3. The README's and the brief's status lines say 1.13.0, the setup prompt still installs the latest release, and the shipped price table has been refreshed with `npm run prices` on the day this is built, its date saying so.
4. `docs/releases/v1.13.0.md` holds the notes for the GitHub release page: a short paragraph on what the release is about, each change and why it matters, how to update (running the install command again in each project), how to set `full_suite_hours`, how to limit a private word to one project, and a link to the 1.13.0 section of `CHANGELOG.md`. Every claim in it matches a commit on `main` since the `v1.12.0` tag, and it uses no one's name.
5. The README's "Built with speck" figures are worked out again from `speck/tickets/done/` when this is built, as 0598 did, and match it. No test that passed before this change fails, and the test that checks the version in `package.json` and the newest changelog section match passes with 1.13.0.

## Out of scope
- Creating the `v1.13.0` tag and publishing the GitHub release: the release workflow does both from `docs/releases/v1.13.0.md` when this lands on `main`.
- The landing page, which lives in its own repo.
- Updating any project to 1.13.0.

## Notes
- Follows 0799, the 1.12.0 release.
- Waits for 0781, 0782, 0800, 0801 and 0802, the changes it releases. Read what each really did with `git log v1.12.0..main`, not only its ticket.
- Say plainly in the changelog and the release notes that a project already on `watch: decide` behaves differently after updating: speck allows more review rounds itself (0801), and ships a low-risk ticket whose criteria changed by a recorded decision (0802).
- A project with a local edit to `.speck/scripts/private-words.mjs` loses it on updating. The release notes say to move its words under a `[<project>]` line first (0782).
- Checked 2026-12-28: `npm run prices` runs `scripts/update-prices.mjs` (`package.json`), and `.github/workflows/release.yml` is the release workflow.
- Failing before this build: not checked
- Self-check: said that a failing full run gets its fix ticket only with `watch: fix` or `decide`, and made a test read the release notes' private words example with speck's own code.
- Pictures: none, because the change alters no view: only the README's status line and figures, which render as text.
- speck (2026-12-28 23:58 UTC) told you: The build is healthy but stuck waiting for a turn to run its tests. The release files and tests are written and committed, and about 33 of its 35 minutes went on queueing for this machine's shared test workers. They were held first by 0805's ship and the full suite on main, then by 0802's ship and a carbon ticket's ship. Its own tests hadn't started when I looked, and its related tests (636 listed) and first review are still to come, so expect it to take a good while yet. Nothing needs doing: it queues again by itself and carries on once enough workers are free. Why: The build's log shows its test runs waiting since 23:23 UTC, two of them giving up after 8 minutes without running anything, with 6 of the 7 test workers in use each time it named them, and main isn't known to be broken, as the latest finished full suite run, on 8c229daf, passed.

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
