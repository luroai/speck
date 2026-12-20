# Keep your own edits out of an owner's round

Captured: 2026-12-20 22:03 · Status: inbox
From ticket: 0793
Raised by: agent

## What
When an initiative owner's round ends, speck commits the initiative's file and the owner's draft tickets as they are in the checkout. Anything you had changed in those files and not committed yet goes into the round's commit too. speck should commit only what the round changed, or wait while you have edits in those files.

## Why
Someone editing an initiative's file, or one of the owner's drafts, in their main checkout while a round runs would find their half-done edit committed under "speck: initiative <id>: round".

## Notes
- From the builder's own notes on 0793 (commitRound in scripts/owner-round.mjs commits whole files).
- Open question: refuse to start a round while those files have uncommitted edits, or commit only the round's own lines?
