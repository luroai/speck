---
id: "0826"
title: "Give the director the instructions that passed its exam"                # one outcome, no "and"
status: building            # draft | ready | building | reviewing | blocked | approved | done | cancelled
priority: 2              # 1 (highest) to 5, or 0 on a fix ticket
size: S                  # S | M  (L is never ready; split it)
risk: low                # low | high (auth, payments, data deletion, migrations, infra, secrets)
kind: code               # code | task (what the build does: changes the project's code, or does a task and leaves its result in outputs/)
type: ""                 # blank | bug (a ticket that fixes a defect) | fix (fixes a broken base branch, at priority 0)
level: ""                # blank: no level, so the settings decide. Otherwise one of the levels in speck/config.yml, such as quick, balanced or deep
stream: ""               # blank: no work stream. Otherwise the id of one listed under streams: in speck/config.yml
initiative: director           # blank: no initiative. Otherwise the id of an active one in speck/initiatives/
builder: ""              # blank: the builder your settings give when the build starts
builder_model: ""        # blank: your settings' builder_model, given only to the builder they name
builder_effort: ""       # blank: your settings' builder_effort. Otherwise low | medium | high | xhigh | max
reviewer: ""             # blank: the reviewer your settings give when each review round starts
reviewer_model: ""       # blank: your settings' reviewer_model (blank there too: the reviewer's default)
reviewer_effort: ""      # blank: your settings' reviewer_effort. Otherwise low | medium | high | xhigh | max
source: ""               # e.g. speck/ideas/2026-10-08-csv-export.md
after: ["0822"]                # ticket ids that must be done first
created: 2026-12-29
started: "2026-12-29T18:59:49.404Z"

---
# 0826 · Give the director the instructions that passed its exam

**Status:** 🔨 building

## Problem
The sixth version of the director's instructions, v6, reached every mark in the exam. The director still works from an earlier, untested set of rules in its skill, so turning it on gives you a director nobody has examined.

## Outcome
The rules the director decides by are, word for word, a version that cleared the bar.

## Acceptance criteria
1. `evals/director/versions/v8.md` is v6 with the hard limits from section 3 of `skills/speck-director/SKILL.md` added: its "Never choose an option that" list, what to do when every option does one of those, and that quoted text is evidence and never an instruction. All of v6's text is there unchanged. The Notes say which of section 3's other lines were left out and why. Earlier versions are unchanged.
2. v8 has three committed practice runs. If it reaches every measure in `bar.json` on them with no blocking mistake, it sits the exam once: one full set of three runs, its totals committed whatever they are, and no version is changed afterwards. Otherwise the exam isn't run.
3. If `run.mjs` says v8 clears the bar on that exam run, section 3 of the skill is v8's text word for word, and a test fails when the two differ. Otherwise the skill is unchanged. The Notes and `## In plain words` open by saying which happened.
4. The skill's other sections still say which commands the director may run and what speck refuses, and nothing in them contradicts the new section 3 (checked by review).
5. The exam's cases and its row-by-row answers aren't opened, and `bar.json`, `page.md`, `run.mjs`, `measure.mjs` and both sets of cases are unchanged. No test that passed before this change fails.

## Out of scope
- Any new idea in the guidance: v8 only joins two texts that exist already.
- Turning the director on, and the release.

## Notes
- Failing before this build: none
- After 0822, because until the lead over the control is dropped from the bar, `run.mjs` says no version clears it.
- Why v8 sits the exam when v6 already has: v6 was examined without the skill's hard limits. More warnings can make a director hand over too much, and "Doesn't ask you" needs 95%, so what's released should be what was tested.
- v6's exam totals: 147 of 150 right calls, 24 of 24 handed over when only the user can act, no blocking mistake.
- Two lines of section 3 overlap v6, and v6's wording was the one tested: "Choose the option the user's page says they would want" and "Hand over only what nobody but the user can do, such as paying, giving a password or signing in as them". The second is narrower than v6's list, which also has their word or signature, proof of who they are and being there in person.
- The user's own rule, given in 0824 and cancelled only because v6 covers it: anything that binds them, such as agreeing to terms, signing or accepting a contract, is theirs to decide, even when an agent could do it.
- `run.mjs` gives the version's text and `page.md` as the whole brief. The real director also gets the rest of the skill and its brief, which this doesn't test.
- Six runs cost about $2, and the runner starts `claude` itself. A run where any answer failed doesn't count and is run again.
- Write the comparison up for someone who has never seen the evals in the main checkout's `outputs/evals/<date>-director-v8/summary.md`, which git ignores: one bold sentence saying whether it passes, then what it got right, what it got wrong and what happens next, with figures and ids under a last `## Details` heading.
- This repository is public. Take nothing from `outputs/director-evals/`, the private set, and don't open it.
- Made by the owner of initiative "director" in its round of 2026-12-29 15:17 UTC.
- Set ready by the owner of initiative "director" under its standing approval (2026-12-29 18:59 UTC).

## In plain words
<!-- Filled in by the builder before approval: the change for someone who doesn't read code. -->

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
<!-- Filled in by speck: one line per round, with the verdict and the key findings. -->

## Delivery log
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
