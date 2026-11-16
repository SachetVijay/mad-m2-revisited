## A. Paper protocol (seeds 41-45, 100 questions each; AIME all 30) — accuracy %, mean ± std over seeds

| Method | aime24 | aime25 | mmlu_pro | math | gsm8k |
|---|---|---|---|---|---|
| CoT | 10.0 (paper 3.3) | 3.3 (paper 3.3) | 33.4 ± 5.4 (paper 36.0 ± 6.3) | 48.6 ± 4.3 (paper 49.2 ± 3.8) | 76.4 ± 3.6 (paper 64.8 ± 5.4) |
| CoT-SC | 10.0 (paper 10.0) | 6.7 (paper 10.0) | 35.8 ± 3.1 (paper 39.2 ± 4.0) | 57.8 ± 3.8 (paper 58.0 ± 1.0) | 91.4 ± 2.1 (paper 83.6 ± 3.9) |

## B. Full core set — accuracy % [95% bootstrap CI], mean input+output tokens per question

| Method | aime24 | aime25 | mmlu_pro | math | gsm8k | pooled | tokens/q |
|---|---|---|---|---|---|---|---|
| CoT | 10.0 [0.0, 20.0] (n=30) | 3.3 [0.0, 10.0] (n=30) | 35.7 [32.7, 38.6] (n=1000) | 48.8 [44.5, 53.3] (n=488) | 74.0 [71.6, 76.3] (n=1319) | 54.9 [53.2, 56.8] (n=2867) | 544 |
| CoT-SC | 10.0 [0.0, 20.0] (n=30) | 6.7 [0.0, 16.7] (n=30) | 37.1 [34.1, 40.1] (n=1000) | 58.0 [53.7, 62.3] (n=488) | 89.1 [87.3, 90.8] (n=1319) | 64.0 [62.2, 65.7] (n=2867) | 3254 |
| Vote-R1(3) | 10.0 [0.0, 20.0] (n=30) | 3.3 [0.0, 10.0] (n=30) | 36.0 [33.0, 39.0] (n=1000) | 53.7 [49.2, 58.2] (n=488) | 81.7 [79.6, 83.8] (n=1319) | 59.4 [57.7, 61.2] (n=2867) | 1631 |
| Select-lowPPL(3) | 10.0 [0.0, 20.0] (n=30) | 3.3 [0.0, 10.0] (n=30) | 35.0 [32.1, 37.9] (n=1000) | 51.4 [47.1, 55.7] (n=488) | 82.3 [80.1, 84.3] (n=1319) | 58.9 [57.2, 60.8] (n=2867) | 1631 |
| CW-vote(6) | 10.0 [0.0, 20.0] (n=30) | 6.7 [0.0, 16.7] (n=30) | 36.6 [33.6, 39.6] (n=1000) | 57.6 [53.1, 61.9] (n=488) | 89.7 [88.0, 91.3] (n=1319) | 64.0 [62.3, 65.8] (n=2867) | 3254 |
| SC-8 | 10.0 [0.0, 20.0] (n=30) | 10.0 [0.0, 23.3] (n=30) | 38.5 [35.4, 41.4] (n=1000) | 58.8 [54.3, 63.1] (n=488) | 90.4 [88.8, 91.9] (n=1319) | 65.2 [63.5, 66.9] (n=2867) | 4339 |

## C. Paired differences on questions where both methods ran (pooled)

| A vs B | diff (pp) [95% CI] | A-only right | B-only right | McNemar p | Holm p |
|---|---|---|---|---|---|
| CW-vote(6) vs CoT-SC | +0.0 [-0.8, +0.9] | 76 | 75 | 1 | nan |

## D. Parse failures and truncations (answers)

| Dataset | R1 answers | R1 parse fail | R1 truncated | MAD parse fail / trunc | MAD-M2(S) parse fail / trunc | MAD-M2(O) parse fail / trunc |
|---|---|---|---|---|---|---|
| aime24 | 240 | 0 (0.0%) | 1 | – | – | – |
| aime25 | 240 | 0 (0.0%) | 1 | – | – | – |
| mmlu_pro | 8000 | 1245 (15.6%) | 1 | – | – | – |
| math | 3904 | 0 (0.0%) | 3 | – | – | – |
| gsm8k | 10552 | 0 (0.0%) | 0 | – | – | – |

## E. Flips between rounds (question level, majority of 3; answer level, # correct of 3)

| Method | Q right→wrong | Q wrong→right | answers lost | answers gained |
|---|---|---|---|---|

## F. First-round composition (# correct of 3 agents)

| Dataset | 0/3 | 1/3 | 2/3 | 3/3 |
|---|---|---|---|---|
| aime24 | 27 | 0 | 1 | 2 |
| aime25 | 29 | 0 | 0 | 1 |
| mmlu_pro | 494 | 162 | 121 | 223 |
| math | 175 | 70 | 89 | 154 |
| gsm8k | 100 | 185 | 348 | 686 |