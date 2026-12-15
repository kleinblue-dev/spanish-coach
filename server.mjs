/**
 * 西语教练 · RUTA 西语行纪 — 本地服务器（零框架，Node 内置模块）
 * ------------------------------------------------------------------
 * 静态资源：只对外暴露白名单内的前端资源（index.html / manifest / assets/** / demo.html / docs/** / deck/**），源码、node_modules、日志、package 一律 404。
 * API：
 *   GET  /api/health        健康检查 + 手机可访问地址 + AI 状态摘要
 *   GET  /api/qr            二维码 PNG（保留）
 *   GET  /api/ai/status     探测本机 llama-server（QWEN_BASE_URL/health，≤1s）→ {ok, online, model, label, engine, local, ...}
 *   POST /api/chat          转发到本机 llama-server /v1/chat/completions（OpenAI 兼容，Qwen3-4B-Instruct-2507）
 * 隐私：/api/chat 不记录任何对话内容（prompt/reply），日志只有 mode/耗时/token 数/错误码；不保存请求体。
 * 安全：/api/* 仅允许同源 + 显式白名单来源（CORS）；每 IP 限流；全局并发上限；请求体/消息长度校验；错误一律 JSON。
 * 配置（环境变量，均有默认值）：
 *   PORT=8090  HOST=0.0.0.0
 *   QWEN_BASE_URL=http://127.0.0.1:11435  QWEN_MODEL=qwen3-4b-es  QWEN_LABEL=Qwen3-4B-Instruct-2507
 *   AI_TIMEOUT_MS=60000  AI_STATUS_TIMEOUT_MS=900
 *   AI_RATE_LIMIT=20（公网/代理客户端 次/分）  AI_RATE_LIMIT_LOOPBACK=120（本机回环 次/分，0=不限）
 *   AI_MAX_CONCURRENCY=3  AI_MAX_TOKENS_QA=480  AI_MAX_TOKENS_SCENE=420
 *   AI_TEMPERATURE_QA=0.35  AI_TEMPERATURE_SCENE=0.55
 *   AI_ALLOWED_ORIGINS=https://a.example,https://b.example（额外 CORS 来源，逗号分隔）
 * 启动：node server.mjs（本文件不负责自动拉起重型模型；用 启动西语教练.cmd 或 node scripts/local-ai.mjs start）
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
let QRCode = null;
try { QRCode = require("qrcode"); } catch { QRCode = null; }

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8090);
const HOST = process.env.HOST || "0.0.0.0";
const APP_NAME = "西语教练 · RUTA 西语行纪";
const APP_VERSION = "4.0.0";
const VIRTUAL_IFACE = /vEthernet|WSL|Hyper-V|VirtualBox|VMware|Bluetooth|Loopback|Docker|Default Switch/i;

/* ---------------- 环境变量解析 ---------------- */
function numEnv(name, def, min, max) {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return def;
  const n = Number(raw);
  if (!Number.isFinite(n)) return def;
  return Math.min(max, Math.max(min, n));
}
function floatEnv(name, def, min, max) {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return def;
  const n = Number(raw);
  if (!Number.isFinite(n)) return def;
  return Math.min(max, Math.max(min, n));
}

/* ---------------- AI 代理配置 ---------------- */
const QWEN_BASE_URL = String(process.env.QWEN_BASE_URL || "http://127.0.0.1:11435").replace(/\/+$/, "");
const QWEN_MODEL = process.env.QWEN_MODEL || "qwen3-4b-es";
const QWEN_LABEL = process.env.QWEN_LABEL || "Qwen3-4B-Instruct-2507";
const AI_ENGINE = "llama.cpp";
const AI_TIMEOUT_MS = numEnv("AI_TIMEOUT_MS", 60000, 1000, 180000);
const AI_STATUS_TIMEOUT_MS = numEnv("AI_STATUS_TIMEOUT_MS", 900, 200, 5000);
const AI_HEALTH_PROBE_MS = numEnv("AI_HEALTH_PROBE_MS", 450, 100, 2000);
const AI_RATE_LIMIT = numEnv("AI_RATE_LIMIT", 20, 1, 100000);
const AI_RATE_LIMIT_LOOPBACK = numEnv("AI_RATE_LIMIT_LOOPBACK", 120, 0, 100000);
const AI_RATE_WINDOW_MS = numEnv("AI_RATE_WINDOW_MS", 60000, 1000, 3600000);
const AI_MAX_CONCURRENCY = numEnv("AI_MAX_CONCURRENCY", 3, 1, 50);
const AI_MAX_TOKENS_QA = numEnv("AI_MAX_TOKENS_QA", 480, 32, 2048);
const AI_MAX_TOKENS_SCENE = numEnv("AI_MAX_TOKENS_SCENE", 420, 32, 2048);
const AI_TEMPERATURE_QA = floatEnv("AI_TEMPERATURE_QA", 0.35, 0, 1.5);
const AI_TEMPERATURE_SCENE = floatEnv("AI_TEMPERATURE_SCENE", 0.55, 0, 1.5);
const AI_TOP_P = 0.9;

/* 请求限制（与 assets/js/ai.js、eval-ai.mjs 对齐） */
const LIMIT_MSG_CHARS = 2000;
const LIMIT_SYSTEM_CHARS = 8000;
const LIMIT_CONV_MESSAGES = 10;
const LIMIT_TOTAL_CHARS = 28000;
const LIMIT_BODY_BYTES = 128 * 1024;

const AI_OFFLINE_MSG = "本地陪练未连接：请确认本机已运行 Qwen 3-4B（运行 启动西语教练 或 node server.mjs）";

/* ---------------- CORS 白名单 ----------------
 * 同源 + 线上静态页（GitHub Pages）+ Funnel 自身 + 本机回环任意端口 + 环境变量追加。
 * 不使用 *；不带凭据（本服务没有 cookie/session）。
 */
const DEFAULT_ALLOWED_ORIGINS = [
  "https://kleinblue-dev.github.io",
  "https://node-1.tail86111e.ts.net:8443"
];
const ALLOWED_ORIGINS = new Set(
  DEFAULT_ALLOWED_ORIGINS
    .concat(String(process.env.AI_ALLOWED_ORIGINS || "").split(","))
    .map((s) => String(s || "").trim().replace(/\/+$/, ""))
    .filter(Boolean)
);
function originAllowed(origin, req) {
  if (!origin) return true;
  let o;
  try { o = new URL(origin); } catch { return false; }
  if (o.protocol !== "http:" && o.protocol !== "https:") return false;
  const host = String(req.headers.host || "").toLowerCase();
  if (host && o.host.toLowerCase() === host) return true;
  if (ALLOWED_ORIGINS.has(o.origin)) return true;
  const hn = o.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (hn === "localhost" || hn === "127.0.0.1" || hn === "::1") return true;
  return false;
}
function applyCors(req, res) {
  res.setHeader("Vary", "Origin");
  const origin = req.headers.origin;
  if (origin && originAllowed(origin, req)) res.setHeader("Access-Control-Allow-Origin", origin);
  return true;
}

/* ---------------- 通用响应 ---------------- */
function sendJson(res, code, obj) {
  const body = JSON.stringify(obj, null, 2);
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  res.end(body);
}
function sendApi(res, req, code, obj, extraHeaders) {
  applyCors(req, res);
  const body = JSON.stringify(obj);
  res.writeHead(code, Object.assign({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  }, extraHeaders || {}));
  res.end(body);
}

function collectUrls() {
  const urls = [{ kind: "local", label: "本机", url: `http://127.0.0.1:${PORT}/` }];
  const seen = new Set();
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    if (VIRTUAL_IFACE.test(name)) continue;
    for (const ni of list || []) {
      if (ni.family !== "IPv4" || ni.internal) continue;
      if (seen.has(ni.address) || /^169\.254\./.test(ni.address)) continue;
      seen.add(ni.address);
      const isTail = /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(ni.address);
      urls.push({
        kind: isTail ? "tailnet" : "lan",
        label: isTail ? "Tailscale 外网" : "同一 Wi-Fi",
        url: `http://${ni.address}:${PORT}/`
      });
    }
  }
  const order = { local: 0, lan: 1, tailnet: 2 };
  return urls.sort((a, b) => (order[a.kind] || 0) - (order[b.kind] || 0));
}
function pickPrimary(urls) {
  return urls.find((u) => u.kind === "lan") || urls.find((u) => u.kind === "tailnet") || urls[0];
}

/** 白名单解析：index.html / manifest / assets/** / demo.html / docs/** / deck/**（只允许公开文档与演示材料；源码、脚本、日志、package 一律 404） */
function resolvePublic(rawPath) {
  let p;
  try { p = decodeURIComponent(rawPath.split("?")[0]); } catch { return null; }
  if (!p.startsWith("/") || p.includes("\0")) return null;
  if (p.split("/").some((seg) => seg === "..")) return null;
  const norm = path.posix.normalize(p);
  if (norm === "/" || norm === "/index.html") return path.join(ROOT, "index.html");
  if (norm === "/manifest.webmanifest") return path.join(ROOT, "manifest.webmanifest");
  if (norm === "/demo.html") return path.join(ROOT, "demo.html");
  if (norm.startsWith("/assets/")) {
    const assetsRoot = path.join(ROOT, "assets");
    const full = path.resolve(ROOT, "." + norm);
    if (!full.startsWith(assetsRoot + path.sep)) return null;
    return full;
  }
  /* 公开文档与答辩材料：允许 docs/**、deck/**，但只限可公开的扩展名 */
  const publicDirs = {
    "/docs/": { root: path.join(ROOT, "docs"), exts: [".md", ".html", ".txt", ".pdf", ".png", ".jpg", ".jpeg", ".webp"] },
    "/deck/": { root: path.join(ROOT, "deck"), exts: [".html", ".css", ".md", ".txt", ".pdf", ".pptx", ".py", ".png", ".jpg", ".jpeg", ".webp", ".svg"] }
  };
  for (const [prefix, cfg] of Object.entries(publicDirs)) {
    if (!norm.startsWith(prefix)) continue;
    const full = path.resolve(ROOT, "." + norm);
    if (!full.startsWith(cfg.root + path.sep)) return null;
    const ext = path.extname(full).toLowerCase();
    if (!cfg.exts.includes(ext)) return null;
    return full;
  }
  return null;
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".pdf": "application/pdf",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation"
};
/* ---------------- 限流（滑动窗口，按客户端 IP；回环豁免/高额度） ---------------- */
const rateBuckets = new Map();
let lastRateSweep = 0;
function normIp(ip) {
  ip = String(ip || "").trim();
  if (ip.startsWith("::ffff:")) ip = ip.slice(7);
  return ip;
}
function isLoopbackIp(ip) {
  return ip === "127.0.0.1" || ip === "::1" || ip === "0:0:0:0:0:0:0:1" || /^127\./.test(ip);
}
/** 客户端 IP：取 X-Forwarded-For 最右一跳（受信代理追加，抗客户端伪造）→ X-Real-IP → socket.remoteAddress */
function clientIp(req) {
  const xff = req.headers["x-forwarded-for"];
  if (typeof xff === "string" && xff.trim()) {
    const parts = xff.split(",").map((s) => s.trim()).filter(Boolean);
    if (parts.length) return normIp(parts[parts.length - 1]);
  }
  const xr = req.headers["x-real-ip"];
  if (typeof xr === "string" && xr.trim()) return normIp(xr.trim());
  return normIp((req.socket && req.socket.remoteAddress) || "");
}
function rateLimit(ip, limit) {
  if (!limit || limit <= 0) return { ok: true };
  const now = Date.now();
  const cutoff = now - AI_RATE_WINDOW_MS;
  let arr = rateBuckets.get(ip);
  if (!arr) { arr = []; rateBuckets.set(ip, arr); }
  while (arr.length && arr[0] <= cutoff) arr.shift();
  if (arr.length >= limit) {
    const retryAfter = Math.max(1, Math.ceil((arr[0] + AI_RATE_WINDOW_MS - now) / 1000));
    return { ok: false, retryAfter: Math.min(retryAfter, Math.ceil(AI_RATE_WINDOW_MS / 1000)) };
  }
  arr.push(now);
  if (now - lastRateSweep > 300000) {
    lastRateSweep = now;
    for (const [k, a] of rateBuckets) {
      if (!a.length || a[a.length - 1] <= cutoff) rateBuckets.delete(k);
    }
  }
  return { ok: true };
}

/* ---------------- 请求体读取与校验 ---------------- */
function readBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    let size = 0;
    let tooLarge = false;
    const chunks = [];
    req.on("data", (c) => {
      if (tooLarge) return;
      size += c.length;
      if (size > maxBytes) {
        tooLarge = true;
        chunks.length = 0;
        try { req.resume(); } catch (e) {}
        reject(Object.assign(new Error("too large"), { code: "TOO_LARGE" }));
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => { if (!tooLarge) resolve(Buffer.concat(chunks).toString("utf8")); });
    req.on("error", (e) => { if (!tooLarge) reject(e); });
    req.on("aborted", () => { if (!tooLarge) reject(Object.assign(new Error("aborted"), { code: "ABORTED" })); });
  });
}

/** 校验 /api/chat 请求体：messages 数组、最多保留最近 10 条非 system 消息、单条 ≤2000 字、system ≤8000 字、总长 ≤28000 字 */
function validateChat(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { error: "请求体应为 JSON 对象。" };
  if (!Array.isArray(body.messages)) return { error: "messages 必须是数组。" };
  if (!body.messages.length) return { error: "messages 不能为空。" };
  let sys = null;
  const conv = [];
  for (let i = 0; i < body.messages.length; i++) {
    const m = body.messages[i];
    if (!m || typeof m !== "object") return { error: "messages 的每一项应为 {role, content}。" };
    let role = String(m.role || "");
    if (role === "ai" || role === "bot") role = "assistant";
    if (role !== "system" && role !== "user" && role !== "assistant") return { error: "messages 中存在不支持的 role。" };
    if (typeof m.content !== "string") return { error: "messages 的 content 必须是字符串。" };
    const content = m.content.trim();
    if (!content) return { error: "messages 中存在空的 content。" };
    if (role === "system") {
      if (content.length > LIMIT_SYSTEM_CHARS) return { error: "系统提示过长（上限 " + LIMIT_SYSTEM_CHARS + " 字）。" };
      sys = content;
    } else {
      if (content.length > LIMIT_MSG_CHARS) return { error: "单条消息过长（上限 " + LIMIT_MSG_CHARS + " 字），请精简后再试。" };
      conv.push({ role, content });
    }
  }
  if (!conv.length) return { error: "messages 至少需要一条 user 消息。" };
  const trimmed = conv.length > LIMIT_CONV_MESSAGES;
  const kept = trimmed ? conv.slice(conv.length - LIMIT_CONV_MESSAGES) : conv;
  if (kept[kept.length - 1].role !== "user") return { error: "最后一条消息应为 user 提问。" };
  let total = sys ? sys.length : 0;
  for (const m of kept) total += m.content.length;
  if (total > LIMIT_TOTAL_CHARS) return { error: "对话总长超过上限（" + LIMIT_TOTAL_CHARS + " 字），请精简历史或问题。" };
  const out = [];
  if (sys) out.push({ role: "system", content: sys });
  for (const m of kept) out.push(m);
  return { messages: out, mode: body.mode === "scene" ? "scene" : "qa", trimmed };
}

/* ---------------- 本机模型探测 ---------------- */
function isLoopbackUrl(u) {
  try {
    const h = new URL(u).hostname.toLowerCase().replace(/^\[|\]$/g, "");
    return h === "localhost" || h === "127.0.0.1" || h === "::1" || /^127\./.test(h);
  } catch { return false; }
}
async function probeAi(timeoutMs) {
  const t0 = Date.now();
  const ctrl = new AbortController();
  const timer = setTimeout(() => { try { ctrl.abort(); } catch (e) {} }, timeoutMs);
  try {
    const r = await fetch(QWEN_BASE_URL + "/health", { signal: ctrl.signal, cache: "no-store" });
    let d = null;
    try { d = await r.json(); } catch (e) {}
    if (r.status === 503) return { online: false, loading: true, elapsedMs: Date.now() - t0 };
    const online = r.ok && (!d || d.status === "ok" || d.ok === true);
    return { online: !!online, loading: false, elapsedMs: Date.now() - t0 };
  } catch (e) {
    return { online: false, loading: false, elapsedMs: Date.now() - t0 };
  } finally {
    clearTimeout(timer);
  }
}

/* ---------------- API 处理 ---------------- */
async function handleAiStatus(req, res) {
  if (req.headers.origin && !originAllowed(req.headers.origin, req)) {
    return sendApi(res, req, 403, { ok: false, code: "ORIGIN_NOT_ALLOWED", error: "该来源未被允许访问本地 AI 服务。" });
  }
  const t0 = Date.now();
  const probe = await probeAi(AI_STATUS_TIMEOUT_MS);
  const out = {
    ok: true,
    online: probe.online,
    model: QWEN_MODEL,
    label: QWEN_LABEL,
    engine: AI_ENGINE,
    local: isLoopbackUrl(QWEN_BASE_URL),
    elapsedMs: Date.now() - t0
  };
  out.message = probe.online ? "" : (probe.loading ? "本地模型正在加载，请稍等几秒再试。" : "本地模型未响应：请确认已启动 llama-server（运行 启动西语教练 或 node scripts/local-ai.mjs start）。");
  return sendApi(res, req, 200, out);
}

async function handleHealth(req, res) {
  if (req.headers.origin && !originAllowed(req.headers.origin, req)) {
    return sendApi(res, req, 403, { ok: false, code: "ORIGIN_NOT_ALLOWED", error: "该来源未被允许访问本地 AI 服务。" });
  }
  const urls = collectUrls();
  const probe = await probeAi(AI_HEALTH_PROBE_MS);
  return sendApi(res, req, 200, {
    ok: true,
    app: APP_NAME,
    version: APP_VERSION,
    port: PORT,
    urls,
    qr: "/api/qr",
    ai: {
      online: probe.online,
      model: QWEN_MODEL,
      label: QWEN_LABEL,
      engine: AI_ENGINE,
      local: isLoopbackUrl(QWEN_BASE_URL),
      status: "/api/ai/status"
    },
    time: new Date().toISOString()
  });
}

async function handleQr(req, res, url) {
  if (req.headers.origin && !originAllowed(req.headers.origin, req)) {
    return sendApi(res, req, 403, { ok: false, code: "ORIGIN_NOT_ALLOWED", error: "该来源未被允许访问本地 AI 服务。" });
  }
  if (!QRCode) return sendApi(res, req, 503, { ok: false, error: "qrcode 依赖未安装，请先 npm install" });
  try {
    const urls = collectUrls();
    const wanted = url.searchParams.get("u");
    const allowed = new Set(urls.map((u) => u.url.replace(/\/$/, "")));
    let target = pickPrimary(urls).url;
    if (wanted) {
      const clean = wanted.replace(/\/$/, "");
      if (!allowed.has(clean)) return sendApi(res, req, 400, { ok: false, error: "url 不在本机可访问地址白名单内" });
      target = clean + "/";
    }
    const buf = await QRCode.toBuffer(target, { width: 480, margin: 1, errorCorrectionLevel: "M", color: { dark: "#241f1a", light: "#ffffff" } });
    applyCors(req, res);
    res.writeHead(200, { "Content-Type": "image/png", "Cache-Control": "no-store" });
    return res.end(buf);
  } catch (e) {
    console.warn("[api/qr] failed:", e && e.message);
    return sendApi(res, req, 500, { ok: false, error: "二维码生成失败。" });
  }
}

let activeChats = 0;

async function handleChat(req, res) {
  /* 1) 来源校验（CORS 白名单） */
  if (req.headers.origin && !originAllowed(req.headers.origin, req)) {
    return sendApi(res, req, 403, { ok: false, code: "ORIGIN_NOT_ALLOWED", error: "该来源未被允许访问本地 AI 服务。" });
  }
  /* 2) 限流：公网/代理客户端按 AI_RATE_LIMIT；本机回环按 AI_RATE_LIMIT_LOOPBACK（默认 120，0=不限） */
  const ip = clientIp(req);
  const loop = isLoopbackIp(ip);
  const limit = loop ? AI_RATE_LIMIT_LOOPBACK : AI_RATE_LIMIT;
  const rl = rateLimit(ip, limit);
  if (!rl.ok) {
    return sendApi(res, req, 429, { ok: false, code: "RATE_LIMITED", error: "提问太快了，请稍等几秒再试一次。", retryAfter: rl.retryAfter }, { "Retry-After": String(rl.retryAfter) });
  }
  /* 3) 读取与校验请求体 */
  const ct = String(req.headers["content-type"] || "").toLowerCase();
  if (ct && !ct.includes("application/json")) {
    return sendApi(res, req, 415, { ok: false, code: "BAD_REQUEST", error: "请求格式应为 application/json。" });
  }
  let raw;
  try {
    raw = await readBody(req, LIMIT_BODY_BYTES);
  } catch (e) {
    if (e && e.code === "TOO_LARGE") return sendApi(res, req, 413, { ok: false, code: "BAD_REQUEST", error: "请求内容过长，请精简后再试。" });
    return sendApi(res, req, 400, { ok: false, code: "BAD_REQUEST", error: "读取请求失败，请重试。" });
  }
  let body;
  try { body = JSON.parse(raw); } catch (e) { return sendApi(res, req, 400, { ok: false, code: "BAD_REQUEST", error: "请求体不是合法的 JSON。" }); }
  const v = validateChat(body);
  if (v.error) return sendApi(res, req, 400, { ok: false, code: "BAD_REQUEST", error: v.error });
  /* 4) 全局并发保护 */
  if (activeChats >= AI_MAX_CONCURRENCY) {
    return sendApi(res, req, 503, { ok: false, code: "AI_BUSY", error: "Lucía 正忙，请稍等几秒再试一次。", retryAfter: 2 }, { "Retry-After": "2" });
  }
  activeChats++;
  const t0 = Date.now();
  const mode = v.mode;
  const temperature = mode === "scene" ? AI_TEMPERATURE_SCENE : AI_TEMPERATURE_QA;
  const maxTokens = mode === "scene" ? AI_MAX_TOKENS_SCENE : AI_MAX_TOKENS_QA;
  const upstreamBody = {
    model: QWEN_MODEL,
    messages: v.messages,
    temperature,
    top_p: AI_TOP_P,
    max_tokens: maxTokens,
    stream: false
  };
  const ctrl = new AbortController();
  const timer = setTimeout(() => { try { ctrl.abort(); } catch (e) {} }, AI_TIMEOUT_MS);
  try {
    let resp;
    try {
      resp = await fetch(QWEN_BASE_URL + "/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(upstreamBody),
        signal: ctrl.signal
      });
    } catch (e) {
      if (e && e.name === "AbortError") {
        console.warn(`[api/chat] timeout after ${Date.now() - t0}ms mode=${mode}`);
        return sendApi(res, req, 504, { ok: false, code: "AI_TIMEOUT", error: "本地模型思考超时，请稍后再试一次。" });
      }
      console.warn(`[api/chat] backend unreachable mode=${mode} code=${(e && e.code) || (e && e.name) || "fetch"}`);
      return sendApi(res, req, 503, { ok: false, code: "AI_OFFLINE", error: AI_OFFLINE_MSG });
    }
    if (!resp.ok) {
      let detail = "";
      try { detail = (await resp.text()).slice(0, 300); } catch (e) {}
      console.warn(`[api/chat] upstream HTTP ${resp.status} mode=${mode} detail=${JSON.stringify(detail).slice(0, 120)}`);
      if (resp.status === 503 || resp.status === 429) {
        return sendApi(res, req, 503, { ok: false, code: "AI_LOADING", error: "本地模型正在加载或繁忙，请稍等几秒再试一次。" });
      }
      return sendApi(res, req, 502, { ok: false, code: "AI_UPSTREAM", error: "本地模型暂时没有正常回应，请重试一次。" });
    }
    let data;
    try { data = await resp.json(); } catch (e) {
      return sendApi(res, req, 502, { ok: false, code: "AI_UPSTREAM", error: "本地模型返回了无法解析的内容，请重试一次。" });
    }
    const choice = data && Array.isArray(data.choices) && data.choices[0] ? data.choices[0] : null;
    let content = choice && choice.message && typeof choice.message.content === "string"
      ? choice.message.content
      : (choice && typeof choice.text === "string" ? choice.text : "");
    content = String(content || "").replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
    if (!content) {
      console.warn(`[api/chat] empty reply mode=${mode}`);
      return sendApi(res, req, 502, { ok: false, code: "AI_UPSTREAM", error: "本地模型返回了空回复，请重试一次。" });
    }
    const finishReason = choice && choice.finish_reason ? String(choice.finish_reason) : null;
    const elapsedMs = Date.now() - t0;
    /* 隐私：只记录模式/耗时/token/结束原因等元数据，绝不记录 prompt 或 reply 内容 */
    console.log(`[api/chat] ok mode=${mode} elapsed=${elapsedMs}ms tokens=${data && data.usage ? data.usage.completion_tokens : "?"} finish=${finishReason || "-"}${v.trimmed ? " trimmed=1" : ""}`);
    return sendApi(res, req, 200, {
      ok: true,
      reply: content,
      model: data.model || QWEN_MODEL,
      elapsedMs,
      usage: data.usage || null,
      finishReason,
      truncated: finishReason === "length",
      mode
    });
  } finally {
    clearTimeout(timer);
    activeChats = Math.max(0, activeChats - 1);
  }
}
/* ---------------- HTTP 服务 ---------------- */
const server = http.createServer(async (req, res) => {
  let url;
  try { url = new URL(req.url || "/", "http://localhost"); } catch (e) { return sendJson(res, 400, { ok: false }); }
  const pathname = url.pathname;
  const isApiPath = pathname === "/api/health" || pathname === "/api/qr" || pathname === "/api/ai/status" || pathname === "/api/chat";

  /* CORS 预检：OPTIONS 不计入限流、不触达模型 */
  if (req.method === "OPTIONS" && isApiPath) {
    if (req.headers.origin && !originAllowed(req.headers.origin, req)) {
      return sendApi(res, req, 403, { ok: false, code: "ORIGIN_NOT_ALLOWED", error: "该来源未被允许访问本地 AI 服务。" });
    }
    res.setHeader("Vary", "Origin");
    if (req.headers.origin) res.setHeader("Access-Control-Allow-Origin", req.headers.origin);
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Access-Control-Max-Age", "600");
    res.writeHead(204);
    return res.end();
  }

  /* ---- API 路由 ---- */
  if (pathname.startsWith("/api/")) {
    if (pathname === "/api/chat") {
      if (req.method !== "POST") {
        return sendApi(res, req, 405, { ok: false, code: "METHOD_NOT_ALLOWED", error: "请使用 POST /api/chat。" }, { Allow: "POST, OPTIONS" });
      }
      try {
        return await handleChat(req, res);
      } catch (e) {
        console.error("[api/chat] internal error:", e && e.message);
        if (!res.headersSent) return sendApi(res, req, 500, { ok: false, code: "INTERNAL", error: "服务内部错误，请重试一次。" });
        try { res.end(); } catch (e2) {}
        return;
      }
    }
    if (pathname === "/api/ai/status") {
      if (req.method !== "GET" && req.method !== "HEAD") {
        return sendApi(res, req, 405, { ok: false, code: "METHOD_NOT_ALLOWED", error: "请使用 GET /api/ai/status。" }, { Allow: "GET, HEAD, OPTIONS" });
      }
      try { return await handleAiStatus(req, res); } catch (e) { console.error("[api/ai/status] error:", e && e.message); if (!res.headersSent) return sendApi(res, req, 500, { ok: false, code: "INTERNAL", error: "状态检查失败。" }); return; }
    }
    if (pathname === "/api/health") {
      if (req.method !== "GET" && req.method !== "HEAD") {
        return sendApi(res, req, 405, { ok: false, code: "METHOD_NOT_ALLOWED", error: "请使用 GET /api/health。" }, { Allow: "GET, HEAD, OPTIONS" });
      }
      try { return await handleHealth(req, res); } catch (e) { console.error("[api/health] error:", e && e.message); if (!res.headersSent) return sendApi(res, req, 500, { ok: false, code: "INTERNAL", error: "健康检查失败。" }); return; }
    }
    if (pathname === "/api/qr") {
      if (req.method !== "GET" && req.method !== "HEAD") {
        return sendApi(res, req, 405, { ok: false, code: "METHOD_NOT_ALLOWED", error: "请使用 GET /api/qr。" }, { Allow: "GET, HEAD, OPTIONS" });
      }
      try { return await handleQr(req, res, url); } catch (e) { console.error("[api/qr] error:", e && e.message); if (!res.headersSent) return sendApi(res, req, 500, { ok: false, error: "二维码生成失败。" }); return; }
    }
    return sendApi(res, req, 404, { ok: false, code: "NOT_FOUND", error: "未知接口。" });
  }

  /* ---- 静态资源（GET/HEAD，白名单） ---- */
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8", Allow: "GET, HEAD" });
    return res.end("Method Not Allowed");
  }
  const filePath = resolvePublic(pathname);
  if (!filePath) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    return res.end("404 Not Found · 西语教练");
  }
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("404 Not Found · 西语教练");
    }
    const ext = path.extname(filePath).toLowerCase();
    const isText = [".html", ".js", ".css", ".json", ".webmanifest", ".svg", ".txt", ".md"].includes(ext);
    const headers = {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Content-Length": stat.size,
      "Cache-Control": isText ? "no-cache" : "public, max-age=3600",
      "X-Content-Type-Options": "nosniff"
    };
    if (req.method === "HEAD") { res.writeHead(200, headers); return res.end(); }
    res.writeHead(200, headers);
    fs.createReadStream(filePath).pipe(res);
  });
});

server.listen(PORT, HOST, () => {
  const urls = collectUrls();
  console.log("");
  console.log("  西语教练 · RUTA 西语行纪  v" + APP_VERSION);
  console.log("  ─────────────────────────────────────────");
  for (const u of urls) console.log(`  ${u.label.padEnd(12, " ")} ${u.url}`);
  console.log(`  二维码         http://127.0.0.1:${PORT}/api/qr`);
  console.log(`  AI 状态        http://127.0.0.1:${PORT}/api/ai/status`);
  console.log(`  AI 后端        ${QWEN_BASE_URL} · ${QWEN_MODEL}（${QWEN_LABEL} · ${AI_ENGINE}）`);
  console.log(`  AI 限流        public ${AI_RATE_LIMIT}/min · loopback ${AI_RATE_LIMIT_LOOPBACK || "不限"}/min · 并发 ${AI_MAX_CONCURRENCY}`);
  console.log("  ─────────────────────────────────────────");
  console.log("  手机与电脑同一 Wi-Fi 可直接打开；外网用 Tailscale 地址。");
  console.log("  本地陪练需先启动 llama-server：node scripts/local-ai.mjs start（或 启动西语教练.cmd）。");
  console.log("");
});

server.on("error", (e) => {
  if (e && e.code === "EADDRINUSE") console.error(`端口 ${PORT} 已被占用；可用 PORT=8091 node server.mjs 换端口。`);
  else console.error("服务器启动失败：", e);
  process.exitCode = 1;
});