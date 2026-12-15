#!/usr/bin/env node
/**
 * 西语教练 · 一键启动编排（零依赖，Node 内置模块；避免 PowerShell Start-Process 的重复环境变量键问题）
 * ------------------------------------------------------------------
 * 用法：node scripts/start-app.mjs [--no-open] [--no-ai]
 *   1) 调 scripts/local-ai.mjs start：11435 未监听则拉起本机 llama-server（Qwen3-4B-Instruct-2507）；失败不阻塞网页启动（Lucía 显示离线，可稍后重试）
 *   2) 检测 http://127.0.0.1:8090/api/health；未运行则后台启动 node server.mjs（日志：server.log / server.err.log；PID 记录在 logs/server.pid）
 *   3) 打印本机/局域网/Tailscale 地址；默认打开浏览器（--no-open 不打开）
 * 环境变量：PORT（默认 8090）；QWEN_* 透传给 local-ai.mjs / server.mjs。不联网下载模型、不写任何密钥。
 */
import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.PORT || 8090);
const APP_URL = `http://127.0.0.1:${PORT}/`;
const args = process.argv.slice(2);
const NO_OPEN = args.includes("--no-open") || process.env.NO_OPEN === "1";
const NO_AI = args.includes("--no-ai");
const LOG_DIR = path.join(ROOT, "logs");
const PID_FILE = path.join(LOG_DIR, "server.pid");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function health(timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => { try { ctrl.abort(); } catch (e) {} }, timeoutMs || 1500);
  try {
    const r = await fetch(`http://127.0.0.1:${PORT}/api/health`, { signal: ctrl.signal, cache: "no-store" });
    if (!r.ok) return null;
    return await r.json();
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
function alive(pid) { try { process.kill(pid, 0); return true; } catch (e) { return false; } }
function readPid() { try { const n = Number(fs.readFileSync(PID_FILE, "utf8").trim()); return Number.isFinite(n) && n > 0 ? n : null; } catch (e) { return null; } }
function openBrowser(url) {
  try {
    if (process.platform === "win32") {
      const c = spawn("cmd", ["/c", "start", "", url], { detached: true, stdio: "ignore", windowsHide: true });
      c.unref();
    } else if (process.platform === "darwin") {
      spawn("open", [url], { detached: true, stdio: "ignore" }).unref();
    } else {
      spawn("xdg-open", [url], { detached: true, stdio: "ignore" }).unref();
    }
  } catch (e) {}
}

async function main() {
  console.log("");
  console.log("  西语教练 · RUTA 西语行纪 · 一键启动");
  console.log("  ─────────────────────────────────────────");

  /* 1) 本地 Qwen 3-4B（11435） */
  if (!NO_AI) {
    console.log("  [1/2] 检查本地模型 Qwen 3-4B（127.0.0.1:11435）…");
    const r = spawnSync(process.execPath, [path.join(ROOT, "scripts", "local-ai.mjs"), "start"], { cwd: ROOT, stdio: "inherit", env: process.env, timeout: 180000, windowsHide: true });
    if (!r || r.status !== 0) {
      console.log("  ⚠ 本地模型未就绪：网页仍会启动，Lucía 显示离线；稍后可运行 node scripts/local-ai.mjs start 再点“重试连接”。");
    }
  } else {
    console.log("  [1/2] 已跳过本地模型启动（--no-ai）");
  }

  /* 2) Node 服务（8090） */
  console.log("  [2/2] 检查本地服务（" + APP_URL + "）…");
  let h = await health(1500);
  if (h && h.ok) {
    console.log("  服务已在运行（pid " + (readPid() || "?") + "）；如有旧代码请先停止旧的 node server.mjs 再重启。");
  } else {
    fs.mkdirSync(LOG_DIR, { recursive: true });
    const outFd = fs.openSync(path.join(ROOT, "server.log"), "a");
    const errFd = fs.openSync(path.join(ROOT, "server.err.log"), "a");
    const child = spawn(process.execPath, ["server.mjs"], { cwd: ROOT, detached: true, stdio: ["ignore", outFd, errFd], windowsHide: true, env: process.env });
    try { fs.closeSync(outFd); fs.closeSync(errFd); } catch (e) {}
    child.unref();
    try { fs.writeFileSync(PID_FILE, String(child.pid)); } catch (e) {}
    let ready = false;
    for (let i = 0; i < 40; i++) {
      await sleep(300);
      h = await health(1200);
      if (h && h.ok) { ready = true; break; }
      if (!alive(child.pid)) break;
    }
    if (ready) console.log("  已启动本地服务（node server.mjs，pid " + child.pid + "，日志 server.log / server.err.log）");
    else {
      console.error("  ✗ 服务启动失败：请查看日志 " + path.join(ROOT, "server.err.log") + " 或直接运行 node server.mjs 查看报错。");
      return 1;
    }
  }

  /* 3) 汇总 */
  h = (await health(2000)) || h;
  const ai = (h && h.ai) || {};
  console.log("  ─────────────────────────────────────────");
  console.log("  本地陪练：" + (ai.online ? "在线 · " + (ai.label || ai.model || "Qwen3-4B") + " · " + (ai.engine || "llama.cpp") + " · 零 API Key" : "离线（先运行 node scripts/local-ai.mjs start，再点页面“重试连接”）"));
  const urls = (h && h.urls) || [];
  for (const u of urls) console.log("  " + String(u.label || "").padEnd(10, " ") + " " + u.url);
  console.log("  浏览器打开： " + APP_URL);
  console.log("  ─────────────────────────────────────────");
  if (!NO_OPEN) openBrowser(APP_URL);
  return 0;
}

main().then((code) => { process.exitCode = code; }).catch((e) => { console.error("启动异常：", e && e.message); process.exitCode = 1; });