"""Render report/report.md to report/report.html (+ PDF via headless Chrome).

python report/build_pdf.py                                  (needs the `markdown` package; Chrome for the PDF)
python report/build_pdf.py report/onboarding_guide.md       any other Markdown file in report/ the same way
"""
import pathlib
import re
import subprocess
import sys

import markdown

HERE = pathlib.Path(__file__).parent
CSS = """
@page { size: A4; margin: 18mm 16mm; }
body { font-family: Calibri, "Segoe UI", Arial, sans-serif; font-size: 10.5pt; line-height: 1.45; color: #1B2430; max-width: 175mm; margin: auto; }
h1 { font-family: Cambria, Georgia, serif; font-size: 22pt; margin: 0 0 4pt; }
h2 { font-family: Cambria, Georgia, serif; font-size: 15pt; margin: 18pt 0 6pt; page-break-after: avoid; color: #0E8C7F; }
h3 { font-size: 11.5pt; margin: 12pt 0 4pt; page-break-after: avoid; }
table { border-collapse: collapse; margin: 6pt 0 10pt; font-size: 9.5pt; }
tr { page-break-inside: avoid; }
thead { display: table-header-group; }
th, td { border: 0.6pt solid #DDE2E8; padding: 3pt 7pt; text-align: left; vertical-align: top; }
th { background: #EEF1F4; }
img { max-width: 100%; max-height: 105mm; display: block; margin: 8pt auto; page-break-inside: avoid; }
code, pre { font-family: Menlo, Consolas, monospace; font-size: 8pt; }
pre { background: #F5F7F9; padding: 6pt; white-space: pre-wrap; }
hr { border: none; border-top: 0.6pt solid #DDE2E8; margin: 14pt 0; }
p, li { orphans: 3; widows: 3; }
"""
def normalise_lists(md):
    """Python-Markdown needs a blank line before a list and 4-space indents for nested items (GitHub does not)."""
    out, prev, fence = [], "", False
    item = re.compile(r"^(\s*)([-*]|\d+\.) ")
    for line in md.splitlines():
        if line.startswith("```"):
            fence = not fence
        if not fence:
            m = item.match(line)
            if m:
                ind = len(m.group(1))
                if ind:
                    line = " " * (4 * ((ind + 2) // 3)) + line.lstrip()
                if prev.strip() and not item.match(prev) and not prev.startswith(" "):
                    out.append("")
        out.append(line); prev = line
    return "\n".join(out)


src = pathlib.Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else HERE / "report.md"
title = "MAD-M2 report" if src.stem == "report" else "MAD-M2 " + src.stem.replace("_", " ")
html = markdown.markdown(normalise_lists(src.read_text()), extensions=["tables", "fenced_code"])
out = HERE / f"{src.stem}.html"
pdf = HERE / f"{src.stem}.pdf"
out.write_text(f"<!doctype html><html><head><meta charset='utf-8'><title>{title}</title><meta name='author' content='Naveensurya V, Sachet Vijay, Swarnotaj Kundu'><style>{CSS}</style></head><body>{html}</body></html>")
chrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
subprocess.run([chrome, "--headless=new", "--disable-gpu", "--no-pdf-header-footer", f"--print-to-pdf={pdf}",
                out.resolve().as_uri()], check=True, capture_output=True)
print("wrote", pdf)
