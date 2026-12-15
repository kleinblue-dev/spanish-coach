/**
 * 生成西语发音音频（内置录音，手机端优先播放，避免依赖手机 TTS 语音包）
 * 用法：node scripts/generate-audio.cjs [--limit N] [--voice es-ES-ElviraNeural]
 * 依赖：npm i -D msedge-tts（联网，走 Microsoft Edge 在线语音）
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { MsEdgeTTS, OUTPUT_FORMAT } = require("msedge-tts");

const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "assets", "audio");
const MAP_FILE = path.join(ROOT, "assets", "js", "audio-map.js");
const VOICE = (process.argv.find((a, i) => a === "--voice") ? process.argv[process.argv.indexOf("--voice") + 1] : "es-ES-ElviraNeural");
const LIMIT = (() => { const i = process.argv.indexOf("--limit"); return i > 0 ? Number(process.argv[i + 1]) : 0; })();
const CONCURRENCY = 3;

// ---------- 读取 data.js ----------
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, "assets/js/data.js"), "utf8"), ctx);
const D = ctx.window.ES_DATA;

// ---------- 收集要发音的文本（去重） ----------
const items = [];
const add = (text, kind, ref) => { if (text && typeof text === "string") items.push({ text: text.trim(), kind, ref }); };
D.units.forEach(u => u.words.forEach((w, i) => { add(w[0], "word", u.id + "-" + i); add(w[3], "example", u.id + "-" + i); }));
D.scenes.forEach(s => s.lines.forEach((l, i) => add(l[1], "line", s.id + "-" + i)));
D.quotes.forEach((q, i) => add(q[0], "quote", "q" + i));
D.phrases.forEach((p, i) => add(p[0], "phrase", "p" + i));
(D.countries || []).forEach((c, i) => add(c.line, "country", "c" + i));
add("Hola. Esta es una prueba de sonido.", "test", "test");

const seen = new Map(); // text -> filename
const tasks = [];
const prefix = { word: "w", example: "e", line: "s", quote: "q", phrase: "p", country: "c", test: "t" };
const counters = {};
for (const it of items) {
  if (seen.has(it.text)) continue;
  const p = prefix[it.kind] || "x";
  counters[p] = (counters[p] || 0) + 1;
  const file = p + "-" + String(counters[p]).padStart(3, "0") + ".mp3";
  seen.set(it.text, file);
  tasks.push({ text: it.text, file, kind: it.kind });
}
const todo = LIMIT > 0 ? tasks.slice(0, LIMIT) : tasks;
fs.mkdirSync(OUT_DIR, { recursive: true });

// ---------- 合成 ----------
async function synthOne(task, attempt) {
  attempt = attempt || 1;
  const tmp = path.join(OUT_DIR, "_tmp_" + Date.now() + "_" + Math.random().toString(36).slice(2));
  fs.mkdirSync(tmp, { recursive: true });
  try {
    const tts = new MsEdgeTTS();
    await tts.setMetadata(VOICE, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    await tts.toFile(tmp, task.text);
    const src = path.join(tmp, "audio.mp3");
    const stat = fs.statSync(src);
    if (!stat.size || stat.size < 1500) throw new Error("audio too small: " + stat.size);
    fs.copyFileSync(src, path.join(OUT_DIR, task.file));
    return stat.size;
  } finally {
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) {}
  }
}

(async () => {
  console.log(`voice=${VOICE} tasks=${todo.length} (unique texts=${seen.size})`);
  let done = 0, bytes = 0, failed = [];
  let idx = 0;
  const workers = Array.from({ length: CONCURRENCY }, async () => {
    while (true) {
      const i = idx++;
      if (i >= todo.length) break;
      const t = todo[i];
      let ok = false;
      for (let attempt = 1; attempt <= 3 && !ok; attempt++) {
        try {
          const size = await synthOne(t, attempt);
          done++; bytes += size; ok = true;
        } catch (e) {
          if (attempt === 3) { failed.push({ text: t.text, file: t.file, error: String(e && e.message || e) }); }
          else await new Promise(r => setTimeout(r, 800 * attempt));
        }
      }
      if (done % 20 === 0 || done === todo.length) console.log(`  ${done}/${todo.length} (${(bytes / 1024 / 1024).toFixed(2)} MB)`);
    }
  });
  await Promise.all(workers);

  // 生成映射（限制模式下只合并已有文件）
  const map = {};
  for (const [text, file] of seen) {
    if (fs.existsSync(path.join(OUT_DIR, file))) map[text] = file;
  }
  let prev = {};
  try {
    const cur = fs.readFileSync(MAP_FILE, "utf8");
    const m = cur.match(/window\.ES_AUDIO = (\{[\s\S]*\});/);
    if (m) prev = JSON.parse(m[1]);
  } catch (e) {}
  const merged = Object.assign({}, prev, map);
  fs.mkdirSync(path.dirname(MAP_FILE), { recursive: true });
  fs.writeFileSync(MAP_FILE, "/* 西语发音音频映射（scripts/generate-audio.cjs 生成） */\nwindow.ES_AUDIO = " + JSON.stringify(merged, null, 2) + ";\n", "utf8");
  console.log(`DONE files=${done}/${todo.length} bytes=${(bytes / 1024 / 1024).toFixed(2)}MB map=${Object.keys(merged).length}`);
  if (failed.length) { console.log("FAILED:", JSON.stringify(failed.slice(0, 10), null, 2)); process.exitCode = 1; }
})().catch(e => { console.error("GENERATE FAIL", e); process.exit(1); });
