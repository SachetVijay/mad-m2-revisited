# E13: the E10 verifier masks on 600 fresh MATH questions (pre-registered)

Qwen2.5-7B, fresh MATH questions (598 questions; 345 where a mask changes the context; 0 dropped for missing records). Verifier threshold 0.5, fixed in advance. Accuracy %.

| Method | accuracy [95% CI] | questions a mask changes | tokens per question |
|---|---|---|---|
| Single answer | 51.7 [47.7, 55.7] | 31.9 | 660 |
| Vote of 8 | 62.0 [58.2, 65.9] | 47.2 | 5,256 |
| Verifier picks one of 3 (no debate) | 61.0 [57.2, 64.9] | 45.5 | 3,930 |
| Plain debate (MAD) | 59.4 [55.4, 63.2] | 42.6 | 8,912 |
| V: hide answers with a bad step | 63.2 [59.2, 66.9] | 49.3 | 8,304 |
| S: keep steps before the first bad one | 61.5 [57.7, 65.4] | 46.4 | 9,413 |

## Pre-registered tests (paired bootstrap 95% CI; exact McNemar p; Holm over the three)

| Test | difference (points) [95% CI] | only A right | only B right | p | Holm p | verdict |
|---|---|---|---|---|---|---|
| S vs MAD | +2.2 [-0.2, +4.5] | 33 | 20 | 0.0984 | 0.197 | not confirmed |
| S vs V | -1.7 [-3.7, +0.2] | 12 | 22 | 0.121 | 0.197 | no difference shown |
| V vs MAD | +3.8 [+1.2, +6.5] | 44 | 21 | 0.00592 | 0.0178 | confirmed |

## Pre-registered secondary test (not corrected)

| Test | difference [95% CI] | p |
|---|---|---|
| S vs SC-8 | -0.5 [-3.0, +2.0] | 0.791 |

## For reference (not tests)

| Comparison | difference [95% CI] | p |
|---|---|---|
| V vs SC-8 | +1.2 [-1.3, +3.7] | 0.435 |
| MAD vs SC-8 | -2.7 [-5.2, -0.2] | 0.0479 |
| Verifier pick vs MAD | +1.7 [-0.7, +4.0] | 0.22 |
| S vs Verifier pick | +0.5 [-1.7, +2.8] | 0.775 |

## What the step mask did to the 3 answers per question

| Answer | count |
|---|---|
| no bad step | 1085 |
| cut in the middle | 556 |
| first step bad (hidden) | 89 |
| only the final answer bad | 64 |
