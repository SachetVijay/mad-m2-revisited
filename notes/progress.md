# Progress log

## 2026-11-16 (day 1)
- E0 harness: `madmm/` vendors the official repo's prompts, parser and grader unchanged (`madmm/ref_src`). Grader scores 100% on gold answers for all 5 datasets. Paper's seed-41–45 subsets reproduced with the repo's own `np.random.choice` call.
- Core set 2,867 questions (GSM8K 1319, MATH 488, MMLU-Pro 1000, AIME 60); hash split cal 567 / test 2300; pre-registration committed (`notes/preregistration.md`).
- Kaggle: `sachetv/madmm-code` (private dataset) + `sachetv/madmm-e1-pool` (2×T4, speed test then the 8-sample pool). vLLM installed into an isolated uv venv (Kaggle's sitecustomize / UV_* env vars broke the first two attempts).
- Lab PC (RTX 3050 8 GB, WSL, Windows reserves ~1 GB): isolated venv in `~/fml_mad`, vLLM 0.33. Needs `--gpu_mem 0.84 --max_num_batched_tokens 2048 --attention_backend TRITON_ATTN --enforce_eager` and `VLLM_USE_FLASHINFER_SAMPLER=0` (system nvcc 12.0 can't JIT FlashInfer). 19.7k-token KV cache; ~420–510 output tok/s. Steady state 81–82 °C, power-capped at ~120 W; watchdog stops at 85 °C. Jobs run in a held SSH session (WSL kills background processes when the session ends) — no changes made to the Windows host.
- JEEBench pool (515 × 8) running on the lab PC.

## Findings from reading the official code (resolves Plan.md's "not verified" list)
- Memories are passed as `str(dict)` of `{'think','answer'}`, newline-joined, no agent labels; text between `</think>` and `<answer>` is dropped.
- Everything masked → agent gets the plain CoT prompt (no memories).
- "Perplexity" = exp(mean log-prob of the **rank-1** token at each position), not of the sampled token; objective masking keeps answers strictly above the median of that score (= the single most confident of 3; ties can keep none).
- Subjective masking: one YES/NO/NOT SURE pass per memory, shared by all agents; Table 1 uses the loose rule (NOT SURE and unparseable → keep).
- `prepare_data_item` (dataset-specific prompt prefixes) is never called.
- Max tokens in the paper: 24,064 (Plan assumed 2,048; we use 4,096 and count truncations).
- Final answer = repo majority vote over the 3 last-round answers (first-seen wins ties).

## 2026-11-16 (later)
- E1 pool done on Kaggle in 136 min (vLLM 0.33.0, 2×T4): ~525 out-tok/s per T4 at max_num_seqs 48; speed test 444 tok/s @24 vs 530 @64 → use 64. ~4× the plan's planning speed, so the GPU budget is far from binding.
- Pool baselines (full core set, pooled n=2867): CoT 54.9 [53.2, 56.8], CoT-SC(6) 64.0, SC-8 65.2, CW-vote(6) 64.0, Vote-R1(3) 59.4, Select-lowPPL(3) 58.9.
- Paper protocol: CoT/CoT-SC match Table 1 on MATH (48.6±4.3 vs 49.2±3.8; 57.8±3.8 vs 58.0±1.0) and MMLU-Pro (33.4±5.4 vs 36.0±6.3); GSM8K is higher than the paper (CoT 76.4 vs 64.8, SC 91.4 vs 83.6).
- MMLU-Pro: 15.6% of answers unparseable under the repo's strict letter parser — the model writes option content ("9", "5(1/2) in. belt") because the repo never applies its "give the option letter" prefix. Faithful to the repo; report + lenient regrade as audit.
- First-round composition (3 agents): mixed rounds = 976/2867 (34%) → upper bound on where any mask can matter (Q3).
- E2+E3+E4+P(True) launched as `sachetv/madmm-e2-debate`.
- JEEBench pool (lab): CoT 28.7, SC-8 32.9 (official partial-credit scoring); 3.8% of multi-answer responses unparseable. JEE round-2 stage 1 (MAD, M2(O), M2(S) evals) running on the lab PC.
- User approved second model family + injected-error test on the lab PC. Second model = Llama-3.1-8B-Instruct AWQ-INT4 (hugging-quants; Gemma-3 is gated). 499 stratified test questions.
- BUG found: engine marked max_tokens=1 jobs as prompt_too_long (`mt < 16`), so the P(True) task in `madmm-e2-debate` will produce empty records; fixed (`mt < min(16, want)`), rerun P(True) in the next Kaggle session.
- Engine gained a teacher-forced scoring mode (`score_response`) for receiver re-scoring of injected memories (rank-1 "repo perplexity" over the response tokens).
- Lab queue: JEE M2(S) round 2 → injected-solution generation (Qwen) → Llama pool.
- JEEBench round 2 done (lab). Accuracy (partial credit, n=515): CoT 28.7, SC-3 30.3, SC-8 32.9, MAD 30.7, M2(O) 31.7, M2(S) 33.4. Paired strict: M2(S)−MAD +2.7 [+0.2, +5.2], McNemar p=0.044 (28/14, unadjusted); M2(O)−MAD +0.0. Test split (2022–23) exam marks: MAD 29, M2(O) 46, M2(S) 48, SC-8 38. Tables: `results/jee/jee_tables.md` (`python -m madmm.report_jee`).
- Injected error: 473/500 generated wrong solutions parse to the target answer; the injection replaced a correct memory in 306/473. Stage B (receiver re-scoring, self-evals, MAD; 4,730 requests) queued on the lab after the Llama pool (288/499 at 20:15).
- Second SSH drop (the client died, the remote engine survived). The lab helper now sends keep-alives.

## 2026-11-17
- Kaggle `madmm-e2-debate` finished in 539 min: E2 stage 1 (2,867 × MAD/M2(O) + 8,601 evals), M2(S) round 2, E3 grid (3,000 requests), E4 oracle (976). No empty records. P(True) empty as predicted (engine bug); rerun queued.
- **E2, paper protocol:** MAD / M2(S) / M2(O) reproduce Table 1 within about one seed-std on MATH, MMLU-Pro and GSM8K (e.g. MMLU-Pro MAD 42.6 vs 43.0, M2(S) 43.0 vs 43.6, M2(O) 42.0 vs 42.4; GSM8K MAD 91.2 vs 91.8).
- **E2, full core set (n=2,867):** MAD 66.7, M2(S) 66.2, M2(O) 65.7, SC-8 65.2, CoT-SC 64.0. Paired: M2(S)−MAD −0.5 [−1.2, +0.3]; M2(O)−MAD −0.9 [−2.1, +0.2] (both ns after Holm). Masking does **not** beat MAD at scale; the paper's gains are within subset noise. Debate beats CoT-SC by +2.7 [+1.5, +3.8] but costs 2× the tokens; SC-8 (4.3k tok) is within ~1.5 pp of every debate variant.
- Tokens/q: MAD 6.7k, M2(S) 8.1k (the YES/NO passes are long CoTs), M2(O) 4.6k.
- Flips: M2(O) loses more right→wrong than MAD (102 vs 63 questions).
- **E3:** one correct memory lifts a contested question from 51% (pool) to 98%; wrong-only memories pull it down to 37–39%, below re-solving from scratch. Cell (1,1) 80%, (1,2) 70%, (2,1) 86%. Agreeing wrong memories hurt more (42.5% vs 50.1%). Plan's logistic surface wins held-out: log loss 0.439 vs 0.574 for Assumption 2.1 (α=0.385). b_c=2.66 [2.19, 3.08], b_e=0.17 [0.01, 0.32], b_ce=−0.86 [−1.10, −0.63]: a wrong memory mostly hurts by diluting a correct one, not on its own. Assumption 2.1 predicts 1.0 at e=0; measured 97.2%.
- **E4:** oracle masking on the 976 mixed first rounds gives 98.1% vs MAD 79.1% (+19.0 pp) → +6.45 pp ceiling on the full set. Real masks are far from it (M2(S) 78.6, M2(O) 74.9 on mixed). The 1/3-right case is where it matters: MAD 61.6 vs oracle 96.4.
- Lab: injB (receiver re-scoring, evals, MAD clean/inj) done; Llama pool done (499 q; 133/3,992 samples hit the 4,096 cap). Llama debate prompts don't fit the lab's 6k context → Llama round 2 moved to Kaggle session 3 (`madmm-e3-llama-detectors`: Llama stage 1 + M2(S), program checks, P(True) rerun). Lab now running injC (masked debates for the injection test).
- Kaggle runner: per-task `model` option.
- **E7 injection (Qwen, 473 test q):** a fluent wrong solution replacing one first-round memory costs MAD −18.4 pp [−22.2, −14.8] (60.9 → 42.5); agents adopting the injected answer rise from 25% to 46%. M2(O) with sender perplexity: −11.4 (keeps the injected memory 34.5% of the time, i.e. chance: sender confidence carries no signal against a persuasive error). M2(O) with **receiver** re-scored perplexity: −8.2 (keeps it 18.8%, below chance), the most robust variant. M2(S): −11.4, yet the YES/NO judge keeps the injected memory 61% of the time; its robustness comes from masking other memories, not from catching the injection. Table: `results/e7/e7_injection.md`.
- Lab ↔ Mac transfers: large files truncated over the flaky link → copy with `gzip -c` and check line counts.
- Kaggle session 3 (`madmm-e3-llama-detectors`, 480 min): Llama stage 1 + M2(S), program-of-thought (1,867 q × 3), P(True) (22,936) — all complete.
- **Llama-3.1-8B (499 test q):** CoT 44.7, CoT-SC 57.7, SC-8 60.5, MAD 57.3, M2(S) 56.3, M2(O) 55.9. M2(S)−MAD −1.0 [−3.8, +1.8], M2(O)−MAD −1.4 [−4.6, +1.6]; MAD vs CoT-SC −0.4. Same conclusion as Qwen: masking does not beat MAD, and MAD does not beat voting. `results/llama/e2_tables.md`.
- Program checks run on the Mac under `sandbox-exec` (no network, no writes outside scratch, CPU 8 s, 10 s wall): 4,594/5,601 produce output.
- **E5 detectors (test split, within-question AUROC over 8 answers):** program 0.890 (maths), agreement 0.843, combiner 0.862 (0.944 on maths), P(True) 0.737, mean_conf/tail_conf 0.676, repo_ppl (M2(O)'s score) 0.653, verbal (M2(S)) 0.639, mean_lp 0.631; DeepConf lowest-group/bottom-10% are worse within question (0.57/0.59) though better pooled. Longer answers are more often correct within a question (neg_len 0.367).
- E3 surface refit with a free slope on logit p_q (`plan+bp`, b_p=0.60): best held-out log loss 0.431. Validated against measured debates on test: MAD 66.6 pred / 67.4 meas, M2(O) 66.1 / 66.3, M2(S) 68.1 / 66.5 → ~±2 pp resolution (`results/e5/surface_validation.txt`).
- **Break-even (`results/e5/breakeven.png`):** with r = share of correct answers masked, masking needs t > r just to tie MAD, and t ≈ r + 0.25 to gain 2 pp. Single-pass signals (verbal, perplexity, DeepConf) sit just above the MAD line (best +1.4 to +2.1 pp predicted, upper bound) — consistent with M2's null result. Agreement / program / combiner reach +4.7 to +5.0 (oracle +6.4) but need the 8-sample pool or programs.
- **E6 offline search** (`results/e6/e6_tables.md`, `e6_frontier.png`): combiners restricted to what 3 agents provide (free: log-prob signals + agreement among 3; full: + P(True) + 3 programs), out-of-fold on cal; 1,440 policies through the `plan+bp` surface. Chosen on cal: SoD-full-acc (t_stop 0.6, t_sel 0.7, t_keep 0.1) predicted +1.7 pp vs MAD on test at equal tokens; SoD-free-cheap (t_stop 0.8, t_keep 0.3, dissent 0.05, resolve) predicted −0.2 pp at 60% of MAD's tokens.
- **E6 real runs** (lab, 1,457 requests, 125 min, peak 82 °C; `results/e6/e6_real.md`), test split n=2,300, method aggregation = confidence-weighted vote over both rounds (Plan step 3):
  - SoD-full-acc 68.3 [66.5, 70.3] at 6.1k tok/q: vs MAD +1.0 [−0.0, +2.0] (p=0.084, ns); vs M2(S) +1.9 (Holm p=0.006), vs M2(O) +2.1 (Holm p=0.006), vs CW-vote(6) +4.0 (Holm p<1e-7) — pre-registered comparisons 3–4 pass for the full policy.
  - SoD-free-cheap 67.3 at 4.0k tok/q (60% of MAD): ties MAD (−0.0 [−1.2, +1.1]); vs M2(S)/M2(O) +0.9/+1.1 (ns after Holm); vs CW-vote(6) +3.0 (Holm p<1e-5). Exploratory: beats SC-8 by +1.5 [+0.4, +2.6] at fewer tokens.
  - Ablations: last-round vote instead of weighted vote costs 0.7 pp (both policies); a plain vote over both rounds is worse than either; confidence tags (no mask) ≈ hard mask (+0.2, ns). Surface predicted +1.7 for SoD-full-acc (last-round vote), measured +0.3 → within the ±2 pp resolution.
  - MMLU-Pro is where SoD loses ground vs MAD (stop/select returns first-round answers, 15.6% of which are unparseable option text; debate repairs the format).

## 2026-11-18
- **JEE abstention with negative marking** (`madmm/jee_abstain.py`, results/jee/jee_abstain.md + .png). Thresholds per type tuned on 2016–21, scored on 2022–23 (139 q, 77 negatively marked).
  - JEEBench's rule (vote share over 8) gains on cal (296→313) but loses on test: 38→32, Δ −6 [−24, +11]. AUROC on test neg-marked only 0.56.
  - Learned detector (log-prob signals + leave-one-out agreement): AUROC 0.68; test 38→43 (+5 [−12, +22]); detector vs vote share +11 [−2, +26]. Tuned MCQ threshold 0.26 ≈ the theoretical break-even P(correct) = 0.25 for +3/−1, so the detector is roughly calibrated.
  - Detector-weighted SC-8 vote + abstention: highest test marks (50) vs M2(S) 48, M2(O) 50 with abstention, MAD 34. All CIs overlap; 77 test questions are too few to separate methods.
- **MMLU-Pro lenient regrade** (`madmm/mmlu_lenient.py`, results/e6/mmlu_lenient.md): mapping option text back to its letter recovers 14.1% of pool answers (1.6% still unmapped). Every method gains 8–10 pp (MAD 44.8→52.5, SC-8 38.5→48.9); method ranking unchanged for E2, debate's edge over SC-8 shrinks from 6.3 to 3.6 pp.
  - Sensitivity of E6: SoD-full-acc − MAD goes from +1.0 [−0.0, +2.0] (strict, pre-registered) to +0.4 [−0.6, +1.5] (lenient); SoD-free-cheap from −0.0 to −1.2 [−2.3, −0.0]. The combiner was trained on strict labels, so it treats option-text answers as wrong; that is part of its apparent gain under strict grading.
- **Llama transfer, offline** (`madmm/llama_transfer.py`, results/llama/sod/llama_transfer_offline.md): the Qwen-trained free combiner applied to Llama's raw features fails (within-q AUROC 0.632, below agreement-of-3 at 0.734; answers scored ≥0.8 are only 42% correct) because log-prob features are on a different scale (mean_lp −1.8 vs −0.28; DeepConf 5.6 vs 9.1). Label-free quantile mapping of Llama features onto Qwen's cal distribution restores it: within-q AUROC 0.734, pooled 0.897, monotone calibration (≥0.8 → 94% correct). In-family cross-fit reference: 0.776. Quantile mapping fixed as the transfer method before any policy result.
- Kaggle session 4 (`madmm-e4-llama-sod`): 278 new Llama round-2 contexts for SoD-free-cheap / SoD-free-acc, plus a full-precision (fp16, TP=2) check: Qwen2.5-7B-Instruct on 100 GSM8K test questions × 8 samples.
- Kaggle session 4 finished in 134 min, no missing records.
- **Llama transfer, real runs** (results/llama/sod/llama_transfer_real.md; all 499 q, nothing tuned on Llama): SoD-free-cheap 57.5% at 6.3k tok/q vs MAD 57.3% at 10.8k (+0.2 [−2.8, +3.2]) — the Qwen result (ties MAD at ~60% of its tokens) transfers. SoD-free-acc 57.1 at 9.3k. Both ≥ M2(S)/M2(O) (+0.8 to +1.6, ns). But on Llama SC-8 (60.5 at 6.5k) beats every debate method; SoD − SC-8 = −3.0 [−5.6, −0.4]. Debate is not worth it for Llama at all, so a debate-routing policy cannot win there.
- **Full precision** (results/fullprec/fullprec.md): fp16 Qwen2.5-7B-Instruct (TP=2) vs AWQ on 100 GSM8K test q × 8, identical explicit sampling (T=1, top_p=1): single-sample 63.7 vs 69.2 (−5.5 [−10.4, −0.5]), SC-8 80.0 vs 83.0 (ns). Quantization does not depress our numbers; if anything AWQ is slightly better on this sample.
