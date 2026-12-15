#!/usr/bin/env node
/**
 * 西语教练 · 本地 Qwen 3-4B 服务管理（零依赖，Node 内置模块）
 * ------------------------------------------------------------------
 * 用法：node scripts/local-ai.mjs <start|stop|restart|status|logs> [--help]
 *   start    检测 http://127.0.0.1:11435/health；未运行则后台拉起 llama-server（日志/PID 写入运行目录），最多等 90s
 *   stop     停止由本脚本或 Lead 启动的 llama-server（先 PID 文件，再按端口反查并校验进程名，绝不误杀其它进程）
 *   restart  stop + start
 *   status   在线返回 0，未运行返回 1；logs 打印最近 40 行 stderr
 * 默认（可用环境变量覆盖）：
 *   QWEN_AI_EXE=E:\AI\bin\llama-qwen4\llama-server.exe
 *   QWEN_AI_MODEL=E:\AI\models\qwen3-4b-es\qwen3-4b-instruct-2507-f16.gguf
 *   QWEN_HOST=127.0.0.1  QWEN_PORT=11435  QWEN_MODEL=qwen3-4b-es（--alias）
 *   QWEN_AI_RUNTIME_DIR=<项目>/logs（可用环境变量覆盖）—— pid: llama-server.pid；日志: llama-server.log / llama-server.err
 *   QWEN_AI_CTX=8192  QWEN_AI_NGL=99  QWEN_AI_THREADS=8  QWEN_AI_START_TIMEOUT_MS=90000  QWEN_AI_ARGS="额外参数"
 * 说明：llama-server 只监听 127.0.0.1；不联网下载模型；不写任何密钥。Windows 下用 Node spawn 拉起子进程，避免 PowerShell Start-Process 的重复环境变量键（NO_PROXY/no_proxy）问题。
 */
import fs from "node:fs";
import path from "node:path";
import { spawn, execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HOST = process.env.QWEN_HOST || "127.0.0.1";
const PORT = Number(process.env.QWEN_PORT || 11435);
const BASE = `http://${HOST}:${PORT}`;
const EXE = process.env.QWEN_AI_EXE || "E:\\AI\\bin\\llama-qwen4\\llama-server.exe";
const MODEL_PATH = process.env.QWEN_AI_MODEL || "E:\\AI\\models\\qwen3-4b-es\\qwen3-4b-instruct-2507-f16.gguf";
const ALIAS = process.env.QWEN_MODEL || "qwen3-4b-es";
const CTX = process.env.QWEN_AI_CTX || "8192";
const NGL = process.env.QWEN_AI_NGL || "99";
const THREADS = process.env.QWEN_AI_THREADS || "8";
const EXTRA_ARGS = String(process.env.QWEN_AI_ARGS || "").trim();
const START_TIMEOUT_MS = Number(process.env.QWEN_AI_START_TIMEOUT_MS || 90000);
const RUNTIME_DIR = process.env.QWEN_AI_RUNTIME_DIR || path.join(ROOT, "logs");
const PID_FILE = path.join(RUNTIME_DIR, "llama-server.pid");
const OUT_LOG = path.join(RUNTIME_DIR, "llama-server.log");
const ERR_LOG = path.join(RUNTIME_DIR, "llama-server.err");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function log(msg) { console.log("[local-ai] " + msg); }

async function probe(timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => { try { ctrl.abort(); } catch (e) {} }, timeoutMs || 1500);
  try {
    const r = await fetch(BASE + "/health", { signal: ctrl.signal, cache: "no-store" });
    let d = null;
    try { d = await r.json(); } catch (e) {}
    if (r.status === 503) return { online: false, loading: true, status: 503 };
    return { online: !!r.ok && (!d || d.status === "ok" || d.ok === true), loading: false, status: r.status };
  } catch (e) {
    return { online: false, loading: false, status: 0 };
  } finally {
    clearTimeout(timer);
  }
}

function readPid() {
  try {
    const n = Number(String(fs.readFileSync(PID_FILE, "utf8")).trim());
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch (e) { return null; }
}
function writePid(pid) { try { fs.mkdirSync(RUNTIME_DIR, { recursive: true }); fs.writeFileSync(PID_FILE, String(pid)); } catch (e) {} }
function removePid() { try { fs.unlinkSync(PID_FILE); } catch (e) {} }
function pidAlive(pid) { try { process.kill(pid, 0); return true; } catch (e) { return false; } }

function findPidByPort() {
  try {
    if (process.platform === "win32") {
      const out = execFileSync("netstat", ["-ano"], { encoding: "utf8", timeout: 5000, windowsHide: true });
      const re = new RegExp("TCP\\s+(?:127\\.0\\.0\\.1|0\\.0\\.0\\.0|\\[::\\]|\\[::1\\]):" + PORT + "\\s+\\S+\\s+LISTENING\\s+(\\d+)", "i");
      const m = re.exec(out);
      return m ? Number(m[1]) : null;
    }
    const out = execFileSync("sh", ["-c", "lsof -ti tcp:" + PORT + " -sTCP:LISTEN 2>/dev/null | head -n 1"], { encoding: "utf8", timeout: 5000 });
    const n = Number(String(out).trim());
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch (e) { return null; }
}

function processName(pid) {
  try {
    if (process.platform === "win32") {
      const out = execFileSync("tasklist", ["/FI", "PID eq " + pid, "/FO", "CSV", "/NH"], { encoding: "utf8", timeout: 5000, windowsHide: true });
      const m = /^"([^"]+)"/.exec(out.trim());
      return m ? m[1] : "";
    }
    return execFileSync("ps", ["-p", String(pid), "-o", "comm="], { encoding: "utf8", timeout: 5000 }).trim();
  } catch (e) { return ""; }
}
function isLlamaPid(pid) {
  if (!pid || !pidAlive(pid)) return false;
  const name = processName(pid).toLowerCase();
  const exeBase = path.basename(EXE).replace(/\.exe$/i, "").toLowerCase();
  return name.includes("llama-server") || (exeBase && name.includes(exeBase));
}
function currentPid() {
  const filePid = readPid();
  if (filePid && isLlamaPid(filePid)) return filePid;
  const portPid = findPidByPort();
  if (portPid && isLlamaPid(portPid)) return portPid;
  return null;
}
function tailErr(n) {
  try { return fs.readFileSync(ERR_LOG, "utf8").split(/\r?\n/).filter(Boolean).slice(-(n || 8)).join("\n"); } catch (e) { return ""; }
}

async function cmdStatus() {
  const p = await probe(2000);
  const pid = currentPid();
  if (p.online) {
    log("运行中 · " + BASE + " · 模型 " + ALIAS + (pid ? " · pid " + pid : "") + "（健康检查 ok）");
    return 0;
  }
  if (p.loading || pid) {
    log("进程已存在但模型仍在加载/未就绪" + (pid ? "（pid " + pid + "）" : "") + " · " + BASE + " —— 稍等几秒再试");
    return 1;
  }
  log("未运行 · " + BASE + " 无监听（启动：node scripts/local-ai.mjs start）");
  return 1;
}

async function cmdStart() {
  const p = await probe(1500);
  if (p.online) {
    const pid = currentPid();
    log("已在运行 · " + BASE + " · 模型 " + ALIAS + (pid ? " · pid " + pid : "") + "（无需重复启动）");
    return 0;
  }
  let pid = currentPid();
  if (pid && p.loading) {
    log("llama-server 已在启动中（pid " + pid + "），等待模型就绪…");
  } else if (pid) {
    log("llama-server 进程已存在（pid " + pid + "），等待健康检查…");
  } else {
    if (!fs.existsSync(EXE)) { console.error("[local-ai] 找不到 llama-server：" + EXE + "\n  可用 QWEN_AI_EXE 指向本机 llama-server.exe（或参考 README 的本地模型准备说明）。"); return 1; }
    if (!fs.existsSync(MODEL_PATH)) { console.error("[local-ai] 找不到模型文件：" + MODEL_PATH + "\n  可用 QWEN_AI_MODEL 指向本机 Qwen3-4B-Instruct-2507 GGUF。"); return 2; }
    fs.mkdirSync(RUNTIME_DIR, { recursive: true });
    const args = ["-m", MODEL_PATH, "-c", CTX, "-ngl", NGL, "-fa", "on", "-t", THREADS, "--host", HOST, "--port", String(PORT), "--no-webui", "--alias", ALIAS];
    if (EXTRA_ARGS) args.push(...EXTRA_ARGS.split(/\s+/).filter(Boolean));
    const outFd = fs.openSync(OUT_LOG, "a");
    const errFd = fs.openSync(ERR_LOG, "a");
    let child;
    try {
      child = spawn(EXE, args, { cwd: path.dirname(EXE), detached: true, stdio: ["ignore", outFd, errFd], windowsHide: true, env: process.env });
    } catch (e) {
      try { fs.closeSync(outFd); fs.closeSync(errFd); } catch (e2) {}
      console.error("[local-ai] 拉起 llama-server 失败：" + (e && e.message));
      return 1;
    }
    try { fs.closeSync(outFd); fs.closeSync(errFd); } catch (e2) {}
    child.unref();
    pid = child.pid;
    writePid(pid);
    log("已拉起 llama-server（pid " + pid + "），日志：" + ERR_LOG);
  }
  const deadline = Date.now() + START_TIMEOUT_MS;
  let printed = false;
  while (Date.now() < deadline) {
    await sleep(1000);
    const q = await probe(1500);
    if (q.online) {
      log("模型就绪 · " + BASE + " · 模型 " + ALIAS + " · 约 " + Math.round((START_TIMEOUT_MS - (deadline - Date.now())) / 1000) + "s" + (pid ? " · pid " + pid : ""));
      return 0;
    }
    if ((q.loading || (pid && pidAlive(pid))) && !printed) { printed = true; log("模型加载中（首次约 20–40s，7.5GB GGUF）…"); }
    if (pid && !pidAlive(pid) && !q.online) {
      const tail = tailErr(6);
      console.error("[local-ai] llama-server 进程已退出，启动失败。" + (tail ? "\n--- 最近日志 ---\n" + tail : ""));
      removePid();
      return 1;
    }
  }
  console.error("[local-ai] 等待超时（" + Math.round(START_TIMEOUT_MS / 1000) + "s）：模型未就绪。最近日志：\n" + tailErr(8));
  return 1;
}

async function cmdStop() {
  const candidates = [];
  const filePid = readPid();
  if (filePid && isLlamaPid(filePid)) candidates.push(filePid);
  const portPid = findPidByPort();
  if (portPid && isLlamaPid(portPid) && !candidates.includes(portPid)) candidates.push(portPid);
  if (!candidates.length) {
    removePid();
    const p = await probe(1200);
    if (p.online) { console.error("[local-ai] 端口 " + PORT + " 上有服务在响应，但不是可识别的 llama-server 进程，未执行停止。"); return 1; }
    log("未运行（无需停止）");
    return 0;
  }
  for (const pid of candidates) {
    log("停止 llama-server（pid " + pid + "）…");
    try { process.kill(pid, "SIGTERM"); } catch (e) {}
    const deadline = Date.now() + 10000;
    while (Date.now() < deadline && pidAlive(pid)) await sleep(300);
    if (pidAlive(pid)) {
      try {
        if (process.platform === "win32") execFileSync("taskkill", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore", timeout: 8000, windowsHide: true });
        else process.kill(pid, "SIGKILL");
      } catch (e) {}
      await sleep(500);
    }
    if (pidAlive(pid)) { console.error("[local-ai] 无法停止 pid " + pid + "；请手动结束该进程。"); return 1; }
  }
  removePid();
  log("已停止（" + BASE + " 已释放）");
  return 0;
}

async function cmdLogs() {
  const tail = tailErr(40);
  console.log(tail || "（无 stderr 日志：" + ERR_LOG + "）");
  return 0;
}

function help() {
  console.log("用法：node scripts/local-ai.mjs <start|stop|restart|status|logs>");
  console.log("  start    检测 11435，未运行则后台拉起 llama-server 并等待健康检查（≤" + Math.round(START_TIMEOUT_MS / 1000) + "s）");
  console.log("  stop     停止 llama-server（PID 文件 + 端口反查 + 进程名校验）");
  console.log("  restart  stop + start");
  console.log("  status   在线返回 0 / 未运行返回 1");
  console.log("  logs     打印最近 40 行 stderr 日志");
  console.log("默认：exe=" + EXE);
  console.log("      model=" + MODEL_PATH);
  console.log("      host=" + HOST + " port=" + PORT + " alias=" + ALIAS + " ctx=" + CTX + " ngl=" + NGL + " threads=" + THREADS);
  console.log("      runtime=" + RUNTIME_DIR + "（pid: " + PID_FILE + "）");
  console.log("环境变量覆盖：QWEN_AI_EXE QWEN_AI_MODEL QWEN_HOST QWEN_PORT QWEN_MODEL QWEN_AI_RUNTIME_DIR QWEN_AI_CTX QWEN_AI_NGL QWEN_AI_THREADS QWEN_AI_ARGS QWEN_AI_START_TIMEOUT_MS");
  console.log("说明：本脚本不会联网下载模型；只监听 127.0.0.1；不写密钥。");
}

async function main() {
  const cmd = (process.argv[2] || "status").toLowerCase();
  if (cmd === "--help" || cmd === "-h" || cmd === "help") { help(); return 0; }
  if (cmd === "start") return cmdStart();
  if (cmd === "stop") return cmdStop();
  if (cmd === "status") return cmdStatus();
  if (cmd === "logs") return cmdLogs();
  if (cmd === "restart") { const a = await cmdStop(); if (a !== 0) return a; return cmdStart(); }
  console.error("未知命令：" + cmd + "（可用：start|stop|restart|status|logs）");
  return 2;
}

main().then((code) => { process.exitCode = code; }).catch((e) => { console.error("[local-ai] 异常：", e && e.message); process.exitCode = 1; });