# Onboarding guide: our MAD-M² project

**Team:** Naveensurya V (26AI60R10) · Sachet Vijay (26AI60R16) · Swarnotaj Kundu (26AI60R09)

This guide assumes you have read the MAD-M² paper and nothing else. After about 20 minutes with it you should know what we did, what we found, and how to talk about it. You don't need the report for that. The report (`report/report.md`) is there if someone asks for a detail.

---

## 1. The project in one minute

We took the MAD-M² paper and asked: **is it true?** Then, each time we got an answer, we asked the next obvious question.

- **The paper's claim doesn't hold up.** Hiding "wrong-looking" answers before round 2 gives no gain once you test on all the questions instead of small samples.
- **The idea is fine; the detector is the problem.** The paper's ways of spotting wrong answers are barely better than a coin flip. With a much better detector, a maths "verifier", masking does beat debate, though on maths it is only level with a plain vote of 8 answers.
- **A good detector is often better used to skip the debate.** Our method, Select-or-Debate, matches debate with 40% fewer tokens.
- **Debate itself is only sometimes worth it.** It helps on hard multiple-choice questions and not on maths, where simply voting over 8 answers is as good and cheaper. We worked out why.

## 2. Quick refresher: the paper

- **Debate (MAD).** Three copies of the same model (the "agents") each answer a question; this is round 1. Each agent then reads all three answers and answers again; this is round 2. The final answer is the majority vote.
- **MAD-M².** Before round 2, it hides the answers it thinks are wrong, so agents aren't misled. There are two ways of deciding what to hide:
  - **M²(O), "objective":** score each answer by how confident the model was while writing it (its token probabilities), and keep the answers above the median. With three answers, that keeps only the single most confident one.
  - **M²(S), "subjective":** ask the model "is this answer correct?" for each answer, and keep the ones it says YES or NOT SURE to.
- **The paper's reasoning (Assumption 2.1):** each wrong answer an agent sees lowers its chance of being right by a fixed factor. So fewer wrong answers means better accuracy.
- **The paper's evidence:** gains of about 1 point, measured on five random samples of 100 questions per benchmark.

## 3. How we ran things

- **Main model:** Qwen2.5-7B-Instruct. We used a 4-bit version, compressed so it fits on small GPUs; we checked this doesn't lower accuracy. We also used Llama-3.1-8B, and later Phi-4-mini and Qwen2.5-32B.
- **Questions:** 2,867 in our core set, drawn from four benchmarks:
  - GSM8K: school maths word problems;
  - MATH: competition maths;
  - MMLU-Pro: 10-option multiple choice across many subjects;
  - AIME: very hard maths.

  We also used JEE exam questions and, later, CommonsenseQA (5-option multiple choice).
- **Same code as the paper:** the official prompts, answer parser and grader, unchanged.
- **One shared "pool" of answers.** For every question we generated 8 answers once and saved them. Every method reuses them; for example, every debate's round 1 is answers 1–3 from the pool. So all methods start from identical answers, and any difference comes from the method alone. It also saved a lot of compute.
- **Hardware:** free Kaggle notebooks (two 16 GB T4 GPUs, about 56 hours) and a lab PC with an 8 GB GPU (about 52 hours). In total about 240,000 generated answers.
- **Honesty rules.** We split the questions into a *tuning* set (567), where we were allowed to tune, and a *test* set (2,300), used only for final numbers. For the most important tests we also **pre-registered**: we wrote down and committed in git exactly what we would test, and what would count as success, *before* running anything. Results that were not planned this way are labelled **exploratory**. When a test set had been used too often, we drew **fresh questions** never used before.

## 4. The story, question by question

### Step 0: Does the paper reproduce? (Part 2 of the report)

- **On the paper's own setup** (five samples of 100 questions), our debate numbers match the paper's to within normal sample-to-sample variation.
- **On all 2,867 questions, masking does not beat plain debate:**
  - M²(S): −0.5 points;
  - M²(O): −0.9 points;
  - neither is significant, meaning the difference is small enough to be chance (see the glossary).

  The paper's 1-point gains were within the noise of 100-question samples.
- **A plain vote of 8 answers** (no debate) is only 1.5 points behind debate, at about 35% fewer tokens.
- **Two side findings:**
  - **MMLU-Pro format problem.** 15.6% of MMLU-Pro answers are marked wrong only because the model wrote the option's text instead of its letter. We map the text back to its letter ("lenient grading"). Every method gains 8–10 points, and the ranking stays the same.
  - **Round 2 fixes far more than it breaks.** Plain debate fixes 270 questions and breaks 63. M²(O) breaks the most (102), because keeping only one answer means everyone follows it, even when it's wrong.

### Question 1: Is the paper's assumption right? (Part 4)

- **How we tested it.** We tested the assumption directly. We showed an agent exactly *c* right and *e* wrong answers from the pool, and measured how often it then got the question right.
- **One right answer is almost enough.** On hard questions it takes the agent from 51% to 98%.
- **Wrong answers alone pull accuracy down** to 37–39%, worse than seeing nothing.
- **A wrong answer next to a right one does little damage.** The paper's formula predicts 46% for "1 right + 2 wrong"; we measured 70%.
- **So the assumption has the wrong shape.** Wrong answers mainly *dilute* right ones rather than doing damage on their own.
- **The surface.** We fitted a simple formula (a logistic model, the standard way to turn inputs into a probability) that predicts an agent's accuracy for any mix of right and wrong answers. We call it **the response surface**, and we reuse it later.

### Question 2: How good would a mask have to be? (Part 5)

- **The ceiling.** A *perfect* mask, which hides exactly the wrong answers, would add 6.5 points over debate. So masking *could* help a lot.
- **How we compared detectors.** We scored each one by **AUROC**: the chance that it rates a right answer above a wrong answer to the same question. 0.5 is a coin flip, and 1.0 is perfect.

| Detector | AUROC |
|---|---|
| The paper's two (token confidence, "is it correct?") | 0.64 |
| P(True): ask the model for the probability its answer is true | 0.74 |
| Agreement: how many of the other answers say the same thing | 0.85 |
| Program check: write a short Python program to recompute the answer (maths only) | 0.90 |
| Maths verifier: a separate model trained to score every step of a maths solution (maths only) | 0.91 |

- **Break-even.** Using the response surface, we found that to gain 2 points a mask must hide wrong answers at least 25 percentage points more often than right ones. The paper's detectors are nowhere near that.
- **The real test (pre-registered).** We masked with the maths verifier on 1,493 maths questions:
  - **The verifier:** it hides 76% of wrong answers and only 10% of right ones.
  - **Hiding any answer with a wrong step:** +2.1 points over debate.
  - **Keeping each answer up to its first wrong step:** +2.5 points over debate.
  - **Significance:** both are significant, and the first time any mask beat debate in our project.
  - **But not better than voting:** on maths a plain vote of 8 is already ahead of debate. The best mask beats the vote by only 1.3 points, which is not significant, and uses almost twice the compute.
  - **Caveats:** maths only, one model, and questions we had used before.
- **Takeaway:** the idea of MAD-M² works with a strong enough detector; its own detectors are too weak. It doesn't make masked debate the best choice on maths.

### Question 3: Is a good detector better used to skip the debate? (Part 6)

If a detector can tell good answers from bad ones, it can often tell that no debate is needed. **Select-or-Debate**, our method, does this for each question:

1. **Score:** rate the three round-1 answers. A small learned model (the "combiner") mixes several signals into one score per answer.
2. **Stop:** if all three agree and the top score is high, answer now.
3. **Select:** if one answer scores very high, take it.
4. **Debate:** otherwise, debate with only the answers that scored well.
5. **Vote:** a vote over both rounds, weighted by the scores.

What we found:
- **On the test set:** our full version scores 68.3%, against 67.4% for debate. That isn't significant, so call it a tie. It beats both MAD-M² variants by about 2 points, which is significant.
- **The cheap version** matches debate (67.3%) with **40% fewer tokens**.
- **Against older methods** at the same cost, it beats a confidence gate in the style of DOWN (Eo et al., 2025) by 2.7 points, and early-stopping voting by 1.5.
- **On 1,000 fresh questions (pre-registered),** the overall win was not significant (+0.7). Split by task:
  - **Maths:** it wins (+2.2, significant). Skipping debates is safe there.
  - **MMLU-Pro:** it loses slightly (−1.5), because there debate is genuinely worth it.
- **Retuning the MMLU-Pro thresholds on 1,000 more questions** (pre-registered) made it *worse* (−3.8). The cause is the final step: voting over both rounds lets round-1 answers outvote debate's corrections.
- **On maths, skipping and masking don't stack.** Both reach about 82%. A good verifier is worth about 2.5 points, whichever way you use it.
- **Practical rule:** on maths, skip the debate when the detector is confident. On MMLU-Pro, always debate.

### Question 4: Does it survive harder conditions? (Part 7)

- **A planted, persuasive wrong answer.** We replaced one round-1 answer with a confident, well-written wrong solution.
  - **Debate drops 18 points.**
  - **M²(O) doesn't catch it:** it keeps the planted answer 35% of the time, about the same as picking one of three answers at random (33%).
- **JEE exam with negative marking** (wrong answers lose marks, so skipping can pay):
  - **The skip rule from the JEEBench paper** lost marks on the test years (38 → 32).
  - **Our detector** gained marks (38 → 43).
  - Neither difference is significant: there are only 139 test questions.
- **A second model, Llama-8B:**
  - **Masking** again doesn't beat debate.
  - **Debate** loses to a plain vote of 8, by 3.2 points.
  - **Our detector**, trained on Qwen, needed its scores re-aligned to Llama's scale (matched by rank, without any Llama labels) before it worked.

### Question 5: Is debate worth it at all? (Part 8)

This was already known from earlier papers; we confirmed it on fresh questions and extended it to every model and task we ran.

| Debate minus a vote of 8 answers | Points |
|---|---|
| Qwen-7B, MMLU-Pro (all questions / fresh questions) | +6.3 / +4.8 |
| Qwen-7B, MATH (all questions / fresh questions) | −4.1 / −2.8 |
| Llama-8B, GSM8K | −7.0 |
| CommonsenseQA, all three models | level or behind |

- **Debate pays on some tasks and some models only.**
- **It costs more:** about 1.5 times the tokens of a vote of 8.

### Question 6: Can we predict a debate before running it? (Part 9)

- **The test.** We used the response surface to predict, *before running anything*, how debate would score for:
  - four models: Qwen-7B, Llama-8B, Phi-4-mini and Qwen-32B;
  - three tasks: MATH, MMLU-Pro and CommonsenseQA;
  - on new questions.

  We committed the predictions, then ran the debates.
- **Result:** predictions missed by 3.6 points on average, against 5.4 for simply assuming "debate changes nothing". The biggest model, Qwen-32B, was predicted best (misses of 0.1 to 2.6 points).
  - **The catch:** two simpler versions of the prediction do about as well (3.8 and 3.9 points), so our extra detail isn't shown to help.
  - **Not yet useful for choosing:** it can't tell when debate beats a vote of 8. Following the predictions does no better than always voting.
  - Masking failed again in all 12 model-task combinations, called "cells".
- **Why they missed:** the three agents don't vote independently. After reading the same answers they usually agree, so debate behaves like a single agent.
- **A corrected model** that accounts for this missed by only 2.2 points on 1,174 further new questions (pre-registered).
- **When debate beats voting.** The surface also tells us when debate should beat a vote of 8. The key is how wrong answers spread:
  - **Maths:** wrong answers scatter, since there are many different wrong numbers. So even 2 right answers out of 8 usually win the vote (62% of the time), and the vote already rescues hard questions.
  - **Multiple choice:** wrong answers bunch on one tempting option. With 2 right out of 8, the vote wins only 13% (MMLU-Pro) or 2% (CommonsenseQA) of the time. That's where debate's ability to rescue a hard question pays.
  - **Check:** this explanation matches new data reasonably well, with a correlation of 0.57.

## 5. If you remember only five things

1. **MAD-M² as published doesn't help:** −0.5 and −0.9 points on 2,867 questions. Its detectors are barely better than a coin flip (0.64).
2. **One right answer is almost all an agent needs:** 51% → 98%. Wrong answers mostly just dilute the right ones.
3. **Masking works with a strong checker, but only just.** A maths verifier makes it beat debate by 2.5 points; a plain vote of 8 is about as good on maths.
4. **Whether to debate depends on the task:** yes for hard multiple choice; no for maths, where a vote of 8 is as good and cheaper. Wrong answers scatter on maths and bunch on multiple choice.
5. **We tested honestly.** Key claims were pre-registered and checked on fresh questions, and we report our negative results too.

## 6. Words and numbers you'll see

| Term | What it means |
|---|---|
| **Points** | Percentage points of accuracy. 67% → 69% is +2 points. |
| **Tokens** | Words and word pieces the model reads and writes; our measure of cost. |
| **CoT / single answer** | The model answers once, reasoning step by step. |
| **Vote of 8 (SC-8, self-consistency)** | Sample 8 answers, take the most common. Our main "no debate" baseline. |
| **95% CI [a, b]** | The range where the true difference most likely lies. If it includes 0, the difference could be chance. |
| **Significant, p-value** | p is how likely a gap this big would be if the methods were really equal. Below 0.05 counts as significant. |
| **Holm correction** | When we run several tests at once, it raises the bar, so a lucky result doesn't count as a win. |
| **Bootstrap** | Re-drawing the questions at random thousands of times, to see how much a result would wobble. This gives the CI. |
| **McNemar test** | Compares two methods on the same questions, looking only at questions where one is right and the other wrong. |
| **Paired** | Both methods answer the same questions from the same round 1, so the comparison is exact. |
| **AUROC** | The chance a detector rates a right answer above a wrong one. 0.5 is a coin flip, 1 is perfect. |
| **Combiner** | A small learned model (logistic regression) that merges several detector signals into one score. |
| **Verifier (PRM)** | Qwen2.5-Math-PRM-7B, a model that scores each step of a maths solution. |
| **Response surface** | Our fitted formula: an agent's chance of being right after seeing *c* right and *e* wrong answers. |
| **Oracle mask** | A cheating mask that knows the true answers. Used only to measure the ceiling. |
| **Break-even** | How good a detector must be before masking starts to pay. |
| **Pre-registered vs exploratory** | Pre-registered tests were fixed in writing before the data existed. Exploratory ones were looked at afterwards, so treat them as hints. |
| **Tuning / test split; fresh questions** | Tune on one set and report on another. Fresh questions are ones never used anywhere before. |
| **Lenient grading** | Accepting an MMLU-Pro answer written as the option's text, not just its letter. |
| **Brier score** | How good probability predictions are; lower is better. Used to compare prediction models. |
| **4-bit (AWQ)** | A compressed model that fits on small GPUs. |

## 7. Where things are

| Path | What's there |
|---|---|
| `report/report.md`, `report/report.pdf` | The full report: ten parts in the order above. |
| `report/slides/MAD-M2_project.pptx` | The deck: a 13-slide, 15-minute talk with a speaker script in the notes, then backup slides for questions. |
| `madmm/` | All the code. |
| `results/` | Every result table, one folder per experiment. |
| `notes/preregistration*.md` | What we promised to test, before testing it. |
| `notes/progress.md` | Day-by-day log. |

Folders and commits use experiment codes. This is what each one means:

| Code | What it is | Report part |
|---|---|---|
| E1, E2 | The answer pool; reproduction runs | 2 |
| E3 | The right/wrong grid behind the response surface | 4 |
| E4, E5, E10 | Perfect mask; detectors; the verifier-mask test | 5 |
| E6 (v1–v3), E11, E12 | Select-or-Debate; skip plus mask; the MMLU-Pro retune | 6 |
| E7, `jee`, `llama` | Planted answer; JEE; Llama | 7 |
| E8, E9, `theory` | Prediction test; corrected model; when debate beats a vote | 9 |

## 8. Status

Everything is done. The last runs, Qwen-32B in the prediction test, finished on 28 November 2026; every number in the report, slides and this guide includes them.
