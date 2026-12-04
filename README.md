# 西语教练 · Español Coach

手机端西语学习站（纯前端、零框架、零 CDN）：96 个 A1–A2 核心词间隔复习、8 段真实情景对话、4 种测验模式、12 张语法卡、连续打卡热力图。

## 在线打开（微信 / QQ 可直接发给别人）

**https://kleinblue-dev.github.io/spanish-coach/**

- **发音不依赖手机语音包**：内置 270 条西语 MP3（96 词 + 96 例句 + 48 对话句 + 10 格言 + 20 短语 + 1 自检句，共 3.5 MB），用 Edge 神经网络语音 `es-ES-ElviraNeural` 预生成，微信内置浏览器/无 TTS 的安卓机也能出声；系统 TTS 仅作兜底。
- **声音自检**：「我的 → 声音自检 → 开始自检」，显示环境、内置录音条数、系统语音列表，并实测播放后给出排查步骤。
- 手机端适配：320–430px 各尺寸 + 横屏已逐档验收；支持「添加到主屏幕」（iOS apple-touch-icon + Android PWA 图标）。
- 分享：「我的」页「分享给朋友」按钮（系统分享面板 / 复制链接兜底）。
- 数据只保存在浏览器 localStorage，不上传服务器。

## 本机完整版（含 Node 服务器 + 扫码）

```powershell
npm install
node server.mjs        # http://127.0.0.1:8090/，手机同一 Wi-Fi 可扫码访问
```

- `server.mjs`：零框架静态服务器（白名单只暴露前端资源，`/api/health`、`/api/qr`）
- `scripts/validate-data.cjs`：内容结构与变位答案自检
- `scripts/make-qr.mjs`：生成本机/局域网/Tailscale 访问二维码
- `scripts/generate-audio.cjs`：重新生成发音 MP3（`npm i -D msedge-tts`，联网）

内容为教学用途整理，欢迎 issue 指正西语细节。
