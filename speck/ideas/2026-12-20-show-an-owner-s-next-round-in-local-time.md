# Show an owner's next round in local time

Captured: 2026-12-20 22:20 · Status: inbox
From ticket: 0796
Raised by: agent

## What
`speck status` and `speck initiative show` give an owner's next round and last round in UTC, while `owner.hours` is in the machine's local time. Give those times in local time too, or say both.

## Why
With `owner.hours: 22:00-06:00`, the line can say the next round is at, say, 21:00 UTC, which reads as outside its hours to anyone not in UTC.

## Notes
- The builder's own note while building 0796. Only the waiting reason, which 0796 added, is in local time.
