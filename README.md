# 西语教练 · RUTA 西语行纪

> **v4.0.0 · 2026-12-15** ｜ 小语种一带一路学习平台 ｜ 第八届国际青年人工智能大赛 · 人工智能与机器人创新赛（创意组）参赛作品

**把学西语，变成一段从马德里到上海的行纪。** 一本旅行手账式的西语学习站：9 个主题 108 个 A1–A2 核心词、10 段情景对话、316 条内置西语发音、12 张语法卡与 12 个动词变位训练，以及一位**在本机运行**的陪练 **Lucía**——由**本地 Qwen 3-4B（llama.cpp）**驱动，**零 API Key、数据不出本机**。

- 官方线上静态站（GitHub Pages）：**https://kleinblue-dev.github.io/spanish-coach/**
- 公网完整体验（Tailscale Funnel 演示桥）：**https://node-1.tail86111e.ts.net:8443/**
- 本机完整版（答辩推荐）：双击 `启动西语教练.cmd` → **http://127.0.0.1:8090/**

---

## 1. v4.0 新在哪里

v3.1 的「知识库约束的陪练工作流」解决的是"AI 说得准不准"；v4.0 解决另外两件事：**它看起来、读起来是不是一件作品**，以及**评委和用户能不能零门槛地把它跑起来**。

| 方面 | v3.1 | v4.0 |
|---|---|---|
| 定位与艺术指导 | 深蓝渐变 + 金色按钮 + 白圆角卡片 + emoji 图标，一眼"AI 生成感" | **「RUTA · 西语行纪」**：旅行手账 + 中拉通商案头。纸色 `#F2EDE2`、墨色 `#1C1A16`、印泥红、瓷砖蓝、赭金；Fraunces 拉丁衬线 + 中文宋体标题；印刷细线、编号、邮票/印章、票根与页边小注；无渐变、无 emoji 图标、无外链字体 |
| 陪练模型 | 用户自带 API Key，接入智谱 GLM-4-Flash / DeepSeek 等云端服务 | **本地 Qwen3-4B-Instruct-2507**（llama.cpp 推理，127.0.0.1:11435），**零 API Key**、免注册、免充值；**不再有任何云端大模型调用** |
| 上手成本 | 首次使用要先配服务商、密钥、模型名 | 双击 `启动西语教练.cmd`，自动拉起本机模型与站点，浏览器直接打开；没有密钥、服务商、模型名输入项 |
| 离线与隐私 | 无密钥时只有示例对话 | 模型不在线时显示「Lucía 暂时离线」纸卡 + 重试，其余功能完整可用；对话只在本机完成，代理层**不记录对话内容** |
| 陪练界面 | 聊天框 + 知识库折叠条 | Lucía「来信/电报」式对话 + 案头（通商笔记）面板 + 校对注记 + 本地模型状态 |
| 信息架构 | 8 个视图 | 5 个书页式主入口（今日 Hoy / 词册 Vocabulario / 情境 Escenas / 训练场 Práctica / 行囊 Mi equipaje）+ 丝路之窗 Países + Lucía 陪练；桌面侧栏目录、移动底部标签栏 |
| 作品说明与答辩材料 | 旧版策划书/PPT 仍写「自带 API Key / GLM-4-Flash / DeepSeek」 | 本仓库 `docs/COMPETITION.md` 给出 v4.0 评分对齐、演示脚本、评委问答、证据表与**旧材料替换段落**；旧策划书与旧 PPT 文件原样保留，未改动 |

> 旧提案/旧 PPT 中「用户自带 API Key」「GLM-4-Flash 默认 / DeepSeek 一键切换」「母语者录音」「19 个西语国家均已签约」等表述**自 v4.0 起全部作废**。替换口径见 [`docs/COMPETITION.md`](docs/COMPETITION.md) 第 8 节。

---

## 2. 三种打开方式

| 方式 | 地址 | 学习内容 | Lucía（本地 AI） | 说明 |
|---|---|---|---|---|
| **官方线上静态站**（GitHub Pages） | https://kleinblue-dev.github.io/spanish-coach/ | 全部可用 | 演示机在线时可连（页面经 `assets/js/config.js` 的 `aiBase` 指向演示桥）；桥接不可达时优雅显示离线 | 纯静态托管，长期可访问；学习数据只存本机浏览器 |
| **公网完整体验**（Tailscale Funnel 演示桥） | https://node-1.tail86111e.ts.net:8443/ | 全部可用 | 同源直连本机 Qwen 3-4B | 与本地完整版是同一套应用；**只在演示机与 Funnel 开启时可用**，不是 7×24 生产服务承诺 |
| **本机完整版**（答辩/离线演示推荐） | http://127.0.0.1:8090/ | 全部可用 | 本机 Qwen 3-4B，同源 `/api/chat` | 双击 `启动西语教练.cmd`；断网可用；可现场重启、看日志、复核 |

**三条边界，请评委放心：**

1. **零 API Key**：全站没有密钥、服务商、模型名输入项，不需要注册任何云服务账号，也没有按量计费。
2. **数据不出本机**：学习档案只写浏览器 `localStorage`；对话经本机 Node 代理转发给本机 llama.cpp 推理，**不写入服务器日志**，不经过任何第三方大模型服务。Funnel 只是把同一台机器的站点用加密隧道开放给评委与手机访问，模型推理仍在本机完成。
3. **静态站与完整版是两种体验**：GitHub Pages 上的内容、词册、情境、训练、跟读、丝路之窗、行囊与本地完整版一致；Lucía 的实时生成依赖本机/演示桥在线。离线是正常的降级状态，不是报错。

---

## 3. 本机完整版：一键启动

**环境**：Windows 10/11；Node.js（已在 v24.14 验证）；本机已放置 Qwen 3-4B 模型与 llama.cpp（路径见下）。

**一键启动**：双击项目根目录的 **`启动西语教练.cmd`**（或右键 `启动西语教练.ps1` → 使用 PowerShell 运行）。脚本会：

1. 检测 `127.0.0.1:11435` 上的本地模型；未运行时拉起 `llama-server` 并等待健康检查通过；
2. 检测/启动 `node server.mjs`（`0.0.0.0:8090`）；
3. 打开 `http://127.0.0.1:8090/`，并打印手机可访问地址（同一 Wi-Fi / Tailscale）。

**手动启动（等价命令）**：

```powershell
npm install                      # 首次：只为本机二维码 /api/qr 安装 qrcode
node scripts/local-ai.mjs start  # 启动本地 Qwen（已在 11435 运行时自动跳过）
node server.mjs                  # 站点 + AI 代理：http://127.0.0.1:8090/
# 停止模型：node scripts/local-ai.mjs stop   /   查看状态：node scripts/local-ai.mjs status
```

只跑 `node server.mjs` 也可以：站点与全部学习功能正常，Lucía 会显示离线并提示启动本机模型。

**本机模型与引擎（默认路径，可用环境变量覆盖）**：

| 项 | 默认值 |
|---|---|
| 模型 | Qwen3-4B-Instruct-2507，F16 GGUF，约 7.5 GB（源文件 `qwen3-4b-instruct-2507-f16.gguf`），8K 上下文（8192） |
| 模型目录 | `E:\AI\models\qwen3-4b-es\`（服务别名 `qwen3-4b-es`） |
| 推理引擎 | llama.cpp `llama-server.exe`：`E:\AI\bin\llama-qwen4\llama-server.exe`，仅监听 `127.0.0.1:11435` |
| Node 代理 | `server.mjs`，`0.0.0.0:8090` |
| 模型环境变量 | `QWEN_AI_EXE`、`QWEN_AI_MODEL`、`QWEN_PORT`（启动脚本）；`QWEN_BASE_URL`（默认 `http://127.0.0.1:11435`）、`QWEN_MODEL`（默认 `qwen3-4b-es`）（代理层） |
| 对话参数 | `temperature` 0.4–0.6、`top_p` 0.9、`max_tokens` 400–480、`stream:false`、超时 60 s ⟪PENDING:AI_PARAMS⟫ |

> 模型权重**不在仓库里**（约 7.5 GB）。换一台机器时：安装 [llama.cpp](https://github.com/ggml-org/llama.cpp)，准备 Qwen3-4B-Instruct-2507 的 GGUF，再用上表环境变量指向自己的路径即可。默认路径只是本机演示机的约定。
>
> 模型许可：Qwen3-4B-Instruct-2507 以 **Apache-2.0** 发布（见 Hugging Face 模型卡）；本项目只调用、不改动、不重新分发权重。

**手机上体验本机版**：电脑与手机同一 Wi-Fi，打开启动脚本打印的局域网地址（或「行囊 → 分享」里的二维码）；需要外网访问时用 Tailscale 地址或 Funnel 演示桥。手机只作为浏览器，推理仍在电脑上完成。

---

## 4. Lucía · 本地陪练

Lucía 不是"AI 机器人"，是这本行纪里的**本地陪练 / 学习顾问**：外贸客户、港口客服与学习答疑，都由本机 Qwen 3-4B 扮演。

**入口**：今日页「同行 · Lucía」卡；情境页「请 Lucía 陪练」；行囊页「本地模型 · Lucía」；演示直达链接 `/?kb=1#/chat/trade`（情景模式 + 自动展开案头）与 `#/chat/qa`（学习答疑）。

**两种模式，两种固定结构：**

| 模式 | Lucía 扮演 | 输出结构 | 适合 |
|---|---|---|---|
| 情景陪练 `#/chat/<sceneId>` | 场景里的对方（如「外贸洽谈」的智利采购商；由当前场景的 A 台词开场，并给 2–3 句 B 台词供直接点选） | `【回应】` 简单西语（1–2 句，≤15 词）＋`【中文】`翻译＋`【点评】`只点评学习者最后一条 | 外贸洽谈、港口物流及其他场景的开口练习 |
| 学习答疑 `#/chat/qa` | 学习顾问；中文为主，必要时给简单西语例句 | `【回应】`结论＋`【例句】`＋`【提示】` | FOB / CIF、清关单据、信用证、café 复数、ser/estar 等 |

**界面上的四件"证据"：**

1. **案头 · 通商笔记**：折叠面板显示本轮命中条目（类别、中文、西语、要点、BM25 分数）与五步工作流。演示时加 `?kb=1` 自动展开。命中素材直接驱动回答，不是装饰。
2. **校对注记**：生成后由规则库比对常见错译与事实错误，命中就在回复下标出「错误说法 → 应为…」。这一层是**规则**，不是模型自省。
3. **本地模型状态**：`本地模型 · 在线` / `本地模型 · 离线`。离线时显示纸卡说明（需本机运行 `启动西语教练` 或 `node server.mjs`）与「重试连接」，不弹错误框、不索要 API Key。
4. **学习落档**：对话轮次、命中条目、纠正次数写入本机学习档案；行囊页的「学习档案」显示跟读/陪练统计与案头统计。

**它做什么、不做什么：**

- 做：扮演角色推进对话、把命中术语用对、给简短点评、答疑时先结论后解释、不确定时明说"建议以教材/正式合同为准"。
- 不做：不负责事实的最终定义（术语以案头条目与审计为准）、不保证 100% 准确、不替代教师、不收集或上传学习数据、不调用任何第三方模型。
- 页脚固定提示：回答由本地模型生成，经贸术语以案头知识库与审计为准；重要决策请以正式合同/教材为准。
---

## 5. 知识工作流：检索 → 装配 → 生成 → 审计 → 落档

```
你输入（西语或中文）
  │
  ├─ ① 检索  案头 76 条中拉经贸条目 → 浏览器端 BM25 top-k ⟪PENDING:KB_COUNT_K⟫
  │           （k1=1.5，b=0.75；术语标签命中 +1.6；当前场景偏置 +0.8；同类≤2 条、同词头去重）
  ├─ ② 装配  命中条目的西语说法 + 中文释义 + 要点写入 system prompt，作为术语硬约束；
  │           同时注入角色、场景参考台词、输出格式与"不得改写术语"等规则
  ├─ ③ 生成  本机 Qwen3-4B-Instruct-2507（llama.cpp）按固定结构输出
  ├─ ④ 审计  规则库比对常见错译/事实错误，命中即在回复下加「校对注记」（共 9 条：8 条事实/译名 + 1 条术语 avoid）
  └─ ⑤ 落档  对话轮次、命中条目、纠正次数 → 浏览器 localStorage → 行囊学习档案
```

**一句话分工**：知识库负责"**说什么才对**"，模型负责"**怎么说得自然**"，规则负责"**说错了要抓出来**"。

**案头（知识库）**：`assets/js/kb.js`，共 **76 条**，分 5 类——术语 42 / 话术 12 / 贸易条款 6 / 国家经贸 8 / 纠错规则 8。来源：Incoterms 2020 公开释义、海关申报常用西语、外贸函电与展会谈判语料改写、中拉经贸公开报道、A1–A2 教学大纲与真实错例，由团队逐条整理、指导教师审校。另有 **9 条审计规则**（8 条事实/译名 + 1 条术语 avoid），生成后命中即在回复下标出校对注记。

**为什么用 BM25 而不是向量库**：76 条规模下关键词检索 + 标签/场景加权已经够准，而且零嵌入费用、零上传、分数可解释（BM25 分数直接显示在案头面板上）；规模超过约 500 条再考虑向量检索，升级路径在 `docs/COMPETITION.md` 里写明。

**怎么扩容**：在 `kb.js` 的 `ENTRIES` 追加条目（同 `id` 覆盖）→ 跑校验与检索抽检 → 刷新即生效；条目数、面板计数、提示词都动态读取 `ES_KB.size`，不需要改 UI。

---

## 6. 内容与功能地图

| 书页 | 路由 | 内容与功能 |
|---|---|---|
| 01 今日 · Hoy | `#/today` | 封面式问候与今日行程（3 项任务：认识 10 个词 / 1 轮测验 / 听 1 段对话）、今日一句（可朗读）、同行 Lucía、章节索引、Lucía 手记、连续打卡印章 |
| 02 词册 · Vocabulario | `#/vocab`、`#/flash` | 9 个主题 108 个 A1–A2 核心词；SM-2 自适应调度（每词独立 EF，答对间隔增长上限 120 天，答错重置）；闪卡（翻面、朗读单词/例句、「还不熟 / 记住了」）；结算 |
| 03 情境 · Escenas | `#/scenes`、`#/scene/:id` | 10 段情景对话共 62 句：咖啡店、机场值机、酒店入住、餐厅点餐、问路、购物试衣、看病、认识新朋友、**外贸洽谈**、**港口物流**；逐句点读、整段连播、隐藏中文、角色扮演、请 Lucía 陪练 |
| 04 训练场 · Práctica | `#/drill`、`#/quiz/:kind`、`#/grammar`、`#/speech` | 4 种测验（听力选义 / 西→中 / 中→西 / 动词变位，共 12 动词 24 题）；12 张语法卡；跟读评测（浏览器语音识别 + 归一化编辑距离 0–100 分 + 词级 LCS 红绿标记，75 分达标；不支持的浏览器降级为听读自评） |
| 05 行囊 · Mi equipaje | `#/me` | 旅人档案与打卡热力图（28 天）；学习账簿与弱词榜；学习档案（跟读/陪练/案头统计）；**本地模型 · Lucía** 状态卡与检测连接；设置（语速、默认隐藏中文、语音试听）；分享与二维码（本机 `/api/qr`，线上静态 `assets/pages-qr.png`）；声音自检；关于与评审速览；清空数据（两次确认） |
| 丝路之窗 · Países | `#/silk` | **西语区 8 国精选**：西班牙、墨西哥、阿根廷、智利、秘鲁、哥伦比亚、厄瓜多尔、巴拿马；国家二字代码印章（ES/MX/AR/CL/PE/CO/EC/PA）+ 西语国名 + 经贸短句（可朗读）＋中文；表述用"拉美多个西语国家已同中国签署共建「一带一路」合作文件" |
| Lucía · 本地陪练 | `#/chat/:sceneId`、`#/chat/qa` | 情景陪练 / 学习答疑、案头面板、校对注记、本地模型状态、离线卡片、历史线程隔离 |

**内容规模（`node scripts/validate-data.cjs` 输出）**：9 单元 / 108 词 / 10 场景 / 62 句对白 / 12 语法 / 12 动词 / 24 道变位题 / 20 常用短语 / 10 格言 / 10 条提示 / **316 条音频**。

**316 条内置西语发音**：108 词 + 108 例句 + 61 句对话（62 句场景对白中有 1 句复用例句录音）+ 8 条国家文化句 + 10 条格言 + 20 条常用短语 + 1 条声音自检句，共 316 个 MP3（约 4.4 MB），用 Edge 神经网络语音 `es-ES-ElviraNeural` 预生成；**运行时优先播放内置发音**，不依赖手机语音包，微信内置浏览器/无 TTS 的安卓机也能出声；系统 TTS 仅作兜底。音频是合成发音，不是真人录音。

**其它**：PWA manifest 与图标（可添加到主屏幕；无 Service Worker，不宣称离线缓存）；无外部 CDN、无外链字体、无外链图片，运行时 0 外部请求；桌面侧栏 + 移动底部标签栏；WCAG AA 对比度、键盘焦点、`prefers-reduced-motion`。

---

## 7. 验证与评测

> 以下命令都在项目根目录执行。证据与完整表格见 [`docs/COMPETITION.md`](docs/COMPETITION.md) 第 6 节；发布前验证记录见 [`docs/COPY-AUDIT.md`](docs/COPY-AUDIT.md)。

```powershell
# 1) 内容与音频自检：结构、变位答案、316 条音频映射与文件一致性
node scripts/validate-data.cjs

# 2) 语法检查（全部 JS 与 server）
node --check server.mjs
node --check assets/js/app.js
node --check assets/js/ai.js
node --check assets/js/kb.js
node --check assets/js/data.js
node --check assets/js/audio-map.js
node --check scripts/local-ai.mjs
node --check scripts/eval-ai.mjs

# 3) 本地 AI 评测（真实调用本机 Qwen3-4B 后端）
node scripts/eval-ai.mjs ⟪PENDING:EVAL_CMD⟫
```

**v4.0 发布前验证摘要（2026-12-15）** ⟪PENDING:VALIDATION_SUMMARY⟫

| 项目 | 结果 | 证据 |
|---|---|---|
| 内容校验 | ⟪PENDING:VALIDATION_ROW⟫ | `node scripts/validate-data.cjs` |
| 音频 | 316/316 文件、映射与磁盘一一对应；文件均有效 MPEG 帧头；共约 4.4 MB | ⟪PENDING:QA_AUDIO_EVIDENCE⟫ |
| AI 评测 | ⟪PENDING:EVAL_RESULT⟫ | `scripts/eval-ai.mjs` ⟪PENDING:EVAL_EVIDENCE⟫ |
| 浏览器 QA | ⟪PENDING:QA_RESULT⟫ | ⟪PENDING:QA_EVIDENCE⟫ |
| 线上/本地一致性 | ⟪PENDING:DEPLOY_RESULT⟫ | ⟪PENDING:DEPLOY_EVIDENCE⟫ |

**已复核的关键事实**（截至 v4.0.0）：

- 316 条音频、108 词、10 场景、8 国、12 语法卡、12 动词、20 短语、10 格言、10 提示与数据文件一致；`validate-data.cjs` 通过。
- 本机 Qwen 后端 `/v1/models` 返回 `qwen3-4b-es`（4.02B 参数、F16、8192 上下文）；应用无任何 API Key 输入项或云端模型调用。
- ⟪PENDING:KEY_FACTS_EXTRA⟫
---

## 8. 架构与文件地图

```
浏览器（SPA，原生 JS，无框架、无构建步骤）
  │  Hash 路由：today / vocab / flash / scenes / scene/:id / drill / quiz/:kind /
  │              grammar / speech / silk / me / chat/:sceneId / chat/qa
  │  直接读取：data.js（内容）· kb.js（案头 + BM25 + audit）· ai.js（ES_AI 客户端）
  │  学习数据：localStorage（不落服务器）
  ▼  同源 POST /api/chat  ·  GET /api/ai/status
本机 Node 代理（server.mjs，0.0.0.0:8090，无框架）
  │  白名单仅暴露 index.html / assets/** / manifest.webmanifest + /api/health /api/qr
  │  /api/chat：校验（messages 数组、最近 10 条、单条 ≤2000 字、总长限制）、限流、超时 60 s
  │  不记录对话内容；错误映射为 400/502/503 JSON
  ▼  http://127.0.0.1:11435/v1/chat/completions（仅本机回环）
llama.cpp llama-server（仅 127.0.0.1:11435）→ Qwen3-4B-Instruct-2507 F16 GGUF
```

**静态站（GitHub Pages）**：同一套前端文件原样托管；`assets/js/config.js` 可填 `aiBase` 指向演示桥（Funnel）。没有 Node 时 `/api/*` 不可达，Lucía 自动进入离线状态；其余功能全部静态可用。

**文件地图**：

| 路径 | 作用 |
|---|---|
| `index.html` | 应用外壳：rail / masthead / `#view` / 底部 tabbar / toast；本地字体与样式、JS 加载顺序（audio-map → data → kb → ai → app） |
| `assets/css/app.css`、`assets/css/fonts.css` | 「RUTA」视觉系统：纸/墨/印泥红/瓷砖蓝/赭金、印刷排版、响应式；本地 @font-face |
| `assets/fonts/` | Fraunces 与中文字体的本地 woff2 子集 + OFL 许可文件 ⟪PENDING:FONTS⟫ |
| `assets/img/` | 自绘线性 SVG 图标 sprite、路线插画、Lucía 邮戳、瓷砖纹、印章；无 emoji 图标、无外部图片 |
| `assets/js/data.js` | 内容数据层：词、例句、场景、国家卡片、语法、动词变位、短语、格言、提示；meta v4.0.0 |
| `assets/js/audio-map.js` | 西语文本 → 内置 MP3 映射（316 条），由生成脚本产出 |
| `assets/js/kb.js` | 案头：76 条知识条目 + BM25 检索 + 提示装配片段 + 生成后审计 + 工作流定义 |
| `assets/js/ai.js` | `window.ES_AI`：`status()` / `retrieve()` / `ask()` / `audit()` / `setBase()`；两种模式系统提示、输出解析、`onHits` 回调、错误归一化；不保存任何密钥 |
| `assets/js/config.js` | 可选的部署配置（`aiBase` 远程/隧道地址），默认留空走同源 |
| `assets/js/app.js` | 路由、视图渲染、全部交互（SM-2、测验、TTS、跟读、分享、二维码、声音自检、设置、聊天接线）、案头面板、审计注记、落档 |
| `assets/audio/` | 316 条内置西语发音 MP3 |
| `assets/icons/`、`assets/pages-qr.png`、`manifest.webmanifest` | PWA 图标、线上静态二维码、PWA 清单 ⟪PENDING:ASSET_FILES⟫ |
| `server.mjs` | 零框架本机服务器 + 白名单静态托管 + `/api/health`、`/api/qr`、`/api/ai/status`、`/api/chat` |
| `scripts/local-ai.mjs` | 本机模型守护：`start` / `stop` / `status`（检测 11435、拉起 llama-server、日志与 PID、健康检查） |
| `scripts/eval-ai.mjs` | 本地 AI 评测：固定题库直连本机后端，检查事实与格式 ⟪PENDING:EVAL_FILES⟫ |
| `scripts/validate-data.cjs` | 内容结构、变位答案与音频覆盖自检 |
| `scripts/generate-audio.cjs` | 重建 316 条发音（`npm i -D msedge-tts`，联网，仅构建期） |
| `scripts/make-qr.mjs` | 生成局域网/本机访问二维码 |
| `启动西语教练.cmd` / `.ps1` | 一键启动：本机模型（未运行时）+ `server.mjs` + 打开浏览器 |
| `run-server.cmd` | 只启动 `node server.mjs`（不拉模型） |
| `docs/COMPETITION.md` | v4.0 作品说明、评分口径对齐、演示脚本、评委问答、证据表、旧材料替换段落与 PPT 逐页更新表 |
| `docs/COPY-AUDIT.md` | 文案与西语审校记录（问题、位置、处理结果） |

⟪PENDING:FINAL_TREE⟫

---

## 9. 字体、素材与许可

- **Fraunces**（拉丁展示/西语词/大数字/引语）：SIL Open Font License 1.1，许可全文见 `assets/fonts/LICENSE-Fraunces-OFL.txt`。⟪PENDING:FONTS2⟫
- **中文字体**：⟪PENDING:CN_FONT⟫
- **图标与插画**（`assets/img/`）：本项目自绘 SVG，随仓库提供，无第三方图标库/图片。
- **西语发音**：Edge 神经网络语音 `es-ES-ElviraNeural` 预生成的 MP3（构建期生成，运行时不联网）；仅用于教学朗读。
- **Qwen3-4B-Instruct-2507**：Apache-2.0（模型权重不随仓库分发，以官方模型卡为准）。
- **代码**：项目自研，无前端框架、无构建链、无外部 CDN。

---

## 10. 已知限制与诚实边界

- **本地 AI 不是"开箱即用"到任何设备**：完整版需要一台装有 Node.js、llama.cpp 与 7.5 GB Qwen 3-4B 模型的电脑（本机演示机已验证）；手机/平板只是浏览器，推理在电脑上。GitHub Pages 上的 Lucía 依赖演示桥在线，桥接不可用时离线是预期行为。
- **4B 模型的能力边界**：小参数模型在复杂推理、长对话一致性、冷门事实与中文长文上会出错；本项目的应对是"知识库 + 固定格式 + 规则审计 + 页脚提示"，不是保证不出错。**已观察到**：Qwen3-4B 对"FOB 和 CIF 的区别"曾把 CIF 风险说成到目的港、把 FOB 译成"自由装卸"——这正是案头条目、提示词与审计规则存在的原因，也是评测重点（见 `docs/COMPETITION.md` 的证据表与局限）。
- **审计是规则，不是万能**：它只覆盖已登记的常见错译/事实错误，命中才提示；没有命中不代表回答一定正确。
- **评测规模**：AI 评测是团队自建的固定题库（⟪PENDING:EVAL_N⟫ 题），不是独立第三方评测；结论只说明"在这些题上通过"，不外推到所有问题。语音评测的 79 例离线实验是 v3.1 的算法证据（脚本可复跑），v4.0 保留同一算法实现 ⟪PENDING:EVAL79⟫。
- **跟读识别**：依赖浏览器 Web Speech API（Chrome / Edge 桌面与安卓表现较好；iOS Safari 支持有限且识别可能需要联网），不支持时降级为听读自评；真实麦克风、真机与微信内置浏览器的语音链路未在本次 QA 中全部实测。
- **音频是合成的**：316 条发音来自神经网络 TTS（es-ES），不是真人录音；拉美口音差异只在内容与提示里说明，不提供多口音音频。
- **没有账号与云同步**：学习数据只在当前浏览器 `localStorage`；清浏览器数据即丢失；换设备/换浏览器不自动同步。
- **无 Service Worker**：不宣称"离线可用 Web App"；断网时已加载的页面可继续操作，但刷新需本机服务（本机完整版）或网络（静态站）。
- **内容规模**：A1–A2、108 词、10 场景、76 条案头；不是完整课程体系，也不替代系统教材。
- **平台**：一键启动脚本按 Windows 编写；macOS/Linux 请用第 3 节的手动命令（Node + llama.cpp 本身跨平台，脚本未在非 Windows 验证）。
- **演示桥不是生产服务**：Funnel 绑定演示机与 Tailscale，随时可能关闭；不承诺可用性 SLA，不存储用户数据/对话。

---

## 11. 文档与版本

| 文档 | 内容 |
|---|---|
| [`docs/COMPETITION.md`](docs/COMPETITION.md) | 作品说明与答辩手册：一句话/30 秒/3 分钟讲法、评分口径对齐、v3.1→v4.0 变更、2–3 分钟与 5–8 分钟现场演示脚本、评委问答、证据表、诚实边界、**旧策划书/旧 PPT 替换段落与逐页更新表** |
| [`docs/COPY-AUDIT.md`](docs/COPY-AUDIT.md) | 文案与西语审校记录：审校范围、问题清单（文件:行 → 修正 → 状态）、事实核对表 |

**旧版材料**：`output/chuangyishu-iyaic/` 下的 `创意组升级说明书.md`、`stage1/final_draft.md`、`stage3/项目创意计划书-…docx`、`deck/西语教练-创意组答辩.pptx` 为 v3.1 存档，**未改动**；其中涉及 API Key / GLM / DeepSeek / 270 条 / 19 国的段落已由 `docs/COMPETITION.md` 第 8 节给出可直接粘贴的替换稿。

**版本**：v4.0.0（2026-12-15）。`assets/js/data.js` meta、`assets/js/kb.js` META、页面「关于」、`package.json` 以最终实现为准 ⟪PENDING:VERSION_SYNC⟫。

**反馈**：内容为教学用途整理，欢迎 issue 指正西语细节；字体与模型许可见第 9 节。