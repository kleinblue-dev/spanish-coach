/**
 * 生成手机访问二维码（本机 / 局域网 / Tailscale）
 * 用法：node scripts/make-qr.mjs [port]
 */
import os from "node:os";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const QRCode = require("qrcode");

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.argv[2] || process.env.PORT || 8090);
const outDir = path.join(ROOT, "qr");
fs.mkdirSync(outDir, { recursive: true });

function urls() {
  const list = [{ kind: "local", label: "本机", url: `http://127.0.0.1:${PORT}/` }];
  const seen = new Set();
  for (const [name, arr] of Object.entries(os.networkInterfaces())) {
    if (/vEthernet|WSL|Hyper-V|VirtualBox|VMware|Bluetooth|Loopback|Docker|Default Switch/i.test(name)) continue;
    for (const ni of arr || []) {
      if (ni.family !== "IPv4" || ni.internal || seen.has(ni.address) || /^169\.254\./.test(ni.address)) continue;
      seen.add(ni.address);
      const isTail = /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(ni.address);
      const isVirtual = /^172\.(1[6-9]|2\d|3[01])\./.test(ni.address);
      list.push({
        kind: isTail ? "tailnet" : "lan",
        label: isTail ? "Tailscale 外网" : isVirtual ? `局域网(${name})` : "同一 Wi-Fi",
        url: `http://${ni.address}:${PORT}/`
      });
    }
  }
  return list;
}

const all = urls();
const results = [];
for (const u of all) {
  if (u.kind === "local") continue;
  const file = path.join(outDir, `${u.kind === "tailnet" ? "tailscale" : "lan"}.png`);
  await QRCode.toFile(file, u.url, { width: 620, margin: 2, errorCorrectionLevel: "M", color: { dark: "#241f1a", light: "#ffffff" } });
  results.push({ ...u, file });
}

await QRCode.toFile(path.join(outDir, "local.png"), all[0].url, { width: 480, margin: 2, color: { dark: "#241f1a", light: "#ffffff" } });
console.log(JSON.stringify({ port: PORT, urls: all, qr: results }, null, 2));
