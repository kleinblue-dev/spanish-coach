/* 西语教练 · 部署配置（由 ai-engineer 维护；加载顺序：audio-map → data → kb → config → ai → app）
 * ------------------------------------------------------------------
 * aiBase：线上静态版（GitHub Pages）调用本机完整版 AI 服务（经 Tailscale Funnel 暴露的 Node 服务）时使用的地址。
 *   - 本机完整版（node server.mjs，http://127.0.0.1:8090 / 局域网 IP / Tailscale IP）与 Funnel 同源页面：
 *     ai.js 自动走同源 /api，无需修改本文件。
 *   - GitHub Pages 等非本机来源：ai.js 使用 aiBase 作为跨域基地址（CORS 已在 server.mjs 白名单放行）。
 *   - 留空 ""：线上版 AI 保持离线提示（不发起任何外部请求）。
 * 安全：这里只放公开的服务地址，不放任何密钥；本应用零 API Key。
 * 若 Funnel 地址变更：同步修改此处与 server.mjs 的 AI_ALLOWED_ORIGINS / 默认白名单。
 */
(function (g) {
  "use strict";
  g.ESC_CONFIG = {
    version: "4.0.0",
    aiBase: "https://node-1.tail86111e.ts.net:8443"
  };
})(typeof window !== "undefined" ? window : globalThis);