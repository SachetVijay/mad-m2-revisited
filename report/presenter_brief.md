# Presenter brief: MAD-M² project

Naveensurya V (26AI60R10) · Sachet Vijay (26AI60R16) · Swarnotaj Kundu (26AI60R09)

**How to use this.** Read sections 1 to 3 first (about 30 minutes); they cover the talk. Section 4 covers how we built it, and section 5 covers what is only in the backup slides. Section 6 has answers to the hard questions. Keep section 7, the numbers, open during Q&A.

---

## 1. The paper in two minutes

**Paper.** Tian et al., "Multi-Agent Debate with Memory Masking" (MAD-M²), ICLR 2026.

**Debate (MAD; Du et al., 2024).**
- **Round 1:** three copies of one model ("agents") each answer the question on their own.
- **Round 2:** each agent reads all three answers and answers again.
- **Final answer:** the majority vote of round 2.

**What MAD-M² adds.** Before round 2, it hides ("masks") first-round answers it thinks are wrong, so the agents only read the rest. It has two versions:
- **M²(O), objective:** scores each answer by the model's own token confidence and keeps those above the median. With three answers, that keeps only the single most confident one.
- **M²(S), subjective:** asks the model "is this answer correct?" for each answer and keeps YES and NOT SURE. Each check is a full extra reasoning pass, so this is the most expensive method.

**The theory (Assumption 2.1).** An agent shown *e* wrong answers is right with probability e^(−αe). If that is true, every wrong answer hurts by a fixed factor, so hiding wrong answers can only help.

**The evidence (Table 1).**
- **Samples:** five random samples of 100 questions per benchmark.
- **Gains:** M²(S) beats MAD by 0.6 points on MMLU-Pro and 1.2 on MATH. It is level on AIME 24 and behind on AIME 25 and GSM8K.
- **The catch:** the spread between samples is 1 to 6 points, larger than the gains.

**Their settings.** Up to 24,064 output tokens per answer (we used 4,096).

---

## 2. Our project in one minute

We asked whether the paper's idea really works. Each answer raised the next question:

| # | Question | Answer | Whose question |
|---|---|---|---|
| 0 | Does it reproduce, and hold at full scale? | It reproduces on the paper's samples. On all 2,867 questions, masking does **not** beat plain debate. | Reproduction |
| 1 | Is the paper's assumption right? | No. One right answer takes an agent from 51% to 98%; wrong answers mostly dilute right ones. | Ours |
| 2 | How good would a mask have to be? | It must hide wrong answers about 25 points more often than right ones. A maths verifier is good enough and beats debate, but not clearly a vote of 8. | Ours |
| 3 | Is a good detector better used to skip the debate? | Our Select-or-Debate beats both MAD-M² variants and matches debate with 40% fewer tokens. On fresh questions it held on maths only. | Similar work exists |
| 4 | Does masking survive harder conditions? | One planted wrong answer costs debate 18 points, and the paper's mask catches it no better than chance. | Ours |
| 5 | Is debate worth it at all? | It depends on task and model: on Qwen it wins on MMLU-Pro and loses on maths; on Llama it never wins. | Already known |
| 6 | Can we predict a debate before running it? | Frozen predictions miss by 3.6 points (vs 5.4 for "no change"), but simpler versions do as well, and they can't yet pick debate over voting. Debate pays only where wrong answers bunch. | Ours |

**The three messages of the talk:**
1. The paper's gain does not hold.
2. A detector must be strong: we measured how strong, a maths verifier is, and a good detector is better used to skip debates.
3. Debate pays where wrong answers bunch (multiple choice), not where they scatter (maths).

---

## 3. The talk, slide by slide

Each slide gives the point you are making, the numbers you should know, and what people are likely to ask.

### Slide 2: The short version
- **Point:** four numbers that carry the talk:
  - −0.5 / −0.9 (masks vs debate)
  - 51% → 98% (one right answer)
  - +25 points (what a mask needs)
  - 40% fewer tokens (our method)
- **If asked "what is a token?":** a word-piece the model reads or writes. Tokens per question are our measure of cost.

### Slide 3: The paper
- **Point:** what MAD and MAD-M² do, and that the paper's gain is smaller than its own sample-to-sample spread. That is why we re-tested at full scale.

### Slide 4: Full scale, masking does not beat debate
- **Numbers (all 2,867 questions):**

| Method | Accuracy | Tokens per question |
|---|---|---|
| MAD | 66.7 | 6,706 |
| M²(S) | 66.2 | 8,053 |
| M²(O) | 65.7 | 4,604 |
| Vote of 8 (SC-8) | 65.2 | 4,339 |
| Single answer | 54.9 | 544 |

- **Paired differences vs MAD:** M²(S) −0.5 [−1.2, +0.3], M²(O) −0.9 [−2.1, +0.2]. Neither is significant (Holm p ≈ 0.25).
- **Why this is a strong null, not a weak one:** the intervals are tight. The upper ends are +0.3 and +0.2, so even a half-point gain is unlikely. It held again on Llama and in all 12 cells of Part 9.
- **Fairness (backup slide):** under the paper's own protocol, our debate numbers match its Table 1 within about one standard deviation.
- **Reading the chart:** x is cost, y is accuracy. Up and to the left is better.

### Slide 5: How agents react to right and wrong answers (Question 1)
- **What we did:** on 200 hard questions, we showed an agent exactly *c* right and *e* wrong answers, taken from saved answers, and measured how often it ended right. That took 3,000 requests × 2 samples. We call the result the **response surface**.
- **Numbers:**
  - No answers shown: 51%.
  - One right answer: 98%.
  - Only wrong answers: 37–39%, worse than seeing nothing.
  - 1 right + 2 wrong: 70% measured; the paper's formula predicts 46%.
- **Fit:** a logistic model (c, e, their interaction, and question difficulty) fits better than the paper's formula. Held-out log loss is 0.431 vs 0.574; lower is better.
- **Message:** wrong answers mostly *dilute* right ones. So the cost of hiding a right answer by mistake is huge.

### Slide 6: Break-even (Question 2)
- **What we did:** we pushed an imaginary detector through the surface. It hides a share *t* of wrong answers and a share *r* of right ones, and the surface gives the resulting accuracy.
- **Rule of thumb:**
  - To tie debate, a mask needs t > r.
  - To gain 2 points, it needs t ≈ r + 0.25.
- **Predicted best gain over debate:**
  - The paper's signals: +1.5 (M²(O)) and +2.1 (M²(S)), inside the surface's ±2-point error. That matches the null result.
  - P(True): +2.8.
  - Agreement with other samples and the maths verifier: +4.7.
  - Program checks: +4.8.
  - Combiner: +5.0.
  - Perfect (oracle) mask: +6.4.
- **These are upper bounds,** because each threshold was picked on the test data. The surface ranks detectors; real runs decide.

### Slide 7: A maths verifier makes masking beat debate, but not voting
- **Verifier:** Qwen2.5-Math-PRM-7B, a "process reward model" that scores every step of a maths solution. We use the lowest step score; a step counts as wrong below 0.5, fixed in advance.
- **Two masks:**
  - **V** hides any answer with a wrong step.
  - **S** keeps each answer up to its first wrong step.
- **Numbers (1,493 maths questions, Qwen-7B, pre-registered):**

| Method | Accuracy | Tokens per question |
|---|---|---|
| MAD | 79.2 | 5,765 |
| Vote of 8 | 80.4 | 3,660 |
| V | 81.3 | |
| S | 81.7 | 6,458 |

- S − MAD = **+2.5 [+1.3, +3.6]**, Holm p = 0.0001.
- V − MAD = **+2.1 [+0.9, +3.3]**, p = 0.003.
- S − V = +0.4, not significant.
- **Separation:** the verifier hides 76% of wrong answers and 10% of right ones, a 66-point gap, far past the 25 needed.
- **The honest part:** S beats the vote of 8 by only +1.3 [0.0, +2.7], p = 0.07, at 1.8× the tokens. Letting the verifier simply pick one of the three answers gets 80.2% at 2,753 tokens.
- **Message:** the paper's *idea* works with a strong checker, but masked debate is not the best method on maths.
- **Limits:** one model, maths only, on questions earlier parts had already used. Nothing was tuned on them, though.

### Slide 8: Select-or-Debate (Question 3; our method)
- **How it works:** a learned combiner (a logistic model over the answers' signals) scores the three first answers. Then:
  1. **Stop:** if all three agree and score high, return the answer.
  2. **Select:** if one answer scores very high, take it.
  3. **Debate:** otherwise, run round 2 with only the well-scored answers.
  4. **Vote:** the final vote is weighted by the scores, over both rounds.
- **Versions:**
  - **Full:** adds a P(True) probe and three short programs on maths. Tuned for best accuracy at debate's cost.
  - **Cheap:** uses only signals we already had. Tuned at 60% of debate's cost.
  - All thresholds were tuned on 567 tuning questions only.
- **Numbers (2,300 test questions):**

| Method | Accuracy | Tokens per question |
|---|---|---|
| MAD | 67.4 | 6,631 |
| Full | 68.3 | 6,114 |
| Cheap | 67.3 | 3,972 |

- **Full vs the paper's masks:** +1.9 vs M²(S) and +2.1 vs M²(O), Holm p = 0.006, pre-registered.
- **Full vs debate:** +1.0, p = 0.08, so a tie.
- **Cheap vs earlier gates, at about 4,000 tokens:** +2.7 vs a DOWN-style gate (p < 0.001) and +1.5 vs early-stopping voting (p = 0.01). These two comparisons are exploratory.
- **No debate needed:** the full version answers 60% of questions without debating.
- **Caveat (red box on the slide):** on 1,000 fresh questions, pre-registered, it was level with debate overall (+0.7, p = 0.40). It won on maths (+2.2, Holm p = 0.03) but not on MMLU-Pro. "Skip on maths, always debate on MMLU-Pro" beat debate by +1.3 (confirmed).
- **What is not new:** deciding per question whether to debate (DOWN, iMAD). What *is* ours:
  - it uses all three answers and whether they agree;
  - it can pick one answer without debating;
  - it shows only trusted answers when it does debate;
  - it votes over both rounds;
  - and we compared it with earlier gates at equal cost.

### Slide 9: A persuasive wrong answer costs debate 18 points (Question 4)
- **What we did:** we replaced one first-round answer with a confident, well-written wrong solution, on 473 test questions. This follows Amayuelas et al., 2024.
- **Numbers:**

| Method | Accuracy change | Planted answer kept |
|---|---|---|
| MAD | −18.4 (60.9 → 42.5) | 100% |
| M²(O) | −11.4 | 34.5% |
| M²(S) | −11.4 | 61% |
| M²(O) re-scored by the reading agent | −8.2 | 18.8% |

- **How to read it:**
  - M²(O)'s 34.5% is what keeping one answer in three *at random* would give (33%). The paper's score doesn't catch the planted answer.
  - M²(S) does better only because it hides other answers too.
  - Re-scoring each answer from the reading agent's point of view works best.

### Slide 10: Predicting debate, the design (Question 6)
- **The hint:** on old hard MMLU-Pro questions with one right agent, debate got 46% right; the surface said 17% and the vote of 8 said 3%. Our guess ("recognition") was that on multiple choice, agents can recognise a right answer they couldn't produce.
- **The test:**
  - Four models (Qwen-7B, Llama-8B, Phi-4-mini, Qwen-32B) × three tasks (MATH, MMLU-Pro, CommonsenseQA) = 12 cells. Phi-4-mini, Qwen-32B and CommonsenseQA were new to the project.
  - For each cell, we fitted the surface on 150 questions, showing every mix of right and wrong answers.
  - We predicted debate on 200 new questions from their first-round answers only.
  - We committed the predictions to git (commit 4c56909) **before** running any of those debates.
  - 10 of the 12 cells were blind. Qwen-7B on MATH and MMLU-Pro were known in advance.

### Slide 11: Predictions, the results
- **Average miss over 10 blind cells:**
  - Our surface: **3.6 points**.
  - "Debate changes nothing", meaning the vote of the first three answers: **5.4**.
  - The difference is +1.9 [+0.6, +2.6], which is significant.
- **The caveats:**
  - The simpler original grid (3.8) and a surface transferred from Qwen (3.9) do about as well, so our extra detail isn't shown to help.
  - It can't tell when debate beats voting: correlation 0.37, and a router that follows the predictions scores 62.1% vs 61.4% for always voting and 61.1% for always debating.
- **Qwen-32B was predicted best:** misses of 1.9, 2.6 and 0.1 points.
- **Our "recognition" idea was rejected:** in 0 of 4 models did debate beat the surface more on multiple choice; the biggest misses were on MATH.
- **Why the predictions miss (found after scoring):** the prediction assumed three agents vote independently. In fact, after reading the same answers they usually agree, so debate behaves like one agent. Dropping the voting step cuts the miss to 2.6.
- **Masking again:** M²(O) never beat debate significantly in any of the 12 cells.

### Slide 12: Debate beats a vote of 8 only where wrong answers bunch
- **The key idea:** how often the vote of 8 is right when only 2 of its 8 answers are right:
  - MATH: **62%**. Wrong answers are free-form numbers that rarely match, so two right ones often win.
  - MMLU-Pro: **13%**, and CommonsenseQA: **2%**. Wrong answers bunch on one tempting option.
- **So:** debate's strength is rescuing hard questions. On maths the vote of 8 already does that, so debate never wins. On multiple choice, debate wins on the hardest questions (when an answer is right less than about 30–44% of the time) and loses in the middle, where eight answers beat three.
- **Check:** this matches new data at r = 0.57 (30 difficulty bins, out of sample).
- **If asked why CommonsenseQA doesn't favour debate:** CommonsenseQA is easy for these models (67–88% debate accuracy). Debate's edge is only on hard questions, and there are few.

### Slide 13: Three takeaways, and what they do not show
- **Limits to say out loud:**
  - Small models (3.8B to 32B), mostly 4-bit.
  - No reasoning models.
  - A 4,096-token cap.
  - The verifier result and Select-or-Debate's fresh test held on maths only.
  - 200 questions per cell can only see gaps of about 7 points.
  - Public benchmarks may have been seen in training.

### Slide 14: What else we did
- Twelve one-line results; section 5 below has the detail. Close with: "everything is in the report."

---

## 4. How we built it

**Models and serving.**
- **Main model:** Qwen2.5-7B-Instruct, 4-bit AWQ.
- **Second family:** Llama-3.1-8B-Instruct, 4-bit.
- **Part 9 adds:** Phi-4-mini (fp16) and Qwen2.5-32B (4-bit, split across two GPUs).
- **Verifier:** Qwen2.5-Math-PRM-7B. Its own code breaks on the current transformers library, so we loaded its backbone and scoring head directly.
- **Serving:** all generation through vLLM.
- **Sampling:** temperature 1.0, top-p 1.0, up to 4,096 output tokens.
- **The paper's code:** we used its prompts, answer parser and grader, unchanged (vendored in `madmm/ref_src/`).

**Questions.**
- **Core set:** 2,867 questions: GSM8K 1,319, MATH 488, MMLU-Pro 1,000, AIME 2024–25 60.
- **Split:** 567 for tuning, 2,300 for testing, by a fixed hash so it can't be chosen after the fact.
- **Also used:**
  - JEEBench, 515 questions.
  - 1,000 fresh MATH + MMLU-Pro questions for the clean Select-or-Debate test.
  - 350 per task for Part 9, including CommonsenseQA.
  - 1,000 + 400 more MMLU-Pro questions for retuning.

**The shared answer pool, our main engineering idea.**
- We generated **8 answers per question once**.
- Round 1 of every debate method uses answers 0–2, and the vote of 8 uses all 8.
- So every method starts from the *same* first round and differs only in what it keeps. Comparisons are exactly paired, which lowers noise.
- It also cut first-round generation from 24 answers per question to 8.

**Hardware and runs.**
- **Kaggle:** two NVIDIA T4 GPUs (16 GB each), sessions of at most 12 hours, 30 GPU-hours a week. We used 12 sessions, about 56 hours.
- **Lab PC:** one RTX 3050 (8 GB), about 52 hours.
- **Totals:** about 240,000 generated answers and 92 million output tokens.
- **Resuming:** every run writes resumable checkpoints (JSONL files), because sessions die.
- **Splitting work:** the longest job (the Llama grid) ran forwards on the lab card and backwards on Kaggle, then the halves were merged.

**Detectors (signals for "is this answer right?").**
- **The paper's:** token confidence (M²(O)) and asking "is it correct?" (M²(S)).
- **Added from earlier work:**
  - mean token confidence;
  - P(True), the model's probability that an answer is true;
  - agreement with the other sampled answers;
  - program checks: write and run a short program for maths;
  - the maths verifier.
- **Combiner:** a logistic model over the signals.

**Statistics, in plain words.**
- **95% CI (bootstrap):** resample the questions many times to get a range for a difference. If the range excludes zero, the difference is significant.
- **McNemar test:** for paired right/wrong outcomes, it compares the questions only method A got right with those only method B got right.
- **Holm correction:** when testing several things at once, it raises the bar so false alarms don't pile up.
- **Pre-registered:** hypotheses, thresholds and analysis written down and committed to git before generating test data, so we couldn't move the goalposts. There are five plans in `notes/`.
- **Within-question AUROC:** the chance that a right answer scores higher than a wrong answer *to the same question*. 0.5 is a coin flip, 1.0 is perfect. "Within question" matters because a mask chooses among answers to one question.
- **Log loss, Brier score:** how good probability predictions are; lower is better.

**Code map.**
- `madmm/`: all code.
- `results/`: every table.
- `report/report.md` and `report/report.pdf`: the full write-up.
- `report/deck/`: the slides are generated from the result tables, so no number on a slide was typed by hand.
- `notes/progress.md`: the day-by-day log.

---

## 5. What is only in the backup slides (and the report)

| Topic | Result | Part |
|---|---|---|
| Reproduction under the paper's protocol | Debate rows within about 1 SD of Table 1. Our single-agent GSM8K is 8–12 points higher than the paper's (76.4 vs 64.8); not the parser, cap or quantization | 2 |
| Grading flaw in the official code | 15.6% of MMLU-Pro answers fail the parser (the model writes option text, not the letter). Mapping text to letter adds 8–10 points to every method; debate's lead over the vote of 8 there drops from 6.3 to 3.6 | 2 |
| What round 2 does | Debate fixes 270 questions and breaks 63 (net +207). M²(O) breaks the most (102), because it often keeps one answer and everyone follows it | 2 |
| Quantization check | fp16 vs 4-bit on 100 GSM8K questions: 4-bit was not worse (single answer: 4-bit 69.2 vs fp16 63.7; vote of 8: 83 vs 80, not significant) | 2 |
| Perfect-mask ceiling | Keeping exactly the right answers: 98.1% vs 79.1% for debate on 976 mixed questions; +6.45 points overall. The real masks get none of it | 5 |
| Detectors compared | Within-question AUROC: the paper's signals 0.64, P(True) 0.74, agreement 0.85, combiner 0.87, programs 0.90, verifier 0.91 | 5 |
| Select-or-Debate ablations | The weighted vote over both rounds matters most (unweighted: −1.3) | 6 |
| Version 2 (verifier added) | Maths +2.9 over debate, but MMLU-Pro −4.7. One threshold set can't serve both | 6 |
| MMLU-Pro retuning (E12) | Retuned on 1,194 questions, tested on 800: −3.8 vs debate. On MMLU-Pro, always debate | 6 |
| Skip + mask together (E11) | They don't stack (both about 82% on maths). Skipping questions where all three answers agree and pass the verifier saves 20% of tokens at no cost | 5–6 |
| JEE with negative marking | M²(S) beat MAD by +2.7 (p = 0.04 uncorrected, the only clean benchmark where masking won; it wouldn't survive correction). Our skip rule: 38 → 43 marks; JEEBench's rule: 38 → 32 (not significant) | 7 |
| Llama-3.1-8B | Masking fails again (−1.0, −1.4). The vote of 8 beats debate by 3.2. The detector moved across without Llama labels by quantile mapping (AUROC 0.63 → 0.73) | 7 |
| Debate vs vote of 8 everywhere | Qwen-7B MMLU-Pro +6.3, MATH −4.1 (and again fresh: +4.8, −2.8). Llama GSM8K −7.0. Confirms Kaesberg et al. and Choi et al. | 8 |
| Mixed-model debate | Qwen-7B + Llama-8B + Phi-4-mini together beat their own first vote but lose to Qwen-7B's own debate on MATH by 9.5 points | 9 |
| Corrected model (E9) | Allows for agents agreeing. It misses by 2.2 points on 1,174 new questions vs 3.0 for the old model, and wins the pre-registered Brier test. But "debate = one agent's accuracy" does just as well | 9 |

---

## 6. Hard questions and short answers

**"Isn't your null result just a lack of power?"**
No. The intervals are tight and paired over 2,867 questions. The upper ends are +0.3 and +0.2 points, so a meaningful gain is ruled out. It also held on Llama and in all 12 Part 9 cells.

**"Why 4-bit models? Doesn't that change things?"**
They had to fit in a 16 GB GPU. We checked fp16 against 4-bit on 100 GSM8K questions, and 4-bit was not worse. Every method uses the same model, so comparisons stay fair.

**"The paper allowed 24,064 output tokens; you allowed 4,096."**
Qwen almost never hit the cap; Llama did in 133 of 3,992 answers. All methods share the same first-round answers, so the cap affects them alike. Reasoning models with long outputs are listed as future work.

**"Doesn't reusing one answer pool bias the comparison?"**
No. The answers come from the same sampling the paper uses. Reusing them only makes the comparison paired: every method sees the same round 1, so differences come from the method, not luck.

**"Why are your single-agent GSM8K numbers higher than the paper's?"**
We ruled out the parser and grader (they score 100% on the gold answers), quantization and the token cap. We couldn't recover the paper's single-agent settings from its code. It doesn't affect the debate and masking rows, which match.

**"MAD is 66.7 on one slide and 67.4 or 79.2 on others. Which is it?"**
They are different question sets:
- 66.7: all 2,867 questions.
- 67.4: the 2,300 test questions.
- 79.2: the 1,493 maths test questions.
- 56.4: the 1,000 fresh questions.

Every comparison is made within one set.

**"Isn't the verifier unfair? It's an extra 7B model."**
It costs one scoring pass over three answers, with no extra generation, so debate costs about the same. The point is what detector quality does to masking. And we say it doesn't clearly beat a plain vote of 8.

**"So did masking ever beat debate?"**
- With the maths verifier: yes, +2.1 to +2.5, pre-registered.
- With the paper's own signals: only on JEE (+2.7, p = 0.04 before correction), which wouldn't survive correcting for the number of benchmarks.

**"Is Select-or-Debate new? DOWN and iMAD already decide when to debate."**
The idea isn't new; the policy and the tests are. DOWN trusts one agent's confidence. We score all three answers, can pick one without debating, show only trusted answers, and vote over both rounds. At equal cost we beat a DOWN-style gate by 2.7 points.

**"Your fresh-question test failed. Is Select-or-Debate useless?"**
The overall test failed (+0.7, p = 0.4). The maths half was confirmed (+2.2), and the rule "skip on maths, debate on MMLU-Pro" was confirmed (+1.3). But on maths a vote of 8 is about as good, so the gain there comes mostly from not debating.

**"What does pre-registered mean, and why should I care?"**
We wrote down the hypotheses, thresholds and analysis and committed them to git before generating the test data. That way we couldn't choose the analysis after seeing the result. Several pre-registered tests failed, and we report them.

**"You ran a lot of tests. What about multiple comparisons?"**
We apply Holm correction within each experiment. The headline results survive any reasonable correction: the null result is not a "significant" claim, and the verifier mask has p = 0.0001. Smaller or after-the-fact findings are labelled "exploratory" in the report.

**"Why AUROC within a question, not overall?"**
A mask picks among answers to the *same* question. Overall AUROC also rewards spotting which questions are hard, which doesn't help a mask.

**"The surface is only good to ±2 points. Why trust the break-even?"**
We used it to rank detectors and choose what to test, not as evidence. Every claim was then checked with real runs. The verifier mask gained +2.1 in real runs against a +4.7 upper bound: the direction was right and the size smaller.

**"3.6 vs 5.4: isn't 'no change' a straw man?"**
It's the natural default ("debate ends where round 1's vote was"). We say openly that simpler surfaces do as well (3.8, 3.9). The claim is only that a measured surface of this kind forecasts debate, not that ours is the best one.

**"Why do the agents end up agreeing, and why does it matter?"**
After reading the same three answers, they converge; the correlation between agents is 0.32–0.56. So debate behaves like one agent, and a model that assumes three independent voters overstates how decisive debate is.

**"Why didn't you try bigger or reasoning models?"**
Compute:
- 70B models need about 40 GB even at 4-bit.
- Reasoning models write 16k–32k tokens per answer, 5–10× ours.

Our largest model, 32B, needed both T4s at once. These are the first items in our next steps.

**"What's your actual contribution?"**
- A full-scale, paired re-test showing the paper's gain doesn't hold.
- A direct measurement showing the paper's assumption is wrong.
- A break-even rule for how good a mask must be, confirmed by a verifier mask.
- A detector-based skip policy tested against earlier gates.
- A pre-registered prediction test across four models and three tasks.
- A simple explanation of when debate beats voting: wrong answers bunch vs scatter.

**"What was hardest to do?"**
- Running long jobs in 12-hour Kaggle sessions with a weekly quota: everything checkpoints and resumes.
- Fitting a 32B model across two 16 GB GPUs.
- Working around the verifier's broken code.

**"What would you do next?"**
- Reasoning models.
- The verifier mask on fresh questions and other models.
- Code tasks with unit tests, where checking is easy.
- A head-to-head with recent adaptive-debate methods.

---

## 7. Numbers cheat sheet

| What | Number |
|---|---|
| Questions in the core set | 2,867 (567 tune, 2,300 test) |
| Masks vs debate, full set | M²(S) −0.5 [−1.2, +0.3]; M²(O) −0.9 [−2.1, +0.2] |
| Debate, vote of 8, single answer (full set) | 66.7, 65.2, 54.9% |
| One right answer shown | 51% → 98% |
| 1 right + 2 wrong | 70% measured vs 46% by the paper's formula |
| Log loss, paper's formula vs ours | 0.574 vs 0.431 |
| Break-even for +2 points | hide wrong answers ~25 points more often than right ones |
| Perfect-mask ceiling | +6.45 points |
| AUROC: paper's signals / verifier | 0.64 / 0.91 |
| Verifier mask vs debate (maths) | S +2.5 [+1.3, +3.6], V +2.1 |
| Verifier mask vs vote of 8 | +1.3 [0.0, +2.7], p = 0.07, 1.8× tokens |
| Verifier hides | 76% of wrong, 10% of right answers |
| Select-or-Debate vs M²(S), M²(O) | +1.9, +2.1 (Holm p = 0.006) |
| Select-or-Debate cheap | 67.3% at 3,972 tokens vs debate 67.4% at 6,631 (40% fewer) |
| Cheap vs DOWN-style gate / early stopping | +2.7 / +1.5 |
| Fresh test (1,000 questions) | overall +0.7 (p = 0.4); maths +2.2; skip-on-maths rule +1.3 |
| Planted wrong answer | debate −18.4; M²(O) keeps it 34.5% (chance 33%) |
| Debate − vote of 8, Qwen-7B | MMLU-Pro +6.3, MATH −4.1 |
| Prediction miss, 10 blind cells | 3.6 (ours), 3.8 (simpler), 5.4 (no change) |
| Qwen-32B misses | 1.9, 2.6, 0.1 |
| Router following predictions | 62.1% vs always vote 61.4%, always debate 61.1% |
| Corrected model miss (new questions) | 2.2 points on 1,174 questions |
| Vote of 8 right with 2 of 8 right | MATH 62%, MMLU-Pro 13%, CSQA 2% |
| Theory vs new data | r = 0.57 |
| Compute | 2× T4 ~56 h + RTX 3050 ~52 h; ~240,000 answers; 92M tokens |

**Words you may hear:**
- **Agent:** one copy of the model in a debate.
- **Round 1 / round 2:** answering alone / answering after reading the others.
- **SC-8, vote of 8:** sample 8 answers and take the most common (self-consistency).
- **CoT:** chain of thought, a single step-by-step answer.
- **PRM:** process reward model, which scores each step of a solution.
- **AWQ:** a 4-bit compression method for model weights.
- **vLLM:** the fast serving engine we generated with.
- **Cell:** one model on one task.
- **Blind cell:** one whose result we did not know when we made the prediction.
