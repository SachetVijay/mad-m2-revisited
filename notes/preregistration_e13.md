# Pre-registration: E13 (the verifier masks of E10 on fresh questions)

Written 2026-12-22, before any E13 debate was generated. Everything below is fixed now. Results are reported whatever they are.

## Why

E10 (`notes/preregistration_e9_e10.md`) found that masking with a maths verifier beats plain debate:
- **Step mask S:** +2.5 points [+1.3, +3.6].
- **Answer mask V:** +2.1 [+0.9, +3.3].

That was on the 1,493 maths questions of the old test split, which earlier parts of the project had already used (nothing was tuned on them). E13 asks whether the result holds on questions where no masked debate has ever been run.

## What is already known about these questions

- **The questions:** the 600 fresh MATH questions of the Select-or-Debate v3 test (`results/fresh/questions.json`, Part 6).
- **What was generated before this plan:**
  - the eight round-1 answers per question;
  - the plain-debate (MAD) round 2;
  - Qwen2.5-Math-PRM-7B step scores for round-1 answers 0–2.
- **Where they were used:** the v3 test, and in part as held-out questions in E8 and E9.
- **Known results on the 598 usable questions:** MAD 59.4%, vote of 8 (SC-8) 62.0%, both from those earlier runs. The vote of 8 being ahead of debate on MATH was itself a confirmed v3 result (A3).
- **What is new:** no debate with either mask has been run on any of these questions.

## Design (identical to E10)

- **Model and sampling:**
  - Qwen2.5-7B-Instruct, 4-bit AWQ, as in every earlier run on these questions.
  - Three round-2 samples per context, temperature 1.0, top-p 1.0, at most 4,096 output tokens.
  - The majority vote of the three is the answer.
- **Round-1 answers:** pool answers 0–2, the same ones the MAD run used.
- **Verifier and threshold:** the existing step scores (`results/fresh/out/prm.jsonl`). A step is bad when its score is below **0.5**, the same fixed threshold as E10. Nothing is tuned.
- **Masks** (defined in `madmm/e10.py`, reused by `madmm/e13.py`):
  - **V** hides any answer with a bad step.
  - **S** keeps each answer up to its first bad step, replaces the rest with the E10 note, and hides answers whose first step is bad.
  - If every answer is hidden, the agent gets the plain chain-of-thought prompt.
- **What is generated:** only contexts that a mask changes. Elsewhere the context is identical to MAD's, so MAD's record is used.
- **Questions:**
  - 598 of the 600. Two are excluded by E10's rule, because their verifier scores do not line up with the answer's steps.
  - A mask changes the context on 345 questions, which gives 690 jobs (V and S).
- **Where it runs:** two Kaggle T4 GPUs. The MAD round on these questions ran on the 8 GB lab card, with the same model weights, quantization, prompts and vLLM version, so only the hardware differs.

## Hypotheses

**Primary tests, as in E10.** Holm correction over the three, α = 0.05.

| | Test | Expected direction |
|---|---|---|
| H1 (primary) | S − MAD | S higher |
| H2 | S − V | none stated (two-sided) |
| H3 | V − MAD | V higher |

H1 and H3 are confirmed only if the Holm-corrected p is below 0.05 *and* the difference has the stated sign.

**Secondary test.** Pre-registered, reported without correction.
- **H4:** S − SC-8, two-sided.
- It answers the question E10 left open: does masked debate beat a plain vote of 8, not just plain debate? (E10: +1.3 [0.0, +2.7], p = 0.07.)

**Reported but not tested:**
- accuracy and tokens per question for a single answer, the vote of 8, the verifier picking one of the three answers, MAD, V and S;
- V − SC-8, MAD − SC-8, verifier pick − MAD, and S − verifier pick.

## Statistics

The same code as E10 (`madmm.e10.paired`):
- a paired bootstrap 95% interval (10,000 resamples of questions, seed 0);
- an exact McNemar test (binomial test on the questions only one method gets right);
- Holm's step-down correction over H1–H3.

**Missing records.** If a masked debate is missing or empty for a question after generation, that question is dropped from every method. The number dropped is reported.

## What we expect

On the MATH questions of E10, the masks gained more than on the maths average:

| Method | E10 MATH accuracy | vs MAD |
|---|---|---|
| MAD | 55.8% | |
| V | 60.9% | +5.1 |
| S | 59.8% | +4.0 |
| SC-8 | 60.1% | |

We therefore expect H1 and H3 to hold, with gains of roughly 2 to 5 points. For H4, we expect no clear difference between S and the vote of 8, because the vote of 8 is already 2.6 points ahead of MAD on these questions.

## Frozen files

Committed with this plan before any E13 debate. SHA-256, first 16 hex digits. The jobs file is not in git; it can be rebuilt with `python -m madmm.e13 build`.

| File | SHA-256 (first 16) |
|---|---|
| `results/e13/contexts.json` | `f3da91817b48b5ad` |
| `results/e13/jobs.jsonl` | `42099ac61237a296` |

Code: `madmm/e13.py` (build and evaluation) and `madmm/e10.py` (masks and statistics), at this commit.
