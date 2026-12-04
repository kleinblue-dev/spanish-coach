/**
 * 西语教练 · 本地静态服务器
 * - 只对外暴露白名单内的前端资源（index.html / assets / manifest），源码、node_modules、日志一律 404
 * - /api/health 返回手机可访问地址；/api/qr 返回二维码 PNG
 * 启动：node server.mjs（默认 0.0.0.0:8090）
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
const VIRTUAL_IFACE = /vEthernet|WSL|Hyper-V|VirtualBox|VMware|Bluetooth|Loopback|Docker|Default Switch/i;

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
  ".txt": "text/plain; charset=utf-8"
};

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

function sendJson(res, code, obj) {
  const body = JSON.stringify(obj, null, 2);
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(body);
}

/** 白名单解析：只有 index.html / assets/** / manifest.webmanifest 可被访问 */
function resolvePublic(rawPath) {
  let p;
  try { p = decodeURIComponent(rawPath.split("?")[0]); } catch { return null; }
  if (!p.startsWith("/") || p.includes("\0")) return null;
  // 明确拒绝任何含 .. 的原始路径（防止绕过白名单读取源码/日志）
  if (p.split("/").some((seg) => seg === "..")) return null;
  const norm = path.posix.normalize(p);
  if (norm === "/" || norm === "/index.html") return path.join(ROOT, "index.html");
  if (norm === "/manifest.webmanifest") return path.join(ROOT, "manifest.webmanifest");
  if (norm.startsWith("/assets/")) {
    const assetsRoot = path.join(ROOT, "assets");
    const full = path.resolve(ROOT, "." + norm);
    if (!full.startsWith(assetsRoot + path.sep)) return null;
    return full;
  }
  return null;
}

const server = http.createServer(async (req, res) => {
  let url;
  try { url = new URL(req.url || "/", "http://localhost"); } catch { return sendJson(res, 400, { ok: false }); }

  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8", Allow: "GET, HEAD" });
    return res.end("Method Not Allowed");
  }

  if (url.pathname === "/api/health") {
    const urls = collectUrls();
    return sendJson(res, 200, {
      ok: true,
      app: "西语教练 · Español Coach",
      version: "1.0.0",
      port: PORT,
      urls,
      qr: "/api/qr",
      time: new Date().toISOString()
    });
  }

  if (url.pathname === "/api/qr") {
    if (!QRCode) return sendJson(res, 503, { ok: false, error: "qrcode 依赖未安装，请先 npm install" });
    const urls = collectUrls();
    const wanted = url.searchParams.get("u");
    const allowed = new Set(urls.map((u) => u.url.replace(/\/$/, "")));
    let target = pickPrimary(urls).url;
    if (wanted) {
      const clean = wanted.replace(/\/$/, "");
      if (!allowed.has(clean)) return sendJson(res, 400, { ok: false, error: "url 不在本机可访问地址白名单内" });
      target = clean + "/";
    }
    try {
      const buf = await QRCode.toBuffer(target, { width: 480, margin: 1, errorCorrectionLevel: "M", color: { dark: "#241f1a", light: "#ffffff" } });
      res.writeHead(200, { "Content-Type": "image/png", "Cache-Control": "no-store" });
      return res.end(buf);
    } catch (e) {
      return sendJson(res, 500, { ok: false, error: String((e && e.message) || e) });
    }
  }

  const filePath = resolvePublic(url.pathname);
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
    const isText = [".html", ".js", ".css", ".json", ".webmanifest", ".svg", ".txt"].includes(ext);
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
  console.log("  🇪🇸  西语教练 · Español Coach");
  console.log("  ─────────────────────────────────────────");
  for (const u of urls) console.log(`  ${u.label.padEnd(12, " ")} ${u.url}`);
  console.log(`  QR             http://127.0.0.1:${PORT}/api/qr`);
  console.log("  ─────────────────────────────────────────");
  console.log("  手机与电脑同一 Wi-Fi 可直接打开；外网用 Tailscale 地址。");
  console.log("");
});

server.on("error", (e) => {
  if (e && e.code === "EADDRINUSE") console.error(`端口 ${PORT} 已被占用；可用 PORT=8091 node server.mjs 换端口。`);
  else console.error("服务器启动失败：", e);
  process.exitCode = 1;
});
