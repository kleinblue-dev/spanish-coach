# RUTA · 西语行纪 — 视觉资产与设计说明

> 西语教练 v4.0 的视觉系统：编辑杂志 / 旅行手账 / 通商账簿。所有图标、插画、印章、字体均为本地资产，运行时 **0 外部请求**。

## 1. 设计概念

- **纸、墨、印泥红、瓷砖蓝、赭金、橄榄绿**：纯色 + 纸纹（内联 SVG 噪点，≤0.05），无渐变、无玻璃拟态、无霓虹、无大圆角卡片。
- **拉丁衬线 + 中文宋体 + 系统无衬线正文**：西语词/标题/大数字/日期用 Fraunces；中文标题/引语/印章用 Noto Serif SC；正文与控件用系统无衬线；编号/技术参数用等宽。
- **编辑式排版**：页眉眉题（`01 · HOY · ITINERARIO` + 细线）、宋体大标题、右侧印章；章节编号 01/02/03；票根/清单/账簿/索引/试卷/邮票/档案夹等不同组件语言，避免同一套圆角卡片贯穿全站。
- **细节母题**：1px 细线、双线、虚线/点线齿孔、硬偏移阴影（`3–6px` 仅重点卡）、邮戳/印章、页边手记（Lucía 手记）、号码编号、西语小标。

## 2. 色彩 Token（`assets/css/app.css` `:root`）

| Token | 值 | 用途 |
|---|---|---|
| `--paper` / `--paper-2` / `--paper-3` | `#F2EDE2` / `#FBF8F1` / `#E9E1D0` | 纸面、浅纸卡、深纸底（rail、便签） |
| `--ink` / `--ink-2` / `--muted` / `--faint` | `#1C1A16` / `#4B463D` / `#6B6354` / `#8C8474` | 墨、次墨、弱文本（AA 正文 ≥4.5:1）、仅装饰 |
| `--line` / `--line-2` | `#D8CEBB` / `#B9AC94` | 细线、强线 |
| `--lacre` / `--lacre-2` / `--lacre-wash` | `#B4432A` / `#8B3220` / `#F1DFD6` | 印泥红：主 CTA、印章、点评、当前页 |
| `--tile` / `--tile-2` / `--tile-wash` | `#234B5A` / `#356A78` / `#E1EAEA` | 瓷砖蓝：链接、技术/AI、A 角、用户便签 |
| `--albero` / `--albero-2` / `--albero-wash` | `#C1923E` / `#7C5A19` / `#F1E5C8` | 赭金：进度、编号、太阳、校对注记；文字一律用 `--albero-2`（纸面约 5.4:1、rail 纸底约 4.9:1） |
| `--olivo` / `--olivo-2` / `--olivo-wash` | `#586A45` / `#445235` / `#E8EBDD` | 橄榄绿：成功、掌握、已到站 |

对比度：正文墨色/次墨 ≥7:1；`--lacre` 在纸上约 4.76:1、`--tile` 约 8.1:1、`--olivo` 约 5.0:1；赭金仅作装饰；文本用 `--albero-2`（纸面约 5.4:1、rail 纸底约 4.9:1）。rail 副标 `Vocabulario` 等用 `#5F5849`（纸底约 5.4:1）。焦点环统一 `2px solid var(--tile)`，深色底上切为纸色。

## 3. 字体与授权

| 字体 | 字重 | 文件 | 授权 |
|---|---|---|---|
| **Fraunces** | 400 / 600 / 700 normal + 400 / 600 italic（latin 子集，覆盖西语重音与 ¿¡ñü） | `assets/fonts/fraunces-*.woff2`（约 18–23 KB/个） | SIL Open Font License 1.1 → `assets/fonts/LICENSE-Fraunces-OFL.txt` |
| **Noto Serif SC** | 400 / 600 / 700（静态实例 + 字符子集） | `assets/fonts/noto-serif-sc-*.woff2`（约 230 KB/个） | SIL Open Font License 1.1 → `assets/fonts/LICENSE-NotoSerifSC-OFL.txt` |

- `assets/css/fonts.css` 只包含 `@font-face`；`index.html` 在 `app.css` 之前引入。
- 中文宋体子集由本机 `NotoSerifSC-VF.ttf` 用 fonttools 生成：先按 `wght=400/600/700` 实例化，再按「项目全部源码/文档/案头数据中出现的非 ASCII 字符 + 常用 UI 兜底字」裁剪；当前覆盖 1,579 个字符（其中 1,415 个 CJK；含数据里全部西语重音字符），对最终 `index.html` / `app.js` / `data.js` / `kb.js` / `ai.js` / docs 文案 0 缺失（最后一次重建在文案冻结后）。生成脚本：`E:\Games\_tmp\design\visual\build-serif.py`（改文案后可重跑；缺失字自动回退到系统宋体）。
- 正文字体栈保持系统无衬线（`PingFang SC / Hiragino Sans GB / Microsoft YaHei / Noto Sans SC`），不额外打包，避免体积膨胀。

## 4. 图标（`assets/img/sprite.svg`）

- 69 个手绘 24×24 线性图标；统一 `stroke-width 1.6`、圆头圆角、`currentColor`，无填充（仅小圆点/节点用实心）。
- 使用方式（外部 sprite，已实测 currentColor 在浅/深底生效）：

```html
<svg class="ico" aria-hidden="true" focusable="false"><use href="assets/img/sprite.svg#i-hoy"></use></svg>
```

- 尺寸：`.ico` 20px（默认）、`.ico-sm` 16px、`.ico-lg` 24px；按钮/标签/导航内由上下文自动缩放。
- 图标 id：
  - 导航：`i-hoy`、`i-vocab`、`i-escenas`、`i-practica`、`i-equipaje`（别名 `i-home`、`i-drill`、`i-me`）
  - 通用：`i-back`、`i-arrow-left`、`i-arrow-right`、`i-chevron-down`、`i-chevron-right`、`i-close`、`i-check`、`i-check-circle`、`i-plus`、`i-search`、`i-info`、`i-external`、`i-lock`、`i-star`、`i-speaker`、`i-play`、`i-stop`、`i-mic`、`i-listen`、`i-refresh`、`i-swap`、`i-send`、`i-note`、`i-book`、`i-bookmark`、`i-pen`、`i-grammar`、`i-ai`、`i-chat`、`i-share`、`i-qr`、`i-map`、`i-stamp`、`i-clock`、`i-trash`、`i-download`、`i-print`、`i-offline`、`i-globe`、`i-silk`、`i-compass`
  - 场景：`i-cafe`、`i-airport`、`i-hotel`、`i-restaurant`、`i-directions`、`i-shop`、`i-doctor`、`i-friends`、`i-trade`、`i-port`（别名 `s-cafe` … `s-port`）
- 旧版 emoji 一律不再渲染；国旗/国家用 `country-code` 印章（ES/MX/AR/…）。

## 5. 插画与品牌资产

| 文件 | 说明 |
|---|---|
| `logo-mark.svg` | 印泥红方形印章 + 纸色「Eñ」单字（纯路径手绘），24–120px 均清晰；用于 rail、masthead、启动页、图标、OG。 |
| `route-map.svg` | 640×360 透明底编辑部线稿：马德里（太阳、圆顶教堂、阿尔卡拉门、树）→ 印泥红虚线航路（3 个站点：词/测/听）→ 上海（东方明珠、实体瓷砖蓝上海中心、金茂式阶梯塔、低层楼群）+ 集装箱货轮（赭/红/蓝/纸色箱体、烟圈、海浪）+「RUTA N.º 04」邮戳 + 罗盘 + 裁切标记。颜色仅 paper/ink/tile/lacre/albero/olivo，无渐变。 |
| `lucia-seal.svg` | 120×120 圆形邮戳：上弧「LUCÍA · 本地陪练」、下弧「QWEN 3-4B」、中心 Fraunces 风斜体「Lucía」+ 四角星 +「零 API KEY」。 |
| `pattern-azulejo.svg` | 96px 无缝瓷砖纹（四瓣花 + 菱形 + 角花），瓷砖蓝/赭金低透明度；用于 rail 底部装饰带与背景。 |
| `og-cover.png` | 1200×630 分享封面（纸底 + 边框 + 品牌 + 大标题 + 路线插画 + Lucía 邮戳 + 标签）；由 `assets/img/_og.html` 临时页在本地字体加载后以无头 Chrome 1× 渲染。 |
| `assets/icon.svg`、`assets/icons/icon-192.png`、`icon-512.png`、`apple-touch-icon-180.png` | 纸底 + 印泥红 Eñ 印章应用图标；PNG 由 512 渲染图缩放得到（192/180）。 |
| `manifest.webmanifest` | name「西语教练 · RUTA 西语行纪」、short_name「西语教练」、纸色 theme/background、start_url `./index.html`、scope `./`、standalone、4 个图标（含 maskable）。 |

**授权**：以上 SVG/PNG 均为本项目手绘/手写代码生成，随项目发布（MIT）。字体遵循各自 OFL（见 `assets/fonts/LICENSE-*`）。无第三方图片、无 CDN、无外链字体。

## 6. 组件语言速查

- **壳**：桌面 `.rail`（264px 目录：品牌、CUADERNO N.º 04、01–05 导航、RUTA DE HOY 站点、Lucía 本地模型状态、瓷砖纹页脚）+ `.main`（masthead 日期/打卡印章 → 内容 → colophon）；≤999px 隐藏 rail，masthead 品牌 + 底部 `.tabbar`（5 项，当前项上方红条）。
- **今日**：`.cover` 封面（Fraunces 大标题 `Hoy, una parada más.` + 宋体中文 + 行程进度 + 印泥红 CTA + 路线图 + 圆形打卡印章 + 三站清单）→ `.itinerary` 清单行 → `.quote-block` 杂志 pull quote → `.lucia-card` 本地陪练来信 → `.index-grid` 目录 → `.margin-note` 页边手记。
- **词册**：账簿数字（`.ledger`）→ 今日闪卡票根（`.ticket`）→ 主题目录（`.unit-row`）；闪卡为 3D 翻面手账卡（`.flashcard.flipped`），结算为盖章票据（`.summary-sheet`）。
- **情境**：剧目单（`.scene-row`）→ 剧本（`.line.who-A/.who-B`、`.speaking`、`.roleplay` 模糊 A 行、`.revealed` 揭示、`.hide-zh` 隐中文）。
- **训练场**：试卷封面（`.exam-card` 四色左线）→ 答题纸（`.exam-sheet`、`.option.correct/.wrong`、`.feedback.ok/.no`）→ 成绩单（`.result-sheet`）→ 语法索引卡（`details.g-card`）→ 口试录音卡（`.speech-card`、大圆麦克风、`.speech-score`、词级 `.sw.ok/.miss`）。
- **丝路**：国家邮票卡（`.country-card` + 双线 `.country-code` 印章）。
- **Lucía**：信笺头（邮戳 + 模式页签 + 场景 chips）→ 案头折叠面板（BM25 命中 + 五步工作流 + 校对规则演示 `.kb-demo`）→ 来信（`.chat-letter`）/便签（`.chat-note`）/校对注记（`.chat-audit`）/离线纸卡（`.chat-offline`）/错误纸卡（`.chat-error`）→ 建议 chips → 吸底输入栏（`.chat-compose`）。
- **行囊**：旅人档案 + 印章 → 六格账簿 → 档案三栏（弱词榜/口语陪练/案头统计）→ 本地模型卡（`.lucia-model` + `.model-facts`）→ 28 天瓷砖色阶热力图 → 设置（滑块/开关/试听）→ 明信片二维码 → 声音自检 → 关于 + 评审导览 + 清空数据。

## 7. 响应式与可访问性

- 断点：桌面 ≥1000px（rail + 双栏封面）；平板 641–999px（隐藏 rail、底部 tabbar、内容 max 780）；手机 ≤640px（单栏、每侧 18px）；≤360px 进一步压缩索引/封面/任务行。
- 触控目标：按钮 ≥40px（主 CTA 48–50px）、tabbar 项 48px、图标按钮 40px、开关 48×40、滑块 40px、chips ≥34–38px。
- 焦点：`:focus-visible` 统一可见；卡片/行按钮/折叠头均有焦点样式。`prefers-reduced-motion` 关闭翻卡、打字点、印章脉动等动画。输入框 16px 防 iOS 缩放。
- 无横向溢出（320–1440 实测 `scrollWidth == innerWidth`，截图见 `E:\Games\_tmp\design\visual\shots\`）。
- 自检（`E:\Games\_tmp\design\visual\audit2.mjs`，19 个路由×视口组合，实测最终 CSS）：触控目标 <40px = 0、正文对比度不达标 = 0、文本裁切（非 sr-only）= 0、横向溢出 = 0；`colophon` 在 ≤760px 隐藏，≤640px 自动换行。
- 聊天输入栏：仅当案头折叠时吸底（`.page-chat:has(.kb-panel.open) .chat-compose { position: static }`）；移动端案头展开时 `.kb-body` 限高 58vh 内部滚动，避免输入栏长期盖住命中条目。

## 8. 构建与 QA 备注

- 重建字体：`py E:\Games\_tmp\design\visual\build-serif.py`（改完文案/数据后运行）。
- 截图/QA 工具：`E:\Games\_tmp\design\visual\shots.mjs`（CDP，无头 Chrome；检查外部请求、控制台错误、横向溢出、字体加载）。
- 临时生成页 `_preview.html`（资产预览）、`_og.html`（渲染 OG 封面）、`_icon.html`（渲染图标）均已删除，不在交付物中；如需重做 OG 图，可临时重建后删除。
- 证据：`E:\Games\_tmp\design\visual\shots\`（1440×900 / 390×844 / 320×568 / 768×1024 全路由）。