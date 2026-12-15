/**
 * 生成「评委模式 / 现场演示」入口二维码（Pages URL）。
 * 用法：node scripts/make-demo-qr.mjs [url]
 * 默认：https://kleinblue-dev.github.io/spanish-coach/demo.html
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const QRCode = require("qrcode");
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const url = process.argv[2] || "https://kleinblue-dev.github.io/spanish-coach/demo.html";
const out = path.join(ROOT, "assets", "demo-qr.png");
await QRCode.toFile(out, url, { width: 620, margin: 2, errorCorrectionLevel: "M", color: { dark: "#1C1A16", light: "#F2EDE2" } });
console.log(JSON.stringify({ url, out }, null, 2));
