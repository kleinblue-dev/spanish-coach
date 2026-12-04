# 西语教练 · Español Coach

手机端西语学习站（纯前端、零框架、零 CDN）：96 个 A1–A2 核心词间隔复习、8 段真实情景对话、4 种测验模式、12 张语法卡、连续打卡热力图。

## 在线打开（微信 / QQ 可直接发给别人）

**https://kleinblue-dev.github.io/spanish-coach/**

- 手机端适配：320–430px 各尺寸 + 横屏已逐档验收；支持「添加到主屏幕」（含 iOS apple-touch-icon、Android PWA 图标）
- 「我的」页有「分享给朋友」按钮（系统分享面板 / 复制链接兜底），微信内会提示「在浏览器打开」
- 数据只保存在浏览器 localStorage，不上传服务器；发音用系统 TTS（手机需安装西班牙语语音包）
- 手机设置：iOS「设置 → 辅助功能 → 朗读内容 → 声音」；Android「设置 → 文字转语音」安装西班牙语

## 本机完整版（含 Node 服务器 + 扫码）

```powershell
npm install
node server.mjs        # http://127.0.0.1:8090/，手机同一 Wi-Fi 可扫码访问
```

- `server.mjs`：零框架静态服务器（白名单只暴露前端资源，`/api/health`、`/api/qr`）
- `scripts/validate-data.cjs`：内容结构与变位答案自检
- `scripts/make-qr.mjs`：生成本机/局域网/Tailscale 访问二维码

内容为教学用途整理，欢迎 issue 指正西语细节。
