# 西语教练 · RUTA 西语行纪

> **v4.0.0 · 2026-12-15** ｜ 小语种一带一路学习平台 ｜ 第八届国际青年人工智能大赛 · 人工智能与机器人创新赛（创意组）参赛作品

**把学西语，变成一段从马德里到上海的行纪。** 一本旅行手账式的西语学习站：9 个主题 108 个 A1–A2 核心词、10 段情景对话、12 张语法卡、12 个动词变位训练、316 条内置西语发音，以及一位**在本机运行**的陪练 **Lucía**——由**本地 Qwen 3-4B（llama.cpp）**驱动，**零 API Key、数据不出本机**。

- 官方线上静态站（GitHub Pages）：**https://kleinblue-dev.github.io/spanish-coach/**
- 公网完整体验（Tailscale Funnel 演示桥）：**https://node-1.tail86111e.ts.net:8443/**
- 本机完整版（答辩推荐）：双击 `启动西语教练.cmd` → **http://127.0.0.1:8090/**

> **三种入口的边界**：Pages 是长期可访问的静态站，Lucía 经 `assets/js/config.js` 的 `aiBase` 指向演示桥，桥在线时可用、桥断开时优雅离线；Funnel 是绑定这台演示机的临时桥，**不是 7×24 生产服务**；本机完整版不依赖 Funnel 与公网，断网也能完成全部学习与 AI 陪练。

---

## 创意组快速入口

> **创意组定位**：场景创新优先——不是通用 AI 答疑助手，而是把本地 Qwen 3-4B 放进「西班牙语 × 中拉经贸 × 外贸洽谈 / 港口物流」的可审计学习工作流（76 条案头 + 6 条审计规则 + 检索→装配→生成→审计→落档；零 API Key、可离线）。**评委模式页 [`demo.html`](demo.html)** 汇总 3 分钟现场路线、对比表、证据与兜底。

| 你要找的 | 位置 |
|---|---|
| 创意组作战手册（8 大板块、公平对比、演示方案、Q&A、团队、市场、工作台搭建） | [`docs/CREATIVE-TRACK.md`](docs/CREATIVE-TRACK.md) |
| 18 页答辩 PPT 精确文案 + 讲稿（每页字段化） | [`docs/CREATIVE-DECK-COPY.md`](docs/CREATIVE-DECK-COPY.md) |
| 新答辩 PPT / PDF（RUTA 18 页） | [`deck/西语教练-创意组答辩-v4.pptx`](deck/西语教练-创意组答辩-v4.pptx) · [`deck/西语教练-创意组答辩-v4.pdf`](deck/西语教练-创意组答辩-v4.pdf) · 源 [`deck/index.html`](deck/index.html) |
| **演讲版（比赛现场）**：17 页演讲 PPT/PDF + 10 分钟逐字稿 + 答辩答疑 + 提词卡 | [`deck/西语教练-创意组演讲版-v4.pptx`](deck/西语教练-创意组演讲版-v4.pptx) · [`.pdf`](deck/西语教练-创意组演讲版-v4.pdf) · 源 [`deck/speech.html`](deck/speech.html) ｜ 逐字稿 [`docs/SPEECH-10MIN.md`](docs/SPEECH-10MIN.md)（2,467 字，≈8:34–9:05）· 答疑 [`docs/QA-DEFENSE.md`](docs/QA-DEFENSE.md)（26 问）· 提词卡 [`docs/SPEECH-CUE-CARD.md`](docs/SPEECH-CUE-CARD.md) |
| 评委模式 / 现场演示入口（3 分钟路线） | [`demo.html`](demo.html) · 二维码 `assets/demo-qr.png`（`npm run qr:demo`） |
| 在工作台搭 AI 工作流与知识库（30 分钟闭环 / KB 扩展 / 换垂直） | [`docs/AI-WORKFLOW-KB-GUIDE.md`](docs/AI-WORKFLOW-KB-GUIDE.md) |
| 案头体检 | `npm run kb:lint`（→ `KB OK: 76 entries, 6 audit rules, 0 errors, 0 warnings`） |
| 证据与旧材料替换（旧策划书/旧 PPT/升级说明书） | [`docs/COMPETITION.md`](docs/COMPETITION.md)（§6 证据表 · §8 替换包）· [`docs/COPY-AUDIT.md`](docs/COPY-AUDIT.md) |
| 在线入口 | Pages https://kleinblue-dev.github.io/spanish-coach/ · Funnel https://node-1.tail86111e.ts.net:8443/ · 本机 http://127.0.0.1:8090/ |

> **演讲版（比赛现场）**：17 页 = 18 页答辩版去掉「17 里程碑与下一步」后重排；逐字稿 2,467 字（4.8 字/秒 ≈ 8:34，加点击与停顿约 9:00–9:15，9:05 收尾，留 55 秒缓冲到 10:00），17 节与演讲 deck 一一对应；答疑手册（26 问）与提词卡同口径（**run3–7 = 11/14/14/16/16，最终 run7 16/16**；**363/363 = v4.0 发布验收（commit 0dfbd5a）**；公开仓库、未附 LICENSE，不称“开源”）。

> 演示材料（`demo.html`、`/docs/**`、`/deck/**`）在本机/Funnel 由白名单直接提供，Pages 上同样可访问；源码、脚本、`package.json` 与 `README` 在本地/Funnel 仍 404。仓库是**公开仓库（public）**，当前未附 LICENSE，故不称"开源"；如需开源由团队/指导教师决定并补许可证。

---

## 1. v4.0 新在哪里

v3.1 的「知识库约束的陪练工作流」解决的是"AI 说得准不准"；v4.0 解决另外两件事：**它看起来、读起来是不是一件作品**，以及**评委和用户能不能零门槛地把它跑起来**。

| 方面 | v3.1 | v4.0 |
|---|---|---|
| 定位与艺术指导 | 深蓝渐变 + 金色按钮 + 白圆角卡片 + emoji 图标，一眼"AI 生成感" | **「RUTA · 西语行纪」**：旅行手账 + 中拉通商案头。纸色 `#F2EDE2`、墨色 `#1C1A16`、印泥红、瓷砖蓝、赭金；Fraunces 拉丁衬线 + Noto Serif SC 中文宋体；印刷细线、编号、邮票/印章、票根与页边小注；无渐变、无 emoji 图标、无外链字体 |
| 陪练模型 | 用户自带 API Key，接入智谱 GLM-4-Flash / DeepSeek 等云端服务 | **本地 Qwen3-4B-Instruct-2507**（llama.cpp 推理，127.0.0.1:11435），**零 API Key**、免注册、免充值；**不再有任何云端大模型调用** |
| 上手成本 | 首次使用要先配服务商、密钥、模型名 | 双击 `启动西语教练.cmd`，自动拉起本机模型与站点，浏览器直接打开；没有密钥、服务商、模型名输入项 |
| 离线与隐私 | 无密钥时只有示例对话 | 模型不在线时显示「Lucía 暂时离线」纸卡 + 重试，其余功能完整可用；对话只在本机完成，代理层**不记录对话内容** |
| 陪练界面 | 聊天框 + 知识库折叠条 | Lucía「来信/电报」式对话 + 案头（通商笔记）面板 + 校对注记 + **校对规则演示（固定样例）** + 本地模型状态 |
| 信息架构 | 8 个视图 | 5 个书页式主入口（今日 Hoy / 词册 Vocabulario / 情境 Escenas / 训练场 Práctica / 行囊 Mi equipaje）+ 丝路之窗 Países + Lucía 陪练；桌面侧栏目录、移动底部标签栏 |
| 作品说明与答辩材料 | 旧版策划书/PPT 仍写「自带 API Key / GLM-4-Flash / DeepSeek」 | 本仓库 `docs/COMPETITION.md` 给出 v4.0 评分对齐、演示脚本、评委问答、证据表与**旧材料替换段落**；旧策划书与旧 PPT 文件原样保留，未改动 |

> 旧提案/旧 PPT 中「用户自带 API Key」「GLM-4-Flash 默认 / DeepSeek 一键切换」「母语者录音」「19 个西语国家均已签约」等表述**自 v4.0 起全部作废**。替换口径见 [`docs/COMPETITION.md`](docs/COMPETITION.md) 第 8 节。

---

## 2. 三种打开方式

| 方式 | 地址 | 学习内容 | Lucía（本地 AI） | 说明 |
|---|---|---|---|---|
| **官方线上静态站**（GitHub Pages） | https://kleinblue-dev.github.io/spanish-coach/ | 全部可用 | 演示机与演示桥在线时可用（页面经 `assets/js/config.js` 的 `aiBase` 指向 Funnel）；桥不可达时显示离线 + 重试 | 纯静态托管，长期可访问；学习记录只存本机浏览器 |
| **公网完整体验**（Tailscale Funnel 演示桥） | https://node-1.tail86111e.ts.net:8443/ | 全部可用 | 同源直连本机 Qwen 3-4B | 与本地完整版是同一套应用；**只在演示机与 Funnel 开启时可用**，不是 7×24 生产服务承诺 |
| **本机完整版**（答辩/离线演示推荐） | http://127.0.0.1:8090/ | 全部可用 | 本机 Qwen 3-4B，同源 `/api/chat` | 双击 `启动西语教练.cmd`；断网可用；可现场重启、看日志、复核 |

**三条边界，请评委放心：**

1. **零 API Key**：全站没有密钥、服务商、模型名输入项，不需要注册任何云服务账号，也没有按量计费。
2. **数据与隐私**：学习记录与对话线程只写浏览器 `localStorage`；对话经本机 Node 代理转发给本机 llama.cpp 推理，**不写入服务器日志**，不经过任何第三方大模型服务。在 Pages / Funnel 上，对话经 Tailscale 加密隧道到这台演示机、推理仍在本机完成；演示机不存储对话，学习记录仍在浏览器里。
3. **静态站与完整版是两种体验**：GitHub Pages 上的内容、词册、情境、训练、跟读、丝路之窗、行囊与本地完整版一致；Lucía 的实时生成依赖演示桥在线。离线是正常的降级状态，不是报错。
4. **评委模式 / 现场演示入口**：`demo.html`（Pages `https://kleinblue-dev.github.io/spanish-coach/demo.html`；本机/Funnel `/demo.html`）汇总 3 分钟路线、对比表、证据与兜底；演示材料 `/docs/**`、`/deck/**` 在本地/Funnel/Pages 均可直接访问（源码/脚本/package/README 在本地与 Funnel 仍 404）。

---

## 3. 本机完整版：一键启动

**环境**：Windows 10/11；Node.js（本机在 v24.14 验证；启动脚本提示要求 18+）；本机已放置 Qwen 3-4B 模型与 llama.cpp（默认路径见下，可用环境变量覆盖）。

**一键启动**：双击项目根目录的 **`启动西语教练.cmd`**（或 `启动西语教练.ps1`，支持 `-NoOpen` / `-NoAi`）。实际编排在 `scripts/start-app.mjs`：

1. 调 `scripts/local-ai.mjs start`：`127.0.0.1:11435` 未监听时拉起 `llama-server`（最多等 90 s）；**模型启动失败不阻塞网页**，页面仍会打开，Lucía 显示离线；
2. 检测 `http://127.0.0.1:8090/api/health`；未运行则在后台启动 `node server.mjs`（PID 记在 `logs/server.pid`，日志 `server.log` / `server.err.log`）；
3. 打印本机 / 同一 Wi-Fi / Tailscale 地址，默认打开浏览器（`--no-open` 不打开）。

**手动启动（等价命令）**：

```powershell
npm install                       # 首次：安装 qrcode（本机二维码 /api/qr 用；其余零依赖）
npm run ai:start                  # = node scripts/local-ai.mjs start；11435 已在运行则跳过
npm start                         # = node server.mjs，站点 + AI 代理：http://127.0.0.1:8090/
# 一键编排（等价于双击启动脚本）：node scripts/start-app.mjs [--no-open] [--no-ai]
# 模型：npm run ai:status / npm run ai:stop / npm run ai:restart；日志：node scripts/local-ai.mjs logs
```

`run-server.cmd` 会先确保本机模型启动，再在前台运行 `node server.mjs`（Ctrl+C 停止）。**只跑 `npm start` / `node server.mjs` 不会拉起模型**：站点与全部学习功能正常，Lucía 显示离线并可重试。

**本机模型与引擎（默认路径，可用环境变量覆盖）**：

| 项 | 默认值 |
|---|---|
| 模型 | Qwen3-4B-Instruct-2507，F16 GGUF，约 7.5 GB（`qwen3-4b-instruct-2507-f16.gguf`），8192 上下文（`QWEN_AI_CTX`） |
| 模型目录 | `E:\AI\models\qwen3-4b-es\`（`QWEN_AI_MODEL` 覆盖；服务别名 `qwen3-4b-es`） |
| 推理引擎 | llama.cpp `llama-server.exe`：`E:\AI\bin\llama-qwen4\llama-server.exe`（`QWEN_AI_EXE` 覆盖），仅监听 `127.0.0.1:11435`；GPU 层 `QWEN_AI_NGL=99`、线程 `QWEN_AI_THREADS=8`、额外参数 `QWEN_AI_ARGS` |
| Node 代理 | `server.mjs`，`0.0.0.0:8090`（`PORT` / `HOST` 可改）；`QWEN_BASE_URL` 默认 `http://127.0.0.1:11435`、`QWEN_MODEL` 默认 `qwen3-4b-es`、`QWEN_LABEL` 默认 `Qwen3-4B-Instruct-2507` |
| 对话参数 | QA：`temperature 0.35`、`max_tokens 480`；情景：`temperature 0.55`、`max_tokens 420`（`AI_TEMPERATURE_QA/SCENE`、`AI_MAX_TOKENS_QA/SCENE` 可改）；`top_p 0.9`、`stream:false`、超时 60 s；客户端超时 65 s；history 最近 8 条；格式不合格自动修复 1 次 |
| 安全 / 限流 | 每 IP：公网/代理 20 次/分（`AI_RATE_LIMIT`）、本机回环 120 次/分（`AI_RATE_LIMIT_LOOPBACK`）；并发上限 3（`AI_MAX_CONCURRENCY`）；CORS 白名单含同源、`https://kleinblue-dev.github.io`、Funnel、本机回环，可用 `AI_ALLOWED_ORIGINS` 追加；不用 `*` |

> 模型权重**不在仓库里**（约 7.5 GB）。换一台机器时：安装 [llama.cpp](https://github.com/ggml-org/llama.cpp)，准备 Qwen3-4B-Instruct-2507 的 GGUF，再用上表环境变量指向自己的路径即可。默认路径只是本机演示机的约定。
>
> 模型许可：Qwen3-4B-Instruct-2507 以 **Apache-2.0** 发布（见 Hugging Face 模型卡）；本项目只调用、不改动、不重新分发权重。

**手机上体验本机版**：电脑与手机同一 Wi-Fi，打开启动脚本打印的局域网地址（或「行囊 → 分享」里的二维码）；需要外网访问时用 Funnel 演示桥。手机只作为浏览器，推理仍在电脑上完成。

---

## 4. Lucía · 本地陪练

Lucía 不是"AI 机器人"，是这本行纪里的**本地陪练 / 学习顾问**：外贸客户、港口客服与学习答疑，都由本机 Qwen 3-4B 扮演。

**入口**：今日页「同行 · Lucía」卡；情境页「请 Lucía 陪练」；行囊页「本地模型 · Lucía」；演示直达链接 `/?kb=1#/chat/trade`（情景模式 + 自动展开案头）与 `#/chat/qa`（学习答疑）。

**两种模式，两种固定结构：**

| 模式 | Lucía 扮演 | 输出结构 | 适合 |
|---|---|---|---|
| 情景陪练 `#/chat/<sceneId>` | 场景里的对方（如「外贸洽谈」的智利采购商；由当前场景的 A 台词开场，下方给 3 条 B 台词供点选） | `【回应】` 简单西语（1–2 句，≤15 词）＋`【中文】`翻译＋`【点评】`只点评学习者最后一条 | 外贸洽谈、港口物流及其他场景的开口练习 |
| 学习答疑 `#/chat/qa` | 学习顾问；中文为主，必要时给简单西语例句 | `【回应】`结论＋`【例句】`＋`【提示】` | FOB / CIF、清关单据、信用证、café 复数、ser/estar 等 |

**界面上的四件"证据"：**

1. **案头 · 通商笔记**：折叠面板显示本轮命中条目（类别、中文、西语、要点、BM25 分数）与五步工作流。演示时加 `?kb=1` 自动展开。命中素材直接驱动回答，不是装饰。
2. **校对注记与「校对规则演示」**：生成后由规则库比对已登记的错译/事实错误，命中就在回复下标出「错误说法 → 应为…」——这一层是**规则**，不是模型自省；案头面板底部的**校对规则演示**用一段固定错例（把 FOB 说成"自由装卸"、CIF 风险在目的港、沿用"越过船舷"）跑一遍审计，**不调用模型、不消耗额度**，便于现场单独看规则本身。提示词已要求模型先纠正错误前提，所以正常回答通常不会带注记；审计是兜底，不是每答必出。
3. **本地模型状态**：`本地模型 · 在线` / `本地模型 · 离线`。离线时显示纸卡说明（本机运行 `启动西语教练` 或 `node server.mjs`；线上经演示桥连接、桥不可达时稍后重试）与「重试连接」，不弹错误框、不索要 API Key。
4. **学习落档**：对话轮次、命中条目的对话、纠正次数写入本机学习档案；行囊页的「学习档案」显示跟读/陪练统计与案头统计。

**它做什么、不做什么：**

- 做：扮演角色推进对话、把命中术语用对、给简短点评、答疑时先结论后解释、不确定时明说"建议以教材/正式合同为准"、对超出西语学习范围的请求一句话带回。
- 不做：不负责事实的最终定义（术语以案头条目与审计为准）、不保证 100% 准确、不替代教师、不收集或上传学习数据、不调用任何第三方模型。
- 页脚固定提示：回答由本地模型生成，经贸术语以案头知识库与校对为准；重要决策请以正式合同/教材为准。

---

## 5. 知识工作流：检索 → 装配 → 生成 → 审计 → 落档

```
你输入（西语或中文）
  │
  ├─ ① 检索  案头 76 条中拉经贸条目 → 浏览器端 BM25 top-5（k=5）
  │           （k1=1.5，b=0.75；术语标签命中 +1.6；当前场景偏置 +0.8；重要度微调；
  │            同类≤2 条、同词头去重；FOB/CIF 等术语对强制召回；停用词过滤）
  ├─ ② 装配  命中条目的西语说法 + 中文释义 + 要点写入 system prompt，作为术语与事实硬约束；
  │           同时注入角色、场景参考台词、输出格式与"不得改写术语"等规则
  ├─ ③ 生成  本机 Qwen3-4B-Instruct-2507（llama.cpp）按固定结构输出；格式不合格自动修复 1 次
  ├─ ④ 审计  规则库比对已登记的错译/事实错误，命中即在回复下加「校对注记」
  │           （6 条：5 条事实/译名 + 1 条术语 avoid；宁可少报、不误报）
  └─ ⑤ 落档  对话轮次、命中条目、纠正次数 → 浏览器 localStorage → 行囊学习档案
```

**一句话分工**：知识库负责"**说什么才对**"，模型负责"**怎么说得自然**"，规则负责"**说错了要抓出来**"。

**案头（知识库）**：`assets/js/kb.js`，共 **76 条**，分 5 类——术语 42 / 话术 12 / 贸易条款 6 / 国家经贸 8 / 纠错规则 8。来源：Incoterms 2020 公开释义、海关申报常用西语、外贸函电与展会谈判语料改写、中拉经贸公开报道、A1–A2 教学大纲与真实错例，由团队逐条整理、指导教师审校。

**审计规则（6 条，最终版）**：① FOB 误写为"自由装卸"；② CIF 风险到目的港；③ FOB 风险到目的港；④ 沿用"越过船舷"旧表述；⑤ CIF/FOB 卖方负责进口清关；⑥ `cotización de precio` → `cotización`。每条都带否定/纠正语境守卫（写"不是自由装卸""只说明费用，不等于风险到岸"不会误标）。**费用承担与出口报关类 3 条规则因容易误伤正确表述，被主动移除**，改由案头与提示词约束——审计宁可少报，不误报；没命中不代表回答一定正确。

**为什么用 BM25 而不是向量库**：76 条规模下关键词检索 + 标签/场景加权已经够准，而且零嵌入费用、零上传、分数可解释（BM25 分数直接显示在案头面板上）；规模超过约 500 条再考虑向量检索，升级路径在 `docs/COMPETITION.md` 里写明。

**怎么扩容**：在 `kb.js` 的 `ENTRIES` 追加条目（同 `id` 覆盖）→ 跑校验与检索抽检 → 刷新即生效；条目数、面板计数、提示词都动态读取 `ES_KB.size`，不需要改 UI。

**想自己加条目、加审计规则，或把这套工作流换到别的垂直领域？** 见 [`docs/AI-WORKFLOW-KB-GUIDE.md`](docs/AI-WORKFLOW-KB-GUIDE.md)；改完先跑 `node scripts/kb-lint.mjs`（`npm run kb:lint`）再跑 `node scripts/eval-ai.mjs`。

**为什么需要这条工作流（实测对照）**：把同一道 FOB/CIF 问题**不带系统提示、不带案头**直接丢给 4B 模型（裸调，非产品路径），它会答"风险在货物越过船舷时转移""CIF 是目的港交货"，还夹带 Markdown 表格与 emoji（QA 基线：`E:\Games\_tmp\qa-v4\logs\ai-baseline.log`，约 6.2 s/题）；走产品链路（案头 + 系统提示 + 格式约束 + 审计）后回答正确。这条对照是工作流存在的直接理由，也写在 `docs/COMPETITION.md` 第 6 节证据表第 8 行。

---

## 6. 内容与功能地图

| 书页 | 路由 | 内容与功能 |
|---|---|---|
| 01 今日 · Hoy | `#/today` | 封面式问候与今日行程（3 项任务：认识 10 个词 / 1 轮测验 / 听 1 段对话）、今日一句（可朗读）、同行 Lucía、章节索引、Lucía 手记、连续打卡印章 |
| 02 词册 · Vocabulario | `#/vocab`（含闪卡；`#/flash` 非独立路由，会回落到今日） | 9 个主题 108 个 A1–A2 核心词；SM-2 自适应调度（每词独立 EF 1.3–2.8，答对间隔增长上限 120 天，答错重置）；闪卡（翻面、朗读单词/例句、「还不熟 / 记住了」）；结算 |
| 03 情境 · Escenas | `#/scenes`、`#/scene/:id` | 10 段情景对话共 62 句：咖啡店、机场值机、酒店入住、餐厅点餐、问路、购物试衣、看病、认识新朋友、**外贸洽谈**、**港口物流**；逐句点读、整段连播、隐藏中文、角色扮演、请 Lucía 陪练 |
| 04 训练场 · Práctica | `#/drill`、`#/quiz/:kind`、`#/grammar`、`#/speech` | 4 种测验（听力选义 / 西→中 / 中→西 / 动词变位，共 12 动词 24 题）；12 张语法卡；跟读评测（浏览器语音识别 + 归一化编辑距离 0–100 分 + 词级 LCS 红绿标记，75 分达标；不支持的浏览器降级为听读自评） |
| 05 行囊 · Mi equipaje | `#/me` | 旅人档案与打卡热力图（28 天）；学习账簿与弱词榜；学习档案（跟读/陪练/案头统计）；**本地模型 · Lucía** 状态卡与检测连接；设置（语速、默认隐藏中文、语音试听）；分享与二维码（本机 `/api/qr`，线上静态 `assets/pages-qr.png`）；声音自检；关于与评审速览；清空数据（两次确认） |
| 丝路之窗 · Países | `#/silk` | **西语区 8 国精选**：西班牙、墨西哥、阿根廷、智利、秘鲁、哥伦比亚、厄瓜多尔、巴拿马；国家二字代码印章（ES/MX/AR/CL/PE/CO/EC/PA）+ 西语国名 + 经贸短句（可朗读）＋中文；表述用"拉美多个西语国家已同中国签署共建「一带一路」合作文件" |
| Lucía · 本地陪练 | `#/chat/:sceneId`、`#/chat/qa` | 情景陪练 / 学习答疑、案头面板、校对注记、校对规则演示（固定样例）、本地模型状态、离线卡片、历史线程隔离 |

**内容规模（`node scripts/validate-data.cjs` 输出）**：9 单元 / 108 词 / 10 场景 / 62 句对白 / 12 语法 / 12 动词 / 24 道变位题 / 20 常用短语 / 10 格言 / 10 条提示 / **316 条音频**。

**316 条内置西语发音**：108 词 + 108 例句 + 61 句对话（62 句场景对白中有 1 句复用例句录音）+ 8 条国家文化句 + 10 条格言 + 20 条常用短语 + 1 条声音自检句，共 316 个 MP3（4,580,496 字节，约 4.4 MiB），用 Edge 神经网络语音 `es-ES-ElviraNeural` 预生成；**运行时优先播放内置发音**，不依赖手机语音包，微信内置浏览器/无 TTS 的安卓机也能出声；系统 TTS 仅作兜底。音频是合成发音，不是真人录音。

**其它**：PWA manifest 与图标（可添加到主屏幕；无 Service Worker，不宣称离线缓存）；无外部 CDN、无外链字体、无外链图片，运行时 0 外部请求；桌面侧栏 + 移动底部标签栏；WCAG AA 对比度目标、键盘焦点、`prefers-reduced-motion`；`og-cover.png` 用于分享卡片。

---

## 7. 验证与评测

> 命令都在项目根目录执行；完整证据表见 [`docs/COMPETITION.md`](docs/COMPETITION.md) 第 6 节，审校记录见 [`docs/COPY-AUDIT.md`](docs/COPY-AUDIT.md)。

```powershell
# 1) 内容与音频自检
node scripts/validate-data.cjs            # 或 npm run validate
node scripts/kb-lint.mjs                  # 或 npm run kb:lint；只读体检 KB（条数/ID/类别/审计规则/固定样例/零误报），不改运行时

# 2) 语法检查
node --check server.mjs
node --check assets/js/app.js
node --check assets/js/ai.js
node --check assets/js/kb.js
node --check assets/js/data.js
node --check assets/js/audio-map.js
node --check scripts/local-ai.mjs
node --check scripts/start-app.mjs
node --check scripts/eval-ai.mjs

# 3) 本地 AI 评测（16 题固定题库；真实链路 ES_AI.ask → /api/chat → llama-server）
node scripts/eval-ai.mjs                  # 或 npm run eval:ai；默认输出 <项目>/_ai-eval/eval-ai-report.md / eval-ai-raw.json；本仓库证据用 --out=E:\Games\_tmp\ai 生成
# 参数：--base=http://127.0.0.1:8090  --out=<证据目录>  --only=<id>  --help

# 4) 规则审计固定样例（3 命中 + 1 无误报；不调用模型）
node -e "global.window=global;require('./assets/js/kb.js');const k=globalThis.ES_KB;const ss=['FOB 就是自由装卸','CIF 的风险在目的港转移','风险在货物越过船舷时转移','FOB 不是自由装卸，CIF 风险在装运港货物装上船时转移，不是到目的港'];for(const s of ss){const a=k.audit(s);console.log('['+(a.length?a.map(x=>x.id).join(','):'无注记')+'] '+s);}"
```

**v4.0 发布前验证记录（2026-12-15）**

| 项目 | 结果 | 证据 |
|---|---|---|
| 内容校验 | 通过：9 单元 / 108 词 / 10 场景 / 62 句 / 12 语法 / 12 动词 / 24 题 / 20 短语 / 10 格言 / 10 提示；`audioMapped 316 = audioFiles 316`；`errors: []` | `node scripts/validate-data.cjs`（20:0x 复跑） |
| 音频 | 316 个 MP3、合计 4,580,496 字节（约 4.4 MiB）；316/316 通过 MPEG 帧头检查、0 坏帧；映射与磁盘一一对应 | 本机扫描；v3.1 QA 316/316 HTTP/长度校验；v4 独立 QA 流程与视觉审计（见下） |
| 案头与审计 | 76 条（42/12/6/8/8）；6 条审计规则（5 条事实/译名 + 1 条术语 avoid）；检索单元 6/6；审计单元：错句 9/9 命中、正确句 30/30 零误报、固定样例 3/3 | `eval-ai.mjs` 报告（2026-12-15 20:03，run7，prompt 4.5）；`audit-test*.cjs` |
| 本地 AI 评测 | **最终运行 16/16 通过**（QA 14/14、情景 2/2；prompt 4.5；2026-12-15 20:03）；检索 6/6；审计 9/9 错句命中、30/30 正确句零误报、固定样例 3/3；延迟中位 1.69 s、p95/最大 4.11 s（服务端中位 1.63 s）；0 题截断、2 题触发格式修复。**run3–6 为 11/16、14/16、14/16、16/16**（4B 抽样/检查器波动），未过项随采样变化（FOB/CFR 中文名偶有省略、买方收束话轮未提问、FOB 费用题未展开风险句、错误前提未按字面纠正）——均非事实/安全错误，属 4B 风格与检查器波动 | `E:\Games\_tmp\ai\eval-ai-report.md`、`eval-ai-raw.json`（20:03，prompt 4.5）；`E:\Games\_tmp\qa-v4\logs\ai-baseline.log`（裸调对照） |
| 独立 QA（视觉与流程） | 视觉审计 51 次运行（17 路由 × 1440/390/320）：0 横向溢出、0 截断、0 控制台/页面错误、0 失败或外部请求、0 破图、0 对比度/触控问题（修复后）；核心流程 14/14 通过（在线情景/答疑、案头/线程、离线/错误重试、排队；其中 1 项聊天事实检查的 regex 误报修复后复测）；AI 风格检查残余记录在 QA 报告；**不声称"AI 检查全部通过"** | `E:\Games\_tmp\qa-v4\REPORT.md`（local-qa 最终报告）；`visual-audit-new.json`、`flows-report.json` |
| 线上 / 演示桥 | Funnel `https://node-1.tail86111e.ts.net:8443/` 服务 v4 首页、`/api/ai/status` 在线；来自 Pages 来源的 CORS 与 `POST /api/chat` 200（ACAO 正确）；`https://evil.example` → 403；`/server.mjs`、`/README.md`、`/package.json`、`/scripts/*` → 404；Funnel smoke 通过；Pages v4.0 已发布，最终独立验收见 site-qa 记录 | 20:1x 实测；site-qa 记录 |
| 裸调 4B 对照 | 不带系统提示/案头直接问 FOB/CIF：答"越过装运港船舷""CIF 目的港交货"，夹带 Markdown 表格/emoji，约 6.2 s/题；走产品链路后回答正确（上表） | QA `ai-baseline.log` / `ai-baseline.json`；`E:\Games\_tmp\lead\ai-live-test*.cjs` |

**已复核的关键事实**（截至 v4.0.0）：

- 模型：`/v1/models` 返回 `qwen3-4b-es`（4.02B 参数、F16、8192 上下文）；`/api/ai/status` 在线；`/api/chat` 真实问答经 `ai.js` 走通（见上表）。应用没有任何 API Key 输入项或云端模型调用。
- 隐私：`/api/chat` 日志只记 mode/耗时/tokens/finish，不记对话内容；学习数据只写 `localStorage`。
- 旧 79 例语音算法实验（37/37 定位、精确率 100%、召回 78.7%）是 **v3.1 的算法证据**；v4.0 未重跑该实验（算法未改动、评分逻辑保留），也不代表 AI 生成质量或学习效果。
- 已知残余：4B 的点评/建议句偶有主观措辞或"张冠李戴"、错误前提题可能不按检查器字面纠正；QA 的风格类检查仍有残余（否定正则、中文名省略、"须问句"、离题建议措辞等）——都写在 `docs/COMPETITION.md` 第 9 节与 `docs/COPY-AUDIT.md` 第 5 节，不藏在"全通过"里。

---

## 8. 架构与文件地图

```
浏览器（SPA，原生 JS，无框架、无构建步骤）
  │  Hash 路由：today / vocab / scenes / scene/:id / drill / quiz/:kind /
  │              grammar / speech / silk / me / chat/:sceneId / chat/qa
  │  直接读取：data.js（内容）· kb.js（案头 + BM25 + audit）· ai.js（ES_AI 客户端）
  │  学习数据：localStorage（escoach.v1，不落服务器）
  ▼  同源 POST /api/chat  ·  GET /api/ai/status（Pages 上经 config.js 的 aiBase → Funnel）
本机 Node 代理（server.mjs，0.0.0.0:8090，无框架）
  │  白名单仅暴露 index.html / assets/** / manifest.webmanifest / demo.html / docs/** / deck/**
  │  + /api/health、/api/qr、/api/ai/status、/api/chat（源码/脚本/package/README 仍 404）
  │  /api/chat：messages 数组、最近 10 条、单条 ≤2000 字、system ≤8000 字、总长 ≤28000 字；
  │  限流（公网 20/分、回环 120/分）、并发 3、超时 60 s；不记录对话内容；错误映射为 JSON
  ▼  http://127.0.0.1:11435/v1/chat/completions（仅本机回环）
llama.cpp llama-server（仅 127.0.0.1:11435）→ Qwen3-4B-Instruct-2507 F16 GGUF
```

**静态站（GitHub Pages）**：同一套前端文件原样托管；`assets/js/config.js` 的 `aiBase` 指向演示桥（Funnel）。没有演示桥时 `/api/*` 不可达，Lucía 进入离线状态；其余功能全部静态可用。

**文件地图**：

| 路径 | 作用 |
|---|---|
| `index.html` | 应用外壳：rail / masthead / `#view` / 底部 tabbar / toast；本地字体与样式、JS 加载顺序（audio-map → data → kb → config → ai → app） |
| `demo.html` | 评委模式 / 现场演示入口：3 分钟路线、对比表、工作流、证据、兜底与问答；纯静态，可离线打开；二维码 `assets/demo-qr.png`（`npm run qr:demo`） |
| `deck/` | 创意组答辩材料：`index.html`（RUTA 18 页源）、`西语教练-创意组答辩-v4.pptx` / `.pdf`、`README.md`（重建说明）、`assets/`、`slides/`（18 页 PNG）；可重建 |
| `assets/css/app.css`、`assets/css/fonts.css` | 「RUTA」视觉系统：纸/墨/印泥红/瓷砖蓝/赭金、印刷排版、响应式；本地 @font-face |
| `assets/fonts/` | Fraunces 5 个 woff2（400/600/700 + 400/600 italic）；Noto Serif SC 3 个 woff2（400/600/700 子集）；两份 OFL 许可 |
| `assets/img/` | 自绘 SVG：sprite（图标）、logo-mark、route-map、lucia-seal、pattern-azulejo；`og-cover.png`（分享封面）；`README.md`（设计说明/许可）；无外部图片 |
| `assets/js/data.js` | 内容数据层：词、例句、场景、国家卡片、语法、动词变位、短语、格言、提示；meta 4.0.0 |
| `assets/js/audio-map.js` | 西语文本 → 内置 MP3 映射（316 条），由生成脚本产出 |
| `assets/js/kb.js` | 案头：76 条知识条目 + BM25 检索 + 提示装配片段 + 生成后审计（6 条规则） + 工作流定义 |
| `assets/js/ai.js` | `window.ES_AI`：`status()` / `retrieve()` / `ask()` / `audit()` / `setBase()`；两模式系统提示、格式校验与一次修复、`onHits` 回调、错误归一化；不保存任何密钥 |
| `assets/js/config.js` | 部署配置：`aiBase = https://node-1.tail86111e.ts.net:8443`（仅线上静态站使用；同源/本机自动走 `/api`） |
| `assets/js/app.js` | 路由、视图、全部交互（SM-2、测验、TTS、跟读、分享、二维码、声音自检、设置、聊天接线）、案头面板、校对注记、校对规则演示（固定样例）、落档 |
| `assets/audio/` | 316 条内置西语发音 MP3 |
| `assets/icons/`、`assets/pages-qr.png`、`manifest.webmanifest` | PWA 图标（192/512/180）、线上静态二维码、PWA 清单 |
| `server.mjs` | 零框架本机服务器 + 白名单静态托管 + `/api/health`、`/api/qr`、`/api/ai/status`、`/api/chat` |
| `scripts/local-ai.mjs` | 本机模型管理：`start` / `stop` / `restart` / `status` / `logs`（检测 11435、拉起 llama-server、等待 ≤90 s、PID/日志、只监听本机） |
| `scripts/start-app.mjs` | 一键启动编排：拉起模型（失败不阻塞）→ 确保 8090 → 打印地址 → 打开浏览器；`--no-open` / `--no-ai` |
| `scripts/eval-ai.mjs` | 本地 AI 评测：16 题固定题库 + 检索/审计单元；输出 `eval-ai-report.md` / `eval-ai-raw.json`（默认 `<项目>/_ai-eval/`；本仓库证据用 `--out` 指定） |
| `scripts/kb-lint.mjs` | 案头只读体检：条目/ID/类别/计数/审计规则/事实哨兵/固定样例与 FOB-CIF 召回自检（`--json` 可机读；`npm run kb:lint`） |
| `scripts/make-demo-qr.mjs` | 生成 `assets/demo-qr.png`（QR → Pages `/demo.html`；`npm run qr:demo`） |
| `scripts/validate-data.cjs` | 内容结构、变位答案与音频覆盖自检 |
| `scripts/generate-audio.cjs` | 重建 316 条发音（`npm i -D msedge-tts`，联网，仅构建期） |
| `scripts/make-qr.mjs` | 生成局域网/本机访问二维码 |
| `启动西语教练.cmd` / `.ps1` | 一键启动：`scripts/start-app.mjs`（模型未运行则拉起；站点未运行则后台启动；默认打开浏览器；ps1 支持 `-NoOpen` / `-NoAi`） |
| `run-server.cmd` | 先确保本机模型启动，再在前台运行 `node server.mjs`（不打开浏览器） |
| `package.json` | v4.0.0；脚本：`start`（仅 server）、`start:full`（start-app）、`ai:start/stop/restart/status`、`eval:ai`、`kb:lint`、`qr`、`qr:demo`、`validate` |
| `logs/`（运行时生成，不随仓库） | `server.pid`、`server.log`、`server.err.log`、`llama-server.log` / `.err` / `.pid` |
| `docs/COMPETITION.md` | v4.0 作品说明、评分口径对齐、演示脚本、评委问答、证据表、旧材料替换段落与旧 17 页 PPT 逐页更新表 |
| `docs/COPY-AUDIT.md` | 文案与西语审校记录（问题、位置、处理结果） |
| `docs/CREATIVE-TRACK.md` | 创意组作战手册：定位/8 板块/公平对比/工作流·KB·模型深潜/演示方案（本地优先+离线兜底）/Q&A/团队证据链/里程碑/市场与社会价值/工作台搭建 |
| `docs/CREATIVE-DECK-COPY.md` | 18 页答辩 PPT 精确文案（眉题/主标题/金句/要点/关键数字/视觉/讲稿）+ 8 分钟压缩方案 + 占位清单 |
| `docs/AI-WORKFLOW-KB-GUIDE.md` | 工作台 AI 工作流 + 知识库搭建指南：真实栈全景、30 分钟闭环、KB schema 与新增条目/审计规则示例、检索与强制召回、提示词 4.5 与确定性守卫、模型选择、评测与波动、换垂直复制、常见坑、可复跑命令与证据路径 |

**仓库规模（v4.0 发布验收时点）**：365 个受版本管理文件 = 363 个可部署文件 + `.gitignore` + `.nojekyll`；可部署文件合计 6,511,584 B ≈ 6.21 MB；其中 316 个 MP3（4,580,496 B）、10 个字体文件、7 个图片 + `assets/img/README.md`、3 个图标、3 份 docs、6 个脚本等；核心代码约 7,900 行（app.js 2,547、ai.js 660、kb.js 466、app.css 1,449、server 605、scripts 约 1,166 等）；不含 `node_modules`、日志与约 7.5 GB 的模型权重。**本轮新增创意组材料（`docs/CREATIVE-*`、`docs/AI-WORKFLOW-KB-GUIDE.md`、`deck/`、`demo.html`）后文件数会增加，以 deployer/site-qa 最终验收为准。**

---

## 9. 字体、素材与许可

- **Fraunces**（拉丁展示 / 西语词 / 大数字 / 引语）：5 个本地 woff2（400/600/700 + 400/600 italic，latin 子集覆盖西语重音与 ¿¡ñ）；SIL Open Font License 1.1，许可全文见 `assets/fonts/LICENSE-Fraunces-OFL.txt`。
- **Noto Serif SC**（中文标题/引语）：3 个本地 woff2（400/600/700，按用字子集构建）；SIL Open Font License 1.1，许可全文见 `assets/fonts/LICENSE-NotoSerifSC-OFL.txt`。
- **图标与插画**（`assets/img/`）：本项目自绘 SVG（sprite / logo-mark / route-map / lucia-seal / pattern-azulejo）；`og-cover.png` 为自绘分享封面；无第三方图标库/图片。
- **西语发音**：Edge 神经网络语音 `es-ES-ElviraNeural` 预生成的 MP3（构建期生成，运行时不联网）；仅用于教学朗读；不是真人录音。
- **Qwen3-4B-Instruct-2507**：Apache-2.0（模型权重不随仓库分发，以官方模型卡为准）。
- **llama.cpp**：MIT；**qrcode**（仅本机二维码）：MIT。
- **代码**：项目自研，无前端框架、无构建链、无外部 CDN。

---

## 10. 已知限制与诚实边界

- **本地 AI 不是"开箱即用"到任何设备**：完整版需要一台装有 Node.js、llama.cpp 与约 7.5 GB Qwen 3-4B 模型的电脑（本机演示机已验证）；手机/平板只是浏览器，推理在电脑上。GitHub Pages 上的 Lucía 依赖演示桥在线，桥不可用时离线是预期行为；Funnel 不是 7×24 服务。
- **4B 模型的能力边界**：小参数模型在复杂推理、长对话一致性、冷门事实与中文长文上会出错，输出也有抽样波动。**已观察到**：裸调（无案头/提示）会把 CIF 风险说成"越过船舷/到目的港"、把 FOB 译成"自由装卸"；产品链路（案头 + 系统提示 + 格式约束 + 审计）已修正这些问题，但仍有残余：最终运行 16/16，但 run3–6 出现 11/16、14/16、14/16、16/16（风格/完备性波动）；情景点评/建议句偶有主观措辞或张冠李戴；错误前提题偶尔不按检查器期望的字面纠正；中文名偶有省略。本项目的应对是"知识库 + 固定格式 + 规则审计 + 页脚提示"，不是保证不出错；重要决策以正式合同/教材为准。
- **4B 风格残余（独立 QA 记录）**：回答长度偶偏离 280–360 字目标（实测 149–268 字）、偶有无关例句（如把 Soy proveedor. 附在 FOB 回答后）、偶有“三者相同”未点名 CFR、第二轮买方回应偶忽略折扣问题；均非事实/安全错误，已记录于 QA 报告。
- **审计是 6 条保守规则，宁可少报、不误报**：只覆盖 FOB 误写"自由装卸"、CIF/FOB 风险到目的港、越过船舷旧表述、CIF/FOB 卖方负责进口清关、cotización de precio；费用承担/出口报关类 3 条因易误伤正确表述被主动移除，由案头与提示词约束。没命中不代表回答正确；正确表述不会被误标。
- **评测规模与独立性**：AI 评测是团队自建的 16 题固定题库，不是第三方评测；最终运行 16/16（run7），但 run3–6 为 11/16、14/16、14/16、16/16 且未过项不同（风格/检查器波动），结论只说明"在这些题上通过/未过"，不外推到所有问题。QA 对 AI 输出的风格类检查仍有残余（否定正则、中文名省略、须问句、离题建议措辞等），已在审校记录中如实列出。
- **语音评测**：79 例离线实验是 v3.1 的算法证据，**v4.0 未重跑**（算法未改动、评分逻辑保留），也不代表学习效果；识别依赖浏览器 Web Speech（Chrome / Edge 桌面与安卓表现较好；iOS Safari 支持有限，可能需要联网），不支持时降级为听读自评；识别由浏览器/系统语音服务提供（可能联网调用厂商服务），评分与词级对齐在浏览器完成，录音不上传到本项目服务器。真实麦克风、微信内置浏览器/真机语音链路与 PWA 安装未在本次 v4 QA 中完整实测。
- **音频是合成的**：316 条发音来自神经网络 TTS（es-ES），不是真人录音；拉美口音差异只在内容与提示里说明，不提供多口音音频。
- **没有账号与云同步**：学习记录只在当前浏览器 `localStorage`；清浏览器数据即丢失；换设备/换浏览器不自动同步。
- **无 Service Worker**：不宣称"离线可用 Web App"；断网时本机完整版可继续使用（服务与模型都在本机），静态站刷新需网络。
- **内容规模**：A1–A2、108 词、10 场景、76 条案头；不是完整课程体系，也不替代系统教材；西语内容由团队 + 指导教师审校，未声称母语者/行业专家逐条终审；FOB/CIF/CFR 按 Incoterms 2020 口径校正。
- **平台**：一键启动脚本按 Windows 编写；macOS/Linux 请用第 3 节的手动命令（Node + llama.cpp 本身跨平台，脚本未在非 Windows 验证）。
- **演示桥不是生产服务**：Funnel 绑定演示机与 Tailscale，随时可能关闭；不承诺可用性 SLA，不存储用户数据/对话；未做专业安全加固/渗透测试。
- **学习效果**：未做对照实验，不声称提分或留存提升。

---

## 11. 文档与版本

| 文档 | 内容 |
|---|---|
| [`docs/COMPETITION.md`](docs/COMPETITION.md) | 作品说明与答辩手册：一句话/30 秒/3 分钟讲法、评分口径对齐、v3.1→v4.0 变更、2–3 分钟与 5–8 分钟现场演示脚本、评委问答、证据表、诚实边界、**旧策划书/旧 PPT 替换段落与逐页更新表** |
| [`docs/COPY-AUDIT.md`](docs/COPY-AUDIT.md) | 文案与西语审校记录：审校范围、关键事实核对表、问题清单（文件:行 → 修正 → 状态）、未关闭事项与复跑命令 |
| [`docs/CREATIVE-TRACK.md`](docs/CREATIVE-TRACK.md) | 创意组作战手册：为什么不是通用 AI 助手、8 大板块、公平对比、工作流/KB/模型深潜、3/5/8 分钟演示（本地优先+离线兜底）、10+ 评委问答、团队证据链、里程碑、市场/社会价值、**在当前工作台搭建 AI 工作流与知识库** |
| [`docs/CREATIVE-DECK-COPY.md`](docs/CREATIVE-DECK-COPY.md) | 18 页答辩 PPT 精确文案（每页：眉题/主标题/副标题·金句/要点/关键数字/视觉/讲稿）+ 8 分钟压缩方案 + 占位符清单 |
| [`docs/AI-WORKFLOW-KB-GUIDE.md`](docs/AI-WORKFLOW-KB-GUIDE.md) | 工作台 AI 工作流 + 知识库搭建指南（30 分钟闭环、KB schema、新增条目/审计规则示例、检索、提示词 4.5、模型选择、评测、换垂直、常见坑、命令与证据） |
| [`demo.html`](demo.html) · [`deck/index.html`](deck/index.html) | 评委模式/现场演示入口；新答辩 PPT/PDF（`deck/西语教练-创意组答辩-v4.pptx` / `.pdf`）与 18 页源；说明见 `deck/README.md` |
| [`docs/SPEECH-10MIN.md`](docs/SPEECH-10MIN.md) · [`docs/QA-DEFENSE.md`](docs/QA-DEFENSE.md) · [`docs/SPEECH-CUE-CARD.md`](docs/SPEECH-CUE-CARD.md) | 演讲版三件套：10 分钟逐字稿（17 节、2,467 字、≈8:34–9:05，留 55 秒缓冲）、现场答疑手册（26 问）、一页提词卡；配套 [`deck/西语教练-创意组演讲版-v4.pptx`](deck/西语教练-创意组演讲版-v4.pptx) / [`.pdf`](deck/西语教练-创意组演讲版-v4.pdf)（17 页）与源 [`deck/speech.html`](deck/speech.html) |

**仓库性质**：本仓库是**公开仓库（public）**，当前未附 LICENSE，因此不称"开源"；如需开源，由团队/指导教师决定并补充许可证。

**旧版材料**（工作区 `output/chuangyishu-iyaic/`，未随仓库分发）：`创意组升级说明书.md`、`stage1/final_draft.md`、`stage3/项目创意计划书-…docx`、`deck/西语教练-创意组答辩.pptx` 为 v3.1 及更早存档，**未改动**；其中涉及 API Key / GLM / DeepSeek / 270 条 / 19 国的段落已由 `docs/COMPETITION.md` 第 8 节给出可直接粘贴的替换稿与逐页更新表。

**版本**：v4.0.0（2026-12-15）。`assets/js/data.js` meta、`assets/js/kb.js` META、`assets/js/ai.js`、`assets/js/config.js`、`package.json`、`/api/health` 与关于页均为 4.0.0 / 2026-12-15。

**反馈**：内容为教学用途整理，欢迎 issue 指正西语细节；字体与模型许可见第 9 节。