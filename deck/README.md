# 答辩 PPT v4.0 — RUTA · 西语行纪（18 页）

> 创意组答辩用：**PPTX + PDF + HTML 源**；每页讲稿在 PPT 备注栏（及 `docs/CREATIVE-DECK-COPY.md`）。
> 现场演示请配 `demo.html`（评委模式）与本机完整版；3 分钟路线见 `docs/CREATIVE-TRACK.md` 第 7 节。

## 文件

| 文件 | 用途 |
|---|---|
| `西语教练-创意组答辩-v4.pptx` | **答辩用 PPTX**：18 页 16:9；每页为 RUTA 视觉稿整页图（2560×1440）+ 备注栏讲稿（约 260–460 字/页，来自 `docs/CREATIVE-DECK-COPY.md`）。画面版不可直接改文字；改文案/版式请改源文件后重渲染。 |
| `西语教练-创意组答辩-v4.pdf` | 18 页 PDF（Chrome 打印，16:9），适合投影/备份/微信发送。 |
| `index.html` + `deck.css` | **可编辑源文件**：18 个 `<section class="slide">`，1280×720 CSS 像素；Chrome 打开即可预览；`Ctrl+P` 打印为 PDF。 |
| `slides/slide-01.png` … `slide-18.png` | 逐页 2× PNG（2560×1440）；PPTX 的画面来源。 |
| `assets/shots/`、`assets/brand/` | 页面截图与裁切、品牌 SVG、二维码（`brand/demo-qr.png`）。 |
| `build-pptx.py` | 重打包脚本：读 `slides/*.png` + `docs/CREATIVE-DECK-COPY.md` 的讲稿 → 生成 PPTX。 |
| `../docs/CREATIVE-DECK-COPY.md` | **18 页精确文案 + 讲稿 + 视觉建议 + 8 分钟压缩方案 + 占位符清单**（改文案以它为准）。 |
| `../docs/CREATIVE-TRACK.md` | 创意组作战手册（8 大板块、对比、演示方案、10+ Q&A、团队、市场、工作台搭建）。 |

## 演讲版（比赛现场，17 页）

> 文件：`西语教练-创意组演讲版-v4.pptx` / `.pdf`；源：`speech.html` + `speech-slides/`；重打包：`build-speech-pptx.py`。
> 与 18 页「答辩完整版」的关系：**去掉第 17 页「里程碑与下一步」后重排为 17 页（页码 /17）**，其余画面与 RUTA 视觉不变；**每页备注栏换成 10 分钟演讲稿对应段落**。适合 8–10 分钟比赛演讲；完整版留给评委翻阅/提交。

- 讲稿：`docs/SPEECH-10MIN.md`（逐页逐字稿 + 时间 + 演示口令 + 兜底）；答疑：`docs/QA-DEFENSE.md`；提词卡：`docs/SPEECH-CUE-CARD.md`。
- 计时：约 8:40–9:05 讲完，留缓冲到 10:00；07/08 为现场操作段（本机优先、固定样例兜底）。
- 重出：`python deck/build-speech-pptx.py`（读 `speech-slides/slide-01..17.png` + `docs/SPEECH-10MIN.md` 的每节正文为备注）；改画面改 `speech.html` 后按 1280×720@2x 渲染 17 张 PNG + 打印 PDF。
- 封面/团队页仍有 `＿＿＿` 队伍信息占位；提交前按实际填写（改 `docs/SPEECH-10MIN.md` 里 01 的自我介绍 + 画面源后重渲染）。

## 现场怎么用

1. **优先用本机完整版**（`启动西语教练.cmd` → `http://127.0.0.1:8090/`），PPT 只作讲述与备份；断网也能演。
2. 讲 **07 外贸洽谈**、**08 学习答疑 + 审计** 时直接切浏览器演示（`/?kb=1#/chat/trade`、`#/chat/qa`；案头底部「校对规则演示（固定样例 · 非模型生成）」→「试跑校对」）；再回 PPT 继续。
3. 没网/模型没起：用固定样例审计 + 预跑截图/PDF 兜底；`demo.html` 上有 3 分钟路线与故障处理。
4. 结尾页二维码指向 `https://kleinblue-dev.github.io/spanish-coach/demo.html`（评委模式）；主站二维码见 `assets/pages-qr.png`。
5. 封面/团队页的 `参赛队伍 / 学校 / 成员 / 指导教师` 为占位，**提交前按实际填写**（可改 `docs/CREATIVE-DECK-COPY.md` 后重渲染，或直接覆盖 PPT 上的文字框图片——推荐改源后重渲染）。

## 如何修改与重建

- 改文案/讲稿：编辑 `docs/CREATIVE-DECK-COPY.md`（`## NN · 标题` 的字段 + `**讲稿…**：`）。
- 改画面：编辑 `deck/index.html` + `deck/deck.css`；截图/品牌替换 `deck/assets/`。Chrome 打开 `deck/index.html` 预览（本地 `http://127.0.0.1:8090/deck/index.html` 也可）。
- 重出 PDF：Chrome 打开 `index.html` → 打印 → 另存为 PDF（16:9，无页眉页脚；打印样式已内嵌）。
- 重出 PNG：对每个 `section.slide` 以 1280×720 CSS 视口、2× deviceScaleFactor 截整屏（`slides/slide-NN.png`，2560×1440）；本项目由 Lead/visual-designer 用 headless Chrome 渲染。
- 重出 PPTX：`pip install python-pptx`（本机 `E:\AI\Python311\python.exe` 已装 1.0.2）→
  `E:\AI\Python311\python.exe deck\build-pptx.py` → 覆盖 `deck/西语教练-创意组答辩-v4.pptx`（18 页、整页 PNG + 讲稿备注）。
- 改完请同步：`docs/CREATIVE-DECK-COPY.md`、本 README、`README.md` 的文件清单与哈希（如需）；`docs/COMPETITION.md` 第 8 节的旧 PPT 对照仍以“新 v4 页”为准。

## 页面与时间（18 页 ≈ 8–12 分钟）

| 页 | 内容 | 建议 | 页 | 内容 | 建议 |
|---|---|---|---|---|---|
| 01 | 封面 | 20s | 10 | 案头 76 条 + 6 审计规则 | 30s |
| 02 | 30 秒看懂（定位） | 40s | 11 | 本地 Qwen 3-4B 选型 | 30s |
| 03 | 项目背景 | 40s | 12 | 技术路线/架构（三种形态） | 25s |
| 04 | 痛点（三类人一天） | 40s | 13 | 质量与证据 | 30s |
| 05 | 现有方案对比（作业帮/DeepSeek/多邻国/词典） | 45s | 14 | 市场前景（不编 TAM，4 周试点） | 25s |
| 06 | 五个创新点（场景第一） | 50s | 15 | 社会价值 | 25s |
| 07 | 现场演示① 外贸洽谈 | 45s | 16 | 团队分工 + 证据链 | 25s |
| 08 | 现场演示② 学习答疑 + 审计 | 50s | 17 | 里程碑/下一步 | 20s |
| 09 | 五步工作流 | 40s | 18 | 结尾 + 演示入口/二维码 | 15s |

> 8 分钟压缩方案：必讲 01–11、13–16、18，12/17 可 10 秒带过（详见 `docs/CREATIVE-DECK-COPY.md` 文末）。3 分钟现场演示只用 07/08，详见 `docs/COMPETITION.md` §5.2 与 `demo.html`。

## 已核对

- 18 页 / 18 张整页 PNG（2560×1440）/ 18 条讲稿；PDF 18 页（16:9）；PPTX 18 页可正常打开（python-pptx 复核：18 slides / 18 pictures / 18 notes）。
- 07/08 的截图裁切已放大到可读，并修正了与页脚的重叠（2026-12-15 20:25 重渲染）。
- Noto Serif SC 子集已对最终 `demo.html` + `app.js` + `index.html` 校验 **0 缺字**（1,647 字符，含 `U+2011`、扎/批/押/滚/灯/遗）。
- 事实口径：76 条案头（42/12/6/8/8）、6 条审计（5 事实/译名 + 1 术语 avoid）、316 条音频、QA 14/14（234 项）、视觉 51 次 0 问题、eval run7 16/16、审计 9/9 + 30/30 + 3/3、v4.0 发布验收 363/363；无 TAM/无“100% 准确”/“公开仓库”非“开源”。
- 旧版蓝金 PPT 未改动；本目录为全新 v4 答辩稿。

*版本：v4.0.0 · 2026-12-15 · 西语教练团队*
