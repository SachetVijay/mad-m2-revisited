# Does hiding wrong answers make multi-agent debate better?

**Reproducing and testing MAD-M² (ICLR 2026), and a cheaper alternative**

FML course project, December 2026

---

## Summary

MAD-M² ("Multi-Agent Debate with Memory Masking") changes multi-agent debate in one way. Before the second round, it hides first-round answers it thinks are wrong. We reproduced the paper, re-tested it on full benchmark sets, measured why it works or does not, and built a different method on the same idea.

1. **It reproduces, but the gain does not hold up.**
   - **Paper's protocol.** Five samples of 100 questions per benchmark. Our debate numbers match the paper's Table 1 to within about one standard deviation.
   - **Full sets.** On all 2,867 questions, neither masking variant beats plain debate: −0.5 points [−1.2, +0.3] for M²(S) and −0.9 [−2.1, +0.2] for M²(O).
   - **Second model.** The same holds on Llama-3.1-8B.
2. **The paper's assumption has the wrong shape.** We measured how a second-round agent reacts to *c* correct and *e* wrong answers.
   - **One correct answer is almost enough.** It takes accuracy on hard questions from 51% to 98%.
   - **Wrong answers mostly dilute correct ones.** The paper's formula, e^(−αe), fits worse than a simple logistic model (held-out log loss 0.574 vs 0.431).
3. **Masking needs a much better detector than the paper uses.** To gain 2 points, a mask has to hide wrong answers about 25 percentage points more often than right ones.
   - **The paper's signals fall short.** They are worth 1.5 to 2.1 points at best, inside the noise.
   - **Stronger signals clear the bar.** Agreement between samples, program checks and a maths verifier would be worth 4.7 to 5 points.
4. **A good detector is better used to skip the debate.** Our method, Select-or-Debate, stops, picks an answer, or debates with only the answers it trusts.
   - **Against the paper.** It beats both MAD-M² variants by about 2 points (Holm p < 0.01).
   - **Against debate.** It ties plain debate (+1.0 points, p = 0.08).
   - **Cheap version.** It matches debate with 40% fewer tokens, and does the same on Llama with thresholds tuned only on Qwen.

---

## Part 1. The paper and our questions

**How MAD works.** Three agents answer a question. In round 2, each agent reads all three answers and answers again. The final answer is the majority vote.

**What MAD-M² adds.** Before round 2 it removes some of the first-round answers. There are two versions:

- **M²(O), objective.** Each answer is scored by the model's own token confidence, and answers above the median are kept. In the official code the score is exp(mean log-probability of the top-ranked token). With three answers, this keeps only the most confident one.
- **M²(S), subjective.** The model is asked whether each answer is correct. YES and NOT SURE are kept. Each check is a full extra reasoning pass.

**The theory.** The paper's Assumption 2.1 says that an agent shown *e* wrong answers is right with probability e^(−αe). If that is true, fewer wrong answers always means higher accuracy.

**The evidence.** Table 1 reports results on five 100-question samples per benchmark. M²(S) is ahead of MAD by 0.6 points on MMLU-Pro and 1.2 on MATH, level on AIME 24, and behind on AIME 25 and GSM8K. The spread between samples is 1 to 6 points.

We asked four questions:

1. Does it reproduce with the same prompts, grader and question samples?
2. Does it hold on the full benchmark sets, with confidence intervals and baselines at the same cost?
3. Is Assumption 2.1 right?
4. Can the idea behind it be used better?

---

## Part 2. Reproducing the paper

### Setup

| Item | Detail |
|---|---|
| Main model | Qwen2.5-7B-Instruct, 4-bit AWQ |
| Second model | Llama-3.1-8B-Instruct, 4-bit AWQ (499 test questions) |
| Verifier | Qwen2.5-Math-PRM-7B (maths only) |
| Sampling | temperature 1.0, top-p 1.0, up to 4,096 output tokens |
| Questions | GSM8K 1,319 · MATH 488 · MMLU-Pro 1,000 · AIME 24/25 60 · JEEBench 515 |
| Split | 567 questions for tuning, 2,300 for testing (hash split, fixed in advance) |
| Code | the official repository's prompts, answer parser and grader, unchanged |
| Compute | Kaggle 2× T4, five sessions, 22 hours in total; a lab PC with an RTX 3050 (8 GB) |

We wrote down the hypotheses and the main comparisons before any test-split run (`notes/preregistration.md`).

### One shared pool of answers

We generated eight answers per question once. Round 1 of every debate method uses answers 0 to 2 from that pool, and every round-2 context is built from these saved answers. So all methods start from exactly the same first round and differ only in what they keep, which makes paired comparisons exact.

![F1](figures/F1_pipeline.png)

### Results under the paper's protocol

Accuracy in %, mean ± standard deviation over the paper's five 100-question seeds. Paper values in brackets.

| Method | MMLU-Pro | MATH | GSM8K |
|---|---|---|---|
| MAD | 42.6 ± 3.6 (43.0 ± 2.2) | 54.4 ± 4.0 (55.6 ± 3.7) | 91.2 ± 2.9 (91.8 ± 2.4) |
| M²(S) | 43.0 ± 4.3 (43.6 ± 2.3) | 54.2 ± 2.9 (56.8 ± 2.1) | 90.8 ± 2.9 (89.0 ± 4.0) |
| M²(O) | 42.0 ± 3.0 (42.4 ± 5.3) | 54.6 ± 3.1 (54.2 ± 2.6) | 90.8 ± 1.2 (89.0 ± 2.0) |
| CoT (single agent) | 33.4 ± 5.4 (36.0 ± 6.3) | 48.6 ± 4.3 (49.2 ± 3.8) | 76.4 ± 3.6 (64.8 ± 5.4) |
| CoT-SC (vote of 6) | 35.8 ± 3.1 (39.2 ± 4.0) | 57.8 ± 3.8 (58.0 ± 1.0) | 91.4 ± 2.1 (83.6 ± 3.9) |

**The debate rows match.** All are within about one standard deviation.

**The single-agent GSM8K rows do not.** Ours are 8 to 12 points higher, about two standard deviations. We ruled out three causes:
- **The parser and grader.** They are the repository's own and score 100% on the gold answers.
- **Quantization.** It does not explain the gap; see Part 3.
- **The token cap.** It does not explain it either.

We could not recover the paper's single-agent settings from the code. AIME has 30 questions per year, too few to compare.

---

## Part 3. Checking it at full scale

### Accuracy on all 2,867 questions

The table gives accuracy [95% bootstrap CI] and measured tokens per question, input plus output. SC-8 (a vote over 8 answers) and the confidence-weighted vote are baselines the paper does not report.

| Method | Accuracy | Tokens per question |
|---|---|---|
| CoT (single answer) | 54.9 [53.2, 56.8] | 544 |
| CoT-SC (vote of 6) | 64.0 [62.2, 65.7] | 3,254 |
| Confidence-weighted vote of 6 | 64.0 [62.3, 65.8] | 3,254 |
| SC-8 (vote of 8) | 65.2 [63.5, 66.9] | 4,339 |
| **MAD** | **66.7 [64.9, 68.4]** | 6,706 |
| M²(S) | 66.2 [64.5, 68.0] | 8,053 |
| M²(O) | 65.7 [64.0, 67.5] | 4,604 |

Paired differences (McNemar test, Holm-corrected over the pre-registered set):

| Comparison | Difference, points [95% CI] | Holm p |
|---|---|---|
| M²(S) − MAD | −0.5 [−1.2, +0.3] | 0.25 |
| M²(O) − MAD | −0.9 [−2.1, +0.2] | 0.24 |
| M²(S) − CoT-SC | +2.2 [+1.1, +3.4] | 0.001 |
| M²(O) − CoT-SC | +1.7 [+0.5, +3.0] | 0.02 |

**Masking vs debate.** Masking does not beat plain debate.

**Debate vs voting.** Debate beats a vote of 6 by 2.7 points [+1.5, +3.8], but uses twice the tokens. A vote of 8 is 1.5 points behind debate at 65% of its tokens.

**Cost.** M²(S) is the most expensive method and not the most accurate.

![F4](figures/F4_acc_tokens.png)

### MMLU-Pro answers in the wrong format

15.6% of first-round MMLU-Pro answers fail the official parser. The repository never tells the model to answer with the option letter, so the model often writes the option text instead. For example, it answers "Lisa 2" when the option is G, and the grader marks this wrong.

We mapped option text back to its letter, using an exact match after normalisation, otherwise a unique containment match. This recovered 14.1% of answers; 1.6% stayed unmapped.

| Method | Official grading | Option text mapped to letter |
|---|---|---|
| CoT | 35.7 | 44.5 |
| SC-8 | 38.5 | 48.9 |
| MAD | 44.8 | 52.5 |
| M²(S) | 44.5 | 52.6 |
| M²(O) | 42.8 | 50.6 |

**Every method gains 8 to 10 points.** The ranking does not change.

**Debate's lead shrinks.** Its lead over SC-8 on MMLU-Pro drops from 6.3 to 3.6 points, because part of that lead was debate fixing the answer format.

### What round 2 changes

![F5](figures/F5_flips.png)

We counted questions where the majority answer changes between rounds:

| Method | Wrong → right | Right → wrong | Net fixed |
|---|---|---|---|
| MAD | 270 | 63 | +207 |
| M²(S) | 260 | 66 | +194 |
| M²(O) | 282 | 102 | +180 |

**M²(O) breaks the most answers.** Its median rule often keeps a single answer, and when that answer is wrong all three agents follow it.

### Quantization check

We compared full-precision Qwen2.5-7B-Instruct (fp16, two GPUs) with the 4-bit model on 100 GSM8K test questions × 8 answers, with identical sampling:
- **Single-sample accuracy:** 63.7% at full precision vs 69.2% for 4-bit (−5.5 points [−10.4, −0.5]).
- **Vote of 8:** 80.0% vs 83.0%, not significant.

Quantization does not lower our numbers.

---

## Part 4. Why masking does not help

### How agents react to right and wrong answers

Assumption 2.1 is a claim about how a second-round agent responds to the answers it is shown, so we measured that directly.

**Questions.** 200 hard questions, where 3 to 5 of the 8 pool answers are correct, plus 400 others with at least one right and one wrong answer.

**Setup.** We showed an agent exactly *c* correct and *e* wrong first-round answers taken from the pool. This used 3,000 requests with 2 samples each.

![F2](figures/F2_surface.png)

- **One correct answer is almost enough.** It takes accuracy from 51% to 98%.
- **Wrong answers on their own hurt.** They bring accuracy down to 37–39%, below solving from scratch (51%).
- **Agreeing wrong answers hurt more.** When the wrong answers agree with each other, accuracy is 42.5%, against 50.1% when they differ.
- **A wrong answer next to a correct one does little damage.** In a logistic model, the interaction term is −0.86 [−1.10, −0.63], while wrong answers on their own count for only 0.17 [0.01, 0.32]. Wrong answers hurt mostly by diluting the correct ones.
- **The paper's formula misses at both ends.** It predicts 100% when no wrong answers are shown (we measured 97.2%), and 46% for 1 right + 2 wrong (we measured 70%).

Held-out fit, 5 folds grouped by question:

| Model | Log loss | Brier score |
|---|---|---|
| Assumption 2.1, e^(−αe), α = 0.385 | 0.574 | 0.167 |
| Logistic in c, e and c × e, offset by the question's difficulty | 0.440 | 0.142 |
| Same, with a free slope on difficulty (used below) | **0.431** | **0.139** |

**Checking the fitted surface against real debates.** On the test split it predicts MAD at 66.6% (measured 67.4%), M²(O) at 66.1% (66.3%) and M²(S) at 68.1% (66.5%).

Its resolution is about ±2 points. That is good enough to compare detectors but not to settle 1-point differences, so every policy we picked with it was then run for real.

### The ceiling: a perfect mask

An oracle mask keeps exactly the correct first-round answers. We ran it on the 976 questions where round 1 is mixed (1 or 2 of 3 agents right).

| Method | 1 of 3 right | 2 of 3 right | All mixed |
|---|---|---|---|
| M²(O) | 58.5 | 87.1 | 74.9 |
| M²(S) | 59.2 | 93.0 | 78.6 |
| SC-8 | 55.4 | 95.3 | 78.3 |
| MAD | 61.6 | 92.1 | 79.1 |
| Oracle mask | 96.4 | 99.3 | 98.1 |

**The ceiling.** Over all 2,867 questions, the oracle is worth +6.45 points over MAD. The real masks get none of it.

### Which signals can tell right from wrong

A mask needs to separate right and wrong answers *to the same question*, so we report within-question AUROC. This is the chance that a correct answer scores higher than a wrong answer to the same question; 0.5 is a coin flip. The scores are for first-round answers on the test split.

| Signal | Within-question AUROC |
|---|---|
| Ask "is it correct?" (M²(S)) | 0.639 |
| Token confidence (M²(O)) | 0.640 |
| Mean token confidence | 0.678 |
| P(True) probe | 0.738 |
| Agreement with the other samples | 0.847 |
| Logistic combiner of all signals | 0.865 |
| Program check, maths only | 0.898 |
| Maths verifier (Qwen2.5-Math-PRM-7B, lowest step score), maths only | **0.906** |

**The verifier is the best single-pass signal.** It reads one answer and needs no extra samples. We loaded the model's backbone and score head directly, because its own code fails on the current transformers library. It covers maths questions only and was not used in the Select-or-Debate runs in Part 5, which were fixed before it was available.

### Break-even

We passed a detector through the fitted surface. The detector hides a share *t* of wrong answers and a share *r* of right ones, and we computed predicted accuracy for every (t, r).

![F3](figures/F3_breakeven.png)

- **Tying debate** needs t > r.
- **Gaining 2 points** needs t ≈ r + 0.25.
- **Best predicted gain at each detector's best threshold:**

| Detector | Predicted gain over MAD |
|---|---|
| Token confidence (M²(O)) | +1.5 |
| Ask "is it correct?" (M²(S)) | +2.1 |
| P(True) probe | +2.8 |
| Agreement with other samples | +4.7 |
| Maths verifier (PRM) | +4.7 |
| Program check | +4.8 |
| Combiner | +5.0 |
| Oracle | +6.4 |

These are upper bounds, because the threshold is picked on the test split.

**The paper's signals.** They land just above the tie line, inside the ±2-point resolution. That fits the null result in Part 3.

**Better signals.** These are agreement, program checks, the combiner and the verifier. Most of them need extra samples or extra programs.

---

## Part 5. Select-or-Debate

### The method

If a detector is good enough to mask with, it can often tell us that no debate is needed. Select-or-Debate scores the three first-round answers with a learned combiner, then:

1. **Stop.** If all three agree and the top score is at least t_stop, return that answer.
2. **Select.** Otherwise, if the top score is at least t_sel, return the top answer.
3. **Resolve.** If even the top score is below t_keep, draw three fresh answers. When this step is turned off, it debates with all three instead.
4. **Debate.** Otherwise, run round 2 with only the answers scoring at least t_keep. The strongest dissenting answer can be added if it scores at least t_dis.

The final answer is a vote over both rounds, weighted by the scores.

**Two combiners:**
- **free:** token-confidence signals and agreement among the three answers. It needs no extra model calls.
- **full:** free plus a P(True) probe and three short programs on maths questions.

**Choosing thresholds.** We searched 1,440 policies through the fitted surface, using only the 567 tuning questions. Two policies were fixed before any test run:
- **Full:** best accuracy at MAD's cost. t_stop 0.6, t_sel 0.7, t_keep 0.1.
- **Cheap:** best accuracy at 60% of MAD's cost. t_stop 0.8, t_keep 0.3, t_dis 0.05, resolve on.

**What the full policy does on test questions.** It stops on 41%, selects on 19% and debates on 39%, so 60% of questions get no debate.

### Results (real runs, 2,300 test questions)

| Method | Accuracy [95% CI] | Tokens per question | Difference from MAD |
|---|---|---|---|
| MAD | 67.4 [65.6, 69.3] | 6,631 | – |
| M²(S) | 66.5 | 7,987 | −0.9 [−1.7, −0.1] |
| M²(O) | 66.3 | 4,565 | −1.1 [−2.4, +0.2] |
| SC-8 | 65.9 | 4,302 | −1.5 [−2.9, −0.2] |
| Confidence-weighted vote of 6 | 64.3 | 3,228 | −3.0 [−4.4, −1.7] |
| **Select-or-Debate, full** | **68.3 [66.5, 70.3]** | 6,114 | +1.0 [−0.0, +2.0], p = 0.08 |
| **Select-or-Debate, cheap** | **67.3 [65.4, 69.3]** | **3,972** | −0.0 [−1.2, +1.1] |

Pre-registered comparisons, Holm-corrected over six:

| Comparison | Difference, points [95% CI] | Holm p |
|---|---|---|
| Full vs confidence-weighted vote | +4.0 [+2.7, +5.3] | 1e-8 |
| Full vs M²(S) | +1.9 [+0.7, +3.0] | 0.006 |
| Full vs M²(O) | +2.1 [+0.8, +3.4] | 0.006 |
| Cheap vs confidence-weighted vote | +3.0 [+1.9, +4.2] | 3e-6 |
| Cheap vs M²(S) | +0.9 [−0.3, +2.1] | 0.24 |
| Cheap vs M²(O) | +1.1 [−0.2, +2.4] | 0.24 |

**Not planned in advance.** The cheap version beats SC-8 by 1.5 points [+0.4, +2.6] while using fewer tokens.

### What matters inside the method

Ablations reuse the same runs and change one part at a time.

| Change | Full | Cheap |
|---|---|---|
| Vote on round 2 only | −0.7 | −0.8 |
| Unweighted vote over both rounds | −1.3 | −1.3 |
| Show all three answers with confidence tags instead of hiding any (round-2 vote) | −0.4 | – |

The weighted vote over both rounds is the part that matters. Showing answers with confidence tags works about as well as hiding them.

### Caveats

- **Against debate.** The gain is +1.0 points, p = 0.08, which is not significant.
- **Prediction vs measurement.** The surface predicted +1.7 for the full policy with round-2-only voting, and we measured +0.3. That is inside the surface's ±2-point resolution.
- **Lenient MMLU-Pro grading.**
  - **The gains shrink.** The full policy's gain over MAD drops to +0.4 [−0.6, +1.5], and the cheap version moves to −1.2 [−2.3, −0.0].
  - **Why:** the combiner was trained on the official grades, so it learned that option-text answers are "wrong". Routing those answers to debate, which repairs the format, is part of its gain under official grading.

---

## Part 6. Stress tests

### Persuasive wrong answers (Qwen, 473 test questions)

We replaced one first-round answer with a fluent, confident wrong solution that argues for a specific wrong answer. 473 of the 500 generated solutions ended on their target answer.

| Method | Clean → with planted answer | Change, points [95% CI] | Planted answer kept |
|---|---|---|---|
| MAD | 60.9 → 42.5 | −18.4 [−22.2, −14.8] | 100% |
| M²(O), as in the paper | 57.9 → 46.5 | −11.4 [−14.8, −8.2] | 34.5% |
| M²(O), scored by the receiving agent | 57.7 → 49.5 | −8.2 [−11.2, −5.3] | 18.8% |
| M²(S) | 59.0 → 47.6 | −11.4 [−14.8, −8.2] | 61.1% |

Masking helps under this attack, but not because it catches the planted answer:
- **M²(O), as in the paper,** keeps the planted answer about a third of the time, which is what keeping one answer in three at random would do.
- **M²(S)** keeps it 61% of the time; it is more robust only because it hides other answers.
- **Scoring each answer under the receiving agent,** instead of the one that wrote it, is the most robust variant.

### JEEBench with negative marking (515 questions)

| Method | Accuracy (partial credit) | Marks on 2022–23 papers |
|---|---|---|
| CoT | 28.7 | 33 |
| SC-8 | 32.9 | 38 |
| MAD | 30.7 | 29 |
| M²(O) | 31.7 | 46 |
| M²(S) | 33.4 | 48 |

M²(S) − MAD is +2.7 points [+0.2, +5.2] (p = 0.04 before correction, 28 vs 14 discordant questions). This is the only clean benchmark where masking beats debate. It would not survive a correction for the number of benchmarks we tested.

**When to skip a question.** JEE takes marks off for wrong answers, so skipping can pay. We tuned a skip threshold on the 2016–21 papers and scored the 2022–23 papers (139 questions, 77 of them negatively marked).

![F6](figures/F6_jee_abstain.png)

- **The JEEBench authors' rule** (vote share over 8 answers) gains marks on 2016–21 but loses on 2022–23: 38 → 32 marks, −6 [−24, +11].
- **Our detector** separates right from wrong better (AUROC 0.68 vs 0.56) and gains 5 marks: 38 → 43, [−12, +22].
- **Its tuned threshold.** For single-choice questions it is 0.26, close to the 0.25 break-even that +3/−1 marking implies.
- **None of these differences is significant.** There are too few test questions.

### Second model: Llama-3.1-8B-Instruct (499 test questions)

| Method | Accuracy | Tokens per question |
|---|---|---|
| CoT | 44.7 | 885 |
| CoT-SC (vote of 6) | 57.7 | 4,965 |
| SC-8 | **60.5** | 6,538 |
| MAD | 57.3 | 10,831 |
| M²(S) | 56.3 | 13,492 |
| M²(O) | 55.9 | 5,737 |
| Select-or-Debate, cheap (Qwen thresholds) | 57.5 | 6,316 |
| Select-or-Debate, full-accuracy free combiner (Qwen thresholds) | 57.1 | 9,253 |

**Masking.** It again does not beat debate: −1.0 [−3.8, +1.8] for M²(S), −1.4 [−4.6, +1.6] for M²(O).

**Debate vs voting.** On Llama, debate does not beat voting: SC-8 is 3.2 points ahead of MAD at 60% of its tokens.

**Moving the detector across models.** The Qwen-trained combiner applied to Llama's raw scores fails, with within-question AUROC 0.632, below agreement alone (0.734). Llama's token log-probabilities sit on a different scale: mean log-probability is −1.8 against −0.28 for Qwen.
- **The fix.** We mapped each Llama feature onto Qwen's distribution by rank, using no Llama labels. This brings AUROC to 0.734, with sensible calibration.
- **Reference.** A combiner retrained on Llama reaches 0.776.
- **Fixed in advance.** We chose this fix before running any policy.

**Select-or-Debate on Llama.** With Qwen's thresholds unchanged, the cheap version ties MAD (+0.2 [−2.8, +3.2]) at 58% of its tokens. It is 3.0 points [−5.6, −0.4] behind SC-8. A policy that decides when to debate cannot win on a model where debating is not worth it.

---

## Part 7. Conclusions, limitations and next steps

### What we found

1. **Reproduction.** MAD-M² reproduces under its own protocol, but the gain disappears on the full benchmark sets and on a second model.
2. **The assumption.** Assumption 2.1 has the wrong shape. One correct answer nearly decides the outcome, and wrong answers mainly dilute correct ones.
3. **Detector quality.** Masking only pays with a detector that hides wrong answers about 25 points more often than right ones. The paper's signals are far from that; agreement, program checks and a maths verifier come close.
4. **Our method.** A good detector is better used to decide whether to debate. Select-or-Debate beats both MAD-M² variants by about 2 points, ties plain debate, and in its cheap form does so with 40% fewer tokens.

### Limitations

- **Models.** There is one main model (Qwen2.5-7B), and both models are 4-bit. The full-precision check covers only 100 GSM8K questions.
- **Token cap.** We capped outputs at 4,096 tokens; the paper allowed 24,064. 133 of 3,992 Llama answers hit the cap; Qwen almost never did.
- **Shared pool.** Round 1 comes from a shared pool rather than fresh samples per method. It matches the paper's sampling distribution but not its exact samples.
- **Surface resolution.** The fitted surface resolves about ±2 points; only the real runs in Part 5 count as evidence.
- **Contamination.** GSM8K, MATH and MMLU-Pro are public and may have been seen in training. This may relate to the unexplained GSM8K single-agent gap.
- **Small sets.** AIME (60 questions) and the JEE test years (139 questions) are too small to separate methods.
- **Grading sensitivity.** The Select-or-Debate margin over MAD depends on how MMLU-Pro option-text answers are graded.

### Next steps

- **Add the maths verifier to Select-or-Debate.** It is the best single-pass signal we tested (0.906).
- **Retrain the combiner on lenient MMLU-Pro grades.**
- **Test larger models,** where debate may beat voting by more.
- **Keep the correct steps of a partly wrong answer** instead of hiding all of it.

---

## Appendix: reproducibility

**Code.**
- `madmm/` holds all code. The official prompts, parser and grader are vendored unchanged in `madmm/ref_src/`.
- The engine is vLLM 0.33.0. Every run writes resumable JSONL checkpoints.

**Compute.**
- **Kaggle, 2× T4:** five sessions of 136, 539, 480, 134 and 41 minutes (22.2 hours). They ran the answer pool; debate replays, grid and oracle; the Llama debates with P(True) and programs; the Llama Select-or-Debate contexts with the fp16 check; and the maths verifier.
- **Lab PC, RTX 3050:** the JEEBench runs, the injection test, the Llama pool and the 1,457 Select-or-Debate requests on Qwen (125 minutes).

**Files.**
- Tables: `results/*/*.md`
- Figures: `report/figures/` (regenerate with `python -m madmm.figures report/figures`)
- Slides: `report/slides/MAD-M2_project.pptx`, built by `report/deck/build_deck.js` from `report/deck/data.json`, which `report/deck/deck_data.py` reads from the result tables.
- Day-by-day log: `notes/progress.md`

**Pipeline:**

```
python -m madmm.build_jobs pool                                          # 8-answer pool jobs
python -m madmm.build_round2 stage1 'results/main/pool/*.jsonl' <jobs>   # MAD, M2(O), M2(S) checks
python -m madmm.build_round2 stage2 <pool> <checks> <jobs>               # M2(S) round 2
python -m madmm.build_e3e4 <pool> <jobs>                                 # grid and oracle
python -m madmm.build_e5 ptrue|program ...                               # extra detector signals
python -m madmm.prm build kaggle/code_ds/jobs/prm.jsonl                  # maths verifier jobs
python -m madmm.run_programs <program_out> <scratch> results/e5/prog_outputs.json
python -m madmm.report_e2 results/main                                   # Parts 2-3 tables
python -m madmm.analyze_e3e4 results/main 'results/e2/out/e3e4/*.jsonl' results/main/e3_meta.json results/main/e3e4_tables.md
python -m madmm.e5_detectors results/e5                                  # detector table, break-even
python -m madmm.e6_policy search results/e6 && python -m madmm.e6_policy jobs results/e6 <jobs>
python -m madmm.e6_eval results/e6 'results/e6/out/*.jsonl' results/e6/e6_real.md
python -m madmm.mmlu_lenient results/e6/mmlu_lenient.md
python -m madmm.analyze_e7 results/e7 results/e7/e7_injection.md
python -m madmm.report_jee ... && python -m madmm.jee_abstain results/jee results/jee
python -m madmm.llama_transfer offline|eval results/llama/sod ...
python -m madmm.fullprec results/fullprec/fp16.jsonl results/fullprec/fullprec.md
python -m madmm.figures report/figures
python report/deck/deck_data.py && node report/deck/build_deck.js
```
