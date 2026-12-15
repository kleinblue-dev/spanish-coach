/**
 * 开发用截图脚本（不参与线上构建）
 * 通过 CDP 精确控制视口，避免 chrome --window-size 在 new headless 下只裁窗口不裁视口的问题。
 * 用法：node scripts/shot.mjs <url> <out.png> [width] [height] [full]
 * 前置：已用 `--remote-debugging-port=9222` 启动 Chrome。
 */
import fs from "node:fs";

const [, , url, out, w = "430", h = "932", full = "0"] = process.argv;
const W = Number(w), H = Number(h);

const list = await (await fetch("http://127.0.0.1:9222/json/list")).json();
const page = list.find((t) => t.type === "page");
if (!page) throw new Error("没有可用的 page 目标");

const ws = new WebSocket(page.webSocketDebuggerUrl);
let seq = 0;
const pending = new Map();
const waiters = new Map();

ws.addEventListener("message", (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
  } else if (msg.method && waiters.has(msg.method)) {
    const list = waiters.get(msg.method);
    waiters.delete(msg.method);
    list.forEach((fn) => fn(msg.params));
  }
});

const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });

const once = (method, timeout = 8000) =>
  new Promise((resolve) => {
    const t = setTimeout(() => resolve(null), timeout);
    const arr = waiters.get(method) || [];
    arr.push((p) => { clearTimeout(t); resolve(p); });
    waiters.set(method, arr);
  });

await new Promise((r) => ws.addEventListener("open", r, { once: true }));
await send("Page.enable");
await send("Network.enable");
await send("Network.setCacheDisabled", { cacheDisabled: true });
await send("Emulation.setDeviceMetricsOverride", {
  width: W, height: H, deviceScaleFactor: 2, mobile: true
});
await send("Page.navigate", { url });
await once("Page.loadEventFired");
await new Promise((r) => setTimeout(r, 1400));

let clip;
if (full === "1") {
  const m = await send("Page.getLayoutMetrics");
  const size = m.cssContentSize || m.contentSize;
  clip = { x: 0, y: 0, width: W, height: Math.ceil(size.height), scale: 1 };
}
const shot = await send("Page.captureScreenshot", {
  format: "png",
  captureBeyondViewport: full === "1",
  ...(clip ? { clip } : {})
});
fs.writeFileSync(out, Buffer.from(shot.data, "base64"));
console.log("saved", out, W + "x" + (clip ? Math.ceil(clip.height) : H));
ws.close();
process.exit(0);
