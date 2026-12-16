# Keep the DeepSeek model list current

Captured: 2026-12-16 · Status: inbox
Raised by: developer

## What
speck's DeepSeek provider (`scripts/providers.mjs`) lists `deepseek-v4-pro` and `deepseek-v4-flash`, but DeepSeek's `/models` now lists `deepseek-flash` (DeepSeek-V4.1-Flash) and `deepseek-v4-pro`. A build picking Flash from speck's list asks for a name DeepSeek no longer lists, and may get an older model. Offer DeepSeek's current names, ideally read from the provider's `/models` with the saved key, falling back to the built-in list.

## Why
Someone choosing DeepSeek Flash as a builder expects the newest Flash model, and has no way to tell from speck that the name is out of date.

## Notes
- DeepSeek's own `deepseek-flash` id moves with each Flash release, so offering it keeps builds on the latest model without a speck update.
- Checked 16 December 2026 against DeepSeek's `/models` endpoint.
