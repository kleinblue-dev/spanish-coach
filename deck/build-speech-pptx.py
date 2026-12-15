# -*- coding: utf-8 -*-
"""Build the 17-page speech PPTX from rendered speech slides + 10-min speech script.
Usage:  python deck/build-speech-pptx.py
Reads:  deck/speech-slides/slide-01..17.png
        docs/SPEECH-10MIN.md  (## NN · 标题 sections; **演讲**： etc.)
Writes: deck/西语教练-创意组演讲版-v4.pptx  (17 full-bleed slides + full speaker notes per page)
"""
import re, sys, io, json
from pathlib import Path
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
from pptx import Presentation
from pptx.util import Emu

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
SRC = ROOT / "docs" / "SPEECH-10MIN.md"
SLIDES = HERE / "speech-slides"
OUT = HERE / "西语教练-创意组演讲版-v4.pptx"
N = 17

if not SRC.exists():
    raise SystemExit(f"Missing {SRC} (write the speech script first)")
text = SRC.read_text(encoding="utf-8")
parts = re.split(r"^##\s+(\d\d)\s*[·.、]\s*(.+?)\s*$", text, flags=re.M)
slides = {}
for i in range(1, len(parts), 3):
    num = int(parts[i]); title = parts[i + 1].strip(); body = parts[i + 2].strip()
    # exclude trailing appendix / anything after a horizontal rule followed by a non-numbered heading
    body = re.split(r"\n---\s*\n\s*##\s+附", body)[0].strip()
    note = re.sub(r"\*\*(.+?)\*\*", r"\1", body)
    note = re.sub(r"^[-*]\s+", "• ", note, flags=re.M)
    note = re.sub(r"\n{3,}", "\n\n", note)
    slides[num] = {"title": title, "note": note}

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
    info = slides.get(n, {"title": f"第 {n} 页", "note": ""})
    try:
        pic._element.nvPicPr.cNvPr.set("descr", f"第{n:02d}页 · {info['title']}")
        pic._element.nvPicPr.cNvPr.set("title", f"speech-{n:02d}")
    except Exception:
        pass
    header = f"第{n:02d}页 · {info['title']}\n\n"
    tf = s.notes_slide.notes_text_frame
    tf.text = header + (info["note"] or "（讲稿见 docs/SPEECH-10MIN.md）")

cp = prs.core_properties
cp.title = "西语教练 · RUTA 西语行纪 — 创意组比赛演讲版 v4.0（17 页）"
cp.author = "西语教练团队"
cp.subject = "第八届国际青年人工智能大赛 · 创意组 · 10 分钟比赛演讲"
cp.keywords = "西语教练; RUTA; 创意组; 演讲版; 本地 Qwen; 中拉经贸"
cp.comments = "17 页（= 完整答辩版 18 页去掉里程碑页）；每页备注栏为 10 分钟演讲稿对应段落；讲稿与答疑见 docs/SPEECH-10MIN.md、docs/QA-DEFENSE.md。"

prs.save(OUT)
chk = Presentation(str(OUT))
pics = sum(1 for sl in chk.slides for sh in sl.shapes if sh.shape_type == 13)
notes = sum(1 for sl in chk.slides if sl.has_notes_slide and sl.notes_slide.notes_text_frame.text.strip())
print(json.dumps({"out": str(OUT), "bytes": OUT.stat().st_size, "slides": len(chk.slides), "pictures": pics, "notes": notes, "copy_sections": sorted(slides), "note_chars": {str(k): len(v["note"]) for k, v in sorted(slides.items())}}, ensure_ascii=False))
