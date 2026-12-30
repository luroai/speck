# Print help for a command given --help

Captured: 2026-12-30 07:30 · Status: inbox
From ticket: 0834
Raised by: agent

## What
`speck panel --help` starts the panel instead of printing help. A command given `--help` should print what it does and stop.

## Why
Someone looking up a command's options runs it for real instead, and has to stop what it started.

## Notes
- Noticed while building 0834. Only `speck --help` and `speck help` print help (`scripts/speck.mjs`), and `panel` ignores the word.
- Open question: whether other commands act on `--help` too. Only `panel` was looked at.
