# Let the director's answer cover a change to a ticket's criteria

Captured: 2026-12-29 07:17 · Status: inbox
From ticket: 0807
Raised by: agent

## What
With `watch: decide`, a low-risk ticket whose acceptance criteria changed after speck took a recommendation still ships by itself (0802). Decide whether an answer the director gave counts the same way.

## Why
While the director is on, it answers in place of `watch`. So a build whose answer changes a criterion now waits for the user to ship it, where it shipped by itself before the director was turned on.

## Notes
- Builder's own note from 0807, which put shipping out of scope. `criteriaDecided` reads only "Went with the recommendation" lines, and the director's line is its own.
- Open question: should it cover high-risk tickets too, as the director answers those?
