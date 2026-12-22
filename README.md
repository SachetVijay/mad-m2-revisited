# MAD-M² revisited: when does hiding wrong answers help multi-agent debate?

**Naveensurya V · Sachet Vijay · Swarnotaj Kundu**

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25507097.svg)](https://doi.org/10.5281/zenodo.25507097) [![Raw outputs on Hugging Face](https://img.shields.io/badge/%F0%9F%A4%97%20dataset-raw%20outputs-yellow)](https://huggingface.co/datasets/SachetVijay/mad-m2-revisited-outputs) [![License: MIT](https://img.shields.io/badge/code-MIT-blue)](LICENSE)

**What this is.** A full-scale re-examination of *Multi-Agent Debate with Memory Masking* (MAD-M², Tian et al., ICLR 2026, [arXiv:2603.20215](https://arxiv.org/abs/2603.20215)). It began as a course project.

**What MAD-M² does.** Multi-agent debate has three copies of a model answer a question, read each other's answers, and answer again. MAD-M² adds one step: before the second round, it hides the first-round answers it judges wrong.

**What we did.**
- Reproduced the paper.
- Re-tested it on 2,867 questions with exactly paired comparisons.
- Followed up with six questions, each raised by the last.
- Key confirmatory tests were pre-registered: the plan was committed before the test data was generated.

📄 **[Report (PDF)](report/report.pdf)** · 🖥️ **[Slides](report/slides/MAD-M2_project.pptx)** · 🧭 **[20-minute guide](report/onboarding_guide.pdf)** (needs only the original paper)

## Findings

1. **The paper's gain does not hold at full scale.** On 2,867 questions (GSM8K, MATH, MMLU-Pro, AIME), both masking variants fall slightly short of plain debate:

   | Variant | Points vs plain debate [95% CI] |
   |---|---|
   | M²(S) | −0.5 [−1.2, +0.3] |
   | M²(O) | −0.9 [−2.1, +0.2] |

   The intervals are tight, so this is a real null result, not an underpowered one. It held on Llama-3.1-8B and in 12 further model–task cells up to Qwen2.5-32B.
2. **The paper's assumption has the wrong shape.**
   - The paper assumes each wrong answer an agent sees cuts its accuracy by a fixed factor.
   - Measured directly, one right answer takes an agent from 51% to 98%, and wrong answers mostly dilute right ones.
   - A simple logistic model fits far better than the paper's formula (held-out log loss 0.431 vs 0.574).
3. **A mask needs a much stronger detector than the paper uses.**
   - To gain 2 points, a mask must hide wrong answers about 25 percentage points more often than right ones.
   - The paper's signals are barely better than a coin flip at telling right from wrong answers to the same question (0.64, where 0.5 is chance).
   - A maths process-reward verifier (0.91) clears the bar. As a mask it beats plain debate by 2.1–2.5 points, pre-registered (Holm p ≤ 0.003).
   - **Repeated on 598 fresh MATH questions (pre-registered):** the answer-level mask holds (+3.8 [+1.2, +6.5], Holm p = 0.02). The step-level mask does not reach significance (+2.2, p = 0.20).
   - Neither mask beats a plain vote over 8 answers, which is about as accurate and cheaper.
4. **A good detector is better used to skip the debate.** Our Select-or-Debate policy:
   - beats both MAD-M² variants by about 2 points (pre-registered, Holm p = 0.006);
   - matches debate with 40% fewer tokens;
   - at equal cost, beats a DOWN-style gate (+2.7 points) and early-stopping voting (+1.5).

   On 1,000 fresh questions it held on maths only.
5. **One planted, persuasive wrong answer costs debate 18 points.** The paper's objective mask keeps the planted answer 34.5% of the time, about what keeping one answer in three at random would give (33%).
6. **Debate pays only where wrong answers bunch.**
   - Debate beats a vote of 8 on hard multiple-choice questions, where wrong answers crowd onto one tempting option.
   - It does not on free-form maths, where wrong answers scatter and the vote already rescues hard questions.
   - We tested this with frozen predictions for 4 models × 3 tasks. Predicted debate accuracy missed by 3.6 points on average, against 5.4 for assuming "debate changes nothing". Simpler variants of our model do as well, and the predictions cannot yet tell debate from voting in a given cell.

![Accuracy against tokens per question](report/figures/F4_acc_tokens.png)

*Accuracy against cost on the 2,300 test questions (left) and on Llama-3.1-8B (right). Neither masking variant (blue M²) beats plain debate (MAD); our Select-or-Debate (green) matches or beats it at lower cost.*

![When debate beats a vote of 8](report/figures/F8_debate_theory.png)

*Why the task matters. Wrong maths answers scatter, so a vote of 8 already rescues hard questions. Multiple-choice wrong answers bunch, which is where debate pays.*

## Repository layout

| Path | What it is |
|---|---|
| `madmm/` | All code: vLLM generation engine, job builders, analysis, statistics, figures |
| `madmm/ref_src/` | The official MAD-M² prompts, answer parser and grader (see [THIRD_PARTY.md](THIRD_PARTY.md)) |
| `results/` | Every result table (`*.md`) and the per-question and summary data behind it (`*.json`), one folder per experiment |
| `notes/` | The five pre-registered test plans, and a day-by-day log of the project |
| `kaggle/` | GPU runner, run configurations, one folder per Kaggle session, and the job files sent to the GPUs |
| `data/` | JEEBench and CommonsenseQA questions |
| `report/` | Report, slides, figures, and the scripts that build them |

| Report part | Experiment | Results |
|---|---|---|
| 2. Reproduction and full-scale re-test | E1, E2 | `results/main/`, `results/e1/`, `results/e2/`, `results/fullprec/` |
| 4. How agents react to right and wrong answers | E3 | `results/main/e3e4_tables.md`, `results/e3k/` |
| 5. Perfect mask, detectors, break-even, verifier mask | E4, E5, E10 | `results/e4k/`, `results/e5/`, `results/e10/` |
| 6. Select-or-Debate and its fresh-question tests | E6, E11, E12 | `results/e6/`, `results/e6v2/`, `results/e6v3/`, `results/fresh/`, `results/e11/`, `results/e12/` |
| 7. Planted wrong answers, JEEBench, Llama | E7 | `results/e7/`, `results/jee/`, `results/llama/` |
| 8. Debate vs a vote of 8 | | `results/main/debate_vs_vote.md` |
| 9. Predicting debate; when it beats a vote | E8, E9 | `results/e8/`, `results/e9/`, `results/theory/` |

**Pre-registration.** Each plan below was committed before its test data was generated, and the report cites the commits that froze them. Earlier copies of the report use older commit IDs; [notes/commit_ids.md](notes/commit_ids.md) maps them.

| Plan | Covers |
|---|---|
| [notes/preregistration.md](notes/preregistration.md) | Main hypotheses (Parts 2–6) |
| [notes/preregistration_v3.md](notes/preregistration_v3.md) | Fresh-question test (Part 6) |
| [notes/preregistration_e8.md](notes/preregistration_e8.md) | Prediction test (Part 9) |
| [notes/preregistration_e9_e10.md](notes/preregistration_e9_e10.md) | Verifier mask and corrected model (Parts 5, 9) |
| [notes/preregistration_e12.md](notes/preregistration_e12.md) | MMLU-Pro retuning (Part 6) |

## Setup

```bash
git clone https://github.com/SachetVijay/mad-m2-revisited.git && cd mad-m2-revisited
python3.12 -m venv .venv && .venv/bin/pip install -r requirements.txt

# question files from the official MAD-M² repository, at the commit we used
git clone https://github.com/tmlr-group/MAD-MM.git ref_MAD-MM && git -C ref_MAD-MM checkout f02069a
```

- **Analysis** runs on a CPU.
- **Generation** needs a GPU and `vllm==0.33.0`; `kaggle/kernel_main.py` shows the isolated install we used on Kaggle T4 GPUs.
- **Models:**
  - Qwen2.5-7B-Instruct and Llama-3.1-8B-Instruct (4-bit AWQ);
  - Phi-4-mini-instruct (fp16);
  - Qwen2.5-32B-Instruct (4-bit AWQ);
  - Qwen2.5-Math-PRM-7B as the maths verifier.
- **Sampling:** temperature 1.0, top-p 1.0, at most 4,096 output tokens.

## Reproducing

Each experiment runs in three steps:
1. Build a jobs file (`madmm.build_*`, or an experiment module's `jobs` command).
2. Run it with `madmm.engine` on a GPU. Every run writes a resumable JSONL file.
3. Run the matching analysis.

The full command list is in the appendix of the [report](report/report.pdf). For example:

```bash
python -m madmm.report_e2 results/main            # Part 2 tables
python -m madmm.e5_detectors results/e5           # detectors and break-even
python -m madmm.e8 eval && python -m madmm.e8_explore   # Part 9 prediction test
python -m madmm.debate_theory                     # when debate beats a vote
python -m madmm.figures report/figures            # all figures
```

**Raw model outputs.** The analysis scripts read the raw generations: about 240,000 answers, 1.9 GB of JSONL. They are on Hugging Face at [SachetVijay/mad-m2-revisited-outputs](https://huggingface.co/datasets/SachetVijay/mad-m2-revisited-outputs), using the same paths as `results/`, so one command puts them in place:

```bash
hf download SachetVijay/mad-m2-revisited-outputs --repo-type dataset --local-dir .
```

**Compute.** Two NVIDIA T4 GPUs (Kaggle, about 57 hours) and one RTX 3050 with 8 GB (about 52 hours).

## Licence and citation

- **Code:** [MIT](LICENSE), covering everything except the third-party files listed below.
- **Report, slides, figures and results:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Third-party code and data** keep their own terms; see [THIRD_PARTY.md](THIRD_PARTY.md).

To cite this work, use the DOI [10.5281/zenodo.25507097](https://doi.org/10.5281/zenodo.25507097), archived on Zenodo, or GitHub's "Cite this repository" button, which reads [CITATION.cff](CITATION.cff).
