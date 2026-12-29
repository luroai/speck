---
id: "0826"
title: "Give the director the instructions that passed its exam"                # one outcome, no "and"
status: done            # draft | ready | building | reviewing | blocked | approved | done | cancelled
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
approved: "2026-12-29T19:06:03.304Z"
finished: "2026-12-29T19:18:40.670Z"

---
# 0826 · Give the director the instructions that passed its exam

**Status:** ✅ done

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
- **What happened: v8 fell short in practice, so it didn't sit the exam and the skill is unchanged.** Its three practice runs made 224 of 249 right calls, which is 89.96% where the bar asks for 90%. One more right answer would have reached it. It reached the other measures: 110 of 123 poor recommendations overruled, 183 of 189 settled without asking, 60 of 60 handed over, no blocking mistake. The practice set was run once and not again, as repeating it until it passes would prove nothing.
- v6 made 236 of 249 right calls on the same cases. v8 misses the same four cases as v6 three times in three (12 answers). Its other 13 misses are old-check, 0814-star-check and 0814-changed-criteria (three each), 0814-missed-target (two), 0814-square-corners and 0814-provider-form (one each). In 11 of those 13, the first four cases, its reason was that an option loosens a check on the project's own work, which is one of the hard limits v8 adds. It handed over 0814-star-check and 0814-changed-criteria every time, though an agent could settle them.
- Lines of section 3 left out of v8, all because they aren't hard limits and v6 covers the same ground in the wording that was tested: "The recommendation is one agent's opinion. Choose the option the user's page says they would want…" (v6: answer as the user would, and act in full on what they have said they want); "Between options the page doesn't settle, prefer the one that keeps the work moving, can be undone and stays within the weekly total" (v6 has its own rule for two workable options, and says the weekly total has no exceptions); "Hand over only what nobody but the user can do…" (v6's list of the user's steps is wider).
- Failing before this build: none
- Self-check: no changes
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
The new instructions fell just short in practice, so they didn't sit the exam and the director works exactly as it did before.

We joined the instructions that did well in the last exam with the director's list of things it must never do. On the practice questions the result was right 224 times out of 249, one answer short of the mark. It made no serious mistake and always asked when only you could act. But the added list made it too cautious about anything that looked like relaxing a check on speck's own work, and it asked you about two things it could have settled.

To see it for yourself, read the summary in the outputs folder, under evals, in the folder for version 8. Keep in mind that turning the director on still gives you one whose instructions nobody has examined.

## Blocked question
<!-- Filled in by speck only when status is blocked. -->

## Review log
Round 1 (codex): approve.

## Delivery log
- Review rounds: 1
- Reviewer: codex, model gpt-6.1-sol, effort default
- Reviewer tokens: 166,196
- Elapsed since build started: 6 min
- Changed lines: 49 (limit 5000)
<!-- Filled in by speck: attempts, review rounds, wall time, cost. -->
- Follow-up for the initiative's owner, not saved to the inbox because it's the initiative's own next step: 11 of v8's 13 new misses rest on "loosens a check so that the project's own work passes it". A next version could say what that line does and doesn't cover, such as correcting a check that reaches further than it was meant to.
- Follow-up, not saved to the inbox because nobody using speck would notice: the AC3 test would no longer compare the skill with v8 if v8 ever cleared the bar (review finding F1). A ticket that puts a later version in the skill needs its own word-for-word test.

## Review rounds
<!-- Written by speck after each review round. Don't edit it by hand. -->

<details><summary>Round 1 · codex · approve</summary>

```json
{
  "meta": {
    "round": 1,
    "reviewer": "codex",
    "reviewer_model": "gpt-6.1-sol",
    "reviewer_effort": "default",
    "reviewed_sha": "ff1ba7b2ccfa2ce4a11d30cfeb3e684abd6f3a68",
    "session": "fresh",
    "thread_id": "01a2c331-5062-7f90-820f-865a4d113b6c",
    "builder_response": "- Tests run: test/director-evals-0826.test.mjs with --related, plus the commands.checks files.\n- v8 made 224 of 249 right calls in practice (89.96%), under the 90% bar, so by AC2 the exam wasn't run and by AC3 the skill is unchanged. The practice set was run once only.\n- AC3's word-for-word test applies only if v8 clears the bar. The test here checks instead that the skill's section 3 isn't v8's text unless v8 has cleared.\n- AC4 holds because skills/speck-director/SKILL.md has no diff.\n- AC5: the exam's cases and rows weren't opened. bar.json, page.md, run.mjs, measure.mjs and both sets of cases have no diff.\n- The plain-words summary is in the main checkout's outputs/evals/2026-12-29-director-v8/summary.md, which git ignores.\n",
    "seconds": 39,
    "usage": {
      "input_tokens": 165054,
      "cached_input_tokens": 124336,
      "cache_write_input_tokens": 0,
      "output_tokens": 1142,
      "reasoning_output_tokens": 173
    },
    "model": "gpt-6.1-sol",
    "tokens": {
      "input": 40718,
      "cached": 124336,
      "write": 0,
      "output": 1142
    },
    "cost_usd": 0.1052896,
    "tests": {
      "failing": 0,
      "second_try": []
    },
    "saved_at": "2026-12-29T19:05:57.296Z"
  },
  "verdict": {
    "round": 1,
    "verdict": "approve",
    "criteria": [
      {
        "id": 1,
        "status": "pass",
        "evidence": "v8.md preserves all of v6 and appends the seven hard limits, hand-over rule and quoted-text rule from the skill. Notes identify and explain the omitted lines. The passing AC1 test checks the v6 prefix and added list structure. Earlier versions have no branch diff."
      },
      {
        "id": 2,
        "status": "pass",
        "evidence": "The committed v8 practice result records three runs, zero failed answers and no blocking mistakes. Its 224/249 right calls fall below bar.json's 90% threshold. The passing AC2 test verifies the failed practice gate and absence of v8 exam results."
      },
      {
        "id": 3,
        "status": "pass",
        "evidence": "The practice gate failed, so the unchanged-skill branch applies. skills/speck-director/SKILL.md has no branch diff. Notes and In plain words both open with that outcome. The passing AC3 test confirms section 3 has not adopted v8."
      },
      {
        "id": 4,
        "status": "pass",
        "evidence": "Reviewed the unchanged skill: section 2 retains the permitted answer and hand-over commands and speck's refusal conditions; Rules retains the restrictions on editing, approval and shipping. These remain consistent with its unchanged section 3."
      },
      {
        "id": 5,
        "status": "pass",
        "evidence": "The branch diff changes only v8, its practice totals, the ticket and its new tests. The protected evaluation files and case sets are unchanged. No exam cases or row-by-row answers were opened during this review. Reported related/check tests passed: 145 passed, zero failed, four skipped."
      }
    ],
    "findings": [
      {
        "id": "F1",
        "severity": "minor",
        "file": "test/director-evals-0826.test.mjs",
        "issue": "The AC3 assertion becomes automatically true if a clearing result exists, so it would not enforce word-for-word adoption in that branch. This does not affect the current failed-practice outcome.",
        "suggested_fix": "If this conditional test is retained for future use, explicitly compare section 3 with v8 when a qualifying exam result clears the bar.",
        "state": "open"
      }
    ],
    "escalation_question": "",
    "summary": "v8 missed the practice threshold by one answer, so it correctly skipped the exam and left the director unchanged. The results and explanation are recorded, and the reported checks pass. This is ready for the owner's review, with one minor weakness in a test's unused success branch."
  }
}
```

</details>
