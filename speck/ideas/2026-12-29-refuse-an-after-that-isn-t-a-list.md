# Refuse an after that isn't a list of tickets

Captured: 2026-12-29 06:00 · Status: inbox
From ticket: 0808
Raised by: agent

## What
`speck set 0808 after 0806` saves `after: 806`, and `speck set 0807 after 0806,0808` saves `after: 0806,0808`. speck reads only a list, such as `["0806"]`, so it treats both as waiting for nothing. `speck set` says it worked and `speck check` passes the ticket. `speck set` should save a list from one id or several, or refuse, and `speck check` should give an error for an `after` that isn't a list.

## Why
A ticket meant to wait starts building at once, and nobody is told. It happened to 0808, which started beside 0806 instead of after it.

## Notes
- `after` is read in `scripts/speck.mjs`, `scripts/built-on.mjs` and `scripts/built-on-cancelled.mjs`, each taking anything but a list as empty.
- `speck set 0807 after '["0806", "0808"]'` saves it properly.
