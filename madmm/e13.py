"""E13. The E10 verifier masks on 600 fresh MATH questions (pre-registered: notes/preregistration_e13.md).

E10 found that masking with a maths verifier beats plain debate (+2.5 points for the step mask S, +2.1 for the answer mask
V), but on the old test split, which earlier parts had used. E13 repeats E10 unchanged on the 600 fresh MATH questions
of the v3 test (results/fresh/), where no masked debate has ever been run.

Everything is reused from E10: the masks V and S, the 0.5 threshold, the note that replaces removed steps, and the
statistics. The inputs already exist from the v3 run: round-1 answers (pool answers 0-2), plain-debate (MAD) round 2,
the vote of 8, and Qwen2.5-Math-PRM-7B step scores for the three round-1 answers. Only contexts that a mask changes are
generated; everywhere else the context equals MAD's and MAD's record is used.

python -m madmm.e13 build   -> results/e13/jobs.jsonl, results/e13/contexts.json
python -m madmm.e13 eval    -> results/e13/results.md, results/e13/results.json   (reads results/e13/out/*.jsonl)
"""
import json
import sys
from collections import Counter

import numpy as np

from madmm import analysis as A
from madmm import core
from madmm.e10 import NOTE, THR, paired
from madmm.e6_eval import toks
from madmm.e6_v3 import fresh_items
from madmm.prm import steps_of

ROOT = core.ROOT
E13 = ROOT / "results/e13"
FRESH = ROOT / "results/fresh"


def records(pattern):
    return {r["rid"].split("|", 1)[1]: r for r in A.iter_records(str(pattern)) if r.get("samples") or r.get("step_p")}


def contexts():
    it_of = fresh_items(FRESH)
    pool = records(FRESH / "out/pool.jsonl")
    prm = {r["rid"]: r["step_p"] for r in A.iter_records(str(FRESH / "out/prm.jsonl"))}
    out, missing = {}, 0
    for k, (d, it) in sorted(it_of.items()):
        if d != "math":
            continue
        if k not in pool:
            missing += 1
            continue
        mems = [core.memory_view(core.parse_response(s["text"], d)) for s in pool[k]["samples"][:3]]
        sp = [prm.get(f"prm|{k}|{i}") for i in range(3)]
        if any(not x for x in sp) or any(len(steps_of(m["think"], m["answer"])) != len(p) for m, p in zip(mems, sp)):
            missing += 1  # same rule as E10: no usable verifier scores for one of the three answers
            continue
        V, S, first_bad = [], [], []
        for m, p in zip(mems, sp):
            st = steps_of(m["think"], m["answer"])
            bad = [j for j, x in enumerate(p) if x < THR]
            if not bad:
                V.append(m); S.append(m); first_bad.append(None)
                continue
            j = bad[0]; first_bad.append(j)
            if j > 0:
                S.append({"think": "\n\n".join(st[:j]) + "\n\n" + NOTE, "answer": "(removed)"})
        out[k] = {"d": d, "query": it["query"], "first_bad": first_bad, "n_steps": [len(p) for p in sp],
                  "changed": any(j is not None for j in first_bad), "V": V, "S": S}
    return out, missing


def build():
    E13.mkdir(parents=True, exist_ok=True)
    C, missing = contexts()
    jobs = []
    for k, c in C.items():
        if c["changed"]:
            jobs.append({"rid": f"v|{k}", "prompt": core.debate_prompt(c["query"], c["V"]), "n": 3, "max_tokens": 4096})
            jobs.append({"rid": f"s|{k}", "prompt": core.debate_prompt(c["query"], c["S"]), "n": 3, "max_tokens": 4096})
    with open(E13 / "jobs.jsonl", "w") as f:
        for j in jobs:
            f.write(json.dumps(j) + "\n")
    slim = {k: {x: c[x] for x in ("d", "first_bad", "n_steps", "changed")} | {"V_kept": len(c["V"]), "S_kept": len(c["S"])}
            for k, c in C.items()}
    json.dump(slim, open(E13 / "contexts.json", "w"))
    print("questions", len(C), "excluded (no usable verifier scores)", missing,
          "changed", sum(c["changed"] for c in C.values()), "jobs", len(jobs), "->", E13 / "jobs.jsonl")


def evaluate():
    ctx = json.load(open(E13 / "contexts.json"))
    it_of = fresh_items(FRESH)
    pool = records(FRESH / "out/pool.jsonl")
    mad = records(FRESH / "out/mad.jsonl")
    prm = {r["rid"]: r["step_p"] for r in A.iter_records(str(FRESH / "out/prm.jsonl"))}
    new = {"v": {}, "s": {}}
    for r in A.iter_records(str(E13 / "out/*.jsonl")):
        if r.get("samples"):
            kind, k = r["rid"].split("|", 1)
            new[kind][k] = r

    def vote_ok(rec, d, gold):
        ans = [{"answer": core.parse_response(s["text"], d)["answer"]} for s in rec["samples"]]
        return core.grade(A.vote_answer(ans, d), gold, d)

    # pre-registered: a question missing any record is dropped from every method
    ks, dropped = [], []
    for k, c in sorted(ctx.items()):
        ok = k in mad and k in pool and (not c["changed"] or (k in new["v"] and k in new["s"]))
        (ks if ok else dropped).append(k)
    acc = {m: [] for m in ("CoT", "SC-8", "MAD", "V", "S", "Verifier pick")}
    tok = {m: [] for m in acc}
    for k in ks:
        d, it = it_of[k]; gold = it["answer"]; P = pool[k]; n_in = P["n_in"]
        parsed = [core.parse_response(s["text"], d)["answer"] for s in P["samples"]]
        r1 = 3 * n_in + sum(s["n_out"] for s in P["samples"][:3])
        mad_ok, mad_tok = vote_ok(mad[k], d, gold), r1 + toks(mad[k])
        acc["CoT"].append(core.grade(parsed[0], gold, d)); tok["CoT"].append(n_in + P["samples"][0]["n_out"])
        acc["SC-8"].append(core.grade(A.vote_answer([{"answer": a} for a in parsed], d), gold, d))
        tok["SC-8"].append(len(P["samples"]) * n_in + sum(s["n_out"] for s in P["samples"]))
        acc["MAD"].append(mad_ok); tok["MAD"].append(mad_tok)
        for m in ("V", "S"):  # cost as in E11: round 1, the verifier reading the three answers (~r1), round 2
            if ctx[k]["changed"]:
                rec = new[m.lower()][k]; acc[m].append(vote_ok(rec, d, gold)); tok[m].append(r1 + r1 + toks(rec))
            else:
                acc[m].append(mad_ok); tok[m].append(mad_tok + r1)
        minp = [min(prm[f"prm|{k}|{i}"]) for i in range(3)]
        acc["Verifier pick"].append(core.grade(parsed[int(np.argmax(minp))], gold, d)); tok["Verifier pick"].append(2 * r1)
    col = {m: np.array(v, float) for m, v in acc.items()}
    tests = {"S vs MAD": paired(col["S"], col["MAD"]), "S vs V": paired(col["S"], col["V"]), "V vs MAD": paired(col["V"], col["MAD"])}
    order = sorted(tests, key=lambda t: tests[t]["p"])  # Holm over the three pre-registered tests, as in E10
    run = 0.0
    for i, t in enumerate(order):
        run = max(run, min(1.0, (3 - i) * tests[t]["p"])); tests[t]["holm"] = run
    secondary = {"S vs SC-8": paired(col["S"], col["SC-8"])}  # pre-registered secondary test, not corrected
    ref = {"V vs SC-8": paired(col["V"], col["SC-8"]), "MAD vs SC-8": paired(col["MAD"], col["SC-8"]),
           "Verifier pick vs MAD": paired(col["Verifier pick"], col["MAD"]), "S vs Verifier pick": paired(col["S"], col["Verifier pick"])}
    ch = np.array([ctx[k]["changed"] for k in ks])
    verdict = lambda r, sign: "confirmed" if r["holm"] < 0.05 and np.sign(r["diff"]) == sign else "not confirmed"  # noqa: E731
    L = ["# E13: the E10 verifier masks on 600 fresh MATH questions (pre-registered)", "",
         f"Qwen2.5-7B, fresh MATH questions ({len(ks)} questions; {int(ch.sum())} where a mask changes the context; "
         f"{len(dropped)} dropped for missing records). Verifier threshold 0.5, fixed in advance. Accuracy %.", "",
         "| Method | accuracy [95% CI] | questions a mask changes | tokens per question |", "|---|---|---|---|"]
    names = [("CoT", "Single answer"), ("SC-8", "Vote of 8"), ("Verifier pick", "Verifier picks one of 3 (no debate)"),
             ("MAD", "Plain debate (MAD)"), ("V", "V: hide answers with a bad step"), ("S", "S: keep steps before the first bad one")]
    rng = np.random.default_rng(0)
    for m, lab in names:
        x = col[m]; b = x[rng.integers(0, len(x), (10000, len(x)))].mean(1)
        L.append(f"| {lab} | {100*x.mean():.1f} [{100*np.percentile(b, 2.5):.1f}, {100*np.percentile(b, 97.5):.1f}] | "
                 f"{100*x[ch].mean():.1f} | {np.mean(tok[m]):,.0f} |")
    L += ["", "## Pre-registered tests (paired bootstrap 95% CI; exact McNemar p; Holm over the three)", "",
          "| Test | difference (points) [95% CI] | only A right | only B right | p | Holm p | verdict |", "|---|---|---|---|---|---|---|"]
    for t, sign in (("S vs MAD", 1), ("S vs V", 0), ("V vs MAD", 1)):
        r = tests[t]
        v = verdict(r, sign) if sign else ("difference shown" if r["holm"] < 0.05 else "no difference shown")
        L.append(f"| {t} | {r['diff']:+.1f} [{r['ci'][0]:+.1f}, {r['ci'][1]:+.1f}] | {r['a_only']} | {r['b_only']} | "
                 f"{r['p']:.3g} | {r['holm']:.3g} | {v} |")
    r = secondary["S vs SC-8"]
    L += ["", "## Pre-registered secondary test (not corrected)", "", "| Test | difference [95% CI] | p |", "|---|---|---|",
          f"| S vs SC-8 | {r['diff']:+.1f} [{r['ci'][0]:+.1f}, {r['ci'][1]:+.1f}] | {r['p']:.3g} |",
          "", "## For reference (not tests)", "", "| Comparison | difference [95% CI] | p |", "|---|---|---|"]
    for t, r in ref.items():
        L.append(f"| {t} | {r['diff']:+.1f} [{r['ci'][0]:+.1f}, {r['ci'][1]:+.1f}] | {r['p']:.3g} |")
    fb = Counter()
    for k in ks:
        for j, n in zip(ctx[k]["first_bad"], ctx[k]["n_steps"]):
            fb["no bad step" if j is None else "first step bad (hidden)" if j == 0 else
               "only the final answer bad" if j == n - 1 else "cut in the middle"] += 1
    L += ["", "## What the step mask did to the 3 answers per question", "", "| Answer | count |", "|---|---|"]
    L += [f"| {a} | {b} |" for a, b in fb.most_common()]
    json.dump({"n": len(ks), "n_changed": int(ch.sum()), "dropped": len(dropped), "acc": {m: 100 * float(col[m].mean()) for m in col},
               "acc_changed": {m: 100 * float(col[m][ch].mean()) for m in col}, "tok": {m: float(np.mean(tok[m])) for m in tok},
               "tests": tests, "secondary": secondary, "reference": ref, "steps": dict(fb)},
              open(E13 / "results.json", "w"), indent=1)
    open(E13 / "results.md", "w").write("\n".join(L) + "\n")
    print("\n".join(L))


if __name__ == "__main__":
    {"build": build, "eval": evaluate}[sys.argv[1]]()
