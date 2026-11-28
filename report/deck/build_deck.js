// Builds report/slides/MAD-M2_project.pptx from report/deck/data.json.
// node report/deck/build_deck.js   (needs pptxgenjs on NODE_PATH)
const path = require("path");
const fs = require("fs");
const pptxgen = require("pptxgenjs");

const ROOT = path.resolve(__dirname, "..", "..");
const D = JSON.parse(fs.readFileSync(path.join(__dirname, "data.json"), "utf8"));
// speaker script, keyed by slide title (__title__ and __thanks__ for the two title-layout slides)
const NOTES = JSON.parse(fs.readFileSync(path.join(__dirname, "speaker_notes.json"), "utf8"));
const NOTES_USED = new Set();
const OUT = path.join(ROOT, "report", "slides", "MAD-M2_project.pptx");
const SKILL = process.env.PPTX_SKILL;

// ---------------------------------------------------------------- theme
const THEME = {
  name: "Debate",
  headFontFace: "Cambria",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "1B2430", lt1: "FFFFFF", dk2: "4A5563", lt2: "EEF1F4",
    accent1: "0E8C7F", accent2: "E2583E", accent3: "4A5563", accent4: "E8A33D", accent5: "7B5EA7", accent6: "2E86AB",
    hlink: "0E8C7F", folHlink: "7B5EA7",
  },
};
// hex copies for options that only take hex
const HX = { ink: "1B2430", slate: "4A5563", muted: "6B7785", light: "EEF1F4", grid: "DDE2E8", teal: "0E8C7F",
  coral: "E2583E", amber: "E8A33D", gray: "A7B1BD", white: "FFFFFF", tealLight: "D7EFEC", coralLight: "FBE3DD" };
const FAM = { debate: HX.slate, m2: HX.coral, vote: HX.amber, ours: HX.teal, single: HX.gray };

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.33 x 7.5
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = "Does hiding wrong answers make multi-agent debate better?";
pres.author = "Naveensurya V, Sachet Vijay, Swarnotaj Kundu";
pres.subject = "FML course project: reproducing and testing MAD-M2";
const TEAM = "Naveensurya V (26AI60R10)  ·  Sachet Vijay (26AI60R16)  ·  Swarnotaj Kundu (26AI60R09)";
const C = pres.SchemeColor;
const W = 13.333;

// ---------------------------------------------------------------- layouts
pres.defineSlideMaster({
  title: "TITLE", background: { color: HX.ink },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.8, y: 2.1, w: 11.7, h: 1.9, fontSize: 44, bold: true,
      color: C.background1, fontFace: THEME.headFontFace, valign: "bottom", align: "left", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: 0.8, y: 4.25, w: 11.7, h: 1.2, fontSize: 20,
      color: "C9D1DA", valign: "top", align: "left", margin: 0 }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "SECTION", background: { color: HX.ink },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.8, y: 3.2, w: 11.7, h: 1.2, fontSize: 40, bold: true,
      color: C.background1, fontFace: THEME.headFontFace, valign: "top", align: "left", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: 0.8, y: 4.45, w: 11.0, h: 1.4, fontSize: 18,
      color: "C9D1DA", valign: "top", align: "left", margin: 0 }, text: "" } },
  ],
  slideNumber: { x: 12.3, y: 6.95, w: 0.6, h: 0.3, fontSize: 10, color: "8C97A4", align: "right" },
});
pres.defineSlideMaster({
  title: "CONTENT", background: { color: HX.white },
  margin: [0.5, 0.6, 0.6, 0.6],
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.55, w: 12.1, h: 0.85, fontSize: 30, bold: true,
      color: C.text1, fontFace: THEME.headFontFace, valign: "top", align: "left", margin: 0 }, text: "" } },
    { text: { text: "Reproducing MAD-M² · FML course project", options: { x: 0.6, y: 7.0, w: 6, h: 0.3, fontSize: 10,
      color: HX.muted, margin: 0 } } },
  ],
  slideNumber: { x: 12.3, y: 6.95, w: 0.6, h: 0.3, fontSize: 10, color: HX.muted, align: "right" },
});

// ---------------------------------------------------------------- helpers
let sectionTitle = "Opening";
// sources shown in small type at the bottom right of a slide (full list on the reference slides)
const SRC = {
  [`Beats MAD-M², ties debate, uses ${Math.round(100 * (1 - D.e6["SoD-free-cheap"].tok / D.e6.MAD.tok))}% fewer tokens`]: "Holm (1979) · weighted vote: Taubenfeld et al. (2025)",
  "The paper: debate, masking, and the claim": "Debate: Du et al. (2024). MAD-M² and Assumption 2.1: Tian et al. (2026).",
  "Setup, and one pool of answers replayed for every method": "Qwen2.5: Yang et al. (2024) · Llama 3: Grattafiori et al. (2024) · AWQ: Lin et al. (2024) · vLLM: Kwon et al. (2023)",
  "Full scale: masking does not beat debate; voting gets close": "Bootstrap: Efron & Tibshirani (1993) · McNemar (1947) · Holm (1979) · self-consistency: Wang et al. (2023)",
  "A perfect mask would add 6.5 points; real signals are weak": "P(True): Kadavath et al. (2022) · confidence: Fu et al. (2025) · programs: Chen et al. (2023) · verifier: Zhang et al. (2025b)",
  "Against earlier gates, and what makes ours work": "DOWN: Eo et al. (2025) · iMAD: Fan et al. (2026) · ESC: Li et al. (2024)",
  "Skip on maths, debate on MMLU-Pro: confirmed fresh": "Verifier: Zhang et al. (2025b) · frozen tests: notes/preregistration_v3.md · by task type: Kaesberg et al. (2025)",
  "Predicting debate: a hint from old questions, then a frozen test": "Song et al. (2025) · CommonsenseQA: Talmor et al. (2019) · Phi-4-mini: Abouelenin et al. (2025)",
  "Close predictions, but not close enough to pick debate or voting": "Kaesberg et al. (2025); Choi et al. (2025); Hu et al. (2025) · post hoc: results/e8/exploratory.md",
  "Debate beats a vote of 8 only where wrong answers bunch": "Conditions for debate: Choi et al. (2025); Hu et al. (2025) · results/theory/debate_gain.md",
  "A maths verifier makes masking beat debate, but not voting": "Verifier: Zhang et al. (2025b) · masking: Tian et al. (2026) · pre-registration: notes/preregistration_e9_e10.md",
  "A corrected model misses by 2.2 points on new questions": "Pre-registration: notes/preregistration_e9_e10.md · results/e9/results.md",
  "On MMLU-Pro keep debating; on maths, skip or mask": "Pre-registration: notes/preregistration_e12.md · results/e12/results.md, results/e11/results.md",
  "A maths verifier makes masking beat debate, but not voting": "Verifier: Zhang et al. (2025b) · masking: Tian et al. (2026) · pre-registration: notes/preregistration_e9_e10.md · tokens: results/e11/results.md",
  "Three takeaways, and what they do not show": "Details for every point are in the report and the backup slides",
  "Select-or-Debate: debate's accuracy at 40% fewer tokens": "DOWN: Eo et al. (2025) · iMAD: Fan et al. (2026) · ESC: Li et al. (2024) · fresh test: notes/preregistration_v3.md",
  "Limitations and next steps": "Sources for each next step are in the last column and on the reference slides",
  "How debate works, and what MAD-M² changes": "Debate: Du et al. (2024). MAD-M²: Tian et al. (2026).",
  "The paper's claim, and what we checked first": "Assumption 2.1 and Table 1: Tian et al. (2026).",
  "Setup": "Qwen2.5: Yang et al. (2024) · Llama 3: Grattafiori et al. (2024) · AWQ: Lin et al. (2024) · vLLM: Kwon et al. (2023)",
  "On all 2,867 questions, masking does not beat plain debate": "Bootstrap: Efron & Tibshirani (1993) · McNemar (1947) · Holm (1979)",
  "Voting gets close to debate for less compute": "Self-consistency: Wang et al. (2023) · weighted vote: Taubenfeld et al. (2025)",
  "The signals MAD-M² uses barely tell right from wrong": "P(True): Kadavath et al. (2022) · confidence: Fu et al. (2025) · programs: Chen et al. (2023) · verifier: Zhang et al. (2025b)",
  "Select-or-Debate: decide per question whether to debate": "Related: DOWN (Eo et al., 2025), iMAD (Fan et al., 2026) · weighted vote: Taubenfeld et al. (2025)",
  "Against earlier ways of deciding when to debate": "DOWN: Eo et al. (2025) · iMAD: Fan et al. (2026) · ESC: Li et al. (2024)",
  "Version 2: the verifier pays on maths, not on MMLU-Pro": "Verifier: Qwen2.5-Math-PRM-7B (Zhang et al., 2025b) · lenient grading: Part 2",
  "Pre-registered test on 1,000 fresh questions": "Frozen before generation: notes/preregistration_v3.md · voting vs consensus by task type: Kaesberg et al. (2025)",
  "Debate beats a vote of 8 only on some tasks and models": "Smit et al. (2024); Zhang et al. (2025a); Choi et al. (2025); Kaesberg et al. (2025) · per-dataset table: results/main/debate_vs_vote.md",
  "Six follow-up questions, in the order they came up": "Full citations for every name on this slide are on the reference slides",
  "What we found, question by question": "Debate vs voting by task type, as also reported by Kaesberg et al. (2025) and Choi et al. (2025)",
  "A persuasive wrong answer costs debate 18 points": "Adversarial-agent setting: Amayuelas et al. (2024)",
  "JEE exam with negative marking: when to skip a question": "JEEBench and the vote-share rule: Arora et al. (2023)",
  "On old questions, debate rescued more on MMLU-Pro than the surface said": "Generation–verification gap: Song et al. (2025)",
  "The test: predictions written down before any debate": "CommonsenseQA: Talmor et al. (2019) · Phi-4-mini: Abouelenin et al. (2025) · Qwen2.5: Yang et al. (2024) · Llama 3: Grattafiori et al. (2024)",
  "Predictions were close, but not close enough to choose debate or voting": "When debate beats voting: Kaesberg et al. (2025); Choi et al. (2025); Hu et al. (2025)",
  "What the pre-registered test found": "Pre-registration: notes/preregistration_e8.md · mixed agents: Zhang et al. (2025a)",
  "Masking fails in all 12 cells; mixed models trail the best one": "M²(O): Tian et al. (2026) · heterogeneous agents: Zhang et al. (2025a)",
  "Where the predictions miss: the three agents end up agreeing": "Post hoc analysis, after scoring: results/e8/exploratory.md",
  "Next steps: what each would show and what it needs": "Sources for each step are in the last column and on the reference slides",
  "On Llama-3.1-8B, masking again does not beat debate": "Llama 3: Grattafiori et al. (2024) · quantile mapping: Panofsky & Brier (1968) · debate vs vote: Choi et al. (2025)",
};
const STATUS_COL = { "Ours": "0E8C7F", "Similar work exists": "E8A33D", "Already known": "6B7785", "Reproduction": "6B7785" };
// A part has no divider slide. Its first content slide carries the question, a status chip and an
// "earlier work / ours" strip under the title (pendingInfo, set by section()).
let pendingInfo = null;
function content(title, part, notes) {
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle });
  s.addText(title, { placeholder: "title" });
  if (SRC[title]) s.addText(SRC[title], { x: 3.9, y: 7.0, w: 8.25, h: 0.3, fontSize: 10, italic: true, color: HX.muted,
    align: "right", margin: 0, isTextBox: true, objectName: "source" });
  const info = pendingInfo; pendingInfo = null;
  const tag = part ? part.toUpperCase() + (info && info.q ? "  ·  " + info.q.toUpperCase() : "") : null;
  if (tag) s.addText(tag, { x: 0.6, y: 0.22, w: 9.6, h: 0.3, fontSize: 12, bold: true, color: HX.teal,
    charSpacing: 2, margin: 0, isTextBox: true, objectName: "part tag" });
  if (info && info.status) {
    const col = STATUS_COL[info.status.split(",")[0]] || HX.teal, w = 0.3 + 0.09 * info.status.length;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 12.7 - w, y: 0.17, w, h: 0.38, rectRadius: 0.08,
      fill: { color: col }, line: { color: col }, objectName: "status chip" });
    s.addText(info.status, { x: 12.7 - w, y: 0.17, w, h: 0.38, fontSize: 12, bold: true, color: HX.white, align: "center",
      valign: "middle", margin: 0, isTextBox: true, objectName: "status" });
    [["EARLIER WORK  ", info.earlier, 0.6], ["OURS  ", info.ours, 6.75]].forEach(([lab, t, x]) => {
      s.addText([{ text: lab, options: { bold: true, color: HX.teal, fontSize: 10 } }, { text: t }],
        { x, y: 1.18, w: 5.95, h: 0.45, fontSize: 11, color: HX.slate, valign: "top", margin: 0, isTextBox: true,
          objectName: lab.trim().toLowerCase() + " strip" });
    });
  }
  if (NOTES[title]) { s.addNotes(NOTES[title]); NOTES_USED.add(title); }
  else {
    console.warn("no speaker script for slide:", title);
    if (notes) s.addNotes(notes + (info && info.status ? ` Status: ${info.status}. Earlier work: ${info.earlier} Ours: ${info.ours}` : ""));
  }
  return s;
}
// Slides are defined with def() and emitted in the order of ORDER at the end of this file.
// section() only records each report part's question and its "earlier work / ours" strip.
const SLIDES = {}, PARTS = {};
function def(key, fn) { SLIDES[key] = fn; }
function section(n, title, sub, notes, info) {
  PARTS[n] = info ? Object.assign({ q: title }, info) : null;
}
// small stat: big number and a label, in a card
function mini(s, x, y, w, h, big, label, color, size) {
  card(s, x, y, w, h, { name: "stat card" });
  text(s, big, x + 0.18, y + 0.1, w - 0.36, 0.55, { fontSize: size || 24, bold: true, color: color || HX.teal, valign: "middle", fontFace: THEME.headFontFace });
  text(s, label, x + 0.18, y + 0.68, w - 0.36, h - 0.75, { fontSize: 11, color: HX.slate });
}
function head(s, t, x, y, w, h) {
  text(s, t, x, y, w, h || 0.4, { fontSize: 16, bold: true, color: HX.ink });
}
function card(s, x, y, w, h, opts = {}) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: opts.fill || HX.light },
    line: { color: opts.line || opts.fill || HX.light, width: opts.lineW || 0.75 }, objectName: opts.name || "card" });
}
function text(s, t, x, y, w, h, o = {}) {
  s.addText(t, Object.assign({ x, y, w, h, fontSize: 16, color: HX.ink, margin: 0, valign: "top", isTextBox: true,
    paraSpaceAfter: 6 }, o));
}
function bullets(s, items, x, y, w, h, o = {}) {
  s.addText(items.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < items.length - 1 } })),
    Object.assign({ x, y, w, h, fontSize: 16, color: HX.ink, margin: 0, valign: "top", paraSpaceAfter: 10, isTextBox: true }, o));
}
function stat(s, x, y, w, big, label, color, size) {
  card(s, x, y, w, 1.9, { name: "stat card" });
  text(s, big, x + 0.25, y + 0.2, w - 0.5, 0.9, { fontSize: size || 38, valign: "middle", bold: true, color: color || HX.teal, fontFace: THEME.headFontFace });
  text(s, label, x + 0.25, y + 1.05, w - 0.5, 0.8, { fontSize: 14, color: HX.slate });
}
const AX = { catAxisLabelColor: HX.slate, valAxisLabelColor: HX.slate, catAxisLabelFontFace: "+mn-lt",
  valAxisLabelFontFace: "+mn-lt", catAxisLabelFontSize: 12, valAxisLabelFontSize: 11, dataLabelFontFace: "+mn-lt",
  dataLabelFontSize: 12, dataLabelColor: HX.ink, valGridLine: { color: HX.grid, size: 0.5 }, catGridLine: { style: "none" },
  titleFontFace: "+mn-lt", titleColor: HX.slate, titleFontSize: 12, valAxisTitleFontFace: "+mn-lt", catAxisTitleFontFace: "+mn-lt",
  valAxisTitleColor: HX.slate, catAxisTitleColor: HX.slate, valAxisTitleFontSize: 12, catAxisTitleFontSize: 12,
  legendFontFace: "+mn-lt", legendFontSize: 12, legendColor: HX.slate };
function barChart(s, labels, values, colors, x, y, w, h, o = {}) {
  s.addChart(pres.charts.BAR, [{ name: o.series || "Accuracy", labels, values }], Object.assign({}, AX, {
    x, y, w, h, barDir: o.barDir || "col", chartColors: colors, showValue: true, dataLabelPosition: "outEnd",
    dataLabelFormatCode: o.fmt || "0.0", showLegend: false, barGapWidthPct: 45, valAxisMinVal: o.min, valAxisMaxVal: o.max,
    valAxisHidden: !!o.hideVal, catAxisLabelPos: o.labelLow ? "low" : "nextTo", valAxisLineShow: false, catAxisLineShow: false, showTitle: !!o.title, title: o.title,
    showValAxisTitle: !!o.valTitle, valAxisTitle: o.valTitle, valAxisMajorUnit: o.major, catAxisOrientation: o.reverse ? "maxMin" : "minMax",
    objectName: o.name || "bar chart", altText: o.alt || "",
  }));
}
function scatter(s, pts, x, y, w, h, o = {}) {
  // drawn from shapes so each label can sit where it does not collide. pts: [{label, x, y, fam, pos}]
  const L = x + 0.75, T = y + 0.1, Wp = w - 0.95, Hp = h - 1.25;
  const px = v => L + (v - 0) / (o.xmax - 0) * Wp, py = v => T + (o.ymax - v) / (o.ymax - o.ymin) * Hp;
  for (let v = o.ymin; v <= o.ymax + 1e-9; v += o.ymajor) {
    s.addShape(pres.shapes.LINE, { x: L, y: py(v), w: Wp, h: 0, line: { color: v === o.ymin ? HX.gray : HX.grid, width: 0.75 }, objectName: "gridline" });
    text(s, String(v), L - 0.55, py(v) - 0.13, 0.45, 0.26, { fontSize: 11, color: HX.slate, align: "right" });
  }
  for (let v = 0; v <= o.xmax + 1e-9; v += o.xmajor)
    text(s, String(v), px(v) - 0.25, T + Hp + 0.06, 0.5, 0.26, { fontSize: 11, color: HX.slate, align: "center" });
  text(s, "tokens per question (thousands)", L, T + Hp + 0.35, Wp, 0.3, { fontSize: 12, color: HX.slate, align: "center" });
  text(s, "accuracy, %", x, T + Hp / 2 - 0.15, 0.3, 0.3, { fontSize: 12, color: HX.slate, rotate: 270, align: "center", w: 1.2, x: x - 0.45 });
  for (const p of pts) {
    const cx = px(p.x), cy = py(p.y), r = 0.11;
    s.addShape(pres.shapes.OVAL, { x: cx - r, y: cy - r, w: 2 * r, h: 2 * r, fill: { color: FAM[p.fam] }, line: { color: HX.white, width: 1.5 }, objectName: "point " + p.label });
    const pos = p.pos || "r";
    const lx = pos === "l" ? cx - 1.88 : pos === "r" ? cx + 0.16 : cx - 0.85;
    const ly = pos === "t" ? cy - 0.42 : pos === "b" ? cy + 0.13 : cy - 0.15;
    text(s, p.label, lx, ly, 1.7, 0.3, { fontSize: 13, color: HX.ink, bold: p.fam === "ours",
      align: pos === "l" ? "right" : pos === "r" ? "left" : "center" });
  }
  const fams = [...new Set(pts.map(p => p.fam))];
  let lx = L;
  for (const f of fams) {
    s.addShape(pres.shapes.OVAL, { x: lx, y: y + h - 0.32, w: 0.18, h: 0.18, fill: { color: FAM[f] }, line: { color: FAM[f] }, objectName: "legend dot" });
    text(s, o.famNames[f], lx + 0.25, y + h - 0.38, 2.0, 0.3, { fontSize: 12, color: HX.slate });
    lx += 0.45 + 0.085 * o.famNames[f].length + 0.3;
  }
}
const fmt1 = v => (v > 0 ? "+" : v < 0 ? "−" : "±") + Math.abs(v).toFixed(1);
const ci = c => `[${c[0] > 0 ? "+" : c[0] < 0 ? "−" : ""}${Math.abs(c[0]).toFixed(1)}, ${c[1] > 0 ? "+" : c[1] < 0 ? "−" : ""}${Math.abs(c[1]).toFixed(1)}]`;
const k = v => (v / 1000).toFixed(1) + "k";

// ================================================================= opening
def("title", () => {
  const s = pres.addSlide({ masterName: "TITLE", sectionTitle });
  s.addText("Does hiding wrong answers make multi-agent debate better?", { placeholder: "title" });
  s.addText("Reproducing and testing MAD-M² (ICLR 2026): why masking fails, and when debate pays\n" + TEAM + "\nFML course project · December 2026",
    { placeholder: "body" });
  s.addNotes(NOTES.__title__); NOTES_USED.add("__title__");
});
def("short", () => {
  const s = content("The short version", null,
    "Three messages: the paper's gain does not hold, masking needs a far better detector, and debate pays only on some tasks.");
  const pf = D.paired_full;
  stat(s, 0.6, 1.75, 2.85, `${fmt1(pf["MAD-M2(S) vs MAD"].diff)} / ${fmt1(pf["MAD-M2(O) vs MAD"].diff)}`,
    "points for the paper's two masks vs plain debate, all 2,867 questions (not significant)", HX.coral, 28);
  stat(s, 3.65, 1.75, 2.85, `${D.surface["0,0"].toFixed(0)}% → ${D.surface["1,0"].toFixed(0)}%`,
    "accuracy on hard questions once an agent sees one right answer", HX.teal, 28);
  stat(s, 6.7, 1.75, 2.85, "+25 pts", "how much more often a mask must hide wrong answers than right ones, to gain 2 points", HX.teal, 28);
  stat(s, 9.75, 1.75, 2.95, `${Math.round(100 * (1 - D.e6["SoD-free-cheap"].tok / D.e6.MAD.tok))}% fewer`,
    "tokens for our Select-or-Debate at debate's accuracy; it beats both MAD-M² variants", HX.teal, 28);
  text(s, "Three messages", 0.6, 4.05, 6, 0.4, { fontSize: 18, bold: true });
  const msgs = [["The paper's gain does not hold", "It reproduces on the paper's 100-question samples, but not on the full sets, a second model, or 12 new model-task cells."],
    ["A detector must be strong", "We measured how strong. A maths verifier is, and makes masking beat debate. A good detector is better used to skip the debate."],
    ["Debate pays where wrong answers bunch", "On multiple choice, not on maths. We can forecast debate's accuracy before running it, but not yet when it beats voting."]];
  msgs.forEach(([h, b], i) => {
    const x = 0.6 + i * 4.1;
    s.addShape(pres.shapes.OVAL, { x, y: 4.6, w: 0.55, h: 0.55, fill: { color: HX.teal }, line: { color: HX.teal }, objectName: "step dot" });
    text(s, String(i + 1), x, 4.6, 0.55, 0.55, { fontSize: 16, bold: true, color: HX.white, align: "center", valign: "middle" });
    text(s, h, x + 0.7, 4.6, 3.2, 0.55, { fontSize: 15, bold: true, valign: "middle" });
    text(s, b, x + 0.7, 5.2, 3.2, 1.2, { fontSize: 12.5, color: HX.slate });
  });
  text(s, "Twelve more results we had no time for are on the last slide; everything is in the report.",
    0.6, 6.5, 12.1, 0.35, { fontSize: 12, color: HX.muted, italic: true });
});
// ================================================================= part 1
section(1, "The paper", "What MAD-M² does and what it claims", "Part one: the paper.");
def("paper", () => {
  const s = content("The paper: debate, masking, and the claim", "Part 1 · The paper",
    "In plain debate three agents answer, then each reads all three answers and answers again, and the majority wins. " +
    "MAD-M² adds one step: before round 2 it hides answers it thinks are wrong. It has two ways to decide. " +
    "The objective one keeps answers the model was confident in. The subjective one asks the model whether each answer is right. " +
    "The paper's theory assumes accuracy drops exponentially with each wrong answer an agent sees. If that is true, " +
    "hiding wrong answers can only help. Its Table 1 shows small gains on 100-question samples. We first asked whether it " +
    "reproduces and whether it holds at full scale; the follow-up questions come in Part 3.");
  const y = 1.6;
  const box = (x, w, t, sub, fill, col) => {
    card(s, x, y, w, 1.3, { fill, name: "flow box" });
    text(s, t, x + 0.2, y + 0.14, w - 0.4, 0.4, { fontSize: 17, bold: true, color: col || HX.ink });
    text(s, sub, x + 0.2, y + 0.58, w - 0.4, 0.68, { fontSize: 13, color: HX.slate });
  };
  const arrow = x => s.addShape(pres.shapes.RIGHT_ARROW, { x, y: y + 0.45, w: 0.45, h: 0.4, fill: { color: HX.gray }, line: { color: HX.gray }, objectName: "arrow" });
  box(0.6, 2.3, "Round 1", "3 agents solve the question on their own", HX.light);
  arrow(3.0);
  box(3.55, 2.3, "3 answers", "Each answer has reasoning and a final value", HX.light);
  arrow(5.95);
  box(6.5, 2.6, "Mask (MAD-M²)", "Hide answers judged wrong. Plain MAD skips this step", HX.coralLight, HX.coral);
  arrow(9.2);
  box(9.75, 2.95, "Round 2 + vote", "Each agent reads the kept answers, answers again; majority wins", HX.light);
  const cy = 3.15, ch = 2.75;
  card(s, 0.6, cy, 3.7, ch, { fill: HX.white, line: HX.grid, name: "rule card" });
  text(s, "M²(O): objective mask", 0.8, cy + 0.15, 3.3, 0.4, { fontSize: 17, bold: true, color: HX.coral });
  text(s, "Score each answer by the model's own token confidence. Keep the answers above the median. " +
    "With three answers this keeps only the most confident one.", 0.8, cy + 0.65, 3.3, 2.0, { fontSize: 14 });
  card(s, 4.5, cy, 3.7, ch, { fill: HX.white, line: HX.grid, name: "rule card" });
  text(s, "M²(S): subjective mask", 4.7, cy + 0.15, 3.3, 0.4, { fontSize: 17, bold: true, color: HX.coral });
  text(s, "Ask the model \"is this answer correct?\" for each answer. Keep YES and NOT SURE. " +
    "Each check is a full extra reasoning pass, so this is the most expensive variant.", 4.7, cy + 0.65, 3.3, 2.0, { fontSize: 14 });
  card(s, 8.4, cy, 4.3, ch, { name: "claim card" });
  text(s, "The claim (Assumption 2.1)", 8.6, cy + 0.15, 3.9, 0.4, { fontSize: 17, bold: true });
  text(s, "An agent that sees e wrong answers is right with probability", 8.6, cy + 0.6, 3.9, 0.5, { fontSize: 13 });
  text(s, "f(e) = e^(−αe)", 8.6, cy + 1.08, 3.9, 0.5, { fontSize: 24, bold: true, color: HX.coral, fontFace: THEME.headFontFace });
  text(s, "So fewer wrong answers means higher accuracy, and masking helps. Table 1: gains of about 1 point on MMLU-Pro and " +
    "MATH, on five samples of 100 questions, smaller than the 1 to 6 point spread between samples.", 8.6, cy + 1.62, 3.9, 1.1,
    { fontSize: 12, color: HX.slate });
  text(s, "What we checked first", 0.6, 6.12, 2.4, 0.55, { fontSize: 14, bold: true, valign: "middle" });
  [["Does it reproduce?", "Part 2"], ["Does it hold on all 2,867 questions?", "Part 2"], ["Then six follow-up questions", "Part 3"]].forEach(([q, p], i) => {
    const x = 3.0 + i * 3.25;
    s.addShape(pres.shapes.OVAL, { x, y: 6.18, w: 0.42, h: 0.42, fill: { color: HX.teal }, line: { color: HX.teal }, objectName: "number dot" });
    text(s, String(i + 1), x, 6.18, 0.42, 0.42, { fontSize: 14, bold: true, color: HX.white, align: "center", valign: "middle" });
    text(s, [{ text: q, options: { bold: true } }, { text: "  " + p, options: { color: HX.muted } }], x + 0.55, 6.12, 2.65, 0.55,
      { fontSize: 12.5, valign: "middle" });
  });
});
// ================================================================= part 2
section(2, "Reproducing the paper", "Same prompts, parser, grader and question samples as the official code; then all 2,867 questions", "Part two: the reproduction, first under the paper's protocol, then at full scale.");
def("setup", () => {
  const s = content("Setup, and one pool of answers replayed for every method", "Part 2 · Reproducing",
    "Main model is Qwen 2.5 7B Instruct, 4-bit. A second model, Llama 3.1 8B, is used later as a check; Part 9 adds " +
    "Phi-4-mini and Qwen 2.5 32B. Sampling is temperature 1.0 with up to 4,096 output tokens. " +
    "We used the official repository's prompts, answer parser and grader without changes. All runs were on " +
    "two T4 GPUs in notebook sessions plus a lab PC with an 8 GB card. " +
    "Instead of generating fresh answers for every method, we generated eight answers per question once. " +
    "Round 1 of every debate uses answers 0 to 2 from that pool. So every method starts from exactly the same first " +
    "round, and the only difference between methods is what they keep. That makes paired comparisons exact.");
  const cols = [
    ["Models", ["Qwen2.5-7B-Instruct, 4-bit AWQ (main)", "Llama-3.1-8B-Instruct, 4-bit (second family)",
      "Qwen2.5-Math-PRM-7B (maths verifier)", "Part 9 adds Phi-4-mini and Qwen2.5-32B"]],
    ["Questions", ["GSM8K 1,319 · MATH 488", "MMLU-Pro 1,000 · AIME 24/25 60", "JEEBench 515 · CommonsenseQA (Part 9)",
      "2,867 in the core set: 567 for tuning, 2,300 for testing"]],
    ["Compute", ["Kaggle 2× T4: 12 sessions, about 56 hours", "Lab PC, RTX 3050 8 GB: JEE, injection test, Llama, Part 9",
      "Official prompts, parser and grader, unchanged", "Hypotheses written down before any test run"]],
  ];
  cols.forEach(([h, items], i) => {
    const x = 0.6 + i * 4.1;
    card(s, x, 1.55, 3.85, 2.6, { name: "setup card" });
    text(s, h, x + 0.25, 1.67, 3.3, 0.4, { fontSize: 17, bold: true, color: HX.teal });
    bullets(s, items, x + 0.25, 2.12, 3.4, 2.0, { fontSize: 12.5, paraSpaceAfter: 4 });
  });
  text(s, "How the pool feeds every experiment", 0.6, 4.3, 8, 0.35, { fontSize: 14, bold: true, color: HX.slate });
  const node = (x, y, w, h, t, sub, accent) => {
    card(s, x, y, w, h, { fill: accent ? HX.tealLight : HX.light, line: accent ? HX.teal : HX.light, lineW: 1.25, name: "pipeline box" });
    text(s, t, x + 0.1, y + 0.05, w - 0.2, 0.26, { fontSize: 12, bold: true, align: "center", paraSpaceAfter: 0 });
    text(s, sub, x + 0.1, y + 0.3, w - 0.2, h - 0.32, { fontSize: 10, color: HX.slate, align: "center", paraSpaceAfter: 0 });
  };
  const line = (x1, y1, x2, y2) => s.addShape(pres.shapes.LINE, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1) || 0.0001,
    h: Math.abs(y2 - y1) || 0.0001, flipV: y2 < y1, line: { color: HX.gray, width: 1.25, endArrowType: "triangle" }, objectName: "connector" });
  node(0.6, 5.2, 2.2, 0.85, "Answer pool", "8 answers per question\nQwen 2,867 q · Llama 499 q", true);
  const mids = [["Debate replays", "MAD, M²(O), M²(S)"], ["Controlled grid", "show c right + e wrong answers"],
    ["Oracle mask", "keep only right answers"], ["Detectors", "score every pooled answer"]];
  const my = i => 4.68 + i * 0.55;
  mids.forEach(([t, sub], i) => { node(3.4, my(i), 3.0, 0.5, t, sub); line(2.8, 5.62, 3.4, my(i) + 0.25); });
  node(7.05, 4.8, 2.5, 0.8, "Response surface", "accuracy for any mix of right and wrong answers");
  node(7.05, 5.95, 2.5, 0.8, "Break-even", "how good a detector must be");
  line(6.4, my(1) + 0.25, 7.05, 5.2); line(6.4, my(3) + 0.25, 7.05, 6.35); line(8.3, 5.6, 8.3, 5.95);
  node(10.2, 4.8, 2.5, 0.8, "Select-or-Debate", "tuned on 567 q, tested on 2,300 q", true);
  node(10.2, 5.95, 2.5, 0.8, "Stress tests", "wrong-answer injection, JEE, Llama");
  line(9.55, 5.2, 10.2, 5.2); line(9.55, 6.35, 10.2, 5.2); line(11.45, 5.6, 11.45, 5.95);
});
def("protocol", () => {
  const s = content("Under the paper's own protocol, the debate numbers match", "Part 2 · Reproducing",
    "Same five seeds of 100 questions as the paper. Our debate numbers are within about one standard deviation of theirs. " +
    "The one real gap is single-agent GSM8K: ours is 8 to 12 points higher. We checked the parser, the token cap and " +
    "quantization; none of them explains it.");
  const T = D.table1;
  const names = { "CoT": "CoT (single agent)", "CoT-SC": "CoT-SC (vote of 6)", "MAD": "MAD (debate)", "MAD-M2(S)": "M²(S)", "MAD-M2(O)": "M²(O)" };
  const hdr = (t) => ({ text: t, options: { bold: true, color: HX.white, fill: { color: HX.ink }, align: "center", valign: "middle" } });
  const rowsT = [[hdr("Method"), hdr("MMLU-Pro\nours / paper"), hdr("MATH\nours / paper"), hdr("GSM8K\nours / paper")]];
  for (const m of ["MAD", "MAD-M2(S)", "MAD-M2(O)", "CoT", "CoT-SC"]) {
    const r = [{ text: names[m], options: { bold: true, align: "left" } }];
    for (const ds of ["mmlu_pro", "math", "gsm8k"]) {
      const c = T[m][ds]; const gap = Math.abs(c.ours - c.paper) > 1.5 * Math.max(c.paper_sd, c.ours_sd);
      r.push({ text: `${c.ours.toFixed(1)} / ${c.paper.toFixed(1)}`, options: { align: "center",
        color: gap ? HX.coral : HX.ink, bold: gap, fill: { color: gap ? HX.coralLight : HX.white } } });
    }
    rowsT.push(r);
  }
  s.addTable(rowsT, { x: 0.6, y: 1.8, w: 8.0, colW: [2.6, 1.8, 1.8, 1.8], rowH: 0.62, fontSize: 15, color: HX.ink,
    border: { type: "solid", pt: 0.75, color: HX.grid }, valign: "middle", objectName: "table 1 comparison" });
  card(s, 9.0, 1.8, 3.7, 2.05, { fill: HX.tealLight, line: HX.tealLight, name: "callout" });
  text(s, "Debate rows match", 9.25, 1.95, 3.3, 0.45, { fontSize: 18, bold: true, color: HX.teal });
  text(s, "All within about one seed standard deviation (2 to 5 points).", 9.25, 2.45, 3.3, 1.3, { fontSize: 15 });
  card(s, 9.0, 4.05, 3.7, 2.55, { fill: HX.coralLight, line: HX.coralLight, name: "callout" });
  text(s, "One gap: GSM8K single agent", 9.25, 4.2, 3.3, 0.75, { fontSize: 18, bold: true, color: HX.coral });
  text(s, "Ours is 8 to 12 points higher. Not the parser, the token cap or quantization. This narrows debate's lead over voting.",
    9.25, 4.95, 3.3, 1.6, { fontSize: 14 });
  text(s, "Accuracy %, mean over the paper's five 100-question seeds. Highlighted: differs by more than 1.5 standard deviations.",
    0.6, 5.65, 8.0, 0.6, { fontSize: 12, color: HX.muted });
});
def("fullscale", () => {
  const s = content("Full scale: masking does not beat debate; voting gets close", "Part 2 · Reproducing",
    "Across all questions, plain debate gets 66.7 percent. Both masking variants are slightly lower, and the differences " +
    "are inside the noise. We also added a vote over 8 answers, which the paper did not report. Here every method is placed " +
    "by accuracy and by tokens used per question. Debate is the most accurate, but a plain vote over 8 answers is 1.5 points " +
    "behind at 65 percent of the cost. M²(S) costs the most and is not better.");
  const nm = { "CoT": "Single", "CoT-SC": "Vote of 6", "SC-8": "Vote of 8", "MAD": "MAD", "MAD-M2(S)": "M²(S)", "MAD-M2(O)": "M²(O)", "Vote-R1(3)": "Vote of 3" };
  const fam = m => (m === "MAD" ? "debate" : m.startsWith("MAD-M2") ? "m2" : m === "CoT" ? "single" : "vote");
  const pos = { "SC-8": "b", "MAD-M2(O)": "t", "MAD": "t", "MAD-M2(S)": "b", "CoT-SC": "l" };
  const pts = Object.keys(nm).map(m => ({ label: `${nm[m]} ${D.full[m].acc.toFixed(1)}`, x: D.full[m].tok / 1000, y: D.full[m].acc, fam: fam(m), pos: pos[m] }));
  scatter(s, pts, 0.6, 1.6, 8.4, 5.2, { famNames: { debate: "Plain debate", m2: "MAD-M² (masking)", vote: "Voting", single: "Single answer" },
    ymin: 50, ymax: 70, ymajor: 5, xmax: 9, xmajor: 1, name: "accuracy vs tokens", alt: "Accuracy against tokens per question, full set" });
  const p = D.paired_full;
  card(s, 9.4, 1.75, 3.3, 1.95, { name: "callout" });
  text(s, "Masking vs debate", 9.62, 1.88, 2.9, 0.4, { fontSize: 16, bold: true });
  text(s, [
    { text: `M²(S): ${fmt1(p["MAD-M2(S) vs MAD"].diff)} pts ${ci(p["MAD-M2(S) vs MAD"].ci)}`, options: { breakLine: true } },
    { text: `M²(O): ${fmt1(p["MAD-M2(O) vs MAD"].diff)} pts ${ci(p["MAD-M2(O) vs MAD"].ci)}`, options: { breakLine: true } },
    { text: "Neither is significant.", options: { color: HX.slate } }], 9.62, 2.35, 2.9, 1.3, { fontSize: 13 });
  card(s, 9.4, 3.9, 3.3, 2.75, { name: "callout" });
  text(s, "Cost per question", 9.62, 4.03, 2.9, 0.4, { fontSize: 16, bold: true });
  text(s, `MAD ${k(D.full.MAD.tok)} · M²(S) ${k(D.full["MAD-M2(S)"].tok)} · M²(O) ${k(D.full["MAD-M2(O)"].tok)} · vote of 8 ${k(D.full["SC-8"].tok)} tokens`,
    9.62, 4.45, 2.9, 0.6, { fontSize: 12, color: HX.slate });
  bullets(s, [`MAD buys ${(D.full.MAD.acc - D.full["SC-8"].acc).toFixed(1)} points over a vote of 8 for ${k(D.full.MAD.tok - D.full["SC-8"].tok)} extra tokens`,
    "M²(O) and the vote of 8 sit at the same spot", "M²(S) costs the most and is not the most accurate"],
    9.62, 5.1, 2.9, 1.5, { fontSize: 12, paraSpaceAfter: 4 });
});
def("side", () => {
  const s = content("Two side findings: a grading problem, and what round 2 does", "Part 2 · Reproducing",
    "The official code never tells the model to answer with the option letter, so the model often writes the option text, " +
    "and the grader marks it wrong. When we map the text back to its letter, every method gains 8 to 10 points. " +
    "The ranking does not change, but debate's lead over voting shrinks. " +
    "We also counted questions where the majority answer changes between round 1 and round 2. Debate fixes about four times as " +
    "many as it breaks. M²(O) breaks the most, because it often keeps a single answer, and when that one is wrong the whole " +
    "round follows it.");
  head(s, "One in six MMLU-Pro answers is graded wrong for its format", 0.6, 1.5, 5.9, 0.6);
  const ms = [["CoT", "Single"], ["SC-8", "Vote of 8"], ["MAD-M2(O)", "M²(O)"], ["MAD-M2(S)", "M²(S)"], ["MAD", "MAD"]];
  s.addChart(pres.charts.BAR, [
    { name: "Official grader", labels: ms.map(m => m[1]), values: ms.map(m => D.lenient[m[0]].strict) },
    { name: "Option text mapped to its letter", labels: ms.map(m => m[1]), values: ms.map(m => D.lenient[m[0]].lenient) },
  ], Object.assign({}, AX, { x: 0.6, y: 2.1, w: 5.9, h: 3.25, barDir: "col", chartColors: [HX.gray, HX.teal], showValue: true,
    dataLabelPosition: "outEnd", dataLabelFormatCode: "0.0", dataLabelFontSize: 10, showLegend: true, legendPos: "b", valAxisMinVal: 0, valAxisMaxVal: 60,
    valAxisMajorUnit: 20, barGapWidthPct: 60, showValAxisTitle: true, valAxisTitle: "MMLU-Pro accuracy, %", valAxisLineShow: false,
    objectName: "lenient regrade chart", altText: "MMLU-Pro accuracy, official grading vs lenient" }));
  card(s, 0.6, 5.5, 5.9, 1.3, { name: "callout" });
  text(s, `${D.mmlu_parse_fail}%`, 0.8, 5.6, 1.6, 1.1, { fontSize: 28, bold: true, color: HX.coral, valign: "middle", fontFace: THEME.headFontFace });
  text(s, "of first-round answers fail the official parser. Example: asked for the original name of the Macintosh XL, the model " +
    "answers \"Lisa 2\" (option G). Official grade: wrong.", 2.45, 5.62, 3.9, 1.1, { fontSize: 11.5, color: HX.slate, valign: "middle" });
  head(s, "Round 2 mostly fixes answers and rarely breaks them", 6.8, 1.5, 5.9, 0.6);
  const mf = [["MAD", "MAD"], ["MAD-M2(S)", "M²(S)"], ["MAD-M2(O)", "M²(O)"]];
  s.addChart(pres.charts.BAR, [
    { name: "Wrong → right", labels: mf.map(m => m[1]), values: mf.map(m => D.flips[m[0]].w2r) },
    { name: "Right → wrong", labels: mf.map(m => m[1]), values: mf.map(m => D.flips[m[0]].r2w) },
  ], Object.assign({}, AX, { x: 6.8, y: 2.1, w: 5.9, h: 3.25, barDir: "bar", chartColors: [HX.teal, HX.coral], showValue: true,
    dataLabelPosition: "outEnd", dataLabelFormatCode: "0", dataLabelFontSize: 10, showLegend: true, legendPos: "b", valAxisMinVal: 0, valAxisMaxVal: 320,
    valAxisMajorUnit: 100, barGapWidthPct: 50, catAxisOrientation: "maxMin", showValAxisTitle: true,
    valAxisTitle: "questions whose majority answer flips (of 2,867)", valAxisLineShow: false, objectName: "flips chart",
    altText: "Questions fixed vs broken in round 2" }));
  const F = D.flips;
  card(s, 6.8, 5.5, 5.9, 1.3, { name: "callout" });
  text(s, `+${F.MAD.w2r - F.MAD.r2w}`, 7.0, 5.6, 1.6, 1.1, { fontSize: 28, bold: true, color: HX.teal, valign: "middle", fontFace: THEME.headFontFace });
  text(s, `net questions fixed by plain debate (${F.MAD.w2r} fixed, ${F.MAD.r2w} broken). M²(O) breaks the most, ${F["MAD-M2(O)"].r2w}, ` +
    "because it often keeps a single answer and the round follows it.", 8.65, 5.62, 3.9, 1.1, { fontSize: 11.5, color: HX.slate, valign: "middle" });
});
// ================================================================= part 3
section(3, "What we asked next", "Six follow-up questions, each raised by the last answer, and who asked them before", "Part three: the map of follow-up questions, with what was already known and what is ours.");
def("questions", () => {
  const s = content("Six follow-up questions, in the order they came up", "Part 3 · The questions",
    "The reproduction raised one question, and each answer raised the next. For each, the status column says whether earlier " +
    "work had already answered it, whether similar work exists, or whether the question is ours. Each later part opens with the " +
    "same split, so it is always clear what is borrowed and what is new.");
  const hdr = t => ({ text: t, options: { bold: true, color: HX.white, fill: { color: HX.ink } } });
  const st = (t) => ({ text: t, options: { bold: true, color: HX.white, align: "center",
    fill: { color: STATUS_COL[t.split(",")[0]] || HX.teal } } });
  const R = [
    ["0", "Does MAD-M² reproduce and hold at full scale?", "Reproduction", "Tian 2026; Du 2024", "Full-scale paired re-test; shared pool; MMLU-Pro format problem", "2"],
    ["1", "Is the paper's assumption right?", "Ours", "Tian 2026 (the assumption); Wynn 2025", "Measured reaction surface; logistic fit", "4"],
    ["2", "How good would a mask have to be?", "Ours", "Signals: Fu, Kadavath, Tian 2023, Gao, Chen, Lightman, Zhang 2025b", "Ceiling, break-even, signals as masks; a verifier mask tested", "5"],
    ["3", "Is a good detector better used to skip the debate?", "Similar work exists", "DOWN, iMAD, early stopping (Eo, Fan, Li, Aggarwal)", "Select-or-Debate; equal-cost head-to-heads; fresh test", "6"],
    ["4", "Does it survive harder conditions?", "Ours, settings borrowed", "Amayuelas 2024; Arora 2023; Grattafiori 2024", "Planted answers; JEE skipping; label-free transfer", "7"],
    ["5", "Is debate worth it at all?", "Already known", "Smit, Zhang 2025a, Choi, Hu, Kaesberg, Wynn", "Pre-registered confirmation; all models and tasks", "8"],
    ["6", "Can we predict a debate before running it?", "Ours", "Choi, Hu, Kaesberg; Song 2025; Zhang 2025a", "Frozen predictions; a corrected model; when debate beats a vote", "9"]];
  const rows = [[hdr("#"), hdr("Question"), hdr("Status"), hdr("Earlier work"), hdr("What is ours"), hdr("Part")]]
    .concat(R.map(r => [{ text: r[0], options: { align: "center", bold: true } }, { text: r[1], options: { bold: true } }, st(r[2]),
      { text: r[3] }, { text: r[4] }, { text: r[5], options: { align: "center" } }]));
  s.addTable(rows, { x: 0.6, y: 1.6, w: 12.1, colW: [0.4, 3.0, 1.75, 3.1, 3.25, 0.6], rowH: 0.62, fontSize: 12, color: HX.ink,
    border: { type: "solid", pt: 0.75, color: HX.grid }, valign: "middle", objectName: "question map" });
});
// ================================================================= part 4
section(4, "Is the paper's assumption right?", "Question 1: measure how agents react to right and wrong answers", "Part four: question one.", { status: "Ours", earlier: "Assumption 2.1, e^(−αe): Tian et al. (2026). Agents switching to wrong answers: Wynn et al. (2025).", ours: "Measuring the reaction directly with a controlled grid of right and wrong answers, and the logistic model that fits it." });
def("assumption", () => {
  const s = content("We measured how agents react to right and wrong answers", "Part 4 · Question 1",
    "On 200 hard questions we showed an agent exactly c correct and e wrong answers from the pool and measured its accuracy. " +
    "One correct answer takes it from 51 to 98 percent. Wrong answers on their own pull it below solving from scratch. " +
    "But a wrong answer next to a correct one does much less damage than the paper's formula says.");
  const ramp = ["F1F8F7", "D7EFEC", "B4E0DA", "86CBC2", "57B2A7", "2E978B", "0E7F73", "0B6A60"];
  const col = v => ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor((v - 30) / 70 * ramp.length)))];
  const hd = t => ({ text: t, options: { bold: true, color: HX.slate, fill: { color: HX.white }, align: "center", valign: "middle", fontSize: 14 } });
  const rowsT = [[hd("right \\ wrong"), hd("0 wrong"), hd("1 wrong"), hd("2 wrong"), hd("3 wrong")]];
  for (let c = 0; c <= 3; c++) {
    const r = [hd(`${c} right`)];
    for (let e = 0; e <= 3; e++) {
      const v = D.surface[`${c},${e}`];
      if (v === undefined) { r.push({ text: "", options: { fill: { color: HX.white } } }); continue; }
      const a21 = c >= 1 ? `\nA2.1: ${Math.round(100 * Math.exp(-D.alpha * e))}%` : (c === 0 && e === 0 ? "\nno answers shown" : "");
      r.push({ text: [{ text: `${v.toFixed(0)}%`, options: { bold: true, fontSize: 20, breakLine: !!a21 } },
        ...(a21 ? [{ text: a21.trim(), options: { fontSize: 11 } }] : [])],
        options: { fill: { color: col(v) }, color: v > 70 ? HX.white : HX.ink, align: "center", valign: "middle" } });
    }
    rowsT.push(r);
  }
  s.addTable(rowsT, { x: 0.6, y: 1.8, w: 7.4, colW: [1.4, 1.5, 1.5, 1.5, 1.5], rowH: [0.45, 0.95, 0.95, 0.95, 0.95],
    border: { type: "solid", pt: 2, color: HX.white }, fontSize: 14, color: HX.ink, objectName: "response surface heat map" });
  text(s, "Accuracy of one round-2 agent, 200 hard questions (3 to 5 of 8 pool answers right). Small text: what the paper's formula predicts.",
    0.6, 6.2, 7.4, 0.5, { fontSize: 12, color: HX.muted });
  card(s, 8.4, 1.75, 4.3, 1.45, { name: "callout" });
  text(s, [{ text: "One right answer is almost enough: ", options: { bold: true } }, { text: "51% → 98%" }], 8.65, 1.9, 3.9, 1.2, { fontSize: 16 });
  card(s, 8.4, 3.35, 4.3, 1.45, { name: "callout" });
  text(s, [{ text: "Wrong answers alone hurt: ", options: { bold: true } }, { text: "37–39%, worse than no answers (51%)" }], 8.65, 3.5, 3.9, 1.2, { fontSize: 16 });
  card(s, 8.4, 4.95, 4.3, 1.65, { fill: HX.coralLight, line: HX.coralLight, name: "callout" });
  text(s, [{ text: "The paper's formula fits worse: ", options: { bold: true, color: HX.coral } },
    { text: `it predicts 46% for 1 right + 2 wrong; we measured 70%. Held-out log loss ${D.surface_fit["A2.1"]} vs ${D.surface_fit.logistic} for a simple logistic model.` }],
    8.65, 5.1, 3.9, 1.45, { fontSize: 14 });
});
// ================================================================= part 5
section(5, "How good would a mask have to be?", "Question 2: the perfect-mask ceiling, the signals, and the break-even", "Part five: question two.", { status: "Ours", earlier: "The signals: Fu 2025, Kadavath 2022, Tian 2023, Gao 2023, Chen 2023, Lightman 2024, Zhang 2025b.", ours: "The perfect-mask ceiling, the break-even curve, the signals compared as masks, and a pre-registered test of a maths-verifier mask." });
def("perfect", () => {
  const s = content("A perfect mask would add 6.5 points; real signals are weak", "Part 5 · Question 2",
    "To find the ceiling we used an oracle: keep exactly the correct answers. On the 976 questions where round 1 is mixed, " +
    "this reaches 98 percent against 79 for plain debate. Over the whole set that is worth 6.5 points. The real masks get none of it. " +
    "A mask has to separate right and wrong answers to the same question. The right-hand chart is the chance a right answer scores higher " +
    "than a wrong one to the same question; 0.5 is a coin flip. The two signals the paper uses are at 0.64. Signals that " +
    "need more samples, programs or a separate verifier are much better.");
  const O = D.oracle;
  head(s, "Ceiling: keep exactly the right answers (oracle)", 0.6, 1.75, 5.6);
  const ms = [["MAD-M2(O)", "M²(O)", FAM.m2], ["MAD-M2(S)", "M²(S)", FAM.m2], ["SC-8", "Vote of 8", FAM.vote],
    ["MAD", "MAD", FAM.debate], ["Oracle mask", "Oracle", HX.teal]];
  barChart(s, ms.map(m => m[1]), ms.map(m => O[m[0]].all), ms.map(m => m[2]), 0.6, 2.15, 5.6, 3.3,
    { min: 60, max: 100, major: 10, valTitle: "accuracy on 976 mixed questions, %", name: "oracle chart", alt: "Accuracy on mixed first rounds" });
  mini(s, 0.6, 5.55, 2.7, 1.3, "+6.5", "points on all 2,867 questions if every mixed round got the oracle mask");
  mini(s, 3.5, 5.55, 2.7, 1.3, `${O.MAD.one.toFixed(0)}% → ${O["Oracle mask"].one.toFixed(0)}%`, "when only 1 of 3 agents was right: debate vs oracle");
  head(s, "Signals: does a right answer outrank a wrong one? (0.5 = coin flip)", 6.5, 1.75, 6.2);
  const A = D.auroc;
  const sig = [["verbal", "Ask \"is it correct?\" (M²(S))", HX.coral], ["repo_ppl", "Token confidence (M²(O))", HX.coral],
    ["mean_conf", "Average token confidence", HX.gray], ["ptrue", "P(True) probe", HX.gray], ["agreement", "Agreement with other samples", HX.amber],
    ["combiner", "Combiner of all signals", HX.teal], ["program", "Program check (maths)", HX.amber], ["prm", "Maths verifier, PRM (maths)", HX.teal]];
  barChart(s, sig.map(x => x[1]), sig.map(x => A[x[0]].within), sig.map(x => x[2]), 6.5, 2.15, 6.2, 3.95,
    { barDir: "bar", min: 0.5, max: 1.0, major: 0.1, fmt: "0.00", reverse: true, valTitle: "same question, test split; program and verifier: maths only",
      name: "detector chart", alt: "Within-question AUROC by signal" });
  const key = [[HX.coral, "Used by MAD-M²"], [HX.gray, "One extra pass, no samples"], [HX.amber, "Needs extra samples or programs"],
    [HX.teal, "Verifier or learned combiner"]];
  key.forEach(([c, t], i) => {
    const x = 6.7 + (i % 2) * 3.0, yy = 6.2 + Math.floor(i / 2) * 0.32;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: yy + 0.04, w: 0.2, h: 0.2, rectRadius: 0.04, fill: { color: c }, line: { color: c }, objectName: "key swatch" });
    text(s, t, x + 0.3, yy, 2.6, 0.28, { fontSize: 11, color: HX.slate });
  });
});
def("breakeven", () => {
  const s = content("Break-even: masking needs a much better detector", "Part 5 · Question 2",
    "We pushed the measured surface through a detector that hides a share t of wrong answers and a share r of right ones. " +
    "To tie debate, t must be bigger than r. To gain 2 points, t must be about r plus 0.25. The paper's signals land just above " +
    "the tie line, worth 1.5 to 2 points at best, inside the noise. Agreement, programs and the verifier get 4.7 to 5 points.");
  s.addImage({ path: path.join(__dirname, "F3_deck.png"), x: 0.6, y: 1.75, w: 6.45, h: 4.65,
    altText: "Break-even contour with detector curves", objectName: "break-even figure" });
  const B = D.breakeven;
  card(s, 7.6, 1.75, 5.1, 1.5, { name: "callout" });
  text(s, [{ text: "Rule of thumb: ", options: { bold: true } }, { text: "hide wrong answers at least 25 points more often than right ones to gain 2 points." }],
    7.85, 1.9, 4.6, 1.25, { fontSize: 16 });
  const rowsB = [[{ text: "Detector at its best threshold", options: { bold: true, color: HX.white, fill: { color: HX.ink } } },
    { text: "Predicted gain", options: { bold: true, color: HX.white, fill: { color: HX.ink }, align: "center" } }]];
  for (const [kk, n] of [["repo_ppl", "Token confidence (M²(O))"], ["verbal", "Ask \"is it correct?\" (M²(S))"], ["ptrue", "P(True) probe"],
    ["agreement", "Agreement with other samples"], ["prm", "Maths verifier (PRM)"], ["combiner", "Combiner"]]) {
    const good = B[kk] >= 4;
    rowsB.push([{ text: n }, { text: `${fmt1(B[kk])} pts`, options: { align: "center", bold: true, color: good ? HX.teal : HX.coral } }]);
  }
  s.addTable(rowsB, { x: 7.6, y: 3.45, w: 5.1, colW: [3.5, 1.6], rowH: 0.42, fontSize: 14, color: HX.ink,
    border: { type: "solid", pt: 0.75, color: HX.grid }, valign: "middle", objectName: "break-even table" });
  text(s, "Upper bounds: thresholds picked on the test set. The surface itself is good to about ±2 points.",
    7.6, 6.45, 5.1, 0.5, { fontSize: 12, color: HX.muted });
});
def("verifier", () => {
  const s = content("A maths verifier makes masking beat debate, but not voting", "Part 5 · Question 2",
    "The break-even said a maths verifier should be good enough, so we tested it with real debates, pre-registered. " +
    "Mask V hides an answer if the verifier marks any step as wrong, the paper's idea with a better detector. Mask S keeps an " +
    "answer up to its first wrong step and hides the rest. The threshold was fixed at one half in advance. On all 1,493 maths " +
    "questions of the old test split, with Qwen-7B and the same first-round answers as before, both masks beat plain debate: " +
    "plus 2.1 and plus 2.5 points, both confirmed after correcting for three tests. Keeping the right steps adds only 0.4 points, " +
    "not significant. The verifier hides three quarters of the wrong answers and one in ten right ones, far past the break-even. " +
    "The gain is about half the surface's upper bound, which fits Part 9's finding that the surface overstates how much debate moves. " +
    "Limits: maths only, one model, and questions used before, although nothing was tuned on them. " +
    "Combined with Select-or-Debate's verifier skip rule from Part 6, the gains do not stack: both reach about 82 percent, " +
    "and skipping the questions where the agents and the verifier already agree saves a fifth of the tokens at no cost.");
  const E = D.e10, acc = E.acc;
  head(s, "Accuracy on 1,493 maths questions (Qwen-7B)", 0.6, 1.75, 6.2);
  const ms = [["MAD-M2(S)", "M²(S), paper", FAM.m2], ["MAD-M2(O)", "M²(O), paper", FAM.m2], ["MAD", "Plain debate", FAM.debate],
    ["SC-8", "Vote of 8", FAM.vote], ["V", "V: hide answers with a wrong step", HX.teal], ["S", "S: keep steps before the first wrong one", HX.teal]];
  barChart(s, ms.map(m => m[1]), ms.map(m => acc[m[0]]), ms.map(m => m[2]), 0.6, 2.15, 6.2, 4.2,
    { barDir: "bar", min: 75, max: 83, major: 2, reverse: true, valTitle: "accuracy, %  (GSM8K, MATH, AIME)", name: "verifier mask chart",
      alt: "Accuracy of masks with the maths verifier against debate and the paper's masks" });
  text(s, "Verifier: Qwen2.5-Math-PRM-7B step scores; a step is wrong below 0.5, fixed in advance.", 0.6, 6.45, 6.2, 0.35, { fontSize: 11, color: HX.muted });
  const T = E.tests, hdr = t => ({ text: t, options: { bold: true, color: HX.white, fill: { color: HX.ink }, align: "center" } });
  const row = (lab, t) => [{ text: lab, options: { bold: true } }, { text: `${fmt1(t.diff)} ${ci(t.ci)}`, options: { align: "center" } },
    { text: t.holm < 0.001 ? "< 0.001" : t.holm.toFixed(t.holm < 0.01 ? 3 : 2), options: { align: "center" } },
    { text: t.holm < 0.05 ? "confirmed" : "no difference", options: { align: "center", bold: true, color: t.holm < 0.05 ? HX.teal : HX.slate } }];
  s.addTable([[hdr("Pre-registered test"), hdr("Points [95% CI]"), hdr("Holm p"), hdr("Verdict")],
    row("H1 · S − debate", T["S vs MAD"]), row("H2 · S − V", T["S vs V"]), row("H3 · V − debate", T["V vs MAD"])],
    { x: 7.1, y: 1.8, w: 5.6, colW: [1.75, 1.6, 1.0, 1.25], rowH: 0.45, fontSize: 12, color: HX.ink,
      border: { type: "solid", pt: 0.75, color: HX.grid }, valign: "middle", objectName: "verifier tests table" });
  mini(s, 7.1, 3.85, 1.75, 1.35, "76%", "of wrong answers hidden by the verifier", HX.teal);
  mini(s, 9.0, 3.85, 1.75, 1.35, "10%", "of right answers hidden by mistake", HX.coral);
  mini(s, 10.9, 3.85, 1.8, 1.35, "+66", "points apart: break-even needs +25", HX.teal);
  const sv = E.reference["S vs SC-8"], M = D.e11.methods;
  card(s, 7.1, 5.35, 5.6, 1.45, { fill: HX.coralLight, line: HX.coralLight, name: "takeaway" });
  text(s, [{ text: "But it does not clearly beat voting. ", options: { bold: true, color: HX.coral } },
    { text: `On maths a vote of 8 is already ahead of debate. S beats the vote by only ${fmt1(sv.diff)} ${ci(sv.ci)}, p = ${sv.p.toFixed(2)}, ` +
      `at ${(M.S.tok / M["SC-8"].tok).toFixed(1)}× its tokens. The idea of MAD-M² works with a strong checker; its own signals are too weak.` }],
    7.3, 5.45, 5.2, 1.3, { fontSize: 12.5, color: HX.ink });
});
// ================================================================= part 6
section(6, "Is a good detector better used to skip the debate?", "Question 3: Select-or-Debate", "Part six: question three.", { status: "Similar work exists", earlier: "DOWN (Eo et al., 2025), iMAD (Fan et al., 2026), early stopping (Li et al., 2024; Aggarwal et al., 2023), weighted voting (Taubenfeld et al., 2025).", ours: "The Select-or-Debate policy, equal-cost tests against DOWN-style gating and early stopping, and a pre-registered test on fresh questions." });
def("sod_main", () => {
  // one-slide version of Part 6 for the main talk; the detailed slides are in the backup
  const s = content("Select-or-Debate: debate's accuracy at 40% fewer tokens", "Part 6 · Question 3", "Select-or-Debate in one slide.");
  const steps = [["Score", "A learned combiner rates each first answer"], ["Stop", "All three agree and score high"],
    ["Select", "One answer scores very high: take it"], ["Debate", "Round 2 with only the well-scored answers"], ["Vote", "Score-weighted, over both rounds"]];
  steps.forEach(([h, b], i) => {
    const x = 0.6 + i * 2.47, teal = i === 1 || i === 2;
    card(s, x, 1.75, 2.22, 0.95, { fill: teal ? HX.tealLight : HX.light, name: "step card" });
    text(s, h, x + 0.15, 1.8, 1.95, 0.32, { fontSize: 14, bold: true, color: teal ? HX.teal : HX.ink });
    text(s, b, x + 0.15, 2.13, 1.95, 0.55, { fontSize: 10.5, color: HX.slate });
    if (i < 4) s.addShape(pres.shapes.RIGHT_ARROW, { x: x + 2.235, y: 2.1, w: 0.22, h: 0.25, fill: { color: HX.gray }, line: { color: HX.gray }, objectName: "arrow" });
  });
  const E = D.e6, P = D.e6_prereg, B = D.baselines;
  const nm = { "MAD": ["MAD", "debate"], "MAD-M2(S)": ["M²(S)", "m2"], "MAD-M2(O)": ["M²(O)", "m2"], "SC-8": ["Vote of 8", "vote"],
    "SoD-free-cheap": ["Ours, cheap", "ours"], "SoD-full-acc": ["Ours, full", "ours"] };
  const pos = { "SC-8": "b", "MAD-M2(O)": "r", "SoD-free-cheap": "t", "SoD-full-acc": "t", "MAD": "r", "MAD-M2(S)": "b" };
  const pts = Object.entries(nm).map(([m, [l, f]]) => ({ label: `${l} ${E[m].acc.toFixed(1)}`, x: E[m].tok / 1000, y: E[m].acc, fam: f, pos: pos[m] }));
  scatter(s, pts, 0.6, 2.9, 7.6, 4.0, { famNames: { debate: "Plain debate", m2: "MAD-M²", vote: "Voting", ours: "Select-or-Debate" },
    ymin: 64, ymax: 70, ymajor: 2, xmax: 9, xmajor: 1, name: "test accuracy vs tokens", alt: "Test accuracy against tokens with our method" });
  const hdr = t => ({ text: t, options: { bold: true, color: HX.white, fill: { color: HX.ink }, align: "center" } });
  const dl = "DOWN-style gate (ptrue >= 0.999), tuned for <= 60% of MAD cost", es = "ESC, window 4, tuned for <= MAD cost";
  const pv = v => (v < 0.001 ? "< 0.001" : Number(v).toFixed(v < 0.01 ? 3 : 2));
  const row = (n, d, pval, good) => [{ text: n }, { text: `${fmt1(d)}`, options: { align: "center", bold: true, color: good ? HX.teal : HX.slate } },
    { text: pval, options: { align: "center" } }];
  s.addTable([[hdr("2,300 test questions"), hdr("Points"), hdr("p")],
    row("Full vs M²(S), pre-registered", P["SoD-full-acc vs MAD-M2(S)"].diff, "Holm " + pv(P["SoD-full-acc vs MAD-M2(S)"].holm), true),
    row("Full vs M²(O), pre-registered", P["SoD-full-acc vs MAD-M2(O)"].diff, "Holm " + pv(P["SoD-full-acc vs MAD-M2(O)"].holm), true),
    row("Full vs plain debate", E["SoD-full-acc"].diff, pv(E["SoD-full-acc"].p), false),
    row("Cheap vs DOWN-style gate, same cost", B[dl].cheap_minus, pv(B[dl].cheap_p), true),
    row("Cheap vs early stopping, same cost", B[es].cheap_minus, pv(B[es].cheap_p), true)],
    { x: 8.5, y: 2.9, w: 4.2, colW: [2.45, 0.7, 1.05], rowH: 0.38, fontSize: 11, color: HX.ink,
      border: { type: "solid", pt: 0.75, color: HX.grid }, valign: "middle", objectName: "comparisons" });
  const FT = D.fresh_tests, f = D.fresh.all["SoD3-acc"];
  card(s, 8.5, 5.3, 4.2, 1.55, { fill: HX.coralLight, line: HX.coralLight, name: "caveat" });
  text(s, [{ text: "On 1,000 fresh questions (pre-registered): ", options: { bold: true, color: HX.coral } },
    { text: `level with debate overall (${fmt1(f.diff)} ${ci(f.ci)}). It wins on maths (${fmt1(FT["SoD3-acc − MAD, MATH"].diff)}, Holm p = ${FT["SoD3-acc − MAD, MATH"].holm}); on MMLU-Pro, keep debating.` }],
    8.7, 5.4, 3.85, 1.4, { fontSize: 11.5, color: HX.ink });
});
def("more", () => {
  const s = content("What else we did, in the report", "Wrap-up", "What else we did.");
  const M = [["A perfect-mask ceiling", "Keeping only right answers would add 6.5 points; the paper's masks reach none of it.", "Part 5"],
    ["Eight detectors compared", "The paper's signals tell right from wrong at 0.64 (0.5 = coin flip); a maths verifier at 0.91.", "Part 5"],
    ["A grading flaw in the code", "One in six MMLU-Pro answers is marked wrong for its format; fixing it adds 8–10 points to every method.", "Part 2"],
    ["Step-level masking", "Keeping the right steps of a wrong answer adds 0.4 points; skipping agreed questions saves 20% of tokens.", "Parts 5–6"],
    ["Select-or-Debate in depth", "Ablations: the score-weighted vote over both rounds matters most. Retuning for MMLU-Pro on 800 more questions did not help.", "Part 6"],
    ["JEE with negative marking", "Our detector's skip rule gains marks where JEEBench's own rule loses them (not significant).", "Part 7"],
    ["A second model family", "On Llama-3.1-8B masking fails again, and our detector moves across without any Llama labels.", "Part 7"],
    ["Debate vs voting everywhere", "Confirms earlier work: debate wins on MMLU-Pro for Qwen, loses on maths, never wins for Llama.", "Part 8"],
    ["Mixed-model debate", "Three different models debating together lose to the best model's own debate on MATH by 9.5 points.", "Part 9"],
    ["A corrected model of debate", "Allowing for agents agreeing, it misses by 2.2 points on 1,174 more new questions (pre-registered).", "Part 9"],
    ["Five pre-registered test plans", "Hypotheses and analyses frozen in git before each confirmatory run, including the ones that failed.", "notes/"],
    ["What it took", "About 240,000 answers and 92 million tokens on two free T4 GPUs and one 8 GB card.", "Part 10"]];
  M.forEach(([h, b, part], i) => {
    const x = 0.6 + (i % 4) * 3.05, y = 1.55 + Math.floor(i / 4) * 1.6;
    card(s, x, y, 2.9, 1.48, { name: "highlight card" });
    text(s, h, x + 0.15, y + 0.1, 2.1, 0.32, { fontSize: 12.5, bold: true });
    text(s, part, x + 2.1, y + 0.12, 0.65, 0.28, { fontSize: 9.5, color: HX.muted, align: "right" });
    text(s, b, x + 0.15, y + 0.45, 2.6, 1.0, { fontSize: 10.5, color: HX.slate });
  });
  card(s, 0.6, 6.35, 12.1, 0.52, { fill: HX.tealLight, line: HX.tealLight, name: "report banner" });
  text(s, [{ text: "Everything is in the report ", options: { bold: true, color: HX.teal } },
    { text: "(report/report.pdf): every method, number, test and limitation. Backup slides after this cover the main ones." }],
    0.8, 6.35, 11.7, 0.52, { fontSize: 13, valign: "middle", color: HX.ink });
});
def("sod", () => {
  const s = content("Select-or-Debate: decide per question whether to debate", "Part 6 · Question 3",
    "Score the three first-round answers with a learned combiner. If they agree and the score is high, stop. If one answer " +
    "scores very high, take it. If nothing looks good, draw fresh answers. Otherwise debate, but show only the answers that " +
    "scored well. The final answer is a vote over both rounds weighted by the scores. All thresholds are tuned on the 567 " +
    "tuning questions only.");
  const steps = [["Score", "Combiner rates each of the 3 first-round answers", HX.light, HX.ink],
    ["Stop", "All three agree and the top score is high", HX.tealLight, HX.teal],
    ["Select", "One answer scores very high: take it", HX.tealLight, HX.teal],
    ["Debate", "Round 2 with only the answers that scored well", HX.light, HX.ink],
    ["Vote", "Score-weighted vote over both rounds", HX.light, HX.ink]];
  steps.forEach(([t, sub, fill, col], i) => {
    const x = 0.6 + i * 2.5;
    card(s, x, 1.8, 2.2, 1.9, { fill, name: "step card" });
    text(s, t, x + 0.2, 1.95, 1.8, 0.5, { fontSize: 20, bold: true, color: col });
    text(s, sub, x + 0.2, 2.5, 1.8, 1.15, { fontSize: 14, color: HX.slate });
    if (i < steps.length - 1) s.addShape(pres.shapes.RIGHT_ARROW, { x: x + 2.22, y: 2.6, w: 0.26, h: 0.3, fill: { color: HX.gray }, line: { color: HX.gray }, objectName: "arrow" });
  });
  const A = D.e6_actions["SoD-full-acc"];
  stat(s, 0.6, 4.2, 3.0, `${A.stop + A.select}%`, "of test questions answered with no debate at all (full version)", HX.teal);
  card(s, 3.9, 4.2, 8.8, 2.4, { name: "versions card" });
  text(s, "Two versions, both fixed before the test runs", 4.15, 4.35, 8.3, 0.45, { fontSize: 18, bold: true });
  bullets(s, ["Full: combiner also uses a P(True) probe and three short programs (maths). Tuned for best accuracy at debate's cost.",
    "Cheap: only signals we already have (token confidence, agreement). Tuned for best accuracy at 60% of debate's cost; " +
    "if nothing looks good it draws 3 fresh answers instead of debating."], 4.15, 4.9, 8.3, 1.65, { fontSize: 15 });
});
def("sod_results", () => {
  const pct = Math.round(100 * (1 - D.e6["SoD-free-cheap"].tok / D.e6.MAD.tok));
  const s = content(`Beats MAD-M², ties debate, uses ${pct}% fewer tokens`, "Part 6 · Question 3",
    "Real runs on the 2,300 test questions. The full version reaches 68.3 percent. That beats both MAD-M² variants by about " +
    "2 points and the weighted vote by 4, all significant after correction. Against plain debate it is 1 point higher, which " +
    "is not significant (p = 0.08). Placed by cost, the cheap version sits at debate's accuracy with 4.0 thousand tokens instead of 6.6. " +
    "It also beats the vote of 8 by 1.5 points with fewer tokens, though that comparison was not planned in advance.");
  const E = D.e6;
  const nm = { "MAD": ["MAD", "debate"], "MAD-M2(S)": ["M²(S)", "m2"], "MAD-M2(O)": ["M²(O)", "m2"], "SC-8": ["Vote of 8", "vote"],
    "CoT-SC": ["Vote of 6", "vote"], "SoD-free-cheap": ["Ours, cheap", "ours"], "SoD-full-acc": ["Ours, full", "ours"] };
  const pos = { "SC-8": "b", "MAD-M2(O)": "r", "SoD-free-cheap": "t", "SoD-full-acc": "t", "MAD": "r", "MAD-M2(S)": "b" };
  const pts = Object.entries(nm).map(([m, [l, f]]) => ({ label: `${l} ${E[m].acc.toFixed(1)}`, x: E[m].tok / 1000, y: E[m].acc, fam: f, pos: pos[m] }));
  scatter(s, pts, 0.6, 1.6, 8.2, 5.2, { famNames: { debate: "Plain debate", m2: "MAD-M²", vote: "Voting", ours: "Select-or-Debate" },
    ymin: 62, ymax: 70, ymajor: 2, xmax: 9, xmajor: 1, name: "test accuracy vs tokens", alt: "Test accuracy against tokens with our method" });
  const P = D.e6_prereg;
  const hdr = t => ({ text: t, options: { bold: true, color: HX.white, fill: { color: HX.ink }, align: "center" } });
  const rowsP = [[hdr("Ours (full) vs"), hdr("Difference"), hdr("Holm p")]];
  for (const [kk, n] of [["SoD-full-acc vs MAD-M2(S)", "M²(S)"], ["SoD-full-acc vs MAD-M2(O)", "M²(O)"], ["SoD-full-acc vs CW-vote(6)", "Weighted vote"]])
    rowsP.push([{ text: n }, { text: `${fmt1(P[kk].diff)} pts`, options: { align: "center", bold: true, color: HX.teal } },
      { text: Number(P[kk].holm).toPrecision(1), options: { align: "center" } }]);
  rowsP.push([{ text: "MAD (not pre-registered)" }, { text: `${fmt1(E["SoD-full-acc"].diff)} pts`, options: { align: "center", bold: true, color: HX.slate } },
    { text: `p = ${Number(E["SoD-full-acc"].p).toFixed(2)}`, options: { align: "center" } }]);
  s.addTable(rowsP, { x: 9.1, y: 1.75, w: 3.6, colW: [1.6, 1.1, 0.9], rowH: 0.44, fontSize: 12, color: HX.ink,
    border: { type: "solid", pt: 0.75, color: HX.grid }, valign: "middle", objectName: "pre-registered comparisons" });
  card(s, 9.1, 4.15, 3.6, 2.5, { fill: HX.tealLight, line: HX.tealLight, name: "callout" });
  text(s, "Cheap version", 9.3, 4.28, 3.2, 0.4, { fontSize: 16, bold: true, color: HX.teal });
  text(s, `${E["SoD-free-cheap"].acc}% at ${k(E["SoD-free-cheap"].tok)} tokens, same as debate (${E.MAD.acc}% at ${k(E.MAD.tok)}). ` +
    `${fmt1(P["SoD-free-cheap vs CW-vote(6)"].diff)} pts over the weighted vote of 6 (${E["CW-vote(6)"].acc}%). ` +
    `${fmt1(D.cheap_vs_sc8.diff)} pts over the vote of 8 ${ci(D.cheap_vs_sc8.ci)} with fewer tokens (exploratory).`,
    9.3, 4.72, 3.2, 1.9, { fontSize: 12.5 });
});
def("sod_gates", () => {
  const s = content("Against earlier gates, and what makes ours work", "Part 6 · Question 3",
    "Deciding per question whether to debate is not our idea. DOWN accepts one agent's answer when it is confident, and iMAD " +
    "learns when to debate. So we built a DOWN-style gate, an agreement gate and early-stopping self-consistency from the same " +
    "pool, tuned them on the tuning split at the same budgets, and scored them on test. At about four thousand tokens our cheap " +
    "version beats the DOWN-style gate by 2.7 points and early stopping by 1.5. The simple rule 'stop if all three agree, else " +
    "debate' is close: we are only 0.7 points ahead, not significant, but with 18 percent fewer tokens. These were added after " +
    "the main runs, so they are exploratory. " +
    "Ablations: the weighted vote over both rounds matters; voting on round 2 alone loses about 0.7 points and an unweighted " +
    "vote loses more. Showing all answers with confidence tags works about as well as hiding them. Two caveats: the gain " +
    "over debate is not significant, and it shrinks if MMLU-Pro is graded leniently, because the combiner learned from the " +
    "strict grades.");
  const B = D.baselines, E = D.e6;
  const dl = "DOWN-style gate (ptrue >= 0.999), tuned for <= 60% of MAD cost", dh = "DOWN-style gate (mean_conf >= 12.1), tuned for <= MAD cost",
    es = "ESC, window 4, tuned for <= MAD cost", ag = "Agreement gate (stop if 3 agree, else MAD)";
  head(s, "Earlier ways of deciding when to debate (exploratory)", 0.6, 1.5, 6.6);
  const bars = [[`DOWN-style gate · ${k(B[dl].tok)}`, B[dl].acc, HX.gray], [`Early stopping (ESC) · ${k(B[es].tok)}`, B[es].acc, HX.amber],
    [`Agreement gate · ${k(B[ag].tok)}`, B[ag].acc, HX.gray], [`Ours, cheap · ${k(E["SoD-free-cheap"].tok)}`, E["SoD-free-cheap"].acc, HX.teal],
    [`DOWN-style gate · ${k(B[dh].tok)}`, B[dh].acc, HX.gray], [`Ours, full · ${k(E["SoD-full-acc"].tok)}`, E["SoD-full-acc"].acc, HX.teal]];
  barChart(s, bars.map(b => b[0]), bars.map(b => b[1]), bars.map(b => b[2]), 0.6, 1.9, 6.6, 3.1,
    { barDir: "bar", min: 60, max: 70, major: 2, reverse: true, valTitle: "test accuracy, % (label: method · tokens per question)",
      name: "baselines chart", alt: "Accuracy of earlier gating baselines and Select-or-Debate" });
  const hdr = t => ({ text: t, options: { bold: true, color: HX.white, fill: { color: HX.ink }, align: "center" } });
  const rowsD = [[hdr("Ours, cheap vs"), hdr("Difference"), hdr("p")]];
  for (const [kk, n] of [[dl, "DOWN-style gate"], [es, "Early stopping"], [ag, "Agreement gate"]]) {
    const sig = B[kk].cheap_p < 0.05;
    rowsD.push([{ text: n }, { text: `${fmt1(B[kk].cheap_minus)} pts`, options: { align: "center", bold: true, color: sig ? HX.teal : HX.slate } },
      { text: B[kk].cheap_p < 0.001 ? "< 0.001" : B[kk].cheap_p.toFixed(2), options: { align: "center" } }]);
  }
  s.addTable(rowsD, { x: 0.6, y: 5.15, w: 3.6, colW: [1.6, 1.1, 0.9], rowH: 0.38, fontSize: 11.5, color: HX.ink,
    border: { type: "solid", pt: 0.75, color: HX.grid }, valign: "middle", objectName: "baseline comparisons" });
  text(s, [{ text: "What this shows: ", options: { bold: true, color: HX.ink } },
    { text: "scoring all three first-round answers beats trusting one agent's confidence. A plain agreement rule is close; " +
      `the full version beats it by ${fmt1(B[ag].full_minus)} points (p = ${B[ag].full_p.toFixed(3)}). Baselines tuned on the 567 tuning questions at our two budgets.` }],
    4.4, 5.12, 2.8, 1.75, { fontSize: 11, color: HX.slate });
  head(s, "What makes it work (ablations)", 7.5, 1.5, 5.2);
  const ab = [["SoD-full-acc", "Ours, full (weighted, both rounds)"],
    ["SoD-full-acc [ablation: confidence tags, no mask, last-round vote]", "Confidence tags, no mask"],
    ["SoD-full-acc [ablation: last-round vote]", "Vote on round 2 only"],
    ["SoD-full-acc [ablation: plain vote, both rounds]", "Unweighted vote, both rounds"]];
  barChart(s, ab.map(a => a[1]), ab.map(a => E[a[0]].acc), [HX.teal, HX.gray, HX.gray, HX.gray], 7.5, 1.9, 5.2, 2.5,
    { barDir: "bar", min: 64, max: 70, major: 2, reverse: true, valTitle: "test accuracy, %", name: "ablation chart", alt: "Ablation accuracies" });
  text(s, `Plain debate for reference: ${E.MAD.acc}%.`, 7.5, 4.42, 5.2, 0.3, { fontSize: 12, color: HX.slate });
  card(s, 7.5, 4.8, 5.2, 2.05, { fill: HX.coralLight, line: HX.coralLight, name: "caveats card" });
  text(s, "Caveats", 7.7, 4.88, 4.8, 0.35, { fontSize: 14, bold: true, color: HX.coral });
  const Ln = D.e6_lenient;
  bullets(s, [`vs plain debate: ${fmt1(E["SoD-full-acc"].diff)} pts ${ci(E["SoD-full-acc"].dci)}, p = ${Number(E["SoD-full-acc"].p).toFixed(2)}. Not significant.`,
    `With lenient MMLU-Pro grading the gain drops to ${fmt1(Ln["SoD-full-acc"].diff)} pts and the cheap version to ${fmt1(Ln["SoD-free-cheap"].diff)}.`,
    "The surface predicted +1.7 for round-2-only voting; we measured +0.3. The ±2 point resolution is why every policy was re-run for real."],
    7.7, 5.25, 4.85, 1.55, { fontSize: 11, paraSpaceAfter: 4 });
});
def("sod_fresh", () => {
  const s = content("Skip on maths, debate on MMLU-Pro: confirmed fresh", "Part 6 · Question 3",
    "We then tried to fix the grading caveat and add the maths verifier: retrain the detectors on lenient MMLU-Pro labels, " +
    "add the verifier's step scores, and re-tune on the tuning split only. 257 new debate contexts ran on the lab PC. " +
    "Overall it ties debate again, but the split by question type is the interesting part. On maths it beats debate by 2.9 " +
    "points, because the verifier lets it skip most debates safely. On MMLU-Pro it loses 4.7, because there debate itself is " +
    "worth about 4 points over voting, even with lenient grading. One set of thresholds for both kinds of question cannot get " +
    "both right. This is exploratory: the test split was already used for version 1. " +
    "The old test split had been used too often, so we froze a version 3 policy, with separate thresholds for maths and " +
    "MMLU-Pro tuned on the tuning split only, wrote down the tests, and then ran 600 MATH and 400 MMLU-Pro questions this " +
    "project had never touched. The main test failed: overall it is 0.7 points above debate, not significant. But the " +
    "pattern from version 2 held on new data. On MATH, a vote beats debate and skipping debate gains 2.2 points. On MMLU-Pro, " +
    "debate beats voting by almost 5 points. The rule 'skip on confident maths answers, always debate on MMLU-Pro' beats " +
    "debate by 1.3 points, significant after correction.");
  head(s, "Version 2 (exploratory): add a maths verifier", 0.6, 1.5, 5.9);
  const C2 = D.v2.cmp;
  const g = (a, b, grp) => C2[`${a} vs ${b} (${grp}, lenient)`].diff;
  const v2m = g("SoD2-full-acc", "MAD", "maths"), v2u = g("SoD2-full-acc", "MAD", "mmlu");
  const v1m = v2m - g("SoD2-full-acc", "SoD-full-acc", "maths"), v1u = v2u - g("SoD2-full-acc", "SoD-full-acc", "mmlu");
  const labels = ["Maths (1,567 questions)", "MMLU-Pro (733 questions)"];
  s.addChart(pres.charts.BAR, [
    { name: "Vote of 8", labels, values: [g("SC-8", "MAD", "maths"), g("SC-8", "MAD", "mmlu")] },
    { name: "Ours v1, full", labels, values: [v1m, v1u] },
    { name: "Ours v2, full (+ verifier)", labels, values: [v2m, v2u] },
  ], Object.assign({}, AX, { x: 0.6, y: 1.9, w: 5.9, h: 3.45, barDir: "col", barGrouping: "clustered", chartColors: [HX.amber, HX.gray, HX.teal],
    showValue: true, dataLabelPosition: "outEnd", dataLabelFormatCode: "+0.0;−0.0", dataLabelFontSize: 10, showLegend: true, legendPos: "b",
    valAxisMinVal: -6, valAxisMaxVal: 4, valAxisMajorUnit: 2, showValAxisTitle: true, valAxisTitle: "points vs plain debate (lenient grading)",
    catAxisLabelPos: "low", valAxisLineShow: false, catAxisLineShow: false, barGapWidthPct: 60,
    objectName: "v2 by question type", altText: "Accuracy difference from MAD by question type" }));
  const A2 = D.v2_auroc;
  card(s, 0.6, 5.5, 5.9, 1.35, { name: "callout" });
  text(s, [{ text: "Detector on maths: ", options: { bold: true, color: HX.ink } },
    { text: `free ${A2.l_free.maths.toFixed(2)} → ${A2.v2free.maths.toFixed(2)} with the verifier, full ${A2.l_full.maths.toFixed(2)} → ${A2.v2full.maths.toFixed(2)} (chance a right answer outranks a wrong one). `, options: { breakLine: true } },
    { text: "What it means: ", options: { bold: true, color: HX.teal } },
    { text: "skipping debate pays on maths; on MMLU-Pro debate beats voting by 4 points, so keep it. Next: thresholds per question type." }],
    0.8, 5.6, 5.5, 1.2, { fontSize: 11.5, color: HX.slate, paraSpaceAfter: 2 });
  head(s, "Version 3, pre-registered: 1,000 fresh questions", 6.8, 1.5, 5.9);
  const F = D.fresh, FT = D.fresh_tests;
  const fl = ["MATH (600)", "MMLU-Pro (400)", "All (1,000)"];
  s.addChart(pres.charts.BAR, [
    { name: "Vote of 8", labels: fl, values: [F.math["SC-8"].diff, F.mmlu["SC-8"].diff, F.all["SC-8"].diff] },
    { name: "Ours v3 (pre-registered)", labels: fl, values: [F.math["SoD3-acc"].diff, F.mmlu["SoD3-acc"].diff, F.all["SoD3-acc"].diff] },
  ], Object.assign({}, AX, { x: 6.8, y: 1.9, w: 5.9, h: 2.55, barDir: "col", barGrouping: "clustered", chartColors: [HX.amber, HX.teal],
    showValue: true, dataLabelPosition: "outEnd", dataLabelFormatCode: "+0.0;−0.0", dataLabelFontSize: 10, showLegend: true, legendPos: "b",
    valAxisMinVal: -6, valAxisMaxVal: 4, valAxisMajorUnit: 2, showValAxisTitle: true, valAxisTitle: "points vs debate",
    catAxisLabelPos: "low", valAxisLineShow: false, catAxisLineShow: false, barGapWidthPct: 70,
    objectName: "fresh results by question type", altText: "Fresh-question accuracy difference from debate" }));
  const hdr = t => ({ text: t, options: { bold: true, color: HX.white, fill: { color: HX.ink }, align: "center" } });
  const rows = [[hdr("Planned test"), hdr("Points"), hdr("Result")]];
  const ok = (t, good) => ({ text: t, options: { align: "center", bold: true, color: good ? HX.teal : HX.coral } });
  rows.push([{ text: "Main: ours − debate, all" }, { text: fmt1(F.all["SoD3-acc"].diff), options: { align: "center" } }, ok("not shown", false)]);
  for (const [kk, n] of [["SoD3-acc − MAD, MATH", "Ours − debate, MATH"], ["A1: SoD3 maths + MAD on MMLU-Pro − MAD, all", "Skip on maths only − debate"],
    ["A2: MAD − SC-8, MMLU-Pro", "Debate − vote, MMLU-Pro"], ["A3: MAD − SC-8, MATH", "Debate − vote, MATH"]])
    rows.push([{ text: n }, { text: fmt1(FT[kk].diff), options: { align: "center" } }, ok("confirmed", true)]);
  s.addTable(rows, { x: 6.8, y: 4.55, w: 5.9, colW: [3.5, 1.0, 1.4], rowH: 0.3, fontSize: 11, color: HX.ink,
    border: { type: "solid", pt: 0.75, color: HX.grid }, valign: "middle", objectName: "pre-registered tests" });
  text(s, "Debate pays on MMLU-Pro, not on maths. That held on questions we had never used.", 6.8, 6.4, 5.9, 0.45,
    { fontSize: 11.5, bold: true, color: HX.teal, valign: "middle" });
});
def("sod_retune", () => {
  const s = content("On MMLU-Pro keep debating; on maths, skip or mask", "Part 6 · Question 3",
    "Two follow-ups. Left: we retuned version 3's MMLU-Pro thresholds on 1,194 questions instead of 194, froze them, and " +
    "tested on 800 MMLU-Pro questions the tuning never saw, pre-registered. The retuned rule lost 3.8 points to plain debate. " +
    "Looking after scoring, the main cost is the final step: a weighted vote over both rounds lets round-1 answers outvote " +
    "debate's corrections. That vote was designed on maths. Even the stop rule alone costs about a point. So on MMLU-Pro, " +
    "always debate and keep debate's own answer. Right: on maths, the verifier can skip debates or mask answers. Both reach " +
    "about 82 percent and they do not stack. Skipping the questions where the agents and the verifier agree keeps the masked " +
    "debate's accuracy for a fifth fewer tokens. This right half is exploratory, on questions used before.");
  const E = D.e12, h1 = E.tests["H1: retuned − MAD"];
  head(s, "MMLU-Pro, pre-registered: 800 test questions", 0.6, 1.5, 5.9);
  const ml = [["MAD", "Plain debate"], ["Agreement gate", "Agreement gate"], ["Version 3", "Version 3 rule"], ["Retuned", "Retuned on 1,194"], ["SC-8", "Vote of 8"]];
  const r1 = v => Math.sign(v) * Math.round(Math.abs(v) * 10 - 1e-6) / 10;  // round as the result tables do (exact halves go down, e.g. 51.25 -> 51.2)
  barChart(s, ml.map(m => m[1]), ml.map(m => r1(E.acc[m[0]])), [FAM.debate, HX.gray, HX.gray, HX.coral, FAM.vote], 0.6, 1.9, 5.9, 3.7,
    { barDir: "bar", min: 40, max: 55, major: 5, reverse: true, valTitle: "accuracy, % (lenient)", name: "MMLU-Pro retune chart",
      alt: "Accuracy on 800 MMLU-Pro test questions" });
  card(s, 0.6, 5.7, 5.9, 1.15, { fill: HX.coralLight, line: HX.coralLight, name: "callout" });
  text(s, [{ text: `Retuned − debate: ${fmt1(h1.diff)} ${ci(h1.ci)}; `, options: { bold: true, color: HX.coral } },
    { text: `non-inferiority rejected, at ${Math.round(h1.tok_saving_pct)}% fewer tokens. ` },
    { text: "Why (after scoring): ", options: { bold: true, color: HX.ink } },
    { text: `a final vote over both rounds alone costs ${(-r1(E.exploratory["always debate, weighted vote over both rounds"].diff)).toFixed(1)} points; on MMLU-Pro, always debate.` }],
    0.8, 5.8, 5.5, 1.0, { fontSize: 12, color: HX.slate });
  const M = D.e11.methods;
  head(s, "Maths, exploratory: skip or mask, not both", 6.8, 1.5, 5.9);
  const hdr = t => ({ text: t, options: { bold: true, color: HX.white, fill: { color: HX.ink }, align: "center" } });
  const rowsE = [[hdr("Method (1,493 maths questions)"), hdr("Accuracy"), hdr("Tokens/q")]];
  for (const [kk, n, bold] of [["MAD", "Plain debate", false], ["Verifier pick", "Verifier picks 1 of 3, no debate", false],
    ["S", "Step mask (Part 5)", false], ["SoD2", "Select-or-Debate v2", false], ["SoD2 + S", "v2, with the step mask for its debates", false],
    ["Verified agreement", "Skip verified agreement, else step mask", true]])
    rowsE.push([{ text: n, options: { bold } }, { text: M[kk].acc.toFixed(1), options: { align: "center", bold } },
      { text: Math.round(M[kk].tok).toLocaleString("en-US"), options: { align: "center", bold } }]);
  s.addTable(rowsE, { x: 6.8, y: 1.9, w: 5.9, colW: [3.5, 1.1, 1.3], rowH: 0.5, fontSize: 12, color: HX.ink,
    border: { type: "solid", pt: 0.75, color: HX.grid }, valign: "middle", objectName: "skip and mask table" });
  card(s, 6.8, 5.7, 5.9, 1.15, { fill: HX.tealLight, line: HX.tealLight, name: "callout" });
  text(s, [{ text: "A good verifier is worth about 2.5 points over debate whichever way it is used. ", options: { bold: true, color: HX.teal } },
    { text: "Skipping what the agents and the verifier agree on is free; debating the rest still beats letting the verifier pick." }],
    7.0, 5.8, 5.5, 1.0, { fontSize: 12, color: HX.ink });
});
// ================================================================= part 7
section(7, "Does it survive harder conditions?", "Question 4: persuasive wrong answers, exam-style negative marking, and a second model family", "Part seven: question four.", { status: "Ours, settings borrowed", earlier: "Adversarial agents: Amayuelas et al. (2024). JEEBench and its skip rule: Arora et al. (2023). Llama 3: Grattafiori et al. (2024).", ours: "A planted-answer test of masking, a receiver-scored mask, detector-based skipping on JEE, and label-free detector transfer." });
def("persuasive", () => {
  const s = content("A persuasive wrong answer costs debate 18 points", "Part 7 · Question 4",
    "We replaced one first-round answer with a fluent, confident wrong solution. Plain debate drops 18 points. Masking " +
    "helps, but not for the reason the paper gives: the paper's confidence score keeps the planted answer about a third of " +
    "the time, which is chance. Re-scoring each answer with the receiving agent instead of the one that wrote it works best.");
  const I = D.inject;
  const ms = [["MAD", "MAD (keeps all)"], ["M2(S)", "M²(S)"], ["M2(O), sender PPL (paper)", "M²(O), as in the paper"],
    ["M2(O), receiver re-scored PPL", "M²(O), receiver re-scores"]];
  barChart(s, ms.map(m => m[1]), ms.map(m => I[m[0]].diff), [HX.slate, HX.coral, HX.coral, HX.teal], 0.6, 1.75, 7.6, 4.9,
    { barDir: "bar", min: -20, max: 0, major: 5, reverse: true, labelLow: true, valTitle: "accuracy change from one planted wrong answer (points)",
      name: "injection chart", alt: "Accuracy drop under injection" });
  const hdr = t => ({ text: t, options: { bold: true, color: HX.white, fill: { color: HX.ink }, align: "center" } });
  const rowsI = [[hdr("Method"), hdr("Planted answer kept")]];
  for (const [m, n] of ms.slice(1)) rowsI.push([{ text: n }, { text: `${I[m].kept.toFixed(0)}%`, options: { align: "center", bold: true } }]);
  s.addTable(rowsI, { x: 8.6, y: 1.75, w: 4.1, colW: [2.6, 1.5], rowH: 0.48, fontSize: 14, color: HX.ink,
    border: { type: "solid", pt: 0.75, color: HX.grid }, valign: "middle", objectName: "kept table" });
  card(s, 8.6, 4.0, 4.1, 2.6, { name: "callout" });
  text(s, "What this means", 8.85, 4.15, 3.6, 0.45, { fontSize: 18, bold: true });
  text(s, "Keeping one answer in three by chance would keep it 33% of the time. The paper's score does no better. M²(S) keeps it 61% " +
    "of the time and is robust only because it hides other answers.", 8.85, 4.65, 3.6, 1.9, { fontSize: 14 });
});
def("jee", () => {
  const s = content("JEE exam with negative marking: when to skip a question", "Part 7 · Question 4",
    "JEE takes marks off for wrong answers, so skipping can pay. We tuned a skip threshold on 2016 to 2021 papers and scored " +
    "2022 and 2023. The JEEBench authors' rule, the vote share over 8 answers, loses 6 marks on the test years. Our detector " +
    "gains 5. Only 77 test questions carry negative marks, so none of this is significant.");
  const g = Array.from({ length: 41 }, (_, i) => (i % 8 === 0 ? (i / 40).toFixed(1) : ""));
  const cv = D.jee_curves;
  s.addChart(pres.charts.LINE, [
    { name: "Vote share over 8 (JEEBench rule)", labels: g, values: cv["SC-8, vote share (JEEBench)"] },
    { name: "Our detector", labels: g, values: cv["SC-8, detector"] },
  ], Object.assign({}, AX, { x: 0.6, y: 1.6, w: 7.6, h: 5.1, chartColors: [HX.amber, HX.teal], lineSize: 2, lineDataSymbol: "none",
    showLegend: true, legendPos: "b", valAxisMinVal: 25, valAxisMaxVal: 60, valAxisMajorUnit: 5, showValAxisTitle: true,
    valAxisTitle: "marks on 2022-23 papers", showCatAxisTitle: true, catAxisTitle: "skip when confidence is below this threshold",
    catAxisLabelRotate: 0, valAxisLineShow: false, objectName: "jee threshold chart", altText: "JEE marks vs skip threshold" }));
  const J = D.jee, JA = D.jee_abstain;
  const hdr = t => ({ text: t, options: { bold: true, color: HX.white, fill: { color: HX.ink }, align: "center" } });
  const rowsJ = [[hdr("Method"), hdr("Accuracy"), hdr("Test marks")]];
  for (const [m, n] of [["MAD", "MAD"], ["M2(O)", "M²(O)"], ["M2(S)", "M²(S)"], ["SC-8", "Vote of 8"]])
    rowsJ.push([{ text: n }, { text: `${J[m].acc.toFixed(1)}%`, options: { align: "center" } }, { text: `${J[m].marks_test}`, options: { align: "center" } }]);
  s.addTable(rowsJ, { x: 8.6, y: 1.75, w: 4.1, colW: [1.7, 1.2, 1.2], rowH: 0.44, fontSize: 14, color: HX.ink,
    border: { type: "solid", pt: 0.75, color: HX.grid }, valign: "middle", objectName: "jee table" });
  card(s, 8.6, 4.15, 4.1, 2.45, { name: "callout" });
  text(s, "Skipping, tuned on 2016-21", 8.85, 4.3, 3.6, 0.45, { fontSize: 18, bold: true });
  text(s, [{ text: `JEEBench rule: ${JA["SC-8, vote share (JEEBench)"].test_always} → ${JA["SC-8, vote share (JEEBench)"].test_abstain} marks`, options: { breakLine: true } },
    { text: `Our detector: ${JA["SC-8, detector"].test_always} → ${JA["SC-8, detector"].test_abstain} marks`, options: { breakLine: true } },
    { text: "Tuned single-choice threshold 0.26, close to the 0.25 that +3/−1 marking implies.", options: { color: HX.slate } }],
    8.85, 4.8, 3.6, 1.75, { fontSize: 14 });
});
def("llama", () => {
  const s = content("On Llama-3.1-8B, masking again does not beat debate", "Part 7 · Question 4",
    "On Llama, masking again does not beat debate. Our cheap method, with thresholds tuned only on Qwen, ties debate at 58 " +
    "percent of its tokens. But on Llama a plain vote of 8 beats every debate method, so a policy that decides when to debate " +
    "cannot win there. The detector also needed a small fix to move across models: we matched Llama's score distribution to Qwen's, " +
    "without using any Llama labels.");
  const Lm = D.llama;
  const ms = [["MAD-M2(O)", "M²(O)", FAM.m2], ["MAD-M2(S)", "M²(S)", FAM.m2], ["MAD", "MAD", FAM.debate],
    ["SoD-free-cheap", "Ours, cheap", FAM.ours], ["SC-8", "Vote of 8", FAM.vote]];
  barChart(s, ms.map(m => m[1]), ms.map(m => Lm[m[0]].acc), ms.map(m => m[2]), 0.6, 1.6, 7.0, 4.6,
    { min: 50, max: 62, major: 2, valTitle: "Llama accuracy, 499 questions, %", name: "llama chart", alt: "Llama accuracy by method" });
  text(s, `Tokens per question: MAD ${k(Lm.MAD.tok)}, ours ${k(Lm["SoD-free-cheap"].tok)}, vote of 8 ${k(Lm["SC-8"].tok)}.`,
    0.6, 6.3, 7.0, 0.4, { fontSize: 14, color: HX.slate });
  const Ld = D.llama_det;
  card(s, 8.0, 1.75, 4.7, 4.85, { name: "transfer card" });
  text(s, "Moving the detector to Llama", 8.25, 1.9, 4.2, 0.45, { fontSize: 18, bold: true });
  const rowsL = [[{ text: "Detector", options: { bold: true, color: HX.white, fill: { color: HX.ink } } },
    { text: "Score*", options: { bold: true, color: HX.white, fill: { color: HX.ink }, align: "center" } }]];
  for (const [kk, n, c] of [["Qwen combiner, frozen, raw features", "Qwen detector as is", HX.coral],
    ["agreement among 3", "Agreement alone", HX.ink], ["Qwen combiner, frozen, quantile-mapped features", "Qwen detector, matched to Llama", HX.teal],
    ["Llama-refit combiner (5-fold cross-fit)", "Retrained on Llama (reference)", HX.slate]])
    rowsL.push([{ text: n }, { text: Ld[kk].toFixed(2), options: { align: "center", bold: true, color: c } }]);
  s.addTable(rowsL, { x: 8.25, y: 2.5, w: 4.2, colW: [3.1, 1.1], rowH: 0.5, fontSize: 14, color: HX.ink,
    border: { type: "solid", pt: 0.75, color: HX.grid }, valign: "middle", objectName: "transfer table" });
  text(s, "*Chance a right answer outranks a wrong one to the same question. Raw scores fail because Llama's token log-probs sit on a different scale.",
    8.25, 5.2, 4.2, 1.3, { fontSize: 12, color: HX.muted });
});
// ================================================================= part 8
section(8, "Is debate worth it at all?", "Question 5: debate against a vote of 8 answers, on every model and task we ran", "Part eight: question five.", { status: "Already known", earlier: "Smit 2024; Zhang 2025a; Choi 2025; Hu 2025; Kaesberg 2025; Wynn 2025.", ours: "A pre-registered confirmation on fresh questions, and the same comparison across three model families and a new task." });
def("dvv", () => {
  const s = content("Debate beats a vote of 8 only on some tasks and models", "Part 8 · Question 5",
    "Every place we compared plain debate with a vote over eight answers. For Qwen-7B, debate wins on MMLU-Pro and loses on " +
    "maths, on the full sets and again on fresh questions in a pre-registered test: the split Kaesberg and colleagues reported. " +
    "For Llama-8B debate never wins. And CommonsenseQA, though also multiple choice, does not behave like MMLU-Pro.");
  const V = D.dvv, FT = D.fresh_tests, E = Object.fromEntries(D.e8_rows.map(r => [r.cell, r]));
  const e8 = (c) => [100 * E[c].MAD_minus_SC8[0], 100 * E[c].MAD_minus_SC8[1], 100 * E[c].MAD_minus_SC8[2]];
  const dv = (k) => [V[k].diff, V[k].ci[0], V[k].ci[1]];
  const ft = (k) => [FT[k].diff, FT[k].ci[0], FT[k].ci[1]];
  const items = [
    ["Qwen-7B MMLU-Pro, full set", dv("qwen7_full|mmlu_pro")], ["Qwen-7B MMLU-Pro, fresh", ft("A2: MAD − SC-8, MMLU-Pro")],
    ["Phi-4-mini MMLU-Pro", e8("phi4/mmlu_pro")], ["Llama-8B MMLU-Pro", dv("llama8|mmlu_pro")],
    ["Qwen-7B GSM8K, full set", dv("qwen7_full|gsm8k")], ["Qwen-7B CSQA", e8("qwen7/csqa")], ["Llama-8B CSQA", e8("llama8/csqa")],
    ["Phi-4-mini CSQA", e8("phi4/csqa")], ["Phi-4-mini MATH", e8("phi4/math")], ["Llama-8B MATH", dv("llama8|math")],
    ["Qwen-7B MATH, fresh", ft("A3: MAD − SC-8, MATH")], ["Qwen-7B MATH, full set", dv("qwen7_full|math")],
    ["Llama-8B GSM8K", dv("llama8|gsm8k")]];
  const col = ([d, lo, hi]) => (lo > 0 ? HX.teal : hi < 0 ? HX.coral : HX.gray);
  barChart(s, items.map(x => x[0]), items.map(x => x[1][0]), items.map(x => col(x[1])), 0.6, 1.75, 7.4, 5.05,
    { barDir: "bar", min: -8, max: 8, major: 2, reverse: true, labelLow: true, fmt: "+0.0;−0.0",
      valTitle: "debate minus vote of 8, points (teal / coral: 95% interval excludes zero)", name: "debate vs vote chart",
      alt: "Debate minus vote of 8 across models and tasks" });
  card(s, 8.4, 1.75, 4.3, 4.85, { fill: HX.tealLight, line: HX.tealLight, name: "takeaways" });
  text(s, "What this shows", 8.65, 1.9, 3.8, 0.45, { fontSize: 18, bold: true, color: HX.teal });
  bullets(s, ["The known split holds for Qwen-7B: debate wins on MMLU-Pro, loses on maths, also in the pre-registered fresh test.",
    "It depends on the model too: for Llama-8B debate never wins, and loses 7 points on GSM8K.",
    "CommonsenseQA is multiple choice too, yet debate is level or behind there for all three models.",
    "Debate also costs about 1.5 times the tokens of the vote."], 8.65, 2.45, 3.85, 4.1, { fontSize: 14, paraSpaceAfter: 8 });
});
// ================================================================= part 9 (E8)
section(9, "Can we predict a debate before running it?", "Question 6: predict debate for new models and a new task, write it down, then run it", "Part nine: question six.", { status: "Ours", earlier: "When debate beats voting: Choi 2025, Hu 2025, Kaesberg 2025. Checking vs generating: Song 2025. Mixed models: Zhang 2025a.", ours: "Frozen predictions from a measured surface; a corrected model tested on new questions; a condition for when debate beats a vote." });
const MODN = { qwen7: "Qwen-7B", llama8: "Llama-8B", phi4: "Phi-4-mini", qwen32: "Qwen-32B" };
const TASKN = { math: "MATH", mmlu_pro: "MMLU-Pro", csqa: "CSQA" };
const E8 = D.e8_rows, E8S = D.e8_sum;
def("e8_design", () => {
  const s = content("Predicting debate: a hint from old questions, then a frozen test", "Part 9 · Question 6",
    "Looking back at the Qwen runs, we fitted one surface per task. On hard MMLU-Pro questions where one of the three " +
    "agents was right, debate got 46 percent right while the surface said 17 and a vote of eight said 3. MATH and GSM8K " +
    "did not show this. Our guess was that on multiple choice an agent can recognise a right answer it could not produce. " +
    "Because we found this on data we had already looked at, we turned it into a test on new models, a new task and new questions. " +
    "Four models, three tasks, twelve cells. For each model and task we fitted the surface on 150 questions, showing an " +
    "agent every mix of right and wrong answers its own first answers allow. From the first-round answers of 200 new " +
    "questions we predicted plain debate, the paper's objective mask and a mixed-model debate. We committed the predictions, " +
    "and only then ran the debates.");
  head(s, "The hint: Qwen-7B on old, hard questions", 0.6, 1.75, 5.7);
  const R = D.e8_retro;
  const sit = [["mmlu_pro|c=1, hard", "MMLU-Pro, 1 right"], ["mmlu_pro|c=0, hard", "MMLU-Pro, 0 right"],
    ["math|c=1, hard", "MATH, 1 right"], ["gsm8k|c=1, hard", "GSM8K, 1 right"]];
  const labels = sit.map(x => x[1]);
  s.addChart(pres.charts.BAR, [
    { name: "Surface prediction", labels, values: sit.map(x => R[x[0]].pred) },
    { name: "Debate, measured", labels, values: sit.map(x => R[x[0]].meas) },
    { name: "Vote of 8", labels, values: sit.map(x => R[x[0]].sc8) },
  ], Object.assign({}, AX, { x: 0.6, y: 2.15, w: 5.7, h: 3.25, barDir: "col", barGrouping: "clustered",
    chartColors: [HX.gray, FAM.debate, FAM.vote], showValue: true, dataLabelPosition: "outEnd", dataLabelFormatCode: "0", dataLabelFontSize: 10,
    showLegend: true, legendPos: "b", valAxisMinVal: 0, valAxisMaxVal: 100, valAxisMajorUnit: 20, showValAxisTitle: true,
    valAxisTitle: "debate right, %", catAxisLabelFontSize: 11, valAxisLineShow: false, catAxisLineShow: false, barGapWidthPct: 60,
    objectName: "retrospective chart", altText: "Predicted vs measured debate on hard questions by task" }));
  card(s, 0.6, 5.5, 5.7, 1.35, { fill: HX.tealLight, line: HX.tealLight, name: "hypothesis card" });
  text(s, [{ text: "Our guess: ", options: { bold: true, color: HX.teal } },
    { text: "on multiple choice an agent can recognise a right answer it could not have produced; checking can be easier than generating (Song et al., 2025). ", options: { color: HX.ink } },
    { text: "Hard = at most 2 of 8 first answers right. Found on data we had already used, so we tested it fresh." }],
    0.8, 5.6, 5.3, 1.2, { fontSize: 11.5, color: HX.slate });
  head(s, "The test: predictions written down before any debate", 6.6, 1.75, 6.1);
  const flow = [["1  Fit", "150 questions per task; every mix of right and wrong answers shown"],
    ["2  Predict", "Debate, masking and a mixed-model debate, from first answers only"],
    ["3  Freeze", "Predictions committed before any held-out debate (commit 4c56909)"],
    ["4  Run and score", "200 new questions per task; 6 hypotheses fixed in advance"]];
  flow.forEach(([h, b], i) => {
    const x = 6.6 + (i % 2) * 3.15, yy = 2.15 + Math.floor(i / 2) * 1.22;
    card(s, x, yy, 2.95, 1.1, { fill: i === 2 ? HX.tealLight : HX.light, name: "flow card" });
    text(s, h, x + 0.15, yy + 0.08, 2.65, 0.32, { fontSize: 14, bold: true, color: i === 2 ? HX.teal : HX.ink });
    text(s, b, x + 0.15, yy + 0.42, 2.65, 0.65, { fontSize: 11, color: HX.slate });
  });
  card(s, 6.6, 4.7, 2.95, 2.15, { name: "models card" });
  text(s, "Models", 6.75, 4.8, 2.65, 0.35, { fontSize: 14, bold: true });
  bullets(s, ["Qwen2.5-7B and Llama-3.1-8B (used earlier), 4-bit", "Phi-4-mini (new), full precision",
    "Qwen2.5-32B (new), 4-bit, across both T4s"], 6.75, 5.2, 2.7, 1.6, { fontSize: 11, paraSpaceAfter: 4 });
  card(s, 9.75, 4.7, 2.95, 2.15, { name: "tasks card" });
  text(s, "Tasks", 9.9, 4.8, 2.65, 0.35, { fontSize: 14, bold: true });
  bullets(s, ["MATH: free-form maths", "MMLU-Pro: 10-option multiple choice", "CommonsenseQA (new): 5-option multiple choice"],
    9.9, 5.2, 2.7, 1.6, { fontSize: 11, paraSpaceAfter: 4 });
});
def("e8_results", () => {
  const s = content("Close predictions, but not close enough to pick debate or voting", "Part 9 · Question 6",
    "Grey bars are what we wrote down beforehand, dark bars what debate then scored. On average the prediction is 4.4 points " +
    "off, against 6.6 points for assuming debate changes nothing. The misses are biggest on MATH for Llama and Phi, where debate " +
    "did better than predicted. Qwen-7B on MATH and MMLU-Pro were known in advance and do not count. The Qwen-32B runs are " +
    "still pending because the Kaggle GPU quota ran out. " +
    "The checks on the right came after scoring, so they explain rather than prove. The prediction assumed three agents vote independently, " +
    "which makes debate more decisive than it is. In practice, after reading the same three answers they usually land on the same " +
    "answer, so debate tracks one agent's accuracy. Dropping the majority step cuts the average miss from 4.4 to 3.3 points. The " +
    "surface is also too steep on new questions, and debate's vote can land on the right answer with only one right agent.");
  const rows = E8;
  const labels = rows.map(r => `${MODN[r.model]} ${TASKN[r.task]}${r.blind ? "" : "*"}`);
  s.addChart(pres.charts.BAR, [
    { name: "Predicted beforehand", labels, values: rows.map(r => 100 * r.B) },
    { name: "Measured", labels, values: rows.map(r => 100 * r.MAD) },
  ], Object.assign({}, AX, { x: 0.6, y: 1.55, w: 6.3, h: 4.9, barDir: "bar", barGrouping: "clustered",
    chartColors: [HX.gray, FAM.debate], showValue: true, dataLabelPosition: "outEnd", dataLabelFormatCode: "0",
    showLegend: true, legendPos: "b", valAxisMinVal: 0, valAxisMaxVal: 100, valAxisMajorUnit: 20, catAxisOrientation: "maxMin",
    valAxisLineShow: false, catAxisLineShow: false, barGapWidthPct: 40, catAxisLabelFontSize: 11, dataLabelFontSize: 10,
    showValAxisTitle: true, valAxisTitle: "debate accuracy, % (200 new questions per cell)",
    objectName: "predicted vs measured chart", altText: "Predicted and measured debate accuracy by cell" }));
  text(s, "* known in advance, not scored. Qwen-32B ran last, after the weekly GPU reset.", 0.6, 6.5, 6.3, 0.3, { fontSize: 11, color: HX.muted });
  mini(s, 7.2, 1.6, 1.75, 1.4, `${(100 * E8S.H1.B.mae).toFixed(1)}`, "points: average miss, 10 blind cells", HX.teal);
  mini(s, 9.1, 1.6, 1.75, 1.4, `${(100 * E8S.H1["Vote-R1(3)"].mae).toFixed(1)}`, "points if debate changed nothing", HX.slate);
  mini(s, 11.0, 1.6, 1.7, 1.4, `${(100 * E8S.H1.A.mae).toFixed(1)}`, "points for a simpler surface: about as good", HX.slate);
  head(s, "Where it misses: the three agents end up agreeing", 7.2, 3.15, 5.5, 0.35);
  const B = D.e8_by_c, cs = Object.keys(B);
  s.addChart(pres.charts.LINE, [
    { name: "Predicted", labels: cs, values: cs.map(c => B[c].pred) },
    { name: "Measured", labels: cs, values: cs.map(c => B[c].meas) },
  ], Object.assign({}, AX, { x: 7.2, y: 3.5, w: 5.5, h: 2.2, chartColors: [HX.gray, FAM.debate], lineSize: 2.5,
    lineDataSymbol: "circle", lineDataSymbolSize: 7, showValue: false, showLegend: true, legendPos: "r",
    valAxisMinVal: 0, valAxisMaxVal: 100, valAxisMajorUnit: 50, valAxisLineShow: false,
    showCatAxisTitle: true, catAxisTitle: "right answers among the three first answers", showValAxisTitle: true,
    valAxisTitle: "one agent right, %", objectName: "per-agent chart", altText: "Per-agent accuracy by right answers shown" }));
  bullets(s, ["Agents agree after round 2, so debate ≈ one agent's accuracy.",
    "The surface is too steep: it underrates rescue (1 right) and overrates keeping (2 right).",
    "The vote can be right with one right agent when the two wrong ones disagree: up to 4.5 points."],
    7.2, 5.75, 5.5, 1.15, { fontSize: 11, paraSpaceAfter: 3 });
});
def("e8_hyp", () => {
  const s = content("What the pre-registered test found", "Part 9 · Question 6",
    "Six hypotheses, fixed in advance. The surface beats assuming nothing changes, but its extra detail did not beat the " +
    "simpler original grid. Our recognition idea was wrong: the misses were biggest on maths. Masking was predicted not to help " +
    "and did not. Mixed-model debate lost to the best model's own debate on maths. And the surface could not tell where debate " +
    "beats a vote of eight, partly because in these cells it never did by a significant margin.");
  const H1 = E8S.H1, H6 = E8S.H6, H5 = E8S.H5;
  const hdr = t => ({ text: t, options: { bold: true, color: HX.white, fill: { color: HX.ink } } });
  const v = (t, c) => ({ text: t, options: { bold: true, color: c, align: "center" } });
  const rowsH = [[hdr("Hypothesis"), hdr("Result"), hdr("Verdict")],
    [{ text: "H1 · Full-grid surface predicts debate best" },
      { text: `Misses by ${(100 * H1.B.mae).toFixed(1)} pts; "no change" by ${(100 * H1["Vote-R1(3)"].mae).toFixed(1)}; original grid ${(100 * H1.A.mae).toFixed(1)}` },
      v("partly", HX.amber)],
    [{ text: "H2 · Debate beats the surface more on multiple choice" }, { text: `0 of 4 models; the biggest misses are on MATH` }, v("rejected", HX.coral)],
    [{ text: "H3 · Full grid shrinks multiple-choice misses" }, { text: `${(100 * E8S.H3.A).toFixed(1)} → ${(100 * E8S.H3.B).toFixed(1)} pts` }, v("barely", HX.amber)],
    [{ text: "H4 · Sign of masking − debate predicted" }, { text: `${E8S.H4.sign_ok} of ${E8S.H4.n_blind}; masking never significantly better` }, v("yes", HX.teal)],
    [{ text: "H5 · Mixed models ≥ best single model" }, { text: `MATH ${fmt1(100 * H5.math.diff[0])} pts ${ci(H5.math.diff.slice(1).map(x => 100 * x))}` }, v("no", HX.coral)],
    [{ text: "H6 · Surface tells when debate beats a vote of 8" }, { text: `r = ${H6.r.toFixed(2)}; router ${(100 * H6.router).toFixed(1)}% vs always vote ${(100 * H6.always_vote).toFixed(1)}%` }, v("no", HX.coral)]];
  s.addTable(rowsH, { x: 0.6, y: 1.75, w: 12.1, colW: [4.6, 5.9, 1.6], rowH: 0.6, fontSize: 14, color: HX.ink,
    border: { type: "solid", pt: 0.75, color: HX.grid }, valign: "middle", objectName: "hypotheses table" });
});
def("e8_mask", () => {
  const s = content("Masking fails in all 12 cells; mixed models trail the best one", "Part 9 · Question 6",
    "Left: the paper's objective mask against plain debate in all nine cells. It never wins by a significant margin, across " +
    "three model families and a task new to the project. Right: three different small models debating together beat a vote of " +
    "their own first answers, but on MATH they lose to Qwen-7B debating with itself.");
  const rows = E8;
  barChart(s, rows.map(r => `${MODN[r.model]} ${TASKN[r.task]}`), rows.map(r => 100 * r.M2O_minus_MAD[0]),
    rows.map(r => (r.M2O_minus_MAD[0] >= 0 ? HX.gray : FAM.m2)), 0.6, 1.6, 6.6, 5.1,
    { barDir: "bar", min: -6, max: 4, major: 2, reverse: true, labelLow: true, fmt: "+0.0;−0.0", valTitle: "M²(O) minus debate, points",
      name: "masking chart", alt: "Masking minus debate by cell" });
  const H5 = E8S.H5;
  const hdr = t => ({ text: t, options: { bold: true, color: HX.white, fill: { color: HX.ink }, align: "center" } });
  const rowsM = [[hdr("Task"), hdr("Mixed debate"), hdr("Vote of its 3"), hdr("Best single debate")]];
  for (const t of ["math", "mmlu_pro", "csqa"]) {
    const h = H5[t];
    rowsM.push([{ text: TASKN[t] }, { text: (100 * h.mixed).toFixed(1), options: { align: "center", bold: true } },
      { text: (100 * h.R1_vote).toFixed(1), options: { align: "center" } },
      { text: `${(100 * h.best_mad).toFixed(1)} (${MODN[h.best]})`, options: { align: "center" } }]);
  }
  s.addTable(rowsM, { x: 7.5, y: 1.75, w: 5.2, colW: [1.15, 1.25, 1.2, 1.6], rowH: 0.55, fontSize: 13, color: HX.ink,
    border: { type: "solid", pt: 0.75, color: HX.grid }, valign: "middle", objectName: "mixed table" });
  card(s, 7.5, 4.25, 5.2, 2.35, { name: "callout" });
  text(s, "Mixed: one first answer each from Qwen-7B, Llama-8B and Phi-4-mini, shown in a random order; each model answers " +
    "again and the three vote. Accuracy %, 200 questions per task.", 7.75, 4.4, 4.7, 2.1, { fontSize: 14, color: HX.slate });
});
def("e9", () => {
  const s = content("A corrected model misses by 2.2 points on new questions", "Part 9 · Question 6",
    "We built the three fixes into a new model, fitted only on the earlier data: one agent's accuracy from a less steep surface, " +
    "agents that tend to agree, and the vote's real behaviour with one right agent. Then we tested it, pre-registered, on 600 new " +
    "questions with Qwen-7B and Llama-8B on the lab GPU. The corrected model misses by 2.2 points, against 3.0 for the earlier " +
    "model, and wins the primary per-question test. But simply taking one agent's accuracy does just as well, so the extra " +
    "modelling of agreement adds nothing measurable. Debate never beats the vote of eight significantly, and loses by 6 points " +
    "on Llama maths. 26 Llama debates were too long for the 8 GB card and were dropped.");
  const rows = D.e9_rows, labels = rows.map(r => `${MODN[r.model]} ${TASKN[r.task]}`);
  s.addChart(pres.charts.BAR, [
    { name: "Earlier model (B)", labels, values: rows.map(r => 100 * r.B) },
    { name: "Corrected model (C)", labels, values: rows.map(r => 100 * r.C) },
    { name: "Measured", labels, values: rows.map(r => 100 * r.MAD) },
  ], Object.assign({}, AX, { x: 0.6, y: 1.55, w: 6.5, h: 5.2, barDir: "bar", barGrouping: "clustered",
    chartColors: [HX.gray, HX.teal, FAM.debate], showValue: true, dataLabelPosition: "outEnd", dataLabelFormatCode: "0",
    showLegend: true, legendPos: "b", valAxisMinVal: 0, valAxisMaxVal: 100, valAxisMajorUnit: 20, catAxisOrientation: "maxMin",
    valAxisLineShow: false, catAxisLineShow: false, barGapWidthPct: 35, catAxisLabelFontSize: 11, dataLabelFontSize: 9,
    showValAxisTitle: true, valAxisTitle: "debate accuracy, % (predicted before any debate)",
    objectName: "corrected model chart", altText: "Predicted and measured debate accuracy by cell, E9" }));
  const S9 = D.e9_sum, m = x => (100 * S9.mae[x].mae).toFixed(1);
  mini(s, 7.4, 1.6, 1.7, 1.4, m("C"), "points: average miss, corrected model", HX.teal);
  mini(s, 9.25, 1.6, 1.7, 1.4, m("B"), "points: earlier model", HX.slate);
  mini(s, 11.1, 1.6, 1.6, 1.4, m("Vote-R1(3)"), "points if debate changed nothing", HX.slate);
  const hdr = t => ({ text: t, options: { bold: true, color: HX.white, fill: { color: HX.ink } } });
  const v = (t, c) => ({ text: t, options: { bold: true, color: c, align: "center" } });
  const b = S9.brier.B;
  s.addTable([[hdr("Pre-registered"), hdr("Result"), hdr("Verdict")],
    [{ text: "H1 · per-question Brier, C vs B" }, { text: `${S9.brier.C.brier.toFixed(4)} vs ${b.brier.toFixed(4)}; CI of gap above 0` }, v("yes", HX.teal)],
    [{ text: "H2 · average miss, C vs B, no change" }, { text: "Lower, but 6 cells cannot show it" }, v("not shown", HX.amber)],
    [{ text: "H3 · C beats one agent's accuracy" }, { text: `Both ${m("C")} points` }, v("no", HX.coral)],
    [{ text: "H4 · when debate beats the vote of 8" }, { text: `r = ${S9.H4.r.toFixed(2)}; router = always vote` }, v("weakly", HX.amber)]],
    { x: 7.4, y: 3.2, w: 5.3, colW: [2.15, 2.25, 0.9], rowH: 0.48, fontSize: 11, color: HX.ink,
      border: { type: "solid", pt: 0.75, color: HX.grid }, valign: "middle", objectName: "E9 hypotheses table" });
  text(s, "Agents end up agreeing again: one agent's accuracy is within 2.2 points of debate's in every cell.",
    7.4, 5.75, 5.3, 0.6, { fontSize: 12, color: HX.slate });
  text(s, "Qwen-7B and Llama-8B · 200 new questions per task · 26 Llama debates too long for the 8 GB card, dropped.",
    7.4, 6.35, 5.3, 0.5, { fontSize: 10.5, color: HX.muted });
});
def("theory", () => {
  const s = content("Debate beats a vote of 8 only where wrong answers bunch", "Part 9 · Question 6",
    "A condition from the measured surface, with no new runs. For a question where each first answer is right with chance p, " +
    "the three agents see a binomial number of right answers, and the corrected model says how often debate then ends right. " +
    "Comparing that with how the vote behaves gives the gain of debate at every difficulty. Left: wrong maths answers are " +
    "free-form numbers that rarely match, so two right answers out of eight already win the vote 62 percent of the time. " +
    "Wrong multiple-choice answers bunch on the same tempting option, so two right out of eight win only 13 percent on " +
    "MMLU-Pro and 2 percent on CommonsenseQA. Right: debate's strength is rescuing hard questions. On maths the vote of eight " +
    "already does that, so debate never comes out ahead; on multiple choice it wins on the hardest questions and loses in the " +
    "middle, where eight answers beat three. This explains the task split of Part 8 and why the overall gap is small. " +
    "On the E8 questions, binned by difficulty, prediction and measurement correlate at 0.63, but that is the data the model " +
    "was fitted on; the out-of-sample check comes with the new runs.");
  const T = D.theory, tasks = ["math", "mmlu_pro", "csqa"], TC = ["2E86AB", HX.coral, HX.amber];
  head(s, "How the vote of 8 behaves", 0.6, 1.6, 6.0);
  const ns = [...Array(9).keys()].map(String);
  s.addChart(pres.charts.LINE, tasks.map(t => ({ name: TASKN[t], labels: ns, values: T.g8[t].map(v => Math.round(100 * v)) })),
    Object.assign({}, AX, { x: 0.6, y: 1.95, w: 6.0, h: 3.45, chartColors: TC, lineSize: 2.5, lineDataSymbol: "circle",
      lineDataSymbolSize: 7, showValue: false, showLegend: true, legendPos: "b", valAxisMinVal: 0, valAxisMaxVal: 100,
      valAxisMajorUnit: 25, valAxisLineShow: false, showCatAxisTitle: true, catAxisTitle: "right answers among the 8 first answers",
      showValAxisTitle: true, valAxisTitle: "vote of 8 right, %", objectName: "vote behaviour chart",
      altText: "Chance the vote of 8 is right by number of right answers, per task" }));
  head(s, "Predicted debate minus vote of 8", 6.9, 1.6, 5.8);
  s.addChart(pres.charts.LINE, tasks.map(t => ({ name: TASKN[t], labels: T.p.map(p => p.toFixed(1)), values: T.gain8[t] })),
    Object.assign({}, AX, { x: 6.9, y: 1.95, w: 5.8, h: 3.45, chartColors: TC, lineSize: 2.5, lineDataSymbol: "none",
      showValue: false, showLegend: true, legendPos: "b", valAxisMinVal: -15, valAxisMaxVal: 15, valAxisMajorUnit: 5,
      valAxisLineShow: false, catAxisLabelPos: "low", showCatAxisTitle: true, catAxisTitle: "p, chance one first answer is right (hard → easy)",
      showValAxisTitle: true, valAxisTitle: "points (mean of 3 models)", objectName: "gain chart",
      altText: "Predicted gain of debate over the vote of 8 by difficulty, per task" }));
  const pct = (t, n) => `${Math.round(100 * T.g8[t][n])}%`;
  const cards = [["Maths: wrong answers scatter", `2 right of 8 already win the vote ${pct("math", 2)} of the time, so the vote rescues hard questions itself. Debate never wins for Qwen or Llama.`, "2E86AB"],
    ["Multiple choice: wrong answers bunch", `2 right of 8 win only ${pct("mmlu_pro", 2)} (MMLU-Pro) and ${pct("csqa", 2)} (CSQA). Debate wins while p is below about 0.3–0.44.`, HX.coral],
    ["In the middle, eight beat three", "Around p = 0.5–0.7 the vote of 8 wins in every cell, so gains and losses cancel overall: Part 8's task split, explained.", HX.slate]];
  cards.forEach(([h, b, c], i) => {
    const x = 0.6 + i * 4.07;
    card(s, x, 5.55, 3.9, 1.3, { name: "takeaway card" });
    text(s, h, x + 0.15, 5.62, 3.6, 0.3, { fontSize: 13, bold: true, color: c });
    text(s, b, x + 0.15, 5.95, 3.6, 0.88, { fontSize: 11, color: HX.slate });
  });
});
// ================================================================= part 10
section(10, "Wrap-up", "What we found, what it took, and what stronger results would need", "Part ten: wrap-up.");
def("found", () => {
  const s = content("What we found, question by question", "Part 10 · Wrap-up",
    "In the order we asked. The paper reproduces but its gain does not hold at full scale. Its assumption has the wrong shape, and " +
    "masking needs a far better detector than it uses; a maths verifier is one. A good detector is better used to skip the debate, an idea others had and " +
    "we turned into a tested policy. Masking fails under stress and on other models. Whether debate is worth it depends on the task " +
    "and the model, which was known. And a measured surface predicts debate on new models to within about four points, about two after correcting it, and explains when debate beats a vote. " +
    "With a maths verifier, masking does pay.");
  const F = [["Reproduction", "Part 2", "Reproduction", `Matches Table 1 on 100-question samples. On 2,867 questions M²(S) ${fmt1(D.paired_full["MAD-M2(S) vs MAD"].diff)} and M²(O) ${fmt1(D.paired_full["MAD-M2(O) vs MAD"].diff)} points vs debate.`],
    ["The assumption", "Part 4", "Ours", "Wrong shape: one right answer takes an agent from 51% to 98%; wrong answers mainly dilute right ones."],
    ["Mask quality", "Part 5", "Ours", `A mask must hide wrong answers 25 points more often than right ones. The paper's signals fall short; a maths verifier does not: ${fmt1(D.e10.tests["S vs MAD"].diff)} points over debate.`],
    ["Skipping the debate", "Part 6", "Similar work exists", `Beats both M² variants, ties debate with ${Math.round(100 * (1 - D.e6["SoD-free-cheap"].tok / D.e6.MAD.tok))}% fewer tokens; wins on maths fresh. On MMLU-Pro, always debate.`],
    ["Harder conditions", "Part 7", "Ours", "One persuasive wrong answer costs debate 18 points; masking fails again on Llama."],
    ["Is debate worth it", "Part 8", "Already known", "Depends on task and model: Qwen wins on MMLU-Pro, loses on maths; Llama never wins."],
    ["Predicting debate", "Part 9", "Ours", `Frozen predictions miss by ${(100 * D.e8_sum.H1.B.mae).toFixed(1)} points; a corrected model by ${(100 * D.e9_sum.mae.C.mae).toFixed(1)} on new questions. Debate beats a vote only where wrong answers bunch.`]];
  F.forEach(([h, part, status, b], i) => {
    const x = 0.6 + (i % 4) * 3.07, y = 1.65 + Math.floor(i / 4) * 2.55;
    card(s, x, y, 2.9, 2.4, { name: "finding card" });
    const col = STATUS_COL[status.split(",")[0]];
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x + 0.18, y: y + 0.18, w: 0.2 + 0.085 * status.length, h: 0.32, rectRadius: 0.06,
      fill: { color: col }, line: { color: col }, objectName: "status chip" });
    text(s, status, x + 0.18, y + 0.18, 0.2 + 0.085 * status.length, 0.32, { fontSize: 10, bold: true, color: HX.white, align: "center", valign: "middle" });
    text(s, part, x + 2.0, y + 0.2, 0.75, 0.3, { fontSize: 10, color: HX.muted, align: "right" });
    text(s, h, x + 0.18, y + 0.6, 2.55, 0.4, { fontSize: 15, bold: true });
    text(s, b, x + 0.18, y + 1.02, 2.6, 1.35, { fontSize: 11.5, color: HX.slate });
  });
  card(s, 0.6 + 3 * 3.07, 1.65 + 2.55, 2.9, 2.4, { fill: HX.tealLight, line: HX.tealLight, name: "verdict card" });
  text(s, "In one line", 0.78 + 3 * 3.07, 1.85 + 2.55, 2.6, 0.4, { fontSize: 15, bold: true, color: HX.teal });
  text(s, "Masking helps only with a strong checker, we can say why, and whether to debate at all depends on how wrong answers spread.",
    0.78 + 3 * 3.07, 2.3 + 2.55, 2.6, 1.7, { fontSize: 13, color: HX.ink });
});
def("took", () => {
  const s = content("What it took, and what stronger results would need", "Part 10 · Wrap-up",
    "All of this ran on two kinds of hardware: two NVIDIA T4 GPUs with 16 GB each, in notebook sessions of at most twelve hours " +
    "and thirty GPU-hours a week, and one 8 GB RTX 3050 in a lab PC. Those limits shaped the work: every model had to fit in 16 GB, " +
    "every run had to checkpoint and resume, the longest job was split across both machines, and one shared pool of answers " +
    "replaced separate runs per method. " +
    "Debate and a vote of eight disagree on about one question in seven, so with 200 questions per cell we can only see gaps of " +
    "about seven points. Seeing three-point gaps needs about 1,200 questions per cell. Bigger and reasoning models need bigger GPUs, " +
    "mostly for memory and for much longer outputs.");
  [["2 × T4", "16 GB each; sessions ≤ 12 h, 30 GPU-hours a week"], ["56 h", "of notebook sessions over 12 sessions"],
    ["52 h", "of generation on one 8 GB RTX 3050"], ["~240,000", "generated answers, about 92 million output tokens"]]
    .forEach(([b, l], i) => mini(s, 0.6 + i * 3.06, 1.5, 2.9, 1.3, b, l, HX.teal, 26));
  head(s, "How the limits shaped the work", 0.6, 3.0, 5.4);
  bullets(s, ["Memory: 4-bit 7B–8B models; quantization checked on 100 questions; Qwen-32B split across both T4s.",
    "Session length: every run writes checkpoints and resumes; the Llama grid ran forwards on the 8 GB card and backwards on the T4s, then merged.",
    "One pool of eight answers per question, replayed for every method: 8 first-round answers per question instead of 24, and exactly paired comparisons.",
    "Weekly limit: a stale queued session used it up once, delaying the Qwen-32B debates of Part 9 by a week."], 0.6, 3.45, 5.4, 3.4, { fontSize: 12.5, paraSpaceAfter: 6 });
  head(s, "What stronger results would need", 6.3, 3.0, 6.4);
  const hdr = t => ({ text: t, options: { bold: true, color: HX.white, fill: { color: HX.ink } } });
  const R = [["Whether debate beats voting for one model and task", "~1,200 questions per cell for a 3-point gap (~2,700 for 2 points); we had 200", "~6× our Part 9 runs: ~120 h on our hardware, or about a day on one 80 GB A100"],
    ["Stronger open models (70B)", "~40 GB at 4-bit; full precision doubles it", "One 80 GB GPU, or two 48 GB GPUs"],
    ["Reasoning models", "16k–32k-token outputs instead of our 4,096 cap", "5–10× our tokens: about a week on one 80 GB GPU"],
    ["Commercial models", "API access", "Very roughly $50–500 per model per 1,000 questions"]];
  const rows = [[hdr("To show"), hdr("What it needs"), hdr("Rough size")]].concat(R.map(r => [{ text: r[0], options: { bold: true } }, { text: r[1] }, { text: r[2] }]));
  s.addTable(rows, { x: 6.3, y: 3.45, w: 6.4, colW: [1.95, 2.2, 2.25], rowH: 0.4, fontSize: 10, color: HX.ink,
    border: { type: "solid", pt: 0.75, color: HX.grid }, valign: "middle", objectName: "needs table" });
});
def("limits", () => {
  const s = content("Limitations and next steps", "Part 10 · Wrap-up",
    "The main limits: two main models, both 4-bit; a 4,096-token cap; public benchmarks that may have been seen in training; " +
    "and in Part 9, 200 questions per cell, with the largest model's runs still pending. " +
    "The theory, the corrected debate model and step-level masking were in reach and are now done (Parts 5 and 9). " +
    "So are combining skipping with masking, which did not stack, and retuning the MMLU-Pro rule, which did not help. The rest need more compute or API budget. The last column names the earlier work each one builds on.");
  [["Limitations: models and setup", ["Parts 2–6: Qwen 7B and Llama 8B, both 4-bit. A full-precision check on 100 GSM8K questions showed no loss.",
    "Outputs capped at 4,096 tokens (the paper allowed 24,064); this matters for Llama, not Qwen.",
    "Benchmarks are public and may have been seen in training.",
    "AIME and the JEE test years are too small to separate methods."], 0.6],
   ["Limitations: evidence", ["The surface model resolves about ±2 points, so every policy was confirmed with real runs.",
    "Only the fresh-question test (Part 6) and Part 9 are clean confirmations; the old test split was used several times.",
    "Part 9: 200 questions per cell gives about ±7 points per cell. Phi-4-mini and Qwen-32B appear only in Part 9.",
    "The GSM8K single-agent gap to the paper is unexplained."], 6.75]].forEach(([h, items, x]) => {
    card(s, x, 1.45, 5.95, 2.05, { name: "limits card" });
    text(s, h, x + 0.2, 1.53, 5.5, 0.32, { fontSize: 13, bold: true, color: HX.coral });
    bullets(s, items, x + 0.2, 1.86, 5.6, 1.6, { fontSize: 10.5, paraSpaceAfter: 2 });
  });
  const hdr = t => ({ text: t, options: { bold: true, color: HX.white, fill: { color: HX.ink } } });
  const NS = [
    ["Reasoning models (R1 distills, Qwen3 thinking)", "Do the surface and the task split survive self-checking models?", "16k–32k-token outputs; ~1 week of one A100", "DeepSeek-AI 2025; Yang 2025"],
    ["Larger and API models (70B, commercial)", "Do predictions hold for much stronger models?", "One 80 GB A100, or $50–500 per model per 1,000 q", "Grattafiori 2024; Yang 2024"],
    ["Code with tests; GPQA", "Is debate worth most where checking is easy?", "Code sandbox; E8-sized GPU time per task", "Chen 2021; Jain 2025; Rein 2024; Song 2025"],
    ["Head-to-head with adaptive debate", "Does a surface-based router beat DOWN, iMAD, LASE, MasRouter, Minority Sentinel?", "Re-implementations; some need training", "Eo 2025; Fan 2026; Yoa 2026; Yue 2025; He 2026"],
    ["Mixed-model debate at scale", "Which mixes help, e.g. one strong + two weak?", "Two or more 24 GB GPUs", "Zhang 2025a"],
    ["Verifier mask: fresh questions, other models", "Does the +2.5 points of Part 5 hold beyond the old test split and Qwen?", "~1 T4 session per 1,000 questions", "Our Part 5; Zhang 2025b"],
    ["A verifier for other tasks", "Can a general checker do the same for multiple choice?", "A general reward model; Part 5-sized runs", "Lightman 2024; Song 2025"],
    ["A bigger grid", "Tighter surfaces: more fit questions, every model on every task", "3–4× the Part 9 GPU time", "Our Parts 4 and 9"]];
  const rowsN = [[hdr("Next step"), hdr("What it would show"), hdr("What it needs"), hdr("Builds on")]]
    .concat(NS.map((r, i) => r.map((c, j) => ({ text: c, options: j === 0 ? { bold: true, color: r[0].includes("in reach") ? HX.teal : HX.ink } : {} }))));
  s.addTable(rowsN, { x: 0.6, y: 3.62, w: 12.1, colW: [3.2, 4.3, 2.6, 2.0], rowH: 0.3, fontSize: 10, color: HX.ink,
    border: { type: "solid", pt: 0.75, color: HX.grid }, valign: "middle", objectName: "next steps table" });
});
def("thanks", () => {
  const s = pres.addSlide({ masterName: "TITLE", sectionTitle });
  s.addText("Thank you", { placeholder: "title" });
  s.addText(TEAM + "\n" +
    "Code, results and the full report are in the project repository: madmm/ (code), results/ (tables), report/ (report and figures).\n" +
    "Every number on these slides is read from the result tables by report/deck/deck_data.py.", { placeholder: "body" });
  s.addNotes(NOTES.__thanks__); NOTES_USED.add("__thanks__");
});
// ================================================================= appendix
def("tools", () => {
  const s = content("Tools and data from earlier work", "Appendix",
    "Everything not marked as ours on the question map comes from these sources. The full references follow.");
  const hdr = t => ({ text: t, options: { bold: true, color: HX.white, fill: { color: HX.ink } } });
  const rowsB = [[hdr("What we used"), hdr("Source")],
    ["Multi-agent debate", "Du et al. 2024"],
    ["Memory masking, M²(O), M²(S), Assumption 2.1, prompts, parser, grader, 100-question protocol", "Tian et al. 2026 and their official code"],
    ["Chain-of-thought; self-consistency voting; confidence-weighted voting", "Wei et al. 2022; Wang et al. 2023; Taubenfeld et al. 2025"],
    ["Detector signals: token confidence, P(True), verbal confidence, program checks, maths verifier", "Fu 2025; Kadavath 2022; Tian 2023; Gao 2023; Chen 2023; Lightman 2024; Zhang 2025b"],
    ["Benchmarks: GSM8K, MATH, MMLU-Pro, JEEBench, CommonsenseQA", "Cobbe 2021; Hendrycks 2021; Wang 2024; Arora 2023; Talmor 2019"],
    ["Models: Qwen2.5, Llama 3, Phi-4-mini, Qwen2.5-Math-PRM", "Yang 2024; Grattafiori 2024; Abouelenin 2025; Zhang 2025b"],
    ["Serving and quantization: vLLM, AWQ", "Kwon et al. 2023; Lin et al. 2024"],
    ["Statistics: bootstrap, McNemar, Holm, AUROC, quantile mapping", "Efron & Tibshirani 1993; McNemar 1947; Holm 1979; Hanley & McNeil 1982; Panofsky & Brier 1968"]]
    .map(r => r.map(c => (typeof c === "string" ? { text: c } : c)));
  s.addTable(rowsB, { x: 0.6, y: 1.7, w: 12.1, colW: [6.4, 5.7], rowH: 0.55, fontSize: 13, color: HX.ink,
    border: { type: "solid", pt: 0.75, color: HX.grid }, valign: "middle", objectName: "borrowed table" });
});
const REFS = [
 "Abouelenin et al. (2025). Phi-4-Mini technical report. arXiv:2503.01743.",
 "Aggarwal, Madaan, Yang & Mausam (2023). Adaptive-Consistency for efficient reasoning with LLMs. EMNLP.",
 "Amayuelas et al. (2024). MultiAgent collaboration attack: adversarial attacks on LLM debate. Findings of EMNLP.",
 "Arora, Singh & Mausam (2023). Have LLMs advanced enough? A challenging problem solving benchmark (JEEBench). EMNLP.",
 "Chen, M. et al. (2021). Evaluating large language models trained on code (HumanEval). arXiv:2107.03374.",
 "Chen, Ma, Wang & Cohen (2023). Program of thoughts prompting. TMLR.",
 "Choi, Zhu & Li (2025). Debate or vote: which yields better decisions in multi-agent LLMs? NeurIPS.",
 "Cobbe et al. (2021). Training verifiers to solve math word problems (GSM8K). arXiv:2110.14168.",
 "DeepSeek-AI (2025). DeepSeek-R1: incentivizing reasoning in LLMs via reinforcement learning. Nature 645.",
 "Du, Li, Torralba, Tenenbaum & Mordatch (2024). Improving factuality and reasoning in language models through multiagent debate. ICML.",
 "Efron & Tibshirani (1993). An Introduction to the Bootstrap. Chapman & Hall.",
 "Eo, Moon, Zi, Park & Lim (2025). Debate only when necessary (DOWN). arXiv:2504.05047.",
 "Fan, Yoon & Ji (2026). iMAD: intelligent multi-agent debate for efficient and accurate LLM inference. AAAI.",
 "Fu, Wang, Tian & Zhao (2025). Deep think with confidence (DeepConf). arXiv:2508.15260.",
 "Gao et al. (2023). PAL: program-aided language models. ICML.",
 "Grattafiori et al. (2024). The Llama 3 herd of models. arXiv:2407.21783.",
 "Hanley & McNeil (1982). The meaning and use of the area under a ROC curve. Radiology.",
 "He et al. (2026). Minority Sentinel: when to overturn majority voting in multi-agent LLM debates. arXiv:2606.29270.",
 "Hendrycks et al. (2021). Measuring mathematical problem solving with the MATH dataset. NeurIPS.",
 "Holm (1979). A simple sequentially rejective multiple test procedure. Scand. J. Statistics.",
 "Hu, Tan, Wang, Qu & Chen (2025). Multi-agent debate for LLM judges with adaptive stability detection. NeurIPS.",
 "Jain et al. (2025). LiveCodeBench: contamination-free evaluation of LLMs for code. ICLR.",
 "Kadavath et al. (2022). Language models (mostly) know what they know. arXiv:2207.05221.",
 "Kaesberg, Becker, Wahle, Ruas & Gipp (2025). Voting or consensus? Decision-making in multi-agent debate. Findings of ACL.",
 "Kwon et al. (2023). Efficient memory management for LLM serving with PagedAttention (vLLM). SOSP.",
 "Li et al. (2024). Escape sky-high cost: early-stopping self-consistency for multi-step reasoning. ICLR.",
 "Lightman et al. (2024). Let's verify step by step. ICLR.",
 "Lin et al. (2024). AWQ: activation-aware weight quantization for LLM compression. MLSys.",
 "McNemar (1947). Note on the sampling error of the difference between correlated proportions. Psychometrika.",
 "Panofsky & Brier (1968). Some Applications of Statistics to Meteorology. Penn State University.",
 "Rein et al. (2024). GPQA: a graduate-level Google-proof Q&A benchmark. COLM.",
 "Smit, Grinsztajn, Duckworth, Barrett & Pretorius (2024). Should we be going MAD? ICML.",
 "Snell, Lee, Xu & Kumar (2024). Scaling LLM test-time compute optimally. arXiv:2408.03314.",
 "Song, Zhang, Eisenach, Kakade, Foster & Ghai (2025). Mind the gap: self-improvement capabilities of LLMs. ICLR.",
 "Talmor, Herzig, Lourie & Berant (2019). CommonsenseQA. NAACL.",
 "Taubenfeld et al. (2025). Confidence improves self-consistency in LLMs. arXiv:2502.06233.",
 "Tian, Feng, Zhao, Zhu, Yan & Han (2026). Multi-agent debate with memory masking. ICLR.",
 "Tian, Mitchell, Zhou et al. (2023). Just ask for calibration. EMNLP.",
 "Wang, Ma, Zhang et al. (2024). MMLU-Pro: a more robust multi-task language understanding benchmark. NeurIPS.",
 "Wang, Wei, Schuurmans et al. (2023). Self-consistency improves chain of thought reasoning. ICLR.",
 "Wei, Wang, Schuurmans et al. (2022). Chain-of-thought prompting elicits reasoning in LLMs. NeurIPS.",
 "Wynn, Satija & Hadfield (2025). Talk isn't always cheap: failure modes in multi-agent debate. arXiv:2509.05396.",
 "Yang et al., Qwen Team (2024). Qwen2.5 technical report. arXiv:2412.15115.",
 "Yang et al., Qwen Team (2025). Qwen3 technical report. arXiv:2505.09388.",
 "Yoa et al. (2026). Efficient multi-agent reasoning via confidence-guided adaptive debate (LASE). ICML.",
 "Yue et al. (2025). MasRouter: learning to route LLMs for multi-agent systems. ACL.",
 "Zhang, Cui, Chen et al. (2025a). Stop overvaluing multi-agent debate: rethink evaluation, embrace heterogeneity. arXiv:2502.08788.",
 "Zhang, Zheng, Wu et al. (2025b). The lessons of developing process reward models in mathematical reasoning. arXiv:2501.07301."
];
const PER = 24, NPG = Math.ceil(REFS.length / PER);
for (let pg = 0; pg < NPG; pg++) def("refs" + pg, () => {
  const s = content(`References (${pg + 1} of ${NPG})`, "Appendix",
    "Full references, also listed at the end of the report. AIME problems are from the Mathematical Association of America.");
  const part = REFS.slice(pg * PER, pg * PER + PER);
  [0, 1, 2].forEach(c => {
    const col = part.slice(c * 8, c * 8 + 8);
    if (!col.length) return;
    s.addText(col.map((t, i) => ({ text: t, options: { breakLine: i < col.length - 1 } })),
      { x: 0.6 + c * 4.1, y: 1.55, w: 3.9, h: 5.3, fontSize: 11, color: HX.ink, margin: 0, valign: "top", paraSpaceAfter: 7,
        isTextBox: true, objectName: "reference list" });
  });
});

def("takeaway", () => {
  const s = content("Three takeaways, and what they do not show", "Wrap-up", "Three takeaways and the limits.");
  const pf = D.paired_full, sv = D.e10.reference["S vs SC-8"], H1 = D.e8_sum.H1;
  const T3 = [["The paper's gain does not hold", `On 2,867 questions the masks are ${fmt1(pf["MAD-M2(S) vs MAD"].diff)} and ${fmt1(pf["MAD-M2(O) vs MAD"].diff)} points vs debate. ` +
      "In 12 new model-task cells, up to 32B, masking never wins significantly."],
    ["A detector must be strong", "One right answer nearly decides the outcome, so a mask must hide wrong answers 25 points more often than right ones. " +
      `A maths verifier does: ${fmt1(D.e10.tests["S vs MAD"].diff)} over debate, ${fmt1(sv.diff)} (not significant) over a vote of 8. ` +
      `Used to skip debates, a detector ties debate at ${Math.round(100 * (1 - D.e6["SoD-free-cheap"].tok / D.e6.MAD.tok))}% fewer tokens.`],
    ["Debate pays where wrong answers bunch", "Multiple choice yes, maths no: scattered wrong answers let a vote rescue hard questions. " +
      `Frozen forecasts miss by ${(100 * H1.B.mae).toFixed(1)} points (simpler ones ${(100 * H1.A.mae).toFixed(1)}), not yet enough to pick debate or voting.`]];
  T3.forEach(([h, b], i) => {
    const x = 0.6 + i * 4.1;
    card(s, x, 1.6, 3.9, 2.85, { name: "takeaway card" });
    s.addShape(pres.shapes.OVAL, { x: x + 0.2, y: 1.78, w: 0.5, h: 0.5, fill: { color: HX.teal }, line: { color: HX.teal }, objectName: "number dot" });
    text(s, String(i + 1), x + 0.2, 1.78, 0.5, 0.5, { fontSize: 16, bold: true, color: HX.white, align: "center", valign: "middle" });
    text(s, h, x + 0.85, 1.78, 2.9, 0.5, { fontSize: 15.5, bold: true, valign: "middle" });
    text(s, b, x + 0.2, 2.45, 3.5, 1.95, { fontSize: 13, color: HX.slate });
  });
  card(s, 0.6, 4.65, 12.1, 1.75, { fill: HX.white, line: HX.grid, name: "limits card" });
  text(s, "What this does not show", 0.85, 4.77, 6, 0.35, { fontSize: 15, bold: true, color: HX.coral });
  bullets(s, ["Small models: 3.8B to 32B, mostly 4-bit; no reasoning models; outputs capped at 4,096 tokens.",
    "The verifier result covers one model and maths only; Select-or-Debate's fresh test held on maths only."], 0.85, 5.2, 5.75, 1.15, { fontSize: 12.5, paraSpaceAfter: 4 });
  bullets(s, ["200 questions per cell can only see gaps of about 7 points between debate and voting.",
    "Public benchmarks may have been seen in training."], 6.85, 5.2, 5.65, 1.15, { fontSize: 12.5, paraSpaceAfter: 4 });
});

// ================================================================= running order
// The main talk is 13 content slides for a 15-minute slot. Everything after "Thank you" is backup for questions.
// A number next to a slide puts that report part's "earlier work / ours" strip on it.
const ORDER = [
  ["Opening", ["title", "short"]],
  ["The paper, reproduced at full scale", ["paper", "fullscale"]],
  ["Why masking fails, and when it works", [["assumption", 4], ["breakeven", 5], "verifier"]],
  ["A better use of the detector", [["sod_main", 6], ["persuasive", 7]]],
  ["Predicting debate", [["e8_design", 9], "e8_results", "theory"]],
  ["Wrap-up", ["takeaway", "more", "thanks"]],
  ["Backup: reproduction", ["protocol", "setup", "side", "questions"]],
  ["Backup: masking", ["perfect"]],
  ["Backup: Select-or-Debate", ["sod", "sod_results", "sod_gates", "sod_fresh", "sod_retune"]],
  ["Backup: harder conditions", ["jee", "llama", ["dvv", 8]]],
  ["Backup: predicting debate", ["e8_hyp", "e8_mask", "e9"]],
  ["Backup: wrap-up", ["found", "took", "limits"]],
  ["Appendix", ["tools", ...Array.from({ length: NPG }, (_, i) => "refs" + i)]],
];
for (const [sec, items] of ORDER) {
  sectionTitle = sec;
  pres.addSection({ title: sec });
  for (const it of items) {
    const [key, part] = Array.isArray(it) ? it : [it, null];
    if (!SLIDES[key]) throw new Error("no slide called " + key);
    pendingInfo = part ? PARTS[part] : null;
    SLIDES[key]();
    delete SLIDES[key];
  }
}
for (const key of Object.keys(SLIDES)) console.warn("slide defined but not placed:", key);

(async () => {
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  for (const k of Object.keys(NOTES)) if (!NOTES_USED.has(k)) console.warn("speaker script matches no slide:", k);
  await pres.writeFile({ fileName: OUT });
  if (SKILL) {
    const { applyTheme } = require(path.join(SKILL, "scripts", "apply_theme.js"));
    await applyTheme(OUT, THEME);
  }
  console.log("wrote", OUT);
})();
