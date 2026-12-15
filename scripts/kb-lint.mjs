#!/usr/bin/env node
/**
 * 西语教练 · 案头知识库体检（零依赖；只读，不改任何 KB / 运行时）
 * ------------------------------------------------------------------
 * 用法：node scripts/kb-lint.mjs [--json] [--help]
 *   --json   输出机器可读结果（{ok, kb, checks, errors, warnings}）
 * 校验内容：
 *   1) ES_KB 导出与运行时函数（retrieve/contextBlock/audit/counts/trace/workflow）
 *   2) 条目：数组、必填字段、cat 合法、id 唯一且前缀与类别一致、tags/avoid 结构、scene 合法、pri 范围
 *   3) 计数一致性：ES_KB.size == entries.length == counts() 之和；catLabel 覆盖所有 cat；workflow 5 步
 *   4) 审计规则：auditRuleCount == auditRules.length == 事实规则数 + avoid 规则数；id 唯一；结构完整
 *   5) 事实表述哨兵（仅对当前西语×中拉经贸 KB 生效，按 id 存在与否自适应）：
 *      条目里不得出现“越过船舷”旧表述；不得出现肯定式的“风险…到目的港/到岸”；“自由装卸”只能出现在否定/纠正语境
 *   6) 自检（规则存在时）：固定样例 3 条命中；正确句零误报；FOB/CIF 对比查询同时召回 i-fob + i-cif
 * 退出码：0 通过 / 1 有 error。warning 不影响退出码。
 * 用法示例：npm run kb:lint  |  node scripts/kb-lint.mjs --json
 * 说明：本脚本不联网、不调用模型、不写文件；KB 仍以 assets/js/kb.js 为唯一数据源。
 */
import { pathToFileURL } from "node:url";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
if (args.includes("--help") || args.includes("-h")) {
  console.log("用法：node scripts/kb-lint.mjs [--json]");
  console.log("只读体检 assets/js/kb.js：条目字段/ID/类别/计数/审计规则/事实哨兵/固定样例自检。");
  console.log("退出码：0 通过，1 有 error；--json 输出机器可读结果。");
  process.exit(0);
}
const JSON_MODE = args.includes("--json");

const errors = [];
const warnings = [];
const checks = [];
function err(code, msg) { errors.push({ code, msg }); }
function warn(code, msg) { warnings.push({ code, msg }); }
function check(name, ok, detail) { checks.push({ name, ok: !!ok, detail: detail || "" }); return !!ok; }

globalThis.window = globalThis;
await import(pathToFileURL(path.join(ROOT, "assets/js/kb.js")).href);
const KB = globalThis.ES_KB;

/* ---------- 1) 导出与运行时函数 ---------- */
if (!KB || typeof KB !== "object") {
  console.error("KB LINT FAILED: assets/js/kb.js 未导出 ES_KB");
  process.exit(1);
}
const CATS = ["term", "phrase", "incoterm", "country", "rule"];
const ID_PREFIX = { term: "t-", phrase: "p-", incoterm: "i-", country: "c-", rule: "r-" };
const SCENES = ["trade", "port"];
const fnNames = ["retrieve", "contextBlock", "audit", "counts", "trace", "tokenize"];
const missingFns = fnNames.filter((f) => typeof KB[f] !== "function");
if (missingFns.length) err("E_RUNTIME", "ES_KB 缺少函数：" + missingFns.join(", "));
check("运行时导出", missingFns.length === 0, missingFns.length ? "缺 " + missingFns.join(",") : "retrieve/contextBlock/audit/counts/trace/tokenize 均在");
if (!Array.isArray(KB.workflow) || KB.workflow.length !== 5) err("E_WORKFLOW", "workflow 应为 5 步（检索→装配→生成→审计→落档）");
check("工作流 5 步", Array.isArray(KB.workflow) && KB.workflow.length === 5, "steps=" + ((KB.workflow || []).length));

/* ---------- 2) meta / 条目 ---------- */
const meta = KB.meta || {};
for (const k of ["version", "updated", "name", "sourceNote"]) {
  if (typeof meta[k] !== "string" || !meta[k].trim()) err("E_META", "meta." + k + " 缺失或为空");
}
if (meta.version && !/^\d+\.\d+(\.\d+)?$/.test(meta.version)) warn("W_META_VERSION", "meta.version 不是 x.y(.z) 形式：" + meta.version);
check("meta", !errors.some((e) => e.code === "E_META"), "version=" + (meta.version || "?") + " updated=" + (meta.updated || "?"));

const entries = KB.entries;
if (!Array.isArray(entries) || !entries.length) {
  err("E_ENTRIES", "ES_KB.entries 不是非空数组");
  finish();
} else {
  const ids = new Map(), zhs = new Map();
  const catCount = {};
  entries.forEach((e, i) => {
    const at = "entries[" + i + "]" + (e && e.id ? "(" + e.id + ")" : "");
    if (!e || typeof e !== "object") { err("E_ENTRY", at + " 不是对象"); return; }
    const id = e.id;
    if (typeof id !== "string" || !id.trim()) err("E_ID", at + " 缺少 id");
    else if (!/^[a-z][a-z0-9-]*$/.test(id)) err("E_ID", at + " id 只能小写字母/数字/连字符：" + id);
    else if (ids.has(id)) err("E_ID_DUP", "id 重复：" + id + "（" + ids.get(id) + " 与 " + at + "）");
    else ids.set(id, at);
    if (!CATS.includes(e.cat)) err("E_CAT", at + " cat 非法：" + JSON.stringify(e.cat) + "（允许 " + CATS.join("/") + "）");
    else {
      catCount[e.cat] = (catCount[e.cat] || 0) + 1;
      if (id && !String(id).startsWith(ID_PREFIX[e.cat])) err("E_ID_PREFIX", at + " id 前缀应与类别一致（" + e.cat + " → " + ID_PREFIX[e.cat] + "…）");
    }
    for (const f of ["zh", "es", "note"]) {
      if (typeof e[f] !== "string" || !e[f].trim()) err("E_FIELD", at + " 缺少或空的 " + f);
    }
    if (e.zh) {
      const key = e.zh.trim();
      if (zhs.has(key)) warn("W_ZH_DUP", "中文标题重复（可能造成检索/展示重名）：" + key + "（" + zhs.get(key) + " 与 " + at + "）");
      else zhs.set(key, at);
    }
    if (!Array.isArray(e.tags) || !e.tags.length) err("E_TAGS", at + " tags 应为非空数组");
    else {
      const seen = new Set();
      e.tags.forEach((tg) => {
        if (typeof tg !== "string" || !tg.trim()) err("E_TAGS", at + " tags 含空值/非字符串");
        else {
          const n = tg.trim().toLowerCase();
          if (seen.has(n)) warn("W_TAG_DUP", at + " tags 重复：" + tg);
          seen.add(n);
        }
      });
    }
    if (e.scene !== undefined && !SCENES.includes(e.scene)) err("E_SCENE", at + " scene 非法：" + JSON.stringify(e.scene) + "（允许 trade/port）");
    if (e.pri !== undefined && !(typeof e.pri === "number" && e.pri >= 1 && e.pri <= 3)) err("E_PRI", at + " pri 应为 1–3 的数字");
    if (e.avoid !== undefined) {
      if (!Array.isArray(e.avoid) || !e.avoid.length) err("E_AVOID", at + " avoid 应为非空字符串数组");
      else e.avoid.forEach((a) => {
        if (typeof a !== "string" || !a.trim()) err("E_AVOID", at + " avoid 含空值/非字符串");
        else if (a.trim() === String(e.es || "").trim()) err("E_AVOID", at + " avoid 与 es 相同（无意义）：" + a);
      });
    }
  });
  check("条目字段/ID/类别", !errors.some((e) => ["E_ENTRY", "E_ID", "E_ID_DUP", "E_ID_PREFIX", "E_CAT", "E_FIELD", "E_TAGS", "E_SCENE", "E_PRI", "E_AVOID"].includes(e.code)), entries.length + " 条");
}

/* ---------- 3) 计数一致性 ---------- */
const counts = typeof KB.counts === "function" ? KB.counts() : {};
const sum = Object.values(counts).reduce((a, b) => a + b, 0);
if (KB.size !== entries.length) err("E_SIZE", "ES_KB.size(" + KB.size + ") != entries.length(" + entries.length + ")");
if (sum !== entries.length) err("E_COUNTS", "counts() 之和(" + sum + ") != entries.length(" + entries.length + ")");
for (const c of CATS) {
  if (!counts[c]) err("E_COUNTS", "类别 " + c + " 数量为 0（每类至少 1 条，或从 CATS 移除）");
  if (KB.catLabel && !KB.catLabel[c]) err("E_CATLABEL", "catLabel 缺少类别 " + c);
}
check("计数一致性", KB.size === entries.length && sum === entries.length, "size=" + KB.size + " counts=" + JSON.stringify(counts));

/* ---------- 4) 审计规则 ---------- */
const auditRules = Array.isArray(KB.auditRules) ? KB.auditRules : null;
const avoidCount = entries.filter((e) => Array.isArray(e.avoid) && e.avoid.length).reduce((n, e) => n + e.avoid.length, 0);
if (!auditRules) err("E_AUDIT", "ES_KB.auditRules 缺失（应为规则清单数组）");
else {
  if (KB.auditRuleCount !== auditRules.length) err("E_AUDIT_COUNT", "auditRuleCount(" + KB.auditRuleCount + ") != auditRules.length(" + auditRules.length + ")");
  const ruleIds = new Set();
  auditRules.forEach((r, i) => {
    if (!r || typeof r !== "object") { err("E_AUDIT", "auditRules[" + i + "] 不是对象"); return; }
    if (typeof r.id !== "string" || !r.id.trim()) err("E_AUDIT", "auditRules[" + i + "] 缺少 id");
    else if (ruleIds.has(r.id)) err("E_AUDIT", "审计规则 id 重复：" + r.id);
    else ruleIds.add(r.id);
    if (!["term", "fact"].includes(r.kind)) err("E_AUDIT", "auditRules[" + i + "](" + r.id + ") kind 应为 term/fact");
    if (typeof r.zh !== "string" || !r.zh.trim()) err("E_AUDIT", "auditRules[" + i + "](" + r.id + ") 缺少 zh 主题");
  });
  const factRules = auditRules.length - avoidCount;
  if (factRules < 0) err("E_AUDIT_COUNT", "avoid 规则数(" + avoidCount + ") 超过 auditRules.length(" + auditRules.length + ")");
  check("审计规则", !errors.some((e) => e.code.startsWith("E_AUDIT")), "共 " + auditRules.length + " 条 = 事实/译名 " + factRules + " + 术语 avoid " + avoidCount + "；" + auditRules.map((r) => r.id).join(", "));
}

/* ---------- 5) 事实表述哨兵（西语×中拉经贸 KB 专用；按规则/条目存在自适应） ---------- */
const hasFob = entries.some((e) => e.id === "i-fob");
if (hasFob) {
  const allText = (e) => [e.zh, e.es, e.note, (e.tags || []).join(" ")].join(" ");
  entries.forEach((e) => {
    const t = allText(e);
    if (t.includes("越过船舷")) err("E_FACT_RAIL", e.id + " 含旧表述“越过船舷”（Incoterms 2020 应为“装上船”）");
    if (t.includes("自由装卸")) {
      /* 只允许否定/纠正语境（不是/并非/而非/而不是/不得写成/不写） */
      const idx = t.indexOf("自由装卸");
      const pre = t.slice(Math.max(0, idx - 14), idx);
      if (!/(不是|并非|而非|而不是|不得|不要|不写|误译|错译|错误)/.test(pre)) err("E_FACT_FREELOAD", e.id + " 在肯定语境中出现“自由装卸”：" + pre + "自由装卸");
    }
    /* DDP 等“目的地交货”类术语的风险本来就在目的地交付时转移，不适用本条（只约束 FOB/CIF/CFR 等装运港交货术语） */
    const isDestDelivery = /(DDP|完税后交货)/.test(e.id + " " + (e.zh || "") + " " + (e.note || "") + " " + (e.es || ""));
    const riskDest = /(风险|riesgo)[^。；\n]{0,14}(到|至|在|抵达|到达)(目的港|目的地|destino|到岸|到港)/.exec(t);
    if (riskDest && !isDestDelivery) {
      const pre = t.slice(Math.max(0, riskDest.index - 10), riskDest.index);
      if (!/(不是|并非|而非|而不是|不在|不转移|不延|不到|不代表|不等于|只说明)/.test(pre)) err("E_FACT_RISKDEST", e.id + " 疑似肯定式“风险到目的港/到岸”：" + riskDest[0]);
    }
    const riskShore = /(风险)[^。；\n]{0,6}到岸/.exec(t);
    if (riskShore) {
      const pre = t.slice(Math.max(0, riskShore.index - 10), riskShore.index);
      if (!/(不代表|不等于|不是|并非|而非|不)/.test(pre)) err("E_FACT_RISKSHORE", e.id + " 疑似肯定式“风险到岸”：" + riskShore[0]);
    }
  });
  check("事实哨兵（条目文本）", !errors.some((e) => e.code.startsWith("E_FACT_")), "越船舷旧表述/肯定式自由装卸/风险到目的港 均未出现");
}

/* ---------- 6) 自检（规则/条目存在时；不调用模型） ---------- */
const ruleIds = new Set((auditRules || []).map((r) => r.id));
const auditFn = typeof KB.audit === "function" ? KB.audit : () => [];
const auditShapeOk = (arr) => Array.isArray(arr) && arr.every((a) => a && typeof a.id === "string" && typeof a.wrong === "string" && typeof a.right === "string" && typeof a.zh === "string");
if (hasFob) {
  const demoIds = ["a-fob-freeload", "a-cif-risk-dest", "a-rail-outdated"].filter((id) => ruleIds.has(id));
  if (demoIds.length) {
    const demo = auditFn("FOB 就是自由装卸。CIF 的风险在目的港转移。风险在货物越过船舷时转移。");
    const got = demo.map((a) => a.id);
    const missing = demoIds.filter((id) => !got.includes(id));
    if (!auditShapeOk(demo)) err("E_AUDIT_SHAPE", "audit() 返回项缺少 {id,wrong,right,zh}");
    if (missing.length) err("E_AUDIT_DEMO", "固定样例未命中：" + missing.join(", ") + "（实际 " + got.join(", ") + "）");
    check("审计自检·固定样例", missing.length === 0 && auditShapeOk(demo), "命中 " + got.join(", "));
  }
  const clean = "CIF 卖方承担至目的港的运费与保险，但风险在装运港货物装上船时转移，不是到目的港。";
  const cleanOut = auditFn(clean);
  const cleanOk = Array.isArray(cleanOut) && cleanOut.length === 0;
  if (!cleanOk) err("E_AUDIT_CLEAN", "正确句被审计误报：" + cleanOut.map((a) => a.id).join(", ") + " | " + clean);
  check("审计自检·正确句零误报", cleanOk, cleanOk ? "[]" : JSON.stringify(cleanOut.map((a) => a.id)));
  if (entries.some((e) => e.id === "i-fob") && entries.some((e) => e.id === "i-cif")) {
    const hits = (KB.retrieve("FOB 和 CIF 的区别是什么？我总记混。", { k: 5 }) || []).map((h) => h.entry.id);
    const okPair = hits.includes("i-fob") && hits.includes("i-cif");
    if (!okPair) err("E_RETRIEVE_PAIR", "FOB/CIF 对比查询未同时召回 i-fob + i-cif（实际 " + hits.join(", ") + "）");
    check("检索自检·FOB/CIF 同现", okPair, "top-5: " + hits.join(", "));
  }
}

function finish() {
  const ok = errors.length === 0;
  const summary = {
    ok,
    kb: { version: meta.version || "?", updated: meta.updated || "?", size: KB.size, counts: typeof KB.counts === "function" ? KB.counts() : {}, auditRuleCount: KB.auditRuleCount, auditRuleIds: (auditRules || []).map((r) => r.id) },
    checks,
    errors,
    warnings
  };
  if (JSON_MODE) {
    console.log(JSON.stringify(summary, null, 2));
  } else {
    console.log("");
    console.log("KB LINT " + (ok ? "OK" : "FAILED") + " · assets/js/kb.js（只读，不改运行时）");
    console.log("  " + (KB.size || 0) + " entries  [" + Object.entries(summary.kb.counts).map(([k, v]) => ((KB.catLabel || {})[k] || k) + " " + v).join(" / ") + "]");
    console.log("  audit rules: " + (KB.auditRuleCount || 0) + "  [" + summary.kb.auditRuleIds.join(", ") + "]");
    for (const c of checks) console.log("  " + (c.ok ? "PASS" : "FAIL") + "  " + c.name + (c.detail ? " — " + c.detail : ""));
    if (warnings.length) { console.log("  warnings:"); warnings.forEach((w) => console.log("    - [" + w.code + "] " + w.msg)); }
    if (errors.length) { console.log("  errors:"); errors.forEach((e) => console.log("    - [" + e.code + "] " + e.msg)); }
    console.log(ok ? "\nKB OK: " + KB.size + " entries, " + (KB.auditRuleCount || 0) + " audit rules, " + errors.length + " errors, " + warnings.length + " warnings" : "\nKB LINT FAILED: " + errors.length + " error(s)" + (warnings.length ? ", " + warnings.length + " warning(s)" : ""));
    console.log("");
  }
  process.exitCode = ok ? 0 : 1;
}
finish();