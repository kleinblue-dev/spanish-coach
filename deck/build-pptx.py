# -*- coding: utf-8 -*-
"""Rebuild the 16:9 creative-track PPTX from rendered RUTA slides + speaker notes.

Usage:  python deck/build-pptx.py
Deps:   python-pptx (pip install python-pptx) ; test with Python 3.11
Reads:  deck/slides/slide-01.png .. slide-18.png
        docs/CREATIVE-DECK-COPY.md  (## NN · title sections; **讲稿...**： ...)
Writes: deck/西语教练-创意组答辩-v4.pptx  (18 full-bleed image slides + speaker notes)
"""
import re, sys, io, json
from pathlib import Path
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
from pptx import Presentation
from pptx.util import Emu

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
COPY = ROOT / "docs" / "CREATIVE-DECK-COPY.md"
SLIDES = HERE / "slides"
OUT = HERE / "西语教练-创意组答辩-v4.pptx"
N = 18

text = COPY.read_text(encoding="utf-8")
parts = re.split(r"^## (\d\d) · (.+?)\s*$", text, flags=re.M)
slides = {}
for i in range(1, len(parts), 3):
    num = int(parts[i]); title = parts[i + 1].strip(); body = parts[i + 2]
    note = ""
    m = re.search(r"\*\*讲稿[^*]*\*\*[：:]\s*(.*?)(?=\n-\s*\*\*时长\*\*|\n---|\n## |\Z)", body, flags=re.S)
    if m:
        note = m.group(1).strip()
        note = re.sub(r"\*\*(.+?)\*\*", r"\1", note)
        note = re.sub(r"\n{3,}", "\n\n", note)
    mt = re.search(r"\*\*主标题\*\*[：:]\s*(.+)", body)
    main_title = re.sub(r"\*\*", "", mt.group(1)).strip() if mt else title
    slides[num] = {"title": title, "main_title": main_title, "note": note}

prs = Presentation()
prs.slide_width = Emu(12192000)   # 13.333 in (16:9)
prs.slide_height = Emu(6858000)   # 7.5 in
blank = prs.slide_layouts[6]
for n in range(1, N + 1):
    png = SLIDES / f"slide-{n:02d}.png"
    if not png.exists():
        raise SystemExit(f"MISSING slide image: {png}")
    s = prs.slides.add_slide(blank)
    pic = s.shapes.add_picture(str(png), 0, 0, width=prs.slide_width, height=prs.slide_height)
    info = slides.get(n, {"title": f"Slide {n}", "main_title": f"Slide {n}", "note": ""})
    try:
        pic._element.nvPicPr.cNvPr.set("descr", f"第{n:02d}页 · {info['main_title']}")
        pic._element.nvPicPr.cNvPr.set("title", f"slide-{n:02d}")
    except Exception:
        pass
    s.notes_slide.notes_text_frame.text = f"第{n:02d}页 · {info['main_title']}\n\n" + (info["note"] or "（讲稿见 docs/CREATIVE-DECK-COPY.md）")

cp = prs.core_properties
cp.title = "西语教练 · RUTA 西语行纪 — 创意组答辩 v4.0"
cp.author = "西语教练团队"
cp.subject = "第八届国际青年人工智能大赛 · 创意组答辩"
cp.keywords = "西语教练; RUTA; 创意组; 本地 Qwen; 中拉经贸; AI 工作流"
cp.comments = "18 页；画面为 RUTA 视觉稿（deck/slides/*.png），讲稿位于每页备注；源文件与 PDF 见 deck/。"

prs.save(OUT)
chk = Presentation(str(OUT))
pics = sum(1 for sl in chk.slides for sh in sl.shapes if sh.shape_type == 13)
notes = sum(1 for sl in chk.slides if sl.has_notes_slide and sl.notes_slide.notes_text_frame.text.strip())
print(json.dumps({"out": str(OUT), "bytes": OUT.stat().st_size, "slides": len(chk.slides), "pictures": pics, "notes": notes}, ensure_ascii=False))
