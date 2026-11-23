"""Collect every number used in the slides from the result tables into report/deck/data.json.

python report/deck/deck_data.py
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
R = ROOT / "results"


def tables(path):
    """All markdown tables in a file -> list of lists of rows (cells as stripped strings), header first."""
    out, cur = [], []
    for line in open(path):
        if line.startswith("|"):
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            if not all(re.fullmatch(r"-+", c) for c in cells):
                cur.append(cells)
        elif cur:
            out.append(cur); cur = []
    if cur:
        out.append(cur)
    return out


def num(s):
    m = re.search(r"[-+−]?\d+(?:\.\d+)?(?:e-?\d+)?", s.replace(",", "").replace("−", "-"))
    return float(m.group(0)) if m else None


def ci(s):
    m = re.search(r"\[([-+−]?[\d.]+), ([-+−]?[\d.]+)\]", s.replace("−", "-"))
    return [float(m.group(1)), float(m.group(2))] if m else None


def rows(tab, key=0):
    return {r[key]: r for r in tab[1:]}


d = {}
# --- E2 / reproduction
T = tables(R / "main/e2_tables.md")
A = rows(T[0])
d["table1"] = {}
for m in ("CoT", "CoT-SC", "MAD", "MAD-M2(S)", "MAD-M2(O)"):
    r = A[m]; cols = T[0][0]
    for ds in ("mmlu_pro", "math", "gsm8k"):
        c = r[cols.index(ds)]
        ours, paper = re.findall(r"([\d.]+) ± ([\d.]+)", c)
        d["table1"].setdefault(m, {})[ds] = {"ours": float(ours[0]), "ours_sd": float(ours[1]),
                                             "paper": float(paper[0]), "paper_sd": float(paper[1])}
B = rows(T[1]); cols = T[1][0]
d["full"] = {m: {"acc": num(B[m][cols.index("pooled")]), "ci": ci(B[m][cols.index("pooled")]),
                 "tok": num(B[m][cols.index("tokens/q")])} for m in B}
C = rows(T[2])
d["paired_full"] = {k: {"diff": num(v[1]), "ci": ci(v[1]), "holm": v[5]} for k, v in C.items()}
E = rows(T[4])
d["flips"] = {m: {"r2w": num(v[1]), "w2r": num(v[2])} for m, v in E.items()}
d["mmlu_parse_fail"] = 15.6

# --- lenient regrade
L = rows(tables(R / "e6/mmlu_lenient.md")[0])
d["lenient"] = {m: {"strict": num(v[1]), "lenient": num(v[2])} for m, v in L.items() if num(v[1]) is not None}

# --- E3 / E4
T = tables(R / "main/e3e4_tables.md")
cells = {}
for r in T[0][1:]:
    for e, v in enumerate(r[1:]):
        if num(v) is not None:
            cells[f"{r[0]},{e}"] = num(v)
d["surface"] = cells
mc = rows(T[2])
d["surface_fit"] = {"A2.1": num(mc["A2.1"][2]), "logistic": num(mc["plan+bp"][2])}
txt = open(R / "main/e3e4_tables.md").read()
d["alpha"] = float(re.search(r"alpha=([\d.]+)", txt).group(1))
O = rows(T[3])
d["oracle"] = {m: {"one": num(v[1]), "two": num(v[2]), "all": num(v[3])} for m, v in O.items()}

# --- E5
T = tables(R / "e5/e5_tables.md")
S = rows(T[0])
d["auroc"] = {k: {"pooled": num(v[1]), "within": num(v[3]), "maths": num(v[4])} for k, v in S.items()}
Bk = rows(T[1])
d["breakeven"] = {k: num(v[4]) for k, v in Bk.items()}
d["surface_check"] = {"MAD": [66.6, 67.4], "M2(O)": [66.1, 66.3], "M2(S)": [68.1, 66.5]}

# --- E6
T = tables(R / "e6/e6_real.md")
M = rows(T[0])
d["e6"] = {m: {"acc": num(v[1]), "ci": ci(v[1]), "tok": num(v[2]), "diff": num(v[3]) if v[3] != "–" else 0.0,
               "dci": ci(v[3]), "p": v[4]} for m, v in M.items()}
P = rows(T[1])
d["e6_prereg"] = {k: {"diff": num(v[1]), "ci": ci(v[1]), "holm": v[4]} for k, v in P.items()}
plan = json.load(open(R / "e6/e6_plan.json"))
from collections import Counter  # noqa: E402
d["e6_actions"] = {n: {a: round(100 * c / len(v)) for a, c in Counter(x[0] for x in v.values()).items()} for n, v in plan.items()}
lt = open(R / "e6/mmlu_lenient.md").read()
d["e6_lenient"] = {m: {"diff": float(x), "ci": [float(a), float(b)]} for m, x, a, b in
                   re.findall(r"lenient MMLU-Pro grading: (\S+) − MAD = ([-+\d.]+) \[([-+\d.]+), ([-+\d.]+)\]", lt)}

# --- prior-work baselines (DOWN-style gate, agreement gate, ESC)
Bt = tables(R / "e6/e6_baselines.md")[0]
d["baselines"] = {}
for r in Bt[1:]:
    pf = re.search(r"p=([\d.e-]+)", r[4]); pc = re.search(r"p=([\d.e-]+)", r[5])
    d["baselines"][r[0]] = {"acc": num(r[1]), "tok": num(r[2]), "full_minus": num(r[4]), "full_ci": ci(r[4]),
                            "full_p": float(pf.group(1)), "cheap_minus": num(r[5]), "cheap_ci": ci(r[5]), "cheap_p": float(pc.group(1))}

# --- Select-or-Debate v2 (lenient labels + verifier; exploratory)
d["v2"] = json.load(open(R / "e6v2/v2_real.json"))
d["v2_auroc"] = {r[0]: {"all": num(r[1]), "maths": num(r[2])} for r in tables(R / "e6v2/search.md")[0][1:]}

# --- v3 pre-registered fresh-question test
T = tables(R / "fresh/fresh_results.md")
d["fresh"] = {}
for name, tab in zip(("all", "math", "mmlu"), T[:3]):
    d["fresh"][name] = {r[0]: {"acc": num(r[1]), "tok": num(r[2]), "diff": num(r[3]) if r[3] != "–" else 0.0, "ci": ci(r[3])} for r in tab[1:]}
d["fresh_tests"] = {r[0]: {"diff": num(r[1]), "ci": ci(r[1]), "p": num(r[2]), "holm": num(r[3])} for tab in T[3:5] for r in tab[1:]}

# --- E7 injection
I = rows(tables(R / "e7/e7_injection.md")[0])
d["inject"] = {m: {"clean": num(v[1]), "inj": num(v[2]), "diff": num(v[3]), "kept": num(v[5])} for m, v in I.items()}

# --- JEE
J = rows(tables(R / "jee/jee_tables.md")[0])
d["jee"] = {m: {"acc": num(v[1]), "marks_test": num(v[4])} for m, v in J.items()}
ja = json.load(open(R / "jee/jee_abstain.json"))
d["jee_abstain"] = {m: ja["summary"][m] for m in ("SC-8, vote share (JEEBench)", "SC-8, detector")}
d["jee_curves"] = {m: ja["curves"][m]["test"] for m in ("SC-8, vote share (JEEBench)", "SC-8, detector")}

# --- Llama
T = tables(R / "llama/sod/llama_transfer_real.md")
d["llama"] = {m: {"acc": num(v[1]), "tok": num(v[2])} for m, v in rows(T[0]).items()}
T = tables(R / "llama/sod/llama_transfer_offline.md")
d["llama_det"] = {k: num(v[2]) for k, v in rows(T[0]).items()}

# --- full precision
F = rows(tables(R / "fullprec/fullprec.md")[0])
d["fullprec"] = {m: {"single": num(v[1]), "sc8": num(v[2])} for m, v in F.items()}

# --- debate minus vote of 8, per dataset (full Qwen run and Llama run)
d["dvv"] = json.load(open(R / "main/debate_vs_vote.json"))

# --- E8: predicting debate (pre-registered), 9 of 12 cells scored
keep = ("cell", "model", "task", "blind", "n", "MAD", "B", "A", "pooled", "SC-8", "Vote-R1(3)", "M2O", "B_M2O",
        "MAD_ci", "MAD_minus_SC8", "M2O_minus_MAD")
d["e8_rows"] = [{kk: r[kk] for kk in keep} for r in json.load(open(R / "e8/results.json"))]
d["e8_sum"] = json.load(open(R / "e8/summary.json"))
d["e8_explore"] = json.load(open(R / "e8/exploratory.json"))
acc = {c: [0.0, 0.0, 0] for c in range(4)}
for line in open(R / "e8/exploratory.md"):
    cells = [x.strip() for x in line.strip().strip("|").split("|")]
    if len(cells) == 8 and re.match(r"^[a-z0-9]+/[a-z_]+$", cells[0]) and cells[1].isdigit():
        c, n = int(cells[1]), int(cells[2])
        acc[c][0] += n * float(cells[3]); acc[c][1] += n * float(cells[4]); acc[c][2] += n
d["e8_by_c"] = {str(c): {"meas": v[0] / v[2], "pred": v[1] / v[2], "n": v[2]} for c, v in acc.items() if v[2]}
retro = {}
for line in open(R / "e8/qwen7_pertask.md"):
    cells = [x.strip() for x in line.strip().strip("|").split("|")]
    if len(cells) == 8 and cells[0] in ("gsm8k", "math", "mmlu_pro") and cells[1].startswith("c="):
        retro[f"{cells[0]}|{cells[1]}"] = {"n": int(cells[2]), "pred": float(cells[5].rstrip("%")), "meas": float(cells[6].rstrip("%")),
                                          "sc8": float(cells[7].rstrip("%"))}
d["e8_retro"] = retro
pred = json.load(open(R / "e8/predictions.json"))
d["e8_pending"] = {name: {"pred_B": c["pred_B"], "SC-8": c["SC-8"]} for name, c in pred["cells"].items()
                   if name not in {r["cell"] for r in d["e8_rows"]}}

# --- E10: verifier mask at answer and step level (pre-registered)
d["e10"] = json.load(open(R / "e10/results.json"))
# --- E11 (skip + mask on maths, exploratory) and E12 (MMLU-Pro rule retuned, pre-registered)
d["e11"] = json.load(open(R / "e11/results.json"))
d["e12"] = json.load(open(R / "e12/results.json"))
# --- E9: corrected debate model on new questions (pre-registered)
d["e9_sum"] = json.load(open(R / "e9/summary.json"))
d["e9_rows"] = [{kk: r[kk] for kk in ("cell", "model", "task", "n", "MAD", "per_agent", "SC-8")} |
                {x: float(sum(r[x + "_q"]) / len(r[x + "_q"])) for x in ("C", "B", "B_agent", "Vote-R1(3)")} |
                {"MAD_minus_SC8": r["MAD_minus_SC8"]} for r in json.load(open(R / "e9/results.json"))]

# --- theory: when debate should beat a vote (predictor C, fitted on E8)
th = json.load(open(R / "theory/debate_gain.json"))
ps = [r["p"] for r in th["cells"]["qwen7/math"]["curve"]]
idx = [i for i, p in enumerate(ps) if abs(round(p * 50) % 5) == 0]  # p = 0.1, 0.2, ..., 0.9 (and near the ends)
d["theory"] = {"g8": th["g8"], "w3": th["w3"], "p": [round(ps[i], 2) for i in idx],
               "gain8": {t: [round(100 * sum(th["cells"][f"{m}/{t}"]["curve"][i]["gain8"] for m in ("qwen7", "llama8", "phi4")) / 3, 1)
                             for i in idx] for t in ("math", "mmlu_pro", "csqa")},
               "range8": {c: v["positive_range_sc8"] for c, v in th["cells"].items()},
               "e8_agreement": th.get("e8_agreement"), "e9_agreement": th.get("e9_agreement")}

out =Path(__file__).parent / "data.json"
json.dump(d, open(out, "w"), indent=1)
print("wrote", out, "keys:", list(d))

# paired difference used on the cost slide (exploratory comparison)
import sys  # noqa: E402
sys.path.insert(0, str(ROOT))
from madmm.analysis import paired_diff  # noqa: E402
pq = json.load(open(R / "e6/e6_real_perq.json"))
keys = sorted(pq["MAD"])
pdf = paired_diff([pq["SoD-free-cheap"][k] for k in keys], [pq["SC-8"][k] for k in keys])
d["cheap_vs_sc8"] = {"diff": round(100 * pdf["diff"], 1), "ci": [round(100 * pdf["lo"], 1), round(100 * pdf["hi"], 1)]}
json.dump(d, open(out, "w"), indent=1)
print("cheap vs SC-8", d["cheap_vs_sc8"])
