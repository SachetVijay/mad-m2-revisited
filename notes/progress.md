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
