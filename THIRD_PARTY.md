# Third-party code and data

This repository includes a small amount of code and data written by others, so that the experiments can be re-run as they were. Each item keeps its original credit. Our own licence (see `LICENSE`) does not cover them.

## Code

**`madmm/ref_src/`: prompts, answer parser and grader of MAD-M²**
- **Source:** the official MAD-M² repository, [tmlr-group/MAD-MM](https://github.com/tmlr-group/MAD-MM), commit `f02069a`, from Tian et al., "Multi-Agent Debate with Memory Masking", ICLR 2026 ([arXiv:2603.20215](https://arxiv.org/abs/2603.20215)).
- **Changes:**
  - `prompts.py` and `qwen_math.py` are byte-for-byte copies.
  - `evaluator.py` and `utils.py` differ only in their import lines, which point to `madmm.ref_src` instead of `src`.
  - `__init__.py` is ours.
- **Licence:**
  - `qwen_math.py` carries its own header: Copyright 2024 Bytedance Ltd. and/or its affiliates, Apache License 2.0.
  - The MAD-MM repository has no licence file. We include these files, credited, only so that our numbers can be checked against the official grader. If you are an author and would like them removed or relicensed, please open an issue.

**`data/jeebench/*.py.txt`**
- Copies of the JEEBench inference and metric scripts, kept for reference.
- From [dair-iitd/jeebench](https://github.com/dair-iitd/jeebench) (Arora et al., EMNLP 2023).

## Data

| Path | Dataset | Source | Licence |
|---|---|---|---|
| `data/jeebench/data/` | JEEBench, 515 JEE-Advanced problems (Arora et al., EMNLP 2023) | [dair-iitd/jeebench](https://github.com/dair-iitd/jeebench) | MIT, per its [dataset card](https://huggingface.co/datasets/daman1209arora/jeebench) |
| `data/csqa/` | CommonsenseQA (Talmor et al., NAACL 2019) | [tau/commonsense_qa](https://huggingface.co/datasets/tau/commonsense_qa) | MIT, per its dataset card |

GSM8K, MATH, MMLU-Pro and AIME questions are **not** included. The code reads them from the official MAD-MM repository's `processed_data/` folder; see the setup steps in `README.md`.

## Models

No model weights are included. We used:
- Qwen2.5-7B-Instruct and Qwen2.5-32B-Instruct (AWQ)
- Llama-3.1-8B-Instruct (AWQ)
- Phi-4-mini-instruct
- Qwen2.5-Math-PRM-7B

All were downloaded from Hugging Face under their own licences.

## Model outputs

The files under `results/` are outputs of the models above, produced by us. They are released under CC BY 4.0, like the rest of our results. Use of these outputs may also be subject to the licences of the models that generated them.
