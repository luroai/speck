# Steady the 0384 AC2 finished-round test under load

Captured: 2026-12-30 06:45 · Status: inbox
From ticket: 0829
Raised by: agent

## What
"0384 AC2: a round that finished before the wait command ran is printed then, and only once" should pass however busy the machine is.

## Why
It failed once in 0829's `speck test --related` run of 4,775 tests, giving exit 12 where it expects 10, and passed when its file ran again with two others. If it fails like that in `speck ship`, it stops a ticket that didn't break it.

## Notes
- 0829 changed nothing it tests.
- It waits for the round to be in the ticket, then runs `speck review --wait` at once. A likely cause, not checked: on a busy machine the round's own process hasn't finished by then, so the command still says it's running.
- Not the same test as the dropped note on 0384 AC3, or the ticketed one on two rounds run at once (0558).
