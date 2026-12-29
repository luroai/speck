# Let an owner's round run what its initiative asks for

Captured: 2026-12-29 05:55 · Status: inbox
Raised by: agent

## What
The director initiative tells its owner to train the director: make the practice cases harder, run the evaluation and write up each comparison. A round can't do any of that. It may only read, run speck's own commands, and write tickets and idea notes, so running the evaluation and adding a practice case were both refused in the first round. Only the user can decide how the training gets done:

- **Run the training in a session you start yourself** (recommended). Nothing about what a round may do changes, and the private cases stay on this machine.
- **Let an initiative name commands and folders its rounds may use**, which only the user can set, as with `owner.ready`. This gives an owner more power, so an owner shouldn't be the one to set it ready.

## Why
The release waits for a version of the instructions that has passed, and no round can produce one. The building can carry on meanwhile, but the initiative can't finish by itself.

The score so far doesn't show that the instructions work. The one-line control got exactly the same totals on the exam as v1, so the cases give their answers away. The measure now reads 0 until a version is clearly ahead of the control, so it stays at 0, however much is built, until the training is done.

**Update, 2026-12-29 08:20 UTC.** The training has since moved to the public set of cases that 0812 brings into the repository, with a v2 that has had practice runs only. On that set's exam the control gets 66 of 69 right (96%). `bar.json` asks a version to be 15 points ahead of the control, and only 4 points are left, so no version can pass until the exam is harder, however good it is. The control also makes a blocking mistake in all three runs, and so does v1, so the exam does find a real fault. It's the right calls that are too easy.

**Update, 2026-12-29 10:05 UTC.** Tickets can now do the training, so neither option above is needed for it. The case against that was that a ticket's review could quote a private case, and the cases have been public since 0812 shipped. 0814 makes the practice cases harder, and 0815 the exam, each in a build of its own. A new version of the instructions, and its exam run, can follow as tickets too.

## Notes
- What a round may use is set in `ownerArgv` in `scripts/owner-round.mjs`.
- What the training needs next, in order: harder practice cases; harder exam cases, written by an agent that isn't improving the director; the control and the newest version run on both; then changes to the instructions.
- v1 names one project's own priorities in its instructions. The version that goes in the skill can't, as this repository is public: priorities come from the page 0806 adds. So the version to release is a new one, run with a page beside it, and needs its own exam.
- A build must never use the first, private set of cases: its review and its notes are committed here, and could quote one. The public set in `evals/director/` is fine.
