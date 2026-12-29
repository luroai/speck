# Cancel a ticket on main when it was cancelled on its branch after its build ended

Captured: 2026-12-29 15:35 · Status: inbox
From ticket: 0818
Raised by: agent

## What
A blocked ticket that's cancelled on its own branch, after its build has ended, stays `ready` on the base branch for good. `speck run` should cancel it there too, as it does for a ticket its build cancelled.

## Why
`speck status` shows the ticket as cancelled, so it looks finished. The base branch's copy still counts as open: 0818 has kept one of its initiative's two open places since it was cancelled, so `speck owner ready` refuses a ticket that should fit.

## Notes
- From the code: `cancelledQueue` in `scripts/cancelled-build.mjs` looks at a ticket only when its build ends (`cancels.ended` in `scripts/run.mjs`), and 0818's build ended blocked at 11:00 UTC, over three hours before it was cancelled at 14:32 UTC. `cancelOnBase` itself looks able to do the job.
- `ownerReady` in `scripts/owner-ready.mjs` counts open tickets from the main checkout's copies alone. Counting a ticket by its branch's status would also fix the place, but not the stale copy.
- To clear one by hand: `speck cancel <id> "<reason>"` in the main checkout, then commit.
