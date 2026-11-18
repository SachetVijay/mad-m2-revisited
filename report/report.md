# Does masking memories make multi-agent debate better? A reproduction and audit of MAD-M², and a Select-or-Debate alternative

*FML course project · reproduction of "Multi-Agent Debate with Memory Masking" (MAD-M², ICLR 2026) · December 2026*

## 1. Claims

**What reproduced.** Under the paper's own protocol (seeds 41–45, 100 questions per seed), our runs of MAD, M²(S) and M²(O) match Table 1 within about one seed standard deviation on MMLU-Pro, MATH and GSM8K.

**What did not.** On the full benchmark sets (2,867 questions), neither masking variant beats plain debate.
- M²(S) − MAD = −0.5 pp [−1.2, +0.3] and M²(O) − MAD = −0.9 pp [−2.1, +0.2], both non-significant after Holm correction.
- The paper's gains are within the noise of 100-question subsets.
- The same null result holds on a second model family (Llama-3.1-8B) and on JEEBench.

The paper's Assumption 2.1 (accuracy decays as e^(−αe) in the number of wrong memories) fits our measured response surface worse than a logistic model. Held-out log loss is 0.574 vs 0.431.

**What we added.**
1. **A measured response surface.** Accuracy of a second-round agent shown *c* correct and *e* wrong memories.
2. **A break-even analysis.** It gives how good a detector must be before masking can beat debate. The single-pass signals M² uses fall just short of it.
3. **Select-or-Debate (SoD).** A policy that stops, selects, or debates with a learned keep-set.
   - **Pre-registered comparisons.** SoD beats both M² variants (+1.9 and +2.1 pp, Holm p < 0.01) and the confidence-weighted vote (+4.0 pp).
   - **Against MAD.** It ties MAD (+1.0 pp [−0.0, +2.0], p = 0.08); a cheap variant ties MAD at 60% of its tokens. The cheap result also holds on Llama with thresholds tuned only on Qwen.
4. **Stress tests.** Injected persuasive errors, JEE negative marking, a second model, and a full-precision check.

## 2. The paper

MAD runs three agents for two rounds. In round 2, each agent sees all round-1 answers ("memories") and answers again, and the final answer is a majority vote. MAD-M² removes some memories before round 2:
- **M²(O), objective.** Keeps memories whose "perplexity" is above the median. In the official code this is exp(mean log-prob of the *rank-1* token), so in practice it keeps the single most confident of the three.
- **M²(S), subjective.** Asks a YES / NO / NOT SURE question about each memory and keeps YES and NOT SURE.

The theory rests on Assumption 2.1: an agent's accuracy falls as e^(−αe) with *e* wrong memories in context. Under it, removing wrong memories can only help. Table 1 averages five 100-question subsets per benchmark. In it, M²(S) beats MAD on MMLU-Pro (+0.6 pp) and MATH (+1.2 pp), ties it on AIME 24, and trails it on AIME 25 and GSM8K (−2.8 pp). The gains are smaller than the subsets' seed standard deviations (1–6 pp).

## 3. Reproduction under the paper's protocol

Qwen2.5-7B-Instruct (AWQ 4-bit), temperature 1.0, the official repository's prompts, parser and grader vendored unchanged, seeds 41–45 × 100 questions. Accuracy is mean ± std over seeds, paper value in parentheses.

| Method | MMLU-Pro | MATH | GSM8K |
|---|---|---|---|
| CoT | 33.4 ± 5.4 (36.0 ± 6.3) | 48.6 ± 4.3 (49.2 ± 3.8) | 76.4 ± 3.6 (64.8 ± 5.4) |
| CoT-SC (6) | 35.8 ± 3.1 (39.2 ± 4.0) | 57.8 ± 3.8 (58.0 ± 1.0) | 91.4 ± 2.1 (83.6 ± 3.9) |
| MAD | 42.6 ± 3.6 (43.0 ± 2.2) | 54.4 ± 4.0 (55.6 ± 3.7) | 91.2 ± 2.9 (91.8 ± 2.4) |
| M²(S) | 43.0 ± 4.3 (43.6 ± 2.3) | 54.2 ± 2.9 (56.8 ± 2.1) | 90.8 ± 2.9 (89.0 ± 4.0) |
| M²(O) | 42.0 ± 3.0 (42.4 ± 5.3) | 54.6 ± 3.1 (54.2 ± 2.6) | 90.8 ± 1.2 (89.0 ± 2.0) |

The debate methods match. Our GSM8K CoT and CoT-SC are 8–12 pp *higher* than the paper's, more than two standard deviations. Possible causes:
- Our parser and grader are the repository's own and score 100% on gold answers.
- Neither quantization nor the token cap explains it (§4.6).
- We cannot recover the paper's single-agent configuration from the code. The gap narrows debate's apparent advantage over voting on GSM8K.

AIME (30 questions per year) is too small to compare; both runs score 3–17%.

**Implementation note.** All methods replay one shared pool (F1). Each question gets 8 chain-of-thought samples once; debate round 1 is samples 0–2, and every round-2 context is built from those saved samples. Methods therefore differ only in what they keep, and paired comparisons are exact.

![F1](figures/F1_pipeline.png)

## 4. Audit

### 4.1 Full sets, intervals, and the two missing baselines

Full core set: GSM8K 1,319, MATH 488, MMLU-Pro 1,000, AIME 60, total 2,867 questions. The table gives accuracy [95% bootstrap CI] and measured tokens per question (input + output).

Two baselines are added that the paper does not report:
- **SC-8**, an 8-sample vote at roughly MAD's cost.
- **CW-vote(6)**, a confidence-weighted vote.

| Method | Pooled accuracy | Tokens / q |
|---|---|---|
| CoT | 54.9 [53.2, 56.8] | 544 |
| CoT-SC (6) | 64.0 [62.2, 65.7] | 3,254 |
| CW-vote (6) | 64.0 [62.3, 65.8] | 3,254 |
| SC-8 | 65.2 [63.5, 66.9] | 4,339 |
| **MAD** | **66.7 [64.9, 68.4]** | 6,706 |
| M²(S) | 66.2 [64.5, 68.0] | 8,053 |
| M²(O) | 65.7 [64.0, 67.5] | 4,604 |

Paired differences, with McNemar p-values Holm-corrected over the pre-registered set:

| Comparison | Δ (pp) [95% CI] | Holm p |
|---|---|---|
| M²(S) − MAD | −0.5 [−1.2, +0.3] | 0.25 |
| M²(O) − MAD | −0.9 [−2.1, +0.2] | 0.24 |
| M²(S) − CoT-SC | +2.2 [+1.1, +3.4] | 0.001 |
| M²(O) − CoT-SC | +1.7 [+0.5, +3.0] | 0.02 |

- **Debate vs voting.** Debate beats 6-sample voting by 2.7 pp [+1.5, +3.8] but costs twice the tokens. SC-8 comes within 1.5 pp of every debate variant at 65% of MAD's tokens.
- **M²(S) cost.** M²(S) is the most expensive method, because each YES/NO judgement is a full chain of thought.

### 4.2 Equal tokens

F4 puts every method on one accuracy-vs-tokens plot. At about 4–5k tokens, M²(O) and SC-8 are equivalent. MAD buys about 1.5 pp over SC-8 for 2.3k extra tokens. M²(S) is dominated.

### 4.3 Parse failures

- **MMLU-Pro.** 15.6% of first-round answers fail the repository's strict parser. The model writes the option's text ("Lisa 2") instead of its letter, because the repository never applies its own "answer with the option letter" prefix.
- **Other benchmarks.** GSM8K, MATH and AIME have essentially no parse failures. Truncations at our 4,096-token cap affect 6 of 22,936 first-round answers.

### 4.4 Flips

![F5](figures/F5_flips.png)

Round 2 mostly repairs rather than breaks. On Qwen, MAD's majority goes wrong→right on 270 questions and right→wrong on 63. M²(O) breaks the most (102). Its median rule often keeps only one memory, and when that memory is wrong the whole round follows it.

### 4.5 MMLU-Pro lenient regrade (sensitivity)

Mapping option text back to its letter (exact match after normalization, else a unique containment match) recovers 14.1% of answers; 1.6% stay unmapped.
- **Every method gains 8–10 pp.** For example, MAD 44.8 → 52.5 and SC-8 38.5 → 48.9.
- **The method ranking is unchanged.** Debate's lead over SC-8 on MMLU-Pro shrinks from 6.3 to 3.6 pp, because part of debate's advantage was repairing the answer format.

### 4.6 Quantization

Full-precision Qwen2.5-7B-Instruct (fp16, two GPUs) was compared with the AWQ model on 100 GSM8K test questions × 8 samples, with identical sampling. Single-sample accuracy is 63.7 vs 69.2 (fp16 − AWQ = −5.5 pp [−10.4, −0.5]); the SC-8 difference is not significant. Quantization does not depress our numbers.

## 5. The response surface

How a second-round agent responds to its memories is the quantity Assumption 2.1 models. We measured it directly:
- **Questions.** 200 contested questions (3–5 of 8 pool samples correct) and 400 others with at least one right and one wrong sample.
- **Grid.** We showed an agent exactly *c* correct and *e* wrong first-round answers drawn from the pool. Contested questions get every (c, e) with c + e ≤ 3; the others get (1, 0), (0, 1) and (1, 1).
- **Size.** 3,000 requests × 2 samples.

![F2](figures/F2_surface.png)

- **One correct memory is nearly decisive.** It lifts a contested question from 51% to 98%.
- **Wrong-only memories hurt.** They pull accuracy to 37–39%, below re-solving from scratch. Agreeing wrong memories hurt more than disagreeing ones (42.5% vs 50.1%).
- **Wrong memories mostly dilute correct ones.** In a logistic model, the interaction term carries most of their effect: b_ce = −0.86 [−1.10, −0.63], against b_e = 0.17 [0.01, 0.32] alone.
- **Assumption 2.1 misses at both ends.** It predicts 100% at e = 0 (measured 97.2%) and 46% at (1, 2) (measured 70%).

Held-out (5-fold, grouped by question) fit of candidate surfaces:

| Surface | Held-out log loss | Brier |
|---|---|---|
| Assumption 2.1, e^(−αe) (α = 0.385) | 0.574 | 0.167 |
| logit p_q + b_c c − b_e e + b_ce ce | 0.440 | 0.142 |
| … + free slope on logit p_q ("plan+bp", used below) | **0.431** | **0.139** |

**Validation against real debates.** On the test split, the fitted surface predicts MAD at 66.6% (measured 67.4%), M²(O) at 66.1% (66.3%) and M²(S) at 68.1% (66.5%). Its resolution is about ±2 pp, which is enough to rank detectors but not to settle 1-pp differences. Every policy chosen with it was therefore re-run for real (§7).

**Oracle masking (E4).** Keeping only the correct memories on the 976 mixed first rounds gives 98.1% vs MAD's 79.1%, a ceiling of +6.45 pp on the full set. Real masks recover none of it (M²(S) 78.6%, M²(O) 74.9% on those questions).

## 6. Detectors and the break-even

Every pool answer was scored with:
- the signals M² uses: verbal YES/NO, and repository perplexity;
- token log-prob statistics: mean log-prob, and DeepConf-style group confidence;
- P(True);
- agreement with the other samples;
- a sandboxed program-of-thought check (maths only);
- a logistic combiner of all of the above, trained on the calibration split.

A mask needs *within-question* discrimination: telling a question's right answers from its wrong ones. Pooled AUROC also rewards knowing which questions are easy.

| Signal (test split, 2,300 q × 8 answers) | Pooled AUROC | Within-question AUROC |
|---|---|---|
| verbal YES/NO (M²(S)) | 0.612 | 0.639 |
| repository perplexity (M²(O)) | 0.613 | 0.653 |
| mean token confidence | 0.637 | 0.676 |
| P(True) | 0.760 | 0.737 |
| agreement with other samples | 0.881 | 0.843 |
| program check (maths) | 0.911 | 0.890 |
| combiner | 0.939 | 0.862 (0.944 on maths) |

![F3](figures/F3_breakeven.png)

The break-even (F3) pushes the fitted surface through a detector that masks wrong answers at rate *t* and correct ones at rate *r*:
- **Thresholds.** Masking needs t > r just to tie MAD, and t ≈ r + 0.25 to gain 2 pp.
- **Single-pass signals.** M²'s signals at their best threshold reach at most +1.5 to +2.1 pp. That is an upper bound, since the threshold is chosen on test, and it sits inside the surface's ±2 pp resolution. This is consistent with M²'s null result.
- **Multi-sample signals.** Agreement, program checks and the combiner reach +4.7 to +5.0 pp (oracle +6.4), but they need extra samples or programs.

## 7. Select-or-Debate

The break-even says a good detector is worth more as a *router* than as a mask: when it is confident, the debate is redundant. SoD scores the three round-1 answers with a combiner, then:
1. **Stop.** If all three agree and the best score ≥ t_stop, return that answer.
2. **Select.** Else, if the best score ≥ t_sel, return the best answer.
3. **Resolve.** Else, if the best score < t_keep, draw three fresh samples, or debate with all three memories if resolve is off.
4. **Debate.** Otherwise, debate with the memories scoring ≥ t_keep, plus optionally the strongest dissenter if it scores ≥ t_dis.

The final answer is a confidence-weighted vote over both rounds.

There are two combiners:
- **free:** log-prob signals and agreement among the three answers; no extra model calls.
- **full:** free plus P(True) and three program checks.

Thresholds come from a 1,440-policy grid search through the fitted surface, on the calibration split only. Two policies were fixed in advance and then run for real on the test split:
- **SoD-full-acc:** best accuracy at MAD's tokens; t_stop 0.6, t_sel 0.7, t_keep 0.1.
- **SoD-free-cheap:** best accuracy at 60% of MAD's tokens; t_stop 0.8, t_keep 0.3, t_dis 0.05, resolve on.

| Test split, 2,300 q (real runs) | Accuracy | Tokens / q | Δ vs MAD (pp) |
|---|---|---|---|
| MAD | 67.4 [65.6, 69.3] | 6,631 | – |
| M²(S) | 66.5 | 7,987 | −0.9 [−1.7, −0.1] |
| M²(O) | 66.3 | 4,565 | −1.1 [−2.4, +0.2] |
| SC-8 | 65.9 | 4,302 | −1.5 [−2.9, −0.2] |
| CW-vote (6) | 64.3 | 3,228 | −3.0 [−4.4, −1.7] |
| **SoD-full-acc** | **68.3 [66.5, 70.3]** | 6,114 | +1.0 [−0.0, +2.0], p = 0.08 |
| **SoD-free-cheap** | **67.3 [65.4, 69.3]** | **3,972** | −0.0 [−1.2, +1.1] |

**Pre-registered comparisons 3–4** (Holm over six):

| Comparison | Δ (pp) [95% CI] | Holm p |
|---|---|---|
| SoD-full-acc vs CW-vote (6) | +4.0 [+2.7, +5.3] | 1e-8 |
| SoD-full-acc vs M²(S) | +1.9 [+0.7, +3.0] | 0.006 |
| SoD-full-acc vs M²(O) | +2.1 [+0.8, +3.4] | 0.006 |
| SoD-free-cheap vs CW-vote (6) | +3.0 [+1.9, +4.2] | 3e-6 |
| SoD-free-cheap vs M²(S) | +0.9 [−0.3, +2.1] | 0.24 |
| SoD-free-cheap vs M²(O) | +1.1 [−0.2, +2.4] | 0.24 |

Exploratory (not pre-registered): SoD-free-cheap beats SC-8 by +1.5 pp [+0.4, +2.6] with fewer tokens.

**Ablations** (same runs, different aggregation or context):

| Change | SoD-full-acc | SoD-free-cheap |
|---|---|---|
| vote over the last round only | −0.7 pp | −0.8 pp |
| plain (unweighted) vote over both rounds | −1.3 pp | −1.3 pp |
| show all three memories with confidence tags instead of masking (last-round vote) | −0.4 pp | – |

**Prediction vs measurement.** The surface predicted +1.7 pp for SoD-full-acc with last-round voting; the measured figure is +0.3, inside the ±2 pp resolution. The weighted vote over both rounds is what lifts it to +1.0.

**Sensitivity.** Under the MMLU-Pro lenient regrade, SoD-full-acc − MAD shrinks to +0.4 pp [−0.6, +1.5] and SoD-free-cheap − MAD becomes −1.2 pp [−2.3, −0.0]. The combiners were trained on strict labels, so they learned that option-text answers are "wrong". Under strict grading, part of SoD's edge on MMLU-Pro comes from routing those to debate, which repairs the format.

![F4](figures/F4_acc_tokens.png)

**Verdict.** SoD reliably matches debate for less compute and beats both M² variants. It does not significantly beat MAD.

## 8. Stress tests

### 8.1 Injected persuasive errors (Qwen, 473 test questions)

One first-round memory was replaced by a fluent wrong solution that argues for a target answer. 473 of 500 generated solutions parse to their target.

| Method | Clean → injected accuracy | Δ (pp) [95% CI] | Injected memory kept |
|---|---|---|---|
| MAD | 60.9 → 42.5 | −18.4 [−22.2, −14.8] | 100% |
| M²(O), sender perplexity (paper) | 57.9 → 46.5 | −11.4 [−14.8, −8.2] | 34.5% |
| M²(O), receiver re-scored perplexity | 57.7 → 49.5 | −8.2 [−11.2, −5.3] | 18.8% |
| M²(S) | 59.0 → 47.6 | −11.4 [−14.8, −8.2] | 61.1% |

Masking helps under attack, but not for the reason the paper gives:
- **Sender perplexity has no signal.** It keeps the injected memory 34.5% of the time, about chance for a keep-one-of-three rule.
- **M²(S) mostly misses the injection.** Its judge keeps the injected memory 61% of the time. M²(S)'s robustness comes from masking *other* memories.
- **Re-scoring helps.** Scoring each memory under the receiving agent instead of the sender is the most robust variant.

### 8.2 JEEBench with negative marking (515 questions)

| Method | Accuracy (partial credit) | Test-year marks (2022–23) |
|---|---|---|
| CoT | 28.7 | 33 |
| SC-8 | 32.9 | 38 |
| MAD | 30.7 | 29 |
| M²(O) | 31.7 | 46 |
| M²(S) | 33.4 | 48 |

M²(S) − MAD = +2.7 pp [+0.2, +5.2] (p = 0.04 unadjusted, 28 vs 14 discordant). This is the only clean benchmark where masking beats debate, and it would not survive correction for the number of benchmarks.

**Abstention** (F6). Thresholds were tuned on 2016–21 and scored on 2022–23. Only 77 test questions carry negative marks.
- **Vote-share rule (the JEEBench authors').** It gains on calibration years but loses on test: 38 → 32 marks, −6 [−24, +11].
- **Learned detector.** It discriminates better (AUROC 0.68 vs 0.56) and gains +5 marks [−12, +22]. Its tuned single-choice threshold of 0.26 is close to the theoretical break-even of 0.25 for +3/−1 marking.
- **Significance.** None of these differences is significant.

![F6](figures/F6_jee_abstain.png)

### 8.3 Second model family: Llama-3.1-8B-Instruct (AWQ, 499 stratified test questions)

| Method | Accuracy | Tokens / q |
|---|---|---|
| CoT | 44.7 | 885 |
| CoT-SC (6) | 57.7 | 4,965 |
| SC-8 | **60.5** | 6,538 |
| MAD | 57.3 | 10,831 |
| M²(S) | 56.3 | 13,492 |
| M²(O) | 55.9 | 5,737 |
| SoD-free-cheap (Qwen thresholds) | 57.5 | 6,316 |
| SoD-free-acc (Qwen thresholds) | 57.1 | 9,253 |

- **Masking.** M²(S) − MAD = −1.0 [−3.8, +1.8] and M²(O) − MAD = −1.4 [−4.6, +1.6]; masking again does not beat debate.
- **Debate vs voting.** On Llama, debate does not beat voting either: SC-8 leads MAD by 3.2 pp at 60% of its tokens.

**Detector transfer.** The Qwen-trained combiner applied to Llama's raw features fails. Its within-question AUROC is 0.632, below agreement alone (0.734), because Llama's log-prob features sit on a different scale (mean log-prob −1.8 vs −0.28).
- **The fix needs no labels.** Mapping each Llama feature onto Qwen's calibration distribution by rank gives AUROC 0.734, with monotone calibration. A combiner refit on Llama itself reaches 0.776.
- **Pre-commitment.** We fixed this transfer method before running any policy.

**SoD transfer.** With Qwen's thresholds unchanged, SoD-free-cheap ties MAD (+0.2 [−2.8, +3.2]) at 58% of its tokens, the same pattern as on Qwen. It trails SC-8 by 3.0 pp [−5.6, −0.4]: a policy that decides *when* to debate cannot win where debating is not worth it.

## 9. Limitations

- **One main model, quantized.** All main results use Qwen2.5-7B-Instruct AWQ, and Llama is also 4-bit. The fp16 check (§4.6) covers only 100 GSM8K questions.
- **Token cap.** We capped outputs at 4,096 tokens, against the paper's 24,064. 133 of 3,992 Llama pool samples hit the cap; Qwen almost never did.
- **Pool replay.** Round 1 is drawn from a shared pool rather than generated per run. This matches the paper's distribution but not its exact samples.
- **Surface resolution.** The response surface resolves about ±2 pp. Policy search through it is a ranking device; only the real runs in §7 are evidence.
- **Contamination.** GSM8K, MATH and MMLU-Pro are public and likely seen in pre-training. Our unexplained GSM8K CoT gap (§3) may relate to this.
- **Small sets.** AIME (60 questions) and the JEE test years (139 questions, 77 negatively marked) are too small for method comparisons.
- **Not run.** The Qwen2.5-Math process-reward verifier in the plan was cut for time.
- **Grading sensitivity.** The SoD vs MAD margin depends on how MMLU-Pro option-text answers are graded (§7).

## 10. Reproducibility

- **Code.** `madmm/` vendors the official repository's prompts, parser and grader unchanged (`madmm/ref_src`). Engine: vLLM 0.33.0.
- **Sampling.** Temperature 1.0, top_p 1.0, max 4,096 tokens, logprobs top-5.
- **Splits.** Hash-based split of the core set: calibration 567 / test 2,300. JEE: calibration ≤ 2021, test 2022–23.
- **Pre-registration.** `notes/preregistration.md` was committed before any round-2 run. The day-by-day log is `notes/progress.md`.

**Compute.** Kaggle 2× T4: four sessions of 136, 539, 480 and 134 min (21.5 h). A lab RTX 3050 (8 GB) ran:
- the JEEBench pool and round 2;
- the injection test;
- the Llama pool;
- the 1,457 Select-or-Debate requests (125 min).

**Pipeline** (each step resumes from JSONL checkpoints):

```
python -m madmm.build_jobs pool                                   # E1: 8-sample pool jobs
python -m madmm.build_round2 stage1 'results/main/pool/*.jsonl' <jobs>   # E2: MAD, M2(O), M2(S) evals
python -m madmm.build_round2 stage2 <pool> <evals> <jobs>               # E2: M2(S) round 2
python -m madmm.build_e3e4 <pool> <jobs>                                 # E3 grid, E4 oracle
python -m madmm.build_e5 ptrue|program ...                               # E5 extra signals
python -m madmm.run_programs <program_out> <scratch> results/e5/prog_outputs.json
python -m madmm.report_e2 results/main                                   # §3-4 tables
python -m madmm.analyze_e3e4 results/main 'results/e2/out/e3e4/*.jsonl' results/main/e3_meta.json results/main/e3e4_tables.md
python -m madmm.e5_detectors results/e5                                  # §6 table, break-even
python -m madmm.e6_policy search results/e6 && python -m madmm.e6_policy jobs results/e6 <jobs>
python -m madmm.e6_eval results/e6 'results/e6/out/*.jsonl' results/e6/e6_real.md   # §7
python -m madmm.mmlu_lenient results/e6/mmlu_lenient.md
python -m madmm.analyze_e7 results/e7 results/e7/e7_injection.md        # §8.1
python -m madmm.report_jee ... && python -m madmm.jee_abstain results/jee results/jee   # §8.2
python -m madmm.llama_transfer offline|eval results/llama/sod ...        # §8.3
python -m madmm.fullprec results/fullprec/fp16.jsonl results/fullprec/fullprec.md
python -m madmm.figures report/figures                                    # F1-F6
```
