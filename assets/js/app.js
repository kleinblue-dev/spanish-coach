/* ============================================================
   西语教练 · RUTA 西语行纪 — 应用逻辑 v4.0.0
   纯前端、零依赖；学习数据只写入本机 localStorage（key 保持 escoach.v1）。
   本版：编辑手账式界面 + 本机 Qwen 3-4B 陪练（window.ES_AI）。
   保留：SM-2 间隔复习、弱项加权出题、口语跟读编辑距离评分、分享/二维码、声音自检。
   ============================================================ */
(function () {
  "use strict";

  var DATA = window.ES_DATA;
  if (!DATA) { document.getElementById("view").innerHTML = "<p style='padding:40px 20px;text-align:center'>内容数据加载失败，请刷新页面。</p>"; return; }

  /* ---------------- 基础工具 ---------------- */
  var LS_KEY = "escoach.v1";
  var INTERVALS = [0, 1, 2, 4, 7, 15, 30, 60]; // 按盒子索引（天）
  var DAY_MS = 86400000;
  var SPRITE = "assets/img/sprite.svg";
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var view = $("#view");

  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function dayStr(d) { d = d || new Date(); return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
  function today() { return dayStr(); }
  function parseDay(s) { var a = s.split("-"); return new Date(+a[0], +a[1] - 1, +a[2]); }
  function addDays(s, n) { var d = parseDay(s); d.setDate(d.getDate() + n); return dayStr(d); }
  function diffDays(a, b) { return Math.round((parseDay(b) - parseDay(a)) / DAY_MS); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]; }); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function shuffle(arr) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function unique(arr) { return arr.filter(function (v, i) { return arr.indexOf(v) === i; }); }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }

  var toastTimer = null;
  function toast(msg) {
    var el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2600);
  }

  /* ---------------- 图标（自绘 sprite，无 emoji） ---------------- */
  function ico(name, cls) {
    return '<svg class="ico' + (cls ? " " + cls : "") + '" aria-hidden="true" focusable="false"><use href="' + SPRITE + "#i-" + name + '"></use></svg>';
  }

  /* ---------------- 本地存储（兼容旧版 escoach.v1 档案） ---------------- */
  function defaultState() {
    return {
      v: 1,
      created: today(),
      name: "",
      settings: { rate: 0.95, hideZh: false },
      streak: 0,
      bestStreak: 0,
      lastStudy: null,
      history: {},
      srs: {},
      weak: {},
      speech: { tries: 0, passes: 0, best: {} },
      totals: { seen: 0, correct: 0, answered: 0, rounds: 0, scenesHeard: 0 }
    };
  }

  var state = defaultState();
  function loadState() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (!raw) return;
      var saved = JSON.parse(raw);
      if (!saved || typeof saved !== "object") return;
      state = Object.assign(defaultState(), saved);
      state.settings = Object.assign(defaultState().settings, saved.settings || {});
      state.totals = Object.assign(defaultState().totals, saved.totals || {});
      state.history = saved.history || {};
      state.srs = saved.srs || {};
      state.weak = saved.weak || {};
      state.speech = saved.speech || { tries: 0, passes: 0, best: {} };
    } catch (e) { console.warn("读取本地数据失败，使用新档案", e); }
  }
  function save() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(state)); }
    catch (e) { toast("本地存储不可用，学习记录无法保存"); console.warn(e); }
  }

  function getDay(date) {
    if (!state.history[date]) state.history[date] = { words: [], quiz: 0, scenes: [], correct: 0, answered: 0 };
    var h = state.history[date];
    if (!Array.isArray(h.words)) h.words = [];
    if (!Array.isArray(h.scenes)) h.scenes = [];
    return h;
  }

  function markStudy() {
    var t = today();
    if (state.lastStudy === t) return false;
    if (state.lastStudy && diffDays(state.lastStudy, t) === 1) state.streak = (state.streak || 0) + 1;
    else state.streak = 1;
    state.lastStudy = t;
    state.bestStreak = Math.max(state.bestStreak || 0, state.streak);
    save();
    updateStreakChip(true);
    return true;
  }

  function updateStreakChip(bump) {
    var n = $("#streakNum"), chip = $("#streakChip");
    if (!n) return;
    n.textContent = state.streak || 0;
    if (chip) chip.setAttribute("aria-label", "连续打卡 " + (state.streak || 0) + " 天，前往行囊");
    if (bump && chip) { chip.classList.remove("bump"); void chip.offsetWidth; chip.classList.add("bump"); }
  }

  function dailyStats() {
    var h = getDay(today());
    var words = unique(h.words).length;
    var quiz = h.quiz || 0;
    var scenes = unique(h.scenes).length;
    var tasks = [words >= 10, quiz >= 1, scenes >= 1];
    var done = tasks.filter(Boolean).length;
    return { words: words, quiz: quiz, scenes: scenes, tasks: tasks, done: done };
  }

  /* ---------------- 日期（西语 + 中文） ---------------- */
  var ES_WEEKDAYS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  var ES_MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  var ZH_WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
  function esDateLong(d) {
    d = d || new Date();
    var w = ES_WEEKDAYS[d.getDay()];
    return w.charAt(0).toUpperCase() + w.slice(1) + ", " + d.getDate() + " de " + ES_MONTHS[d.getMonth()];
  }
  function zhDateShort(d) {
    d = d || new Date();
    return (d.getMonth() + 1) + "月" + d.getDate() + "日 · " + ZH_WEEKDAYS[d.getDay()];
  }

  /* ---------------- 词库索引 ---------------- */
  var WORDS = [];
  DATA.units.forEach(function (u) {
    u.words.forEach(function (w, i) {
      WORDS.push({
        id: u.id + "-" + i, unitId: u.id, unitName: u.name, unitEmoji: u.emoji, level: u.level,
        es: w[0], zh: w[1], pos: w[2], ex: w[3], exZh: w[4], order: WORDS.length
      });
    });
  });
  var WORD_MAP = {};
  WORDS.forEach(function (w) { WORD_MAP[w.id] = w; });
  var SCENE_MAP = {};
  DATA.scenes.forEach(function (s) { SCENE_MAP[s.id] = s; });

  /* 场景图标 / 角色（Lucía 扮演每段对话里的 A 方） */
  var SCENE_ICON = { cafe: "cafe", airport: "airport", hotel: "hotel", restaurant: "restaurant", directions: "directions", shop: "shop", doctor: "doctor", friends: "friends", trade: "trade", port: "port" };
  var SCENE_ROLE = { trade: "智利采购商", port: "货主 · 查询货件", cafe: "咖啡店店员", airport: "值机柜员", hotel: "酒店前台", restaurant: "餐厅服务员", directions: "问路的游客", shop: "服装店店员", doctor: "医生", friends: "新朋友" };
  function sceneIco(id) { return ico(SCENE_ICON[id] || "escenas"); }
  function sceneRole(s) { return SCENE_ROLE[s.id] || "对话角色"; }
  function esTitle(s) { return String(s.title || "").split("·")[0].trim(); }

  /* ---------------- 发音（内置录音优先，系统 TTS 兜底） ----------------
   * 第一性原理：手机上没有「能出声」的保证——
   *   ① 微信内置浏览器/X5 可能没有 speechSynthesis；
   *   ② 安卓常见无西语语音包；③ iPhone 静音键会静音语音合成。
   * 因此把发音做成独立资源（assets/audio/*.mp3），播放走 HTMLAudioElement；
   * 系统 TTS 只作兜底，并内置「声音自检」把失败原因显性化。
   */
  var AUDIO_MAP = (window.ES_AUDIO && typeof window.ES_AUDIO === "object") ? window.ES_AUDIO : {};
  var TEST_AUDIO_TEXT = "Hola. Esta es una prueba de sonido.";
  var audioEl = null;
  var audioToken = 0;

  function getAudioEl() {
    if (!audioEl) {
      audioEl = new Audio();
      audioEl.preload = "auto";
      audioEl.setAttribute("playsinline", "");
      audioEl.setAttribute("webkit-playsinline", "");
    }
    return audioEl;
  }

  var TTS = {
    supported: typeof window.speechSynthesis !== "undefined" && typeof window.SpeechSynthesisUtterance !== "undefined",
    voice: null,
    hasSpanish: false,
    warned: false,
    noSoundWarned: false,
    lastMethod: "",
    lastError: "",
    voices: [],
    _seq: 0,
    _startSeq: 0,
    init: function () {
      if (!this.supported) return;
      var self = this;
      var load = function () {
        var vs = window.speechSynthesis.getVoices() || [];
        self.voices = vs;
        if (!vs.length) return;
        var es = vs.filter(function (v) { return /^es([-_]|$)/i.test(v.lang); });
        self.hasSpanish = es.length > 0;
        if (!es.length) { self.voice = null; return; }
        var score = function (v) {
          var s = 0;
          if (/es-ES/i.test(v.lang)) s += 4;
          if (/es-MX|es-US|es-419/i.test(v.lang)) s += 3;
          if (/Google/i.test(v.name)) s += 3;
          if (/Microsoft|Helena|Sabina|Mónica|Monica|Paulina|Elvira|Dalia/i.test(v.name)) s += 2;
          if (v.localService) s += 1;
          return s;
        };
        es.sort(function (x, y) { return score(y) - score(x); });
        self.voice = es[0];
        document.dispatchEvent(new CustomEvent("tts-ready"));
      };
      load();
      window.speechSynthesis.onvoiceschanged = load;
      setTimeout(load, 900);
      setTimeout(load, 2500);
    },
    audioCount: function () { return Object.keys(AUDIO_MAP).length; },
    hasAudio: function (text) { return !!(AUDIO_MAP && AUDIO_MAP[text]); },
    warm: function () { return getAudioEl(); },
    playAudio: function (text, onstart, onend, onfail) {
      var file = AUDIO_MAP && AUDIO_MAP[text];
      if (!file) return false;
      var el = getAudioEl();
      var token = ++audioToken;
      try { el.pause(); } catch (e) {}
      try { el.currentTime = 0; } catch (e) {}
      el.onplaying = function () { if (token !== audioToken) return; TTS.lastMethod = "audio"; if (onstart) onstart(); };
      el.onended = function () { if (token !== audioToken) return; if (onend) onend(); };
      el.onerror = function () { if (token !== audioToken) return; TTS.lastError = "audio-error"; if (onfail) onfail(); else if (onend) onend(); };
      el.src = "assets/audio/" + file;
      var p = el.play();
      if (p && typeof p.catch === "function") {
        p.catch(function (err) {
          if (token !== audioToken) return;
          TTS.lastError = "audio-blocked:" + ((err && err.name) || "");
          if (onfail) onfail(); else if (onend) onend();
        });
      }
      return true;
    },
    speakTTS: function (text, onstart, onend) {
      if (!this.supported || !text) { if (onend) onend(); return false; }
      try {
        if (window.speechSynthesis.paused) window.speechSynthesis.resume();
        window.speechSynthesis.cancel();
        var u = new window.SpeechSynthesisUtterance(String(text));
        u.lang = this.voice ? this.voice.lang : "es-ES";
        if (this.voice) u.voice = this.voice;
        u.rate = clamp(state.settings.rate || 0.95, 0.6, 1.4);
        u.pitch = 1;
        u.volume = 1;
        var done = false, safetyTimer = null;
        var self = this;
        function finish() {
          if (done) return;
          done = true;
          if (safetyTimer) clearTimeout(safetyTimer);
          if (onend) onend();
        }
        u.onstart = function () { TTS.lastMethod = "tts"; if (onstart) onstart(); };
        if (onend) {
          u.onend = finish;
          u.onerror = function (e) { TTS.lastError = "tts-" + ((e && e.error) || "error"); finish(); };
          var est = Math.max(1600, String(text).length * 95);
          safetyTimer = setTimeout(finish, est + 1200);
        }
        window.speechSynthesis.speak(u);
        if (!this.hasSpanish && !this.warned) {
          this.warned = true;
          setTimeout(function () { toast("系统未装西语语音包：优先使用内置录音；若无声请到「行囊 → 声音自检」排查。"); }, 400);
        }
        return true;
      } catch (e) { this.lastError = "tts-throw"; if (onend) onend(); return false; }
    },
    speak: function (text, onend) {
      if (!text) { if (onend) onend(); return false; }
      var self = this;
      var seq = ++this._seq;
      var markStart = function () { self._startSeq = seq; };
      var handled = false;
      var fallback = function () {
        if (handled) return;
        handled = true;
        self.speakTTS(text, markStart, onend);
      };
      if (this.hasAudio(text)) {
        var okAudio = this.playAudio(text, markStart, function () { handled = true; if (onend) onend(); }, fallback);
        if (okAudio) { this._watch(seq); return true; }
      }
      var ok = this.speakTTS(text, markStart, onend);
      if (ok) this._watch(seq);
      else if (!this.noSoundWarned) {
        this.noSoundWarned = true;
        toast("当前环境无法发声：微信内置浏览器可能不支持语音，请点右上角「···」→「在浏览器打开」。");
      }
      return ok;
    },
    _watch: function (seq) {
      setTimeout(function () {
        if (TTS._startSeq === seq || TTS._seq !== seq || TTS.noSoundWarned || document.hidden) return;
        TTS.noSoundWarned = true;
        if (!TTS.lastError) TTS.lastError = "no-sound";
        toast("没有听到声音？检查媒体音量/静音键，或到「行囊 → 声音自检」排查");
      }, 2200);
    },
    stop: function () {
      if (this.supported) { try { window.speechSynthesis.cancel(); } catch (e) {} }
      if (audioEl) { try { audioEl.pause(); } catch (e) {} audioToken++; }
    }
  };

  /* iOS 需要在用户手势内初始化/解锁音频通道：首次触摸即预热 HTMLAudio */
  document.addEventListener("pointerdown", function () { TTS.warm(); }, { once: true, capture: true });

  /* ---------------- 路由 ---------------- */
  var current = { route: "today", param: null };

  function parseHash() {
    var h = (location.hash || "").replace(/^#\/?/, "");
    var parts = h.split("/");
    var route = parts[0] || "today";
    return { route: route, param: parts[1] ? decodeURIComponent(parts[1]) : null };
  }

  function nav(route, param) {
    var target = "#/" + route + (param ? "/" + encodeURIComponent(param) : "");
    if (location.hash === target) { render(); return; }
    location.hash = target;
  }

  function markTab(route) {
    var map = { today: "today", vocab: "vocab", scenes: "scenes", scene: "scenes", chat: "scenes", drill: "drill", quiz: "drill", speech: "drill", grammar: "drill", silk: "today", me: "me" };
    var active = map[route] || "today";
    var tabs = document.querySelectorAll(".tab");
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute("data-route") === active;
      tabs[i].classList.toggle("active", on);
      tabs[i].setAttribute("aria-current", on ? "page" : "false");
    }
  }

  function render() {
    var r = parseHash();
    if (r.route !== "speech") stopRecognition();
    if (!ROUTES[r.route]) {
      try { history.replaceState(null, "", "#/today"); } catch (e) { location.hash = "#/today"; return; }
      r = { route: "today", param: null };
    }
    current = r;
    TTS.stop();
    markTab(r.route);
    var fn = ROUTES[r.route] || ROUTES.today;
    try {
      fn(r.param);
    } catch (e) {
      console.error(e);
      view.innerHTML = '<div class="page page-error"><div class="error-sheet"><div class="kicker"><span class="kicker-es">ERROR</span><span class="kicker-rule" aria-hidden="true"></span></div><h1 class="error-title">这一页没有排好版</h1><p class="error-text">页面渲染出错：' + esc(e.message) + '</p><button class="btn btn-solid-ink" type="button" data-action="home">回到首页</button></div></div>';
      syncShell();
    }
    updateStreakChip(false);
  }

  function setView(html, opts) {
    opts = opts || {};
    view.innerHTML = html;
    if (!opts.keepScroll) { try { window.scrollTo(0, 0); } catch (e) {} }
    syncShell();
  }

  /* ---------------- 外壳同步（日期 / 打卡 / 今日路线） ---------------- */
  function updateRailRoute() {
    var el = $("#railRoute");
    if (!el) return;
    var d = dailyStats();
    var stops = [
      { no: "01", zh: "词", es: "Vocabulario", done: d.tasks[0] },
      { no: "02", zh: "测", es: "Prueba", done: d.tasks[1] },
      { no: "03", zh: "听", es: "Escena", done: d.tasks[2] }
    ];
    el.innerHTML = '<div class="rail-route-head"><span class="kicker-es">RUTA DE HOY</span><span class="rail-route-count"><b class="num">' + d.done + '</b> / 3</span></div>' +
      '<ol class="rail-stops">' + stops.map(function (s) {
        return '<li class="rail-stop' + (s.done ? " done" : "") + '"><span class="rail-stop-no">' + s.no + '</span><span class="rail-stop-name">' + s.zh + ' <span class="rail-stop-es">' + s.es + '</span></span><span class="rail-stop-state">' + (s.done ? "已到站" : "待出发") + "</span></li>";
      }).join("") + "</ol>";
  }

  function syncShell() {
    var md = $("#mastheadDate");
    if (md) md.innerHTML = '<span class="md-es">' + esc(esDateLong()) + '</span><span class="md-zh">' + esc(zhDateShort()) + "</span>";
    var rd = $("#railDate");
    if (rd) rd.textContent = esDateLong();
    updateStreakChip(false);
    updateRailRoute();
    var ck = $("#colophonKb");
    if (ck && window.ES_KB && window.ES_KB.size) ck.textContent = window.ES_KB.size;
  }

  /* ---------------- 共享组件 ---------------- */
  function pageHead(o) {
    o = o || {};
    return '<header class="page-head">' +
      '<div class="ph-main">' +
        '<div class="kicker">' + (o.num ? '<span class="kicker-num">' + esc(o.num) + "</span>" : "") +
          '<span class="kicker-es">' + esc(o.es || "") + '</span><span class="kicker-rule" aria-hidden="true"></span></div>' +
        '<h1 class="ph-title">' + (o.title || "") + "</h1>" +
        (o.sub ? '<p class="ph-sub">' + o.sub + "</p>" : "") +
      "</div>" +
      (o.seal ? '<div class="ph-side"><span class="seal ' + (o.sealCls || "") + '">' + o.seal + "</span></div>" : "") +
    "</header>";
  }

  function sectionHead(o) {
    o = o || {};
    return '<div class="section-head">' +
      '<div class="sh-main">' + (o.num ? '<span class="sh-num">' + esc(o.num) + "</span>" : "") +
        '<h2 class="sh-title">' + (o.title || "") + "</h2>" + (o.es ? '<span class="sh-es">' + esc(o.es) + "</span>" : "") +
      "</div>" +
      (o.side ? '<div class="sh-side">' + o.side + "</div>" : "") +
    "</div>";
  }

  function speakBtn(text, cls, label) {
    return '<button class="ico-btn icon-btn speak-btn' + (cls ? " " + cls : "") + '" type="button" data-action="speak" data-text="' + esc(text) + '" aria-label="' + esc(label || ("朗读：" + text)) + '">' + ico("speaker") + "</button>";
  }

  function greetingEs() {
    var h = new Date().getHours();
    if (h < 6) return "Buenas noches";
    if (h < 12) return "Buenos días";
    if (h < 20) return "Buenas tardes";
    return "Buenas noches";
  }

  function srsInfo(id) { return state.srs[id] || null; }
  function boxOf(id) { var s = srsInfo(id); return s ? s.box || 1 : 0; }

  function dueWords() {
    var t = today();
    return WORDS.filter(function (w) { var s = srsInfo(w.id); return s && s.due && s.due <= t; });
  }
  function newWords() {
    return WORDS.filter(function (w) { return !srsInfo(w.id); });
  }
  function learnedCount() { return WORDS.filter(function (w) { return !!srsInfo(w.id); }).length; }
  function masteredCount() { return WORDS.filter(function (w) { return boxOf(w.id) >= 3; }).length; }

  /* ---------------- 今日 · HOY ---------------- */
  var ROUTES = {};

  function indexItem(o) {
    return '<button class="index-item" type="button" data-action="' + o.action + '"' + (o.kind ? ' data-kind="' + o.kind + '"' : "") + ">" +
      '<span class="index-no">' + o.no + "</span>" +
      '<span class="index-ico" aria-hidden="true">' + ico(o.icon) + "</span>" +
      '<span class="index-body"><span class="index-name">' + esc(o.name) + '<span class="index-es">' + esc(o.es) + '</span></span><span class="index-desc">' + esc(o.desc) + "</span></span>" +
      '<span class="index-go" aria-hidden="true">' + ico("arrow-right") + "</span>" +
    "</button>";
  }

  function taskItem(o) {
    return '<div class="task-item' + (o.done ? " done" : "") + '">' +
      '<span class="task-no">' + o.no + "</span>" +
      '<span class="task-check" aria-hidden="true">' + (o.done ? ico("check") : "") + "</span>" +
      '<div class="task-body">' +
        '<div class="task-name">' + esc(o.name) + '<span class="task-es">' + esc(o.es) + "</span></div>" +
        '<div class="task-desc">' + esc(o.desc) + "</div>" +
      "</div>" +
      '<div class="task-side">' +
        '<span class="task-meta"><b class="num">' + esc(o.meta) + "</b></span>" +
        '<span class="task-state">' + (o.done ? "已完成" : "未完成") + "</span>" +
      "</div>" +
      '<button class="task-go ico-btn" type="button" data-action="' + o.action + '" data-kind="' + (o.kind || "") + '" aria-label="' + esc(o.actionLabel || o.name) + '">' + ico("arrow-right") + "</button>" +
    "</div>";
  }

  ROUTES.today = function () {
    var d = dailyStats();
    var q = DATA.quotes[new Date().getDate() % DATA.quotes.length];
    var tip = DATA.tips[new Date().getDate() % DATA.tips.length];
    var due = dueWords().length;
    var allDone = d.tasks.every(Boolean);
    var ctaText = d.words === 0 ? "开始今天的行程" : (allDone ? "今日行程已完成" : "继续今天的行程");
    var ctaAction = allDone ? "open-vocab" : "start-session";
    var ctaIcon = ico(allDone ? "check" : "arrow-right");
    var ctaCls = allDone ? "btn-solid-ink" : "btn-solid-lacre";
    var stopList = [
      { no: "01", zh: "词", es: "Vocabulario", done: d.tasks[0] },
      { no: "02", zh: "测", es: "Prueba", done: d.tasks[1] },
      { no: "03", zh: "听", es: "Escena", done: d.tasks[2] }
    ];
    var left = [];
    if (!d.tasks[0]) left.push("还差 " + Math.max(0, 10 - d.words) + " 个词");
    if (!d.tasks[1]) left.push("1 轮测验");
    if (!d.tasks[2]) left.push("1 段对话");
    var progressExtra = left.length
      ? left.join(" · ") + (due ? " · " + due + " 个旧词待复习" : "")
      : "三站都已到站" + (due ? " · " + due + " 个旧词待复习" : "");
    var streakStamp = state.streak
      ? '<div class="streak-stamp"><span class="ss-kicker">EN RUTA</span><span class="ss-big">第 <b class="num">' + state.streak + '</b> 天</span><span class="ss-label">连续打卡</span></div>'
      : '<div class="streak-stamp is-empty"><span class="ss-kicker">EN RUTA</span><span class="ss-big">待启程</span><span class="ss-label">今天出发</span></div>';

    var html = '<div class="page page-today">';
    html += '<section class="cover" aria-labelledby="coverTitle">' +
      '<div class="cover-main">' +
        '<div class="cover-kicker"><span class="kicker-num">01</span><span class="kicker-es">HOY · ITINERARIO</span><span class="kicker-rule" aria-hidden="true"></span><span class="cover-date">De Madrid a Shanghái</span></div>' +
        '<p class="cover-greet">' + esc(greetingEs()) + ", viajero.</p>" +
        '<h1 class="cover-title" id="coverTitle">Hoy, <em>una parada más.</em></h1>' +
        '<p class="cover-zh">今天，再走一站。</p>' +
        '<p class="cover-sub">10 个词 · 1 轮测验 · 1 段对话，约 12 分钟。</p>' +
        '<div class="cover-progress"><span class="cover-progress-main">今日行程 <b class="num">' + d.done + '</b> / 3 站</span><span class="cover-progress-extra">' + esc(progressExtra) + "</span></div>" +
        '<div class="cover-cta-row">' +
          '<button class="btn ' + ctaCls + ' btn-lg cover-cta" type="button" data-action="' + ctaAction + '"><span>' + ctaText + "</span>" + ctaIcon + "</button>" +
          '<span class="cover-note">学习记录只存本机 · 每天一小步</span>' +
        "</div>" +
      "</div>" +
      '<aside class="cover-side">' +
        streakStamp +
        '<img class="cover-map" src="assets/img/route-map.svg" alt="今日路线：词册 — 测验 — 情境，从马德里到上海" width="380" height="250">' +
        '<ol class="cover-stops" aria-label="今日三站">' + stopList.map(function (s) {
          return '<li class="cover-stop' + (s.done ? " done" : "") + '"><span class="stop-no">' + s.no + '</span><span class="stop-name">' + s.zh + ' <span class="stop-es">' + s.es + '</span></span><span class="stop-state">' + (s.done ? ico("check") + "已到站" : "待出发") + "</span></li>";
        }).join("") + "</ol>" +
      "</aside>" +
    "</section>";

    html += '<section class="section section-itinerary" aria-label="今日行程单">' +
      sectionHead({ num: "02", title: "行程单", es: "Itinerario", side: '<span class="sh-note">今日 <b class="num">' + d.done + "</b> / 3 站</span>" }) +
      '<div class="itinerary">' +
        taskItem({ no: "01", done: d.tasks[0], name: "认识 10 个单词", es: "Vocabulario", desc: "闪卡 · SM-2 间隔复习", meta: d.words + " / 10", action: "start-session", actionLabel: "去认识 10 个单词" }) +
        taskItem({ no: "02", done: d.tasks[1], name: "完成 1 轮测验", es: "Prueba", desc: "听力 / 选择 / 变位，每轮 10 题", meta: Math.min(d.quiz, 1) + " / 1", action: "open-drill", actionLabel: "去训练场" }) +
        taskItem({ no: "03", done: d.tasks[2], name: "听 1 段情景对话", es: "Escena", desc: "真实场景 · 可跟读与角色扮演", meta: Math.min(d.scenes, 1) + " / 1", action: "open-scenes", actionLabel: "去情境" }) +
      "</div>" +
    "</section>";

    html += '<section class="quote-block" aria-label="今日一句">' +
      '<div class="quote-rule" aria-hidden="true"></div>' +
      '<blockquote class="quote-es">' + esc(q[0]) + "</blockquote>" +
      '<p class="quote-zh">' + esc(q[1]) + "</p>" +
      '<div class="quote-foot"><span class="quote-tag"><span class="kicker-es">CITA DEL DÍA</span><span class="quote-tag-zh">今日一句</span></span>' +
        '<button class="btn btn-outline btn-sm quote-say" type="button" data-action="speak" data-text="' + esc(q[0]) + '">' + ico("speaker") + " 听发音</button>" +
      "</div>" +
    "</section>";

    html += '<section class="lucia-card" aria-label="同行 · Lucía">' +
      '<img class="lucia-seal" src="assets/img/lucia-seal.svg" alt="" width="76" height="76">' +
      '<div class="lucia-main">' +
        '<div class="lucia-kicker"><span class="kicker-es">EN COMPAÑÍA</span><span class="status-dot" data-ai-dot data-state="checking" aria-hidden="true"></span><span class="lucia-status" data-ai-status="home">正在检测本地模型…</span></div>' +
        '<h2 class="lucia-name">Lucía <span class="lucia-name-role">本地陪练</span></h2>' +
        '<p class="lucia-desc">Qwen 3-4B · 本机运行 · 零 API Key。外贸洽谈、港口物流，或任何一句西语，都可以先问她。</p>' +
        '<div class="lucia-actions">' +
          '<button class="btn btn-solid-ink btn-sm" type="button" data-action="open-chat" data-id="trade">去聊聊 ' + ico("arrow-right") + "</button>" +
          '<button class="btn btn-outline btn-sm" type="button" data-action="open-chat" data-id="qa">问 Lucía</button>' +
        "</div>" +
      "</div>" +
    "</section>";

    html += '<section class="section section-index" aria-label="章节入口">' +
      sectionHead({ num: "03", title: "章节入口", es: "Índice", side: '<span class="sh-note">六章 · 随时翻</span>' }) +
      '<nav class="index-grid" aria-label="学习章节">' +
        indexItem({ no: "01", icon: "vocab", name: "单词闪卡", es: "Tarjetas", desc: "今日已学 " + d.words + " 词 · SM-2 间隔复习", action: "start-session" }) +
        indexItem({ no: "02", icon: "listen", name: "听力训练", es: "Escucha", desc: "听音选义，10 题一轮", action: "mode", kind: "listen" }) +
        indexItem({ no: "03", icon: "escenas", name: "情景对话", es: "Escenas", desc: DATA.scenes.length + " 段真实场景 · 可跟读", action: "open-scenes" }) +
        indexItem({ no: "04", icon: "grammar", name: "语法卡片", es: "Gramática", desc: "12 张要点卡 · A1–A2", action: "open-grammar" }) +
        indexItem({ no: "05", icon: "mic", name: "口语跟读", es: "Pronunciación", desc: "语音识别 · 编辑距离评分", action: "open-speech" }) +
        indexItem({ no: "06", icon: "silk", name: "丝路之窗", es: "Países", desc: "西语区 8 国邮票 · 一带一路", action: "open-silk" }) +
      "</nav>" +
    "</section>";

    html += '<aside class="margin-note" aria-label="Lucía 手记">' +
      '<div class="margin-note-head"><img class="margin-note-seal" src="assets/img/lucia-seal.svg" alt="" width="28" height="28"><span class="kicker-es">NOTA DE LUCÍA</span><span class="margin-note-title">Lucía 手记</span></div>' +
      '<p class="margin-note-text">' + esc(tip) + "</p>" +
    "</aside>";

    html += "</div>";
    setView(html);
    paintAiStatus();
    return html;
  };

  /* ---------------- 词册 · VOCABULARIO ---------------- */
  var session = null;

  function unitIndex(unitId) {
    for (var i = 0; i < DATA.units.length; i++) if (DATA.units[i].id === unitId) return i + 1;
    return 1;
  }

  ROUTES.vocab = function () {
    if (session) { renderFlash(); return; }
    var d = dailyStats();
    var learned = learnedCount(), mastered = masteredCount(), due = dueWords().length;
    var html = '<div class="page page-vocab">';
    html += pageHead({
      num: "02", es: "Vocabulario", title: "词册",
      sub: DATA.units.length + " 个主题 · " + WORDS.length + " 个核心词，从问候到外贸，每天认一点。",
      seal: '已接触 <b class="num">' + learned + "</b> / " + WORDS.length, sealCls: "seal-round"
    });
    html += '<div class="ledger" aria-label="词册账簿">' +
      '<div class="ledger-item"><span class="ledger-num num">' + learned + '</span><span class="ledger-label">已接触</span><span class="ledger-sub">见过面的词</span></div>' +
      '<div class="ledger-item"><span class="ledger-num num">' + mastered + '</span><span class="ledger-label">已掌握</span><span class="ledger-sub">进入长间隔</span></div>' +
      '<div class="ledger-item"><span class="ledger-num num">' + due + '</span><span class="ledger-label">待复习</span><span class="ledger-sub">今天到期</span></div>' +
    "</div>";
    html += '<div class="ticket flash-ticket">' +
      '<div class="ticket-main">' +
        '<div class="kicker"><span class="kicker-es">TARJETAS DE HOY</span><span class="kicker-rule" aria-hidden="true"></span></div>' +
        '<div class="ticket-title">今日闪卡</div>' +
        '<div class="ticket-desc">' + (d.words >= 10 ? "今日目标已完成，可再巩固一组。" : "还差 " + Math.max(0, 10 - d.words) + " 个词达成今日目标；一组 12 张，先复习到期的，再补新词。") + "</div>" +
      "</div>" +
      '<button class="btn btn-solid-lacre" type="button" data-action="start-session">开始一组 ' + ico("arrow-right") + "</button>" +
    "</div>";
    html += sectionHead({ num: "01", title: "按主题学习", es: "Temas", side: '<span class="sh-note">点主题，开始一组</span>' });
    html += '<div class="unit-grid">';
    DATA.units.forEach(function (u, idx) {
      var uw = WORDS.filter(function (w) { return w.unitId === u.id; });
      var got = uw.filter(function (w) { return !!srsInfo(w.id); }).length;
      var pct = Math.round((got / uw.length) * 100);
      html += '<button class="unit-row unit-card" type="button" data-action="start-unit" data-unit="' + u.id + '" aria-label="开始学习：' + esc(u.name) + "，已学 " + got + " / " + uw.length + '">' +
        '<span class="unit-no">' + pad2(idx + 1) + "</span>" +
        '<span class="unit-body">' +
          '<span class="unit-head"><span class="unit-name">' + esc(u.name) + '</span><span class="unit-level">' + esc(u.level) + '</span><span class="unit-count">已学 ' + got + " / " + uw.length + "</span></span>" +
          '<span class="unit-bar" aria-hidden="true"><i style="width:' + pct + '%"></i></span>' +
          '<span class="unit-progress">' + pct + "% · " + (got === uw.length ? "已全部接触" : got === 0 ? "尚未开始" : "继续积累") + "</span>" +
        "</span>" +
        '<span class="unit-go" aria-hidden="true">' + ico("arrow-right") + "</span>" +
      "</button>";
    });
    html += "</div>";
    html += '<aside class="margin-note"><div class="margin-note-head"><img class="margin-note-seal" src="assets/img/lucia-seal.svg" alt="" width="28" height="28"><span class="kicker-es">NOTA DE LUCÍA</span><span class="margin-note-title">Lucía 手记</span></div><p class="margin-note-text">一组 12 张：先复习到期的旧词，再补新词。答「记住了」的间隔会越拉越长，答「还不熟」的会留在今天重来一次。</p></aside>';
    html += "</div>";
    setView(html);
  };

  function buildQueue(unitId) {
    var t = today(), q = [];
    if (unitId) {
      var uw = WORDS.filter(function (w) { return w.unitId === unitId; });
      var due = uw.filter(function (w) { var s = srsInfo(w.id); return s && s.due && s.due <= t; });
      var fresh = uw.filter(function (w) { return !srsInfo(w.id); });
      q = due.concat(fresh);
      if (q.length < 10) {
        var rest = uw.filter(function (w) { return q.indexOf(w) < 0; }).sort(function (a, b) { return boxOf(a.id) - boxOf(b.id); });
        q = q.concat(rest);
      }
    } else {
      q = dueWords().concat(newWords());
      if (!q.length) q = WORDS.slice().sort(function (a, b) { return boxOf(a.id) - boxOf(b.id); });
    }
    var out = [], seen = {};
    for (var i = 0; i < q.length && out.length < 12; i++) {
      if (!seen[q[i].id]) { seen[q[i].id] = true; out.push(q[i].id); }
    }
    return out;
  }

  function startSession(unitId) {
    var queue = buildQueue(unitId || null);
    if (!queue.length) { toast("这一组暂时没有单词"); return; }
    session = { queue: queue, idx: 0, flipped: false, ok: 0, bad: 0, done: false, unitId: unitId || null, repeats: {} };
    TTS.stop();
    if (location.hash !== "#/vocab") { location.hash = "#/vocab"; } else { renderFlash(); }
  }

  function renderFlash() {
    var s = session;
    if (!s) { ROUTES.vocab(); return; }
    if (s.done) { renderSummary(); return; }
    var id = s.queue[s.idx];
    var w = WORD_MAP[id];
    if (!w) { s.idx++; renderFlash(); return; }
    var pct = Math.round((s.idx / s.queue.length) * 100);
    var isDue = !!(srsInfo(id) && srsInfo(id).due <= today());
    var html = '<div class="page page-flash">';
    html += '<div class="flash-top">' +
      '<button class="ico-btn icon-btn flash-back" type="button" data-action="close-session" aria-label="返回词册">' + ico("back") + "</button>" +
      '<div class="flash-progress" role="progressbar" aria-label="本组进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i style="width:' + pct + '%"></i></div>' +
      '<span class="flash-count"><b class="num">' + pad2(s.idx + 1) + '</b> / ' + pad2(s.queue.length) + "</span>" +
    "</div>";
    html += '<div class="flash-wrap"><div class="flashcard' + (s.flipped ? " flipped" : "") + '" data-action="flip" role="button" tabindex="0" aria-label="点击翻转卡片">';
    html += '<div class="face front">' +
      '<div class="flash-kicker"><span class="flash-unit">LECCIÓN ' + pad2(unitIndex(w.unitId)) + " · " + esc(w.unitName) + '</span><span class="flash-chip">' + (isDue ? "复习" : "新词") + "</span></div>" +
      '<div class="flash-word"><span class="es">' + esc(w.es) + '</span><span class="pos">' + esc(w.pos) + "</span></div>" +
      '<div class="flash-speak-row">' + speakBtn(w.es, "flash-say", "朗读单词：" + w.es) + "</div>" +
      '<div class="flash-hint">轻触卡片翻面</div>' +
    "</div>";
    html += '<div class="face back">' +
      '<div class="flash-kicker"><span class="flash-unit">释义 · ' + esc(w.level) + '</span><span class="flash-chip">' + esc(w.pos) + "</span></div>" +
      '<div class="flash-zh back-zh">' + esc(w.zh) + "</div>" +
      '<div class="back-ex"><div class="ex-es es">' + esc(w.ex) + '</div><div class="ex-zh">' + esc(w.exZh) + "</div>" +
        '<button class="btn btn-outline btn-sm back-ex-audio" type="button" data-action="speak" data-text="' + esc(w.ex) + '">' + ico("speaker") + " 听例句</button></div>" +
      '<div class="back-actions">' +
        '<button class="btn btn-outline btn-grade-bad" type="button" data-action="grade-bad">还不熟</button>' +
        '<button class="btn btn-solid-olivo btn-grade-ok" type="button" data-action="grade-ok">记住了</button>' +
      "</div>" +
      '<div class="flash-hint">轻触卡片翻回正面</div>' +
    "</div>";
    html += "</div></div>";
    html += '<div class="flash-tools"><button class="btn btn-ghost btn-sm tool-btn" type="button" data-action="speak" data-text="' + esc(w.es) + '">' + ico("speaker") + ' 朗读单词</button>' +
      '<button class="btn btn-ghost btn-sm tool-btn" type="button" data-action="skip">跳过 ' + ico("arrow-right") + "</button></div>";
    html += '<p class="flash-note">' + (isDue ? "这是到期复习。想不起来就点「还不熟」，它会在本组末尾再来一次。" : "新词先认个脸：翻面看释义，再决定记没记住。") + "</p>";
    html += "</div>";
    setView(html);
  }

  function renderSummary() {
    var s = session;
    var total = s.ok + s.bad;
    var rate = total ? Math.round((s.ok / total) * 100) : 0;
    var enc = rate === 100 ? "全对了，这一组。" : rate >= 70 ? "这一组，走得稳。" : rate >= 40 ? "一半一半，再走一遍就熟了。" : "别急，慢慢磨。";
    var note = rate >= 70 ? "间隔复习已经替你排好下次见面的日子，到点再来。" : "不熟的词已经排进今天的复习，下一组还会再遇见。";
    var html = '<div class="page page-summary">' +
      '<div class="summary-sheet">' +
        '<div class="kicker"><span class="kicker-es">FIN DE LA SESIÓN</span><span class="kicker-rule" aria-hidden="true"></span></div>' +
        '<div class="summary-stamp"><span class="stamp">本组完成</span></div>' +
        '<div class="summary-score"><b class="num">' + s.ok + '</b><small> / ' + total + '</small><span class="summary-score-label">认识</span></div>' +
        '<h1 class="summary-title">' + enc + "</h1>" +
        '<p class="summary-text">本组复习 ' + total + " 个词，认识 " + s.ok + " 个（" + rate + "%）。" + note + "</p>" +
        '<div class="summary-stats">' +
          '<div class="summary-stat"><b class="num">' + s.ok + '</b><span>认识</span></div>' +
          '<div class="summary-stat"><b class="num">' + s.bad + '</b><span>不熟</span></div>' +
          '<div class="summary-stat"><b class="num">' + (state.streak || 0) + '</b><span>连续天数</span></div>' +
        "</div>" +
        '<div class="summary-actions">' +
          '<button class="btn btn-solid-ink btn-block" type="button" data-action="again-session">再来一组</button>' +
          '<button class="btn btn-outline btn-block" type="button" data-action="close-session">回到词册</button>' +
        "</div>" +
      "</div>" +
    "</div>";
    setView(html);
  }

  /* SM-2 自适应调度：每张卡有自己的难易系数 EF 与上次间隔，
     答对间隔按 EF 增长（学得越顺，复习越稀疏），答错立刻重置并降低 EF。
     兼容 v1 的 box 数据：老档案首次作答时按 box 折算起始间隔。 */
  function gradeWord(id, ok) {
    var t = today();
    var s = state.srs[id];
    if (!s) { s = state.srs[id] = { box: 1, due: t, seen: 0, ok: 0 }; }
    if (typeof s.ef !== "number") s.ef = 2.5;
    if (typeof s.reps !== "number") s.reps = clamp(s.box - 1, 0, 8);
    if (typeof s.iv !== "number") s.iv = INTERVALS[clamp(s.box, 0, 8)] || 1;
    if (typeof s.wrong !== "number") s.wrong = 0;
    s.seen = (s.seen || 0) + 1;
    if (ok) {
      s.ok = (s.ok || 0) + 1;
      s.reps += 1;
      s.ef = clamp(s.ef + 0.08, 1.3, 2.8);
      s.iv = s.reps === 1 ? 1 : s.reps === 2 ? 3 : Math.round(s.iv * s.ef);
      s.iv = clamp(s.iv, 1, 120);
      s.box = clamp(1 + Math.floor(Math.log(s.iv + 1) / Math.log(2.1)), 1, 8);
      s.due = addDays(t, s.iv);
    } else {
      s.wrong = (s.wrong || 0) + 1;
      s.reps = 0;
      s.ef = clamp(s.ef - 0.2, 1.3, 2.8);
      s.iv = 0;
      s.box = 1;
      s.due = t;
    }
    s.last = t;
    var h = getDay(t);
    if (h.words.indexOf(id) < 0) h.words.push(id);
    state.totals.seen = (state.totals.seen || 0) + 1;
    markStudy();
    save();
  }

  function advance(ok) {
    var s = session;
    if (!s || s.done) return;
    var id = s.queue[s.idx];
    if (!id) { finishSession(); return; }
    if (ok === true) { gradeWord(id, true); s.ok++; }
    else if (ok === false) {
      gradeWord(id, false); s.bad++;
      if (!s.repeats[id]) {
        s.repeats[id] = true;
        s.queue.push(id);
      }
    }
    s.flipped = false;
    s.idx++;
    if (s.idx >= s.queue.length) { finishSession(); return; }
    renderFlash();
  }

  function finishSession() {
    if (!session) return;
    session.done = true;
    save();
    renderSummary();
  }

  /* ---------------- 情境 · ESCENAS ---------------- */
  var sceneState = { hideZh: null, roleplay: false, playingAll: false, playingIdx: -1, sceneId: null };

  function sceneHeard(s) {
    if (getDay(today()).scenes.indexOf(s.id) >= 0) return true;
    if (!state.history) return false;
    return Object.keys(state.history).some(function (d) { return (state.history[d].scenes || []).indexOf(s.id) >= 0; });
  }

  ROUTES.scenes = function () {
    var heardCount = DATA.scenes.filter(sceneHeard).length;
    var html = '<div class="page page-scenes">';
    html += pageHead({
      num: "03", es: "Escenas", title: "情境",
      sub: DATA.scenes.length + " 段真实场景 · 点句子可听发音，角色扮演时轮到你开口。",
      seal: '已听 <b class="num">' + heardCount + "</b> / " + DATA.scenes.length, sealCls: "seal-round"
    });
    html += '<div class="scene-list">';
    DATA.scenes.forEach(function (s, i) {
      var heard = sceneHeard(s);
      html += '<button class="scene-row" type="button" data-action="open-scene" data-id="' + s.id + '">' +
        '<span class="scene-no">' + pad2(i + 1) + "</span>" +
        '<span class="scene-ico" aria-hidden="true">' + sceneIco(s.id) + "</span>" +
        '<span class="scene-body">' +
          '<span class="scene-name-row"><span class="scene-name">' + esc(s.name) + '</span><span class="scene-level">' + esc(s.level) + "</span>" + (heard ? '<span class="scene-heard stamp">已听</span>' : "") + "</span>" +
          '<span class="scene-title es-i">' + esc(esTitle(s)) + "</span>" +
          '<span class="scene-meta">' + s.lines.length + " 句对话 · Lucía 饰 " + esc(sceneRole(s)) + "</span>" +
        "</span>" +
        '<span class="scene-go" aria-hidden="true">' + ico("arrow-right") + "</span>" +
      "</button>";
    });
    html += "</div>";
    html += '<aside class="margin-note"><div class="margin-note-head"><img class="margin-note-seal" src="assets/img/lucia-seal.svg" alt="" width="28" height="28"><span class="kicker-es">CÓMO PRACTICAR</span><span class="margin-note-title">怎么练最有效</span></div><p class="margin-note-text">先听整段 → 点「隐藏中文」跟读 → 打开「角色扮演」，A 的台词变模糊，轮到你说出来；卡住了就请 Lucía 接上。</p></aside>';
    html += "</div>";
    setView(html);
  };

  ROUTES.scene = function (id) {
    var s = SCENE_MAP[id];
    if (!s) { nav("scenes"); return; }
    if (sceneState.sceneId !== id) {
      sceneState.sceneId = id;
      sceneState.hideZh = null;
      sceneState.roleplay = false;
      sceneState.playingAll = false;
      sceneState.playingIdx = -1;
    }
    var hideZh = sceneState.hideZh === null ? state.settings.hideZh : sceneState.hideZh;
    var sidx = DATA.scenes.indexOf(s) + 1;
    var html = '<div class="page page-scene">';
    html += '<div class="detail-head">' +
      '<button class="ico-btn icon-btn flash-back" type="button" data-action="open-scenes" aria-label="返回情境列表">' + ico("back") + "</button>" +
      '<span class="detail-ico" aria-hidden="true">' + sceneIco(s.id) + "</span>" +
      '<div class="detail-title">' +
        '<div class="kicker"><span class="kicker-es">ESCENA ' + pad2(sidx) + '</span><span class="kicker-rule" aria-hidden="true"></span></div>' +
        "<h1>" + esc(s.name) + "</h1>" +
        '<div class="sub"><span class="es-i">' + esc(esTitle(s)) + '</span><span class="dot" aria-hidden="true">·</span>' + esc(s.level) + '<span class="dot" aria-hidden="true">·</span>' + s.lines.length + " 句</div>" +
      "</div>" +
    "</div>";
    html += '<div class="detail-tools" role="toolbar" aria-label="场景工具">' +
      '<button class="chip-btn' + (hideZh ? " on" : "") + '" type="button" data-action="toggle-hidezh" aria-pressed="' + hideZh + '">' + (hideZh ? "显示中文" : "隐藏中文") + "</button>" +
      '<button class="chip-btn' + (sceneState.roleplay ? " on" : "") + '" type="button" data-action="toggle-roleplay" aria-pressed="' + sceneState.roleplay + '">角色扮演</button>' +
      '<button class="chip-btn' + (sceneState.playingAll ? " playing" : "") + '" type="button" data-action="play-all">' + (sceneState.playingAll ? "停止播放" : "整段连播") + "</button>" +
      '<button class="chip-btn ai-chip" type="button" data-action="open-chat" data-id="' + esc(s.id) + '">' + ico("ai") + " 请 Lucía 陪练</button>" +
    "</div>";
    html += '<div class="chat script' + (hideZh ? " hide-zh" : "") + (sceneState.roleplay ? " roleplay" : "") + '" id="chat" aria-label="对话稿">';
    s.lines.forEach(function (l, i) {
      html += '<div class="line who-' + l[0] + '" data-action="line" data-idx="' + i + '" role="button" tabindex="0" aria-label="播放第 ' + (i + 1) + ' 句，可点按朗读">' +
        '<span class="who" aria-hidden="true">' + l[0] + "</span>" +
        '<div class="line-body"><div class="line-es es">' + esc(l[1]) + '</div><div class="line-zh">' + esc(l[2]) + "</div></div>" +
        '<div class="line-actions">' + speakBtn(l[1], "line-say") + "</div>" +
      "</div>";
    });
    html += "</div>";
    html += '<div class="roleplay-tip' + (sceneState.roleplay ? "" : " hidden") + '" id="roleplayTip">A 的台词已模糊，轮到你说出来。点模糊句可查看答案。</div>';
    html += '<div class="detail-foot"><button class="btn btn-outline" type="button" data-action="open-scenes">场景列表</button>' +
      '<button class="btn btn-solid-ink" type="button" data-action="next-scene">下一个场景 ' + ico("arrow-right") + "</button></div>";
    html += "</div>";
    setView(html);
  };

  function markSceneHeard(id) {
    var t = today(), h = getDay(t);
    if (h.scenes.indexOf(id) < 0) {
      h.scenes.push(id);
      state.totals.scenesHeard = (state.totals.scenesHeard || 0) + 1;
      markStudy();
      save();
    }
  }

  var chatEl = function () { return $("#chat"); };

  function highlightLine(idx) {
    var chat = chatEl();
    if (!chat) return;
    var lines = chat.querySelectorAll(".line");
    for (var i = 0; i < lines.length; i++) lines[i].classList.toggle("speaking", i === idx);
  }

  function clearHighlight() {
    var chat = chatEl();
    if (!chat) return;
    var lines = chat.querySelectorAll(".line");
    for (var i = 0; i < lines.length; i++) lines[i].classList.remove("speaking");
  }

  function playSceneLine(scene, idx) {
    var line = scene.lines[idx];
    if (!line) return;
    var began = Date.now();
    sceneState.playingIdx = idx;
    highlightLine(idx);
    TTS.speak(line[1], function () {
      // 无语音包或朗读瞬间结束时，也至少高亮 650ms，保证点击有可见反馈
      var wait = Math.max(0, 650 - (Date.now() - began));
      setTimeout(function () {
        if (sceneState.playingIdx !== idx) return;
        clearHighlight();
        sceneState.playingIdx = -1;
        if (sceneState.playingAll) playNextLine(scene, idx + 1);
      }, wait);
    });
    markSceneHeard(scene.id);
  }

  function playNextLine(scene, idx) {
    if (!sceneState.playingAll) return;
    if (idx >= scene.lines.length) {
      sceneState.playingAll = false;
      var btn = document.querySelector('[data-action="play-all"]');
      if (btn) { btn.textContent = "整段连播"; btn.classList.remove("playing"); }
      clearHighlight();
      return;
    }
    setTimeout(function () {
      if (!sceneState.playingAll) return;
      playSceneLine(scene, idx);
    }, 320);
  }

  function startPlayAll(scene) {
    sceneState.playingAll = true;
    sceneState.playingIdx = 0;
    playSceneLine(scene, 0);
  }

  function stopPlayAll() {
    sceneState.playingAll = false;
    sceneState.playingIdx = -1;
    TTS.stop();
    clearHighlight();
  }

  /* ---------------- 训练场 · PRÁCTICA ---------------- */
  var quizState = null;

  function examCard(o) {
    return '<button class="exam-card exam-card-' + o.kind + '" type="button" data-action="mode" data-kind="' + o.kind + '">' +
      '<span class="exam-no">' + o.no + "</span>" +
      '<span class="exam-ico" aria-hidden="true">' + ico(o.icon) + "</span>" +
      '<span class="exam-body"><span class="exam-name">' + esc(o.name) + '<span class="exam-es">' + esc(o.es) + '</span></span><span class="exam-desc">' + esc(o.desc) + "</span></span>" +
      '<span class="exam-go" aria-hidden="true">' + ico("arrow-right") + "</span>" +
    "</button>";
  }

  ROUTES.drill = function () {
    quizState = null;
    var acc = state.totals.answered ? Math.round((state.totals.correct / state.totals.answered) * 100) : 0;
    var html = '<div class="page page-drill">';
    html += pageHead({ num: "04", es: "Práctica", title: "训练场", sub: "每轮 10 题 · 即时反馈 · 错题加权，下一轮更容易遇见。", seal: '累计正确率 <b class="num">' + acc + "%</b>", sealCls: "seal-round" });
    html += '<div class="exam-grid">' +
      examCard({ no: "01", kind: "listen", icon: "listen", name: "听力选义", es: "Escucha", desc: "听西语发音，选中文意思" }) +
      examCard({ no: "02", kind: "es2zh", icon: "vocab", name: "西 → 中", es: "Español → Chino", desc: "看西语单词，快速选义" }) +
      examCard({ no: "03", kind: "zh2es", icon: "swap", name: "中 → 西", es: "Chino → Español", desc: "看中文，回忆西语写法" }) +
      examCard({ no: "04", kind: "conj", icon: "grammar", name: "动词变位", es: "Conjugación", desc: "12 个核心动词现在时" }) +
    "</div>";
    html += '<div class="drill-meta">' +
      '<div class="drill-meta-item"><span class="kicker-es">EXPEDIENTE</span><span class="drill-meta-text">累计正确率 <b class="num">' + acc + '%</b> · 已答 <b class="num">' + (state.totals.answered || 0) + '</b> 题 · 完成 <b class="num">' + (state.totals.rounds || 0) + "</b> 轮</span></div>" +
      '<div class="drill-meta-actions">' +
        '<button class="btn btn-outline btn-sm" type="button" data-action="open-speech">' + ico("mic") + " 口语跟读（口试）</button>" +
        '<button class="btn btn-ghost btn-sm" type="button" data-action="open-grammar">' + ico("grammar") + " 语法卡片</button>" +
      "</div>" +
    "</div>";
    html += sectionHead({ num: "01", title: "语法要点", es: "Gramática", side: '<button class="link" type="button" data-action="open-grammar">全部 12 张 ' + ico("arrow-right") + "</button>" });
    html += '<div class="g-list">';
    DATA.grammar.slice(0, 3).forEach(function (g, i) { html += grammarCard(g, i, false); });
    html += "</div>";
    html += '<aside class="margin-note"><div class="margin-note-head"><img class="margin-note-seal" src="assets/img/lucia-seal.svg" alt="" width="28" height="28"><span class="kicker-es">NOTA DE LUCÍA</span><span class="margin-note-title">Lucía 手记</span></div><p class="margin-note-text">答错不扣分，但错题会在下一轮更容易出现（弱项加权）。连续答对 3 次以上的词，闪卡里会间隔更久才复习。</p></aside>';
    html += "</div>";
    setView(html);
  };

  function grammarExamples(g) {
    var html = '<ul class="g-ex">';
    (g.examples || []).forEach(function (ex) {
      html += '<li><span class="es">' + esc(ex[0]) + '</span><span class="zh">' + esc(ex[1]) + "</span></li>";
    });
    html += "</ul>";
    if (g.tip) html += '<div class="g-tip"><span class="g-tip-label">TIP</span>' + esc(g.tip) + "</div>";
    return html;
  }

  function grammarCard(g, i, open) {
    return '<details class="g-card g-entry"' + (open ? " open" : "") + "><summary>" +
      '<span class="g-num">' + pad2(i + 1) + "</span>" +
      '<span class="g-head"><span class="g-title">' + esc(g.title) + '</span><span class="g-level">' + esc(g.level) + "</span></span>" +
      '<span class="g-chev" aria-hidden="true">' + ico("chevron-down") + "</span>" +
      "</summary>" +
      '<div class="g-body"><p class="g-text">' + esc(g.body) + "</p>" + grammarExamples(g) + "</div></details>";
  }

  /* ---------------- 测验（听力选义 / 西→中 / 中→西 / 动词变位） ---------------- */
  function otherZhOptions(excludeZh, n) {
    var pool = WORDS.filter(function (w) { return w.zh !== excludeZh; });
    var byZh = {}, out = [];
    shuffle(pool).forEach(function (w) {
      if (out.length >= n) return;
      if (byZh[w.zh]) return;
      byZh[w.zh] = true; out.push(w.zh);
    });
    return out;
  }
  function otherEsOptions(excludeEs, n) {
    var byEs = {}, out = [];
    shuffle(WORDS).forEach(function (w) {
      if (out.length >= n) return;
      if (w.es === excludeEs) return;
      if (byEs[w.es]) return;
      byEs[w.es] = true; out.push(w.es);
    });
    return out;
  }

  /* 弱项加权出题：错得越多的词，权重越高（错 1 次权重 3，封顶 6） */
  function pickWord() {
    var pool = WORDS, total = 0, i, w;
    var ws = new Array(pool.length);
    for (i = 0; i < pool.length; i++) {
      w = pool[i];
      var bad = (state.weak && state.weak[w.id]) || 0;
      ws[i] = Math.min(1 + bad * 2, 6);
      total += ws[i];
    }
    var r = Math.random() * total;
    for (i = 0; i < pool.length; i++) { r -= ws[i]; if (r <= 0) return pool[i]; }
    return pool[pool.length - 1];
  }

  function recordWeak(id, wrong) {
    if (!id) return;
    if (!state.weak) state.weak = {};
    var cur = state.weak[id] || 0;
    cur = wrong ? Math.min(cur + 1, 4) : Math.max(cur - 1, 0);
    if (cur > 0) state.weak[id] = cur; else delete state.weak[id];
  }

  function makeQuestion(type) {
    if (type === "conj") {
      var v = pick(DATA.verbs);
      var drill = pick(v.drills);
      var others = shuffle(v.forms.filter(function (f) { return f !== drill[1]; })).slice(0, 3);
      var opts = shuffle([drill[1]].concat(others)).map(function (f) { return { text: f, correct: f === drill[1] }; });
      return {
        type: "conj",
        kicker: "动词变位 · " + v.inf,
        sentence: drill[0],
        explain: "正确答案：<b>" + esc(drill[1]) + "</b>（" + esc(v.inf) + "）" + esc(drill[2]),
        options: opts
      };
    }
    var w = pickWord();
    if (type === "listen") {
      var zhOpts = shuffle([w.zh].concat(otherZhOptions(w.zh, 3))).map(function (t) { return { text: t, correct: t === w.zh }; });
      return { type: "listen", wordId: w.id, kicker: "听力选义", speakText: w.es, explain: "<b>" + esc(w.es) + "</b> 意思是「" + esc(w.zh) + "」", options: zhOpts };
    }
    if (type === "zh2es") {
      var esOpts = shuffle([w.es].concat(otherEsOptions(w.es, 3))).map(function (t) { return { text: t, correct: t === w.es }; });
      return { type: "zh2es", wordId: w.id, kicker: "中 → 西", zh: w.zh, explain: "「" + esc(w.zh) + "」对应的西语是 <b>" + esc(w.es) + "</b>", options: esOpts };
    }
    var opts2 = shuffle([w.zh].concat(otherZhOptions(w.zh, 3))).map(function (t) { return { text: t, correct: t === w.zh }; });
    return { type: "es2zh", wordId: w.id, kicker: "西 → 中", es: w.es, speakText: w.es, explain: "<b>" + esc(w.es) + "</b> 意思是「" + esc(w.zh) + "」", options: opts2 };
  }

  function startQuiz(kind) {
    var qs = [];
    for (var i = 0; i < 10; i++) qs.push(makeQuestion(kind));
    quizState = { kind: kind, questions: qs, idx: 0, score: 0, answered: false, saved: false, finished: false };
    if (location.hash.indexOf("#/quiz/") !== 0) { location.hash = "#/quiz/" + kind; } else { renderQuiz(); }
  }

  ROUTES.quiz = function (kind) {
    kind = kind || "es2zh";
    if (!quizState || quizState.kind !== kind || quizState.finished) {
      quizState = null;
      startQuiz(kind);
      return;
    }
    renderQuiz();
  };

  function renderQuiz() {
    var q = quizState;
    if (!q) { nav("drill"); return; }
    if (q.finished) { renderQuizResult(); return; }
    var item = q.questions[q.idx];
    var pct = Math.round((q.idx / q.questions.length) * 100);
    var html = '<div class="page page-quiz">';
    html += '<div class="quiz-top">' +
      '<button class="ico-btn icon-btn quiz-back" type="button" data-action="open-drill" aria-label="退出测验">' + ico("back") + "</button>" +
      '<div class="quiz-progress-wrap"><div class="quiz-progress" role="progressbar" aria-label="答题进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i style="width:' + pct + '%"></i></div>' +
        '<span class="quiz-counter">第 <b class="num">' + (q.idx + 1) + '</b> / ' + q.questions.length + " 题</span></div>" +
      '<span class="quiz-score">得分 <b class="num">' + q.score + "</b></span>" +
    "</div>";
    html += '<div class="q-card exam-sheet">';
    html += '<div class="q-kicker"><span class="kicker-es">' + esc(item.kicker) + '</span><span class="q-no">PREGUNTA ' + pad2(q.idx + 1) + "</span></div>";
    if (item.type === "listen") {
      html += '<button class="q-listen" type="button" data-action="replay-q" aria-label="播放发音">' + ico("speaker", "ico-lg") + "</button>" +
        '<div class="q-hint">点击图标再听一遍，选出中文意思</div>';
    } else if (item.type === "zh2es") {
      html += '<div class="q-zh">' + esc(item.zh) + "</div>";
      html += '<div class="q-hint">选出对应的西语</div>';
    } else if (item.type === "conj") {
      html += '<div class="q-sentence">' + esc(item.sentence).replace("___", "<u>___</u>") + "</div>";
      html += '<div class="q-hint">选择正确的动词变位</div>';
    } else {
      html += '<div class="q-es es">' + esc(item.es) + "</div>";
      html += '<div class="q-hint">选出正确的中文意思</div>';
    }
    html += "</div>";
    html += '<div class="options" role="group" aria-label="选项">';
    item.options.forEach(function (o, i) {
      html += '<button class="option" type="button" data-action="answer" data-i="' + i + '"><span class="idx">' + "ABCD"[i] + '</span><span class="opt-text">' + esc(o.text) + "</span></button>";
    });
    html += "</div>";
    html += '<div class="feedback" id="feedback" role="status" aria-live="polite"></div>';
    html += '<div class="quiz-foot"><button class="btn btn-solid-ink btn-block hidden" id="nextBtn" type="button" data-action="next-q">下一题</button></div>';
    html += "</div>";
    setView(html);
  }

  function answerQuestion(i) {
    var q = quizState;
    if (!q || q.answered) return;
    var item = q.questions[q.idx];
    var picked = item.options[i];
    if (!picked) return;
    q.answered = true;
    var correct = !!picked.correct;
    if (correct) q.score++;
    recordWeak(item.wordId, !correct);
    var opts = document.querySelectorAll(".option");
    for (var k = 0; k < opts.length; k++) {
      opts[k].disabled = true;
      if (item.options[k].correct) opts[k].classList.add("correct");
      else if (k === i) opts[k].classList.add("wrong");
    }
    var fb = $("#feedback");
    if (fb) {
      fb.className = "feedback show " + (correct ? "ok" : "no");
      fb.innerHTML = (correct ? '<span class="fb-ico" aria-hidden="true">' + ico("check-circle") + "</span>答对了。" : '<span class="fb-ico" aria-hidden="true">' + ico("close") + "</span>再记一下：") + " " + item.explain;
    }
    var next = $("#nextBtn");
    if (next) next.classList.remove("hidden");
    var last = q.idx === q.questions.length - 1;
    if (next) next.textContent = last ? "看结果" : "下一题";
  }

  function nextQuestion() {
    var q = quizState;
    if (!q || !q.answered) return;
    q.answered = false;
    q.idx++;
    if (q.idx >= q.questions.length) { finishQuiz(); return; }
    renderQuiz();
  }

  function speakQuizPrompt() {
    if (!quizState || quizState.finished) return;
    var item = quizState.questions[quizState.idx];
    if (item && item.speakText) TTS.speak(item.speakText);
  }

  function finishQuiz() {
    var q = quizState;
    if (!q || q.saved) return;
    q.saved = true;
    q.finished = true;
    var t = today(), h = getDay(t);
    h.quiz = (h.quiz || 0) + 1;
    h.correct = (h.correct || 0) + q.score;
    h.answered = (h.answered || 0) + q.questions.length;
    state.totals.correct = (state.totals.correct || 0) + q.score;
    state.totals.answered = (state.totals.answered || 0) + q.questions.length;
    state.totals.rounds = (state.totals.rounds || 0) + 1;
    markStudy();
    save();
    renderQuizResult();
  }

  function renderQuizResult() {
    var q = quizState;
    var pct = Math.round((q.score / q.questions.length) * 100);
    var title = pct === 100 ? "满分。¡Perfecto!" : pct >= 80 ? "很稳。¡Muy bien!" : pct >= 60 ? "不错，再练一轮。" : "别急，慢慢来。";
    var html = '<div class="page page-quiz-result">' +
      '<div class="result-sheet">' +
        '<div class="kicker"><span class="kicker-es">ACTA DE EXAMEN</span><span class="kicker-rule" aria-hidden="true"></span></div>' +
        '<div class="result-stamp"><span class="stamp">已评阅</span></div>' +
        '<div class="result-score"><b class="num">' + q.score + '</b><small> / ' + q.questions.length + "</small></div>" +
        '<h1 class="result-title">' + title + "</h1>" +
        '<p class="result-text">正确率 ' + pct + "% · 本轮已计入今日训练。<br>错题会更容易在下一轮出现（弱项加权）。</p>" +
        '<div class="result-actions">' +
          '<button class="btn btn-outline" type="button" data-action="open-drill">换一种</button>' +
          '<button class="btn btn-solid-ink" type="button" data-action="mode" data-kind="' + q.kind + '">再来一轮 ' + ico("arrow-right") + "</button>" +
        "</div>" +
      "</div>" +
    "</div>";
    setView(html);
  }

  /* ---------------- 语法卡片 ---------------- */
  ROUTES.grammar = function () {
    var html = '<div class="page page-grammar">';
    html += pageHead({ num: "04", es: "Gramática", title: "语法卡片", sub: "12 个高频语法点 · 点开查看要点、例句与提醒。", seal: "A1–A2", sealCls: "seal-round" });
    html += '<div class="g-list">';
    DATA.grammar.forEach(function (g, i) { html += grammarCard(g, i, i === 0); });
    html += "</div>";
    html += '<div class="detail-foot"><button class="btn btn-outline" type="button" data-action="open-drill">返回训练场</button><button class="btn btn-solid-ink" type="button" data-action="mode" data-kind="conj">练变位 ' + ico("arrow-right") + "</button></div>";
    html += "</div>";
    setView(html);
  };

  /* ---------------- 口语跟读 · 浏览器端语音识别评测 ----------------
   * 原理：Web Speech API（es-ES）识别语音 → 文本归一化 →
   * 归一化编辑距离（Levenshtein）算整体相似度 → 词级 LCS 对齐定位没读好的词。
   * 全流程在浏览器完成，不依赖后端；不支持识别的环境自动降级为「自评跟读」。 */
  var SRClass = window.SpeechRecognition || window.webkitSpeechRecognition || null;

  function normEs(s) {
    return String(s || "").toLowerCase()
      .replace(/[¿?¡!.,;:"'()\-—]/g, " ")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ").trim();
  }
  function levenshtein(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    var prev = new Array(b.length + 1);
    for (var j = 0; j <= b.length; j++) prev[j] = j;
    for (var i = 1; i <= a.length; i++) {
      var cur = [i];
      for (var k = 1; k <= b.length; k++) {
        cur[k] = Math.min(prev[k] + 1, cur[k - 1] + 1, prev[k - 1] + (a[i - 1] === b[k - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[b.length];
  }
  function similarity(a, b) {
    if (!a && !b) return 0;
    var m = Math.max(a.length, b.length) || 1;
    return Math.max(0, 1 - levenshtein(a, b) / m);
  }
  /* 词级对齐：标记目标句中每个词是否被识别命中 */
  function alignWords(target, heard) {
    var T = target.split(" "), H = heard.split(" ");
    var n = T.length, m = H.length;
    var dp = [], i, j;
    for (i = 0; i <= n; i++) { dp.push(new Array(m + 1)); dp[i][0] = 0; }
    for (j = 0; j <= m; j++) dp[0][j] = 0;
    for (i = 1; i <= n; i++) {
      for (j = 1; j <= m; j++) {
        dp[i][j] = T[i - 1] === H[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
    var hit = new Array(n);
    for (i = 0; i < n; i++) hit[i] = false;
    i = n; j = m;
    while (i > 0 && j > 0) {
      if (T[i - 1] === H[j - 1]) { hit[i - 1] = true; i--; j--; }
      else if (dp[i - 1][j] >= dp[i][j - 1]) i--;
      else j--;
    }
    return hit;
  }

  var SPEECH_POOL = (function () {
    var pool = [];
    DATA.phrases.forEach(function (p) {
      pool.push({ es: p[0], zh: p[1], src: "常用句 · " + (p[2] || "日常") });
    });
    DATA.scenes.forEach(function (s) {
      s.lines.forEach(function (l, idx) {
        pool.push({ es: l[1], zh: l[2], src: s.name + " · 第 " + (idx + 1) + " 句" });
      });
    });
    return pool;
  })();
  var speechIdx = 0;
  var recog = null;
  var recogBusy = false;

  function speechPassThreshold() { return 75; }

  function micInner(label) {
    return '<span class="mic-ico" aria-hidden="true">' + ico("mic") + '</span><span class="mic-label">' + esc(label) + "</span>";
  }

  function recordSpeech(text, score) {
    if (!state.speech) state.speech = { tries: 0, passes: 0, best: {} };
    state.speech.tries = (state.speech.tries || 0) + 1;
    if (score >= speechPassThreshold()) state.speech.passes = (state.speech.passes || 0) + 1;
    if (!state.speech.best) state.speech.best = {};
    var key = normEs(text);
    if (!state.speech.best[key] || score > state.speech.best[key]) state.speech.best[key] = score;
    markStudy();
    save();
  }

  function speechVerdict(score) {
    if (score >= 90) return { cls: "great", label: "¡Perfecto! 发音很地道" };
    if (score >= speechPassThreshold()) return { cls: "good", label: "¡Muy bien! 基本到位" };
    if (score >= 50) return { cls: "mid", label: "有模样了，红色词再练练" };
    return { cls: "low", label: "再听一遍原声，慢慢来" };
  }

  function stopRecognition() {
    if (recog) {
      try { recog.onend = null; recog.onerror = null; recog.abort(); } catch (e) {}
      recog = null;
    }
    recogBusy = false;
  }

  function startRecognition(target) {
    if (!SRClass) { toast("当前浏览器不支持语音识别，请用 Chrome / Edge 打开"); return; }
    if (recogBusy) { stopRecognition(); renderSpeechView(); return; }
    TTS.stop();
    recog = new SRClass();
    recog.lang = "es-ES";
    recog.interimResults = true;
    recog.maxAlternatives = 3;
    recog.onstart = function () {
      recogBusy = true;
      var btn = $("#speechMic");
      if (btn) { btn.classList.add("listening"); btn.innerHTML = '<span class="mic-pulse" aria-hidden="true"></span><span class="mic-label">正在听你说… 点击停止</span>'; }
      var box = $("#speechResult");
      if (box) box.innerHTML = '<div class="speech-heard">正在聆听……说完停顿一下就会评分。</div><div class="speech-heard speech-interim" id="speechHeard"></div>';
    };
    recog.onresult = function (ev) {
      var interim = "", finals = [];
      for (var i = 0; i < ev.results.length; i++) {
        var r = ev.results[i];
        if (r.isFinal) {
          for (var k = 0; k < r.length && k < 3; k++) finals.push(r[k].transcript);
        } else interim += r[0].transcript;
      }
      if (interim) {
        var heardBox = $("#speechHeard");
        if (heardBox) heardBox.textContent = "听到：「" + interim + "」";
      }
      if (finals.length) gradeSpeech(target, finals);
    };
    recog.onerror = function (ev) {
      var box = $("#speechResult");
      var msg = ev.error === "not-allowed" ? "麦克风权限被拒绝：请在浏览器地址栏允许麦克风后重试"
        : ev.error === "no-speech" ? "没听清你说话：靠近一点，说完停顿一秒"
        : ev.error === "network" ? "识别服务需要联网：请检查网络后重试"
        : "识别出现问题（" + ev.error + "），可先听原声再跟读";
      if (box) box.innerHTML = '<div class="speech-heard warn">' + esc(msg) + "</div>";
    };
    recog.onend = function () {
      var btn = $("#speechMic");
      if (btn) { btn.classList.remove("listening"); btn.innerHTML = micInner("再来一次"); }
      recogBusy = false;
    };
    try { recog.start(); }
    catch (e) {
      recogBusy = false;
      toast("麦克风启动失败，请重试");
    }
  }

  function gradeSpeech(target, finals) {
    var tgt = normEs(target.es);
    var bestScore = -1, bestHeard = "";
    finals.forEach(function (f) {
      var sc = similarity(tgt, normEs(f)) * 100;
      if (sc > bestScore) { bestScore = sc; bestHeard = f; }
    });
    var score = Math.round(clamp(bestScore, 0, 100));
    recordSpeech(target.es, score);
    var v = speechVerdict(score);
    var hit = alignWords(tgt, normEs(bestHeard));
    var wordsHtml = "";
    target.es.split(/\s+/).forEach(function (w, i) {
      wordsHtml += '<span class="sw' + (hit[i] ? " ok" : " miss") + '">' + esc(w) + "</span> ";
    });
    var box = $("#speechResult");
    if (box) {
      box.innerHTML =
        '<div class="speech-score ' + v.cls + '"><b class="num">' + score + "</b><small>/100</small><span>" + esc(v.label) + "</span></div>" +
        '<div class="speech-words">' + wordsHtml + "</div>" +
        '<div class="speech-heard">识别到：「' + esc(bestHeard || "（空）") + "」</div>";
    }
    renderSpeechStats();
  }

  function renderSpeechStats() {
    var el = $("#speechStats");
    if (!el || !state.speech) return;
    var t = state.speech.tries || 0, p = state.speech.passes || 0;
    el.textContent = t ? "累计跟读 " + t + " 次 · 达标 " + p + " 次 · 达标率 " + Math.round((p / t) * 100) + "%" : "第一次开口，就从现在开始。";
  }

  function renderSpeechView() {
    stopRecognition();
    var n = SPEECH_POOL.length;
    var k = speechIdx % n;
    var target = SPEECH_POOL[k];
    var supported = !!SRClass;
    var html = '<div class="page page-speech">';
    html += pageHead({ num: "04", es: "Pronunciación", title: "口语跟读", sub: "浏览器语音识别 + 编辑距离评分；绿色词命中，红色词要重读。", seal: supported ? "语音评测" : "自评模式", sealCls: "seal-round" });
    html += '<div class="speech-card">';
    html += '<div class="speech-src"><span class="kicker-es">FRASE ' + pad2(k + 1) + " / " + n + '</span><span class="speech-src-text">' + esc(target.src) + "</span></div>";
    html += '<div class="speech-target"><div class="line-es es">' + esc(target.es) + "</div>" +
      '<div class="line-zh">' + esc(target.zh) + "</div>" +
      '<div class="speech-tools"><button class="chip-btn" type="button" data-action="speech-listen">' + ico("speaker") + " 听原声</button>" +
      '<button class="chip-btn" type="button" data-action="speech-next">换一句 ' + ico("arrow-right") + "</button></div>" +
      "</div>";
    if (supported) {
      html += '<button class="speech-mic" id="speechMic" type="button" data-action="speech-say">' + micInner("点击跟读这句话") + "</button>" +
        '<p class="speech-mic-hint">允许麦克风后，靠近一点、说完停顿一秒；再点一次可停止。</p>';
    } else {
      html += '<div class="speech-unsupport">此浏览器不支持语音识别（需 Chrome / Edge / 安卓 Chrome）。可以先听原声、大声跟读，再自评：</div>' +
        '<div class="speech-self"><button class="btn btn-solid-olivo" type="button" data-action="speech-self-ok">说得不错</button>' +
        '<button class="btn btn-outline" type="button" data-action="speech-self-bad">再练练</button></div>';
    }
    html += '<div id="speechResult"></div>';
    html += '<div class="speech-stat" id="speechStats"></div>';
    html += "</div>";
    html += '<aside class="margin-note"><div class="margin-note-head"><img class="margin-note-seal" src="assets/img/lucia-seal.svg" alt="" width="28" height="28"><span class="kicker-es">CÓMO SE PUNTÚA</span><span class="margin-note-title">评分原理</span></div><p class="margin-note-text">浏览器把你的语音识别成文本，再与目标句计算归一化编辑距离，得到 0–100 的相似度分。<span class="sw ok">绿色词</span>识别命中，<span class="sw miss">红色词</span>没读清——重读它们，分数会立刻变化。评分与词级对齐在浏览器完成；语音识别由浏览器 / 系统语音服务提供（Chrome / Edge 可能联网调用其语音服务），录音不上传到本项目服务器。</p></aside>';
    html += "</div>";
    setView(html);
    renderSpeechStats();
  }

  ROUTES.speech = function () { renderSpeechView(); };

  /* ---------------- Lucía · 本地陪练（本机 Qwen 3-4B） ----------------
   * 对话走 window.ES_AI：检索 → 装配 → 生成 → 审计 → 落档。
   * 不再有 API Key / 服务商 / 模型名输入；离线时给纸卡 + 重试连接。 */
  var AI_DEFAULT_LABEL = "Qwen3-4B-Instruct-2507";
  var QA_SUGGESTIONS = [
    "FOB 和 CIF 的区别？",
    "清关要准备哪些单据？",
    "信用证付款怎么说？",
    "café 的复数怎么变？"
  ];
  var QA_SEED = "FOB CIF 清关 信用证 术语 外贸";
  var KB_FLOW_FALLBACK = [
    { step: 1, name: "检索", desc: "BM25 在案头条目中取 top-k，术语与场景加权" },
    { step: 2, name: "装配", desc: "命中条目写入系统提示，形成术语硬约束" },
    { step: 3, name: "生成", desc: "本地 Qwen 3-4B 按「回应 + 中文/例句 + 点评/提示」输出" },
    { step: 4, name: "审计", desc: "术语与事实一致性校验，命中则加校对注记" },
    { step: 5, name: "落档", desc: "对话轮次与命中条目写入本机学习档案" }
  ];
  var chatState = {
    mode: "scene",
    sceneId: "trade",
    threads: {},
    busy: false,
    kb: [],
    kbSeedKey: "",
    kbOpen: false,
    draft: "",
    pendingScroll: false,
    focusInput: false,
    auditDemo: null,
    ai: { state: "checking", online: false, label: AI_DEFAULT_LABEL, model: "qwen3-4b-es", engine: "llama.cpp", checkedAt: 0 }
  };

  function chatScene() { return SCENE_MAP[chatState.sceneId] || SCENE_MAP.trade; }
  function threadKey() { return chatState.mode === "qa" ? "qa" : "scene:" + chatState.sceneId; }
  function currentThread() {
    var k = threadKey();
    if (!chatState.threads[k]) chatState.threads[k] = [];
    return chatState.threads[k];
  }

  /* ---- 本地模型状态 ---- */
  function aiStatusSafe() {
    var ai = window.ES_AI;
    if (!ai || typeof ai.status !== "function") return Promise.resolve({ ok: false, online: false, missing: true });
    var timeout = new Promise(function (resolve) { setTimeout(function () { resolve({ ok: false, online: false, timeout: true }); }, 4500); });
    var call = Promise.resolve().then(function () { return ai.status(); }).catch(function () { return { ok: false, online: false, error: true }; });
    return Promise.race([call, timeout]);
  }

  function refreshAiStatus(force) {
    if (refreshAiStatus._p) return refreshAiStatus._p;
    var now = Date.now();
    if (!force && chatState.ai && chatState.ai.checkedAt && now - chatState.ai.checkedAt < 10000) return Promise.resolve(chatState.ai);
    chatState.ai = Object.assign({}, chatState.ai, { state: "checking", checkedAt: chatState.ai.checkedAt || 0 });
    paintAiStatus();
    var p = aiStatusSafe().then(function (st) {
      var online = !!(st && st.online && st.ok !== false);
      chatState.ai = {
        state: online ? "online" : "offline",
        online: online,
        label: (st && st.label) || AI_DEFAULT_LABEL,
        model: (st && st.model) || "qwen3-4b-es",
        engine: (st && st.engine) || "llama.cpp",
        message: (st && st.message) || "",
        checkedAt: Date.now()
      };
      refreshAiStatus._p = null;
      paintAiStatus();
      paintChatOffline();
      return chatState.ai;
    });
    refreshAiStatus._p = p;
    return p;
  }

  function paintAiStatus() {
    var ai = chatState.ai || { state: "checking" };
    var els = document.querySelectorAll("[data-ai-status]");
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      var variant = el.getAttribute("data-ai-status") || "chat";
      var text;
      if (ai.state === "online") {
        text = variant === "home" ? "在线 · 本机 Qwen 3-4B" : "本地模型 · 在线";
      } else if (ai.state === "offline") {
        text = variant === "home" ? "离线 · 需本机运行完整版" : variant === "rail" ? "本地模型 · 离线 · 未连接" : "本地模型 · 离线";
      } else {
        text = variant === "home" ? "正在检测本地模型…" : variant === "me" ? "正在检测本地模型…" : variant === "rail" ? "正在检测本地模型…" : "正在检测…";
      }
      el.textContent = text;
    }
    var dots = document.querySelectorAll("[data-ai-dot]");
    for (var j = 0; j < dots.length; j++) dots[j].setAttribute("data-state", ai.state);
    var lbl = $("#meAiLabel");
    if (lbl && ai.state === "online") lbl.textContent = ai.label || AI_DEFAULT_LABEL;
    var hint = $("#meAiHint");
    if (hint) {
      if (ai.state === "online") hint.textContent = "已连接 · " + (ai.label || AI_DEFAULT_LABEL) + " · " + (ai.engine || "llama.cpp") + " · 服务端本机 127.0.0.1:11435";
      else if (ai.state === "offline") hint.textContent = "离线：线上演示桥未连接或本机模型未启动；本机请运行 node server.mjs /「启动西语教练」后点「检测连接」。";
      else hint.textContent = "正在检测本地模型…";
    }
  }

  function chatOfflineHtml() {
    return '<div class="chat-offline" role="status">' +
      '<div class="kicker"><span class="kicker-es">SIN CONEXIÓN</span><span class="kicker-rule" aria-hidden="true"></span></div>' +
      '<h2 class="chat-offline-title">Lucía 暂时离线</h2>' +
      '<p class="chat-offline-text">还没连上本地模型：本机完整版请在项目目录运行 <code>node server.mjs</code>（或双击「启动西语教练」）；线上静态展示版经演示桥连接本机模型，桥未连接时稍后点「重试连接」。</p>' +
      '<p class="chat-offline-note">零 API Key · 对话不落日志 · 无需登录。</p>' +
      '<div class="chat-offline-actions"><button class="btn btn-solid-ink btn-sm" type="button" data-action="ai-retry">' + ico("refresh") + " 重试连接</button></div>" +
    "</div>";
  }

  function paintChatOffline() {
    var slot = $("#chatOfflineSlot");
    if (!slot) return;
    var ai = chatState.ai || { state: "checking" };
    var want = ai.state === "offline" ? "offline" : "none";
    if (slot.getAttribute("data-state") === want) return;
    slot.setAttribute("data-state", want);
    slot.innerHTML = want === "offline" ? chatOfflineHtml() : "";
  }

  /* ---- 案头（知识库）检索与渲染 ---- */
  function kbTotal() { return (window.ES_KB && window.ES_KB.size) || 0; }

  function kbRetrieve(query, sceneId) {
    var ai = window.ES_AI;
    if (ai && typeof ai.retrieve === "function") {
      try {
        var r = ai.retrieve(query || "", sceneId || null);
        if (r && Array.isArray(r.hits)) return r.hits;
        if (Array.isArray(r)) return r;
      } catch (e) {}
    }
    var KB = window.ES_KB;
    if (KB && typeof KB.retrieve === "function") {
      try { return KB.retrieve(query || "", { sceneId: sceneId || null, k: 5 }) || []; } catch (e2) {}
    }
    return [];
  }

  function kbCatLabel(h) {
    if (h && h.catLabel) return h.catLabel;
    var e = (h && h.entry) || h || {};
    var KB = window.ES_KB;
    return (KB && KB.catLabel && KB.catLabel[e.cat]) || e.cat || "条目";
  }

  function kbHitsHtml(hits) {
    if (!hits || !hits.length) {
      return '<div class="kb-empty">发送一句西语或中文（例如「¿Cuál es el precio FOB?」），这里会显示检索命中的案头条目——Lucía 的回答就建立在这些条目之上。</div>';
    }
    return hits.map(function (h) {
      var e = (h && h.entry) || h || {};
      return '<article class="kb-item">' +
        '<div class="kb-item-head"><span class="kb-cat">' + esc(kbCatLabel(h)) + '</span><span class="kb-score"><span class="kicker-es">BM25</span> <b class="num">' + esc(h && h.score != null ? h.score : "—") + "</b></span></div>" +
        '<div class="kb-zh">' + esc(e.zh || "") + "</div>" +
        '<div class="kb-es es">' + esc(e.es || "") + "</div>" +
        '<div class="kb-note">' + esc(e.note || "") + "</div>" +
      "</article>";
    }).join("");
  }

  function kbFlowHtml() {
    var KB = window.ES_KB;
    var flow = (KB && Array.isArray(KB.workflow) && KB.workflow.length) ? KB.workflow : KB_FLOW_FALLBACK;
    return '<div class="kb-flow"><div class="kb-flow-head"><span class="kicker-es">FLUJO DE TRABAJO</span><span class="kb-flow-title">案头工作流 · 五步</span></div>' +
      '<ol class="kb-steps">' + flow.map(function (w, i) {
        return '<li class="kb-step"><span class="kb-step-no">' + pad2(w.step || i + 1) + '</span><span class="kb-step-name">' + esc(w.name || "") + '</span><span class="kb-step-desc">' + esc(w.desc || "") + "</span></li>";
      }).join("") + "</ol></div>";
  }

  var KB_AUDIT_SAMPLE = "FOB 就是自由装卸。CIF 的风险在目的港转移。风险在货物越过船舷时转移。";

  function kbAuditSample() {
    var ai = window.ES_AI, KB = window.ES_KB;
    try { if (ai && typeof ai.audit === "function") return ai.audit(KB_AUDIT_SAMPLE) || []; } catch (e) {}
    try { if (KB && typeof KB.audit === "function") return KB.audit(KB_AUDIT_SAMPLE) || []; } catch (e2) {}
    return [];
  }

  function kbDemoHtml() {
    var has = chatState.auditDemo !== null && chatState.auditDemo !== undefined;
    var html = '<div class="kb-demo">' +
      '<div class="kb-demo-head"><span class="kicker-es">MUESTRA DE AUDITORÍA</span><span class="kb-demo-title">校对规则演示（固定样例 · 非模型生成）</span>' +
        '<button class="btn btn-outline btn-sm kb-demo-btn" type="button" data-action="kb-audit-demo">' + (has ? "收起示例" : "试跑校对") + "</button></div>" +
      '<p class="kb-demo-note">固定样例、不调用模型：用一段错译跑一遍术语 / 事实审计，看「校对注记」如何标出错误说法；模型若说错，同一规则会标在回复下。</p>';
    if (has) {
      var issues = chatState.auditDemo || [];
      html += '<p class="kb-demo-sample">' + esc(KB_AUDIT_SAMPLE) + "</p>";
      html += issues.length ? auditHtml(issues) : '<p class="kb-demo-note">这段样例没有命中当前审计规则。</p>';
    }
    html += "</div>";
    return html;
  }

  function kbPanelHtml() {
    var total = kbTotal();
    var hits = chatState.kb || [];
    var open = !!chatState.kbOpen;
    var html = '<section class="kb-panel' + (open ? " open" : "") + '" aria-label="案头 · 通商笔记">' +
      '<button class="kb-bar" type="button" data-action="toggle-kb" aria-expanded="' + open + '" aria-controls="kbBody">' +
        '<span class="kb-bar-main"><span class="kicker-es">MESA DE TRABAJO</span><span class="kb-title">案头 · 通商笔记</span></span>' +
        '<span class="kb-meta"><span class="kb-count"><b class="num">' + total + '</b> 条 · BM25</span><span class="kb-hit" id="kbHitCount">' + (hits.length ? "命中 " + hits.length + " 条" : "待检索") + '</span><span class="kb-chev" aria-hidden="true">' + ico("chevron-down") + "</span></span>" +
      "</button>";
    if (open) {
      html += '<div class="kb-body" id="kbBody">' +
        '<div class="kb-hits" id="kbList">' + kbHitsHtml(hits) + "</div>" +
        kbFlowHtml() +
        kbDemoHtml() +
      "</div>";
    }
    html += "</section>";
    return html;
  }

  function paintKb() {
    var list = $("#kbList");
    if (list) list.innerHTML = kbHitsHtml(chatState.kb || []);
    var c = $("#kbHitCount");
    if (c) c.textContent = (chatState.kb && chatState.kb.length) ? "命中 " + chatState.kb.length + " 条" : "待检索";
  }

  /* ---- 回复解析 / 气泡 ---- */
  function parseReply(text) {
    var segs = [], re = /【([^】]+)】([^【]*)/g, m;
    while ((m = re.exec(String(text || ""))) !== null) {
      segs.push({ label: m[1].replace(/[：:]\s*$/, "").trim(), text: m[2].trim() });
    }
    if (!segs.length) segs.push({ label: "回应", text: String(text || "").trim() });
    return segs;
  }

  function auditHtml(issues) {
    if (!issues || !issues.length) return "";
    return '<div class="chat-audit" role="note"><div class="chat-audit-head"><span class="kicker-es">REVISIÓN</span><span class="chat-audit-kicker">校对注记</span></div><ul class="chat-audit-list">' +
      issues.map(function (a) {
        var note = a.note || a.zh || "";
        return '<li><span class="audit-wrong">「' + esc(a.wrong || "") + '」</span><span class="audit-arrow" aria-hidden="true">→</span><span class="audit-right">' + esc(a.right || "") + "</span>" + (note ? '<span class="audit-zh">（' + esc(note) + "）</span>" : "") + "</li>";
      }).join("") + "</ul></div>";
  }

  function chatBubble(m) {
    if (m.role === "user") {
      return '<div class="chat-msg from-me"><div class="chat-note"><span class="chat-note-who">你</span><div class="chat-note-text">' + esc(m.content) + "</div></div></div>";
    }
    if (m.error) {
      return '<div class="chat-msg from-lucia"><div class="chat-error" role="alert">' +
        '<div class="chat-error-head"><img class="chat-seal" src="assets/img/lucia-seal.svg" alt="" width="26" height="26"><span class="chat-error-title">没有收到回信</span></div>' +
        '<p class="chat-error-text">' + esc(m.error) + "</p>" +
        '<div class="chat-error-actions">' + (m.retryText ? '<button class="btn btn-outline btn-sm" type="button" data-action="chat-retry">' + ico("refresh") + " 重试这封信</button>" : "") + "</div>" +
      "</div></div>";
    }
    var roleLabel = m.opener ? "开场" : (chatState.mode === "qa" ? "学习答疑" : sceneRole(chatScene()));
    var html = '<div class="chat-msg from-lucia"><article class="chat-letter">' +
      '<div class="chat-letter-head"><img class="chat-seal" src="assets/img/lucia-seal.svg" alt="" width="28" height="28"><span class="chat-who">Lucía</span><span class="chat-role">' + esc(roleLabel) + "</span></div>";
    (m.segs || []).forEach(function (s) {
      var label = s.label || "";
      if (label === "回应") {
        var isCjk = /[\u4e00-\u9fff]/.test(s.text);
        if (chatState.mode === "qa") {
          html += '<div class="chat-es chat-es-qa"><span class="chat-es-text">' + esc(s.text) + "</span>" + (isCjk ? "" : speakBtn(s.text, "chat-say", "朗读 Lucía 的回应")) + "</div>";
        } else {
          html += '<div class="chat-es"><span class="chat-es-text es">' + esc(s.text) + "</span>" + speakBtn(s.text, "chat-say", "朗读 Lucía 的回应") + "</div>";
        }
      } else if (label === "中文" || label === "例句") {
        html += '<div class="chat-zh"><span class="chat-label">' + esc(label) + '</span><span class="chat-zh-text' + (label === "例句" ? " es" : "") + '">' + esc(s.text) + "</span></div>";
      } else if (label === "点评" || label === "提示") {
        html += '<div class="chat-tip"><span class="chat-label">' + esc(label) + '</span><span class="chat-tip-text">' + esc(s.text) + "</span></div>";
      } else {
        html += '<div class="chat-extra"><span class="chat-label">' + esc(label) + "</span><span>" + esc(s.text) + "</span></div>";
      }
    });
    html += auditHtml(m.audit);
    html += "</article></div>";
    return html;
  }

  function chatStreamHtml() {
    var thread = currentThread();
    var mode = chatState.mode;
    var html = "";
    if (!thread.length && mode === "qa") {
      html += '<div class="chat-welcome">' +
        '<div class="kicker"><span class="kicker-es">CONSULTA</span><span class="kicker-rule" aria-hidden="true"></span></div>' +
        '<p class="chat-welcome-lead">经贸术语、语法、表达——先查案头，再回答。用中文问就行。</p>' +
        '<div class="chat-suggest" aria-label="可以这样问">' + QA_SUGGESTIONS.map(function (q) {
          return '<button class="chip chat-chip" type="button" data-action="chat-chip" data-text="' + esc(q) + '">' + esc(q) + "</button>";
        }).join("") + "</div>" +
        '<p class="chat-welcome-note">回答由本地 Qwen 3-4B 生成，术语以案头知识库与校对为准；重要决策请以正式合同/教材为准。</p>' +
      "</div>";
    }
    thread.forEach(function (m) { html += chatBubble(m); });
    if (chatState.busy) {
      html += '<div class="chat-msg from-lucia chat-thinking"><span class="typing-dots" aria-hidden="true"><i></i><i></i><i></i></span><span>Lucía 正在想…</span></div>';
    }
    return html;
  }

  function chatChipsHtml() {
    if (chatState.mode !== "scene") return "";
    var bLines = chatScene().lines.filter(function (l) { return l[0] === "B"; }).slice(0, 3);
    if (!bLines.length) return "";
    return '<div class="chat-chips" aria-label="可以这样回"><span class="chat-chips-label"><span class="kicker-es">SUGERENCIAS</span><span>可以这样回</span></span>' +
      bLines.map(function (l) { return '<button class="chip chat-chip" type="button" data-action="chat-chip" data-text="' + esc(l[1]) + '">' + esc(l[1]) + "</button>"; }).join("") + "</div>";
  }

  function chatComposeHtml() {
    var busy = !!chatState.busy;
    var placeholder = busy ? "Lucía 正在想…" : "用西语回复 Lucía，或输入中文提问…";
    return '<div class="chat-compose">' +
      '<label class="sr-only" for="chatInput">给 Lucía 的消息</label>' +
      '<input type="text" id="chatInput" class="chat-input" placeholder="' + placeholder + '" autocomplete="off" maxlength="500" enterkeyhint="send" value="' + esc(chatState.draft || "") + '"' + (busy ? " disabled" : "") + ">" +
      '<button class="btn btn-solid-lacre chat-send" type="button" data-action="chat-send" aria-label="发送"' + (busy ? " disabled" : "") + ">" +
        (busy ? '<span class="typing-dots" aria-hidden="true"><i></i><i></i><i></i></span><span>发送中</span>' : '<span class="chat-send-label">发送</span>' + ico("send")) +
      "</button>" +
    "</div>";
  }

  function chatHeadHtml() {
    var mode = chatState.mode;
    var scene = chatScene();
    var ids = ["trade", "port"];
    if (mode === "scene" && ids.indexOf(scene.id) < 0) ids.push(scene.id);
    return '<header class="chat-head">' +
      '<div class="chat-head-top">' +
        '<button class="ico-btn icon-btn flash-back" type="button" data-action="open-scenes" aria-label="返回情境">' + ico("back") + "</button>" +
        '<img class="chat-seal-lg" src="assets/img/lucia-seal.svg" alt="" width="60" height="60">' +
        '<div class="chat-head-id">' +
          '<div class="kicker"><span class="kicker-es">LOCAL · QWEN 3-4B</span><span class="kicker-rule" aria-hidden="true"></span></div>' +
          '<h1 class="chat-name">Lucía <span class="chat-name-role">本地陪练 · Qwen 3-4B</span></h1>' +
          '<div class="chat-status"><span class="status-dot" data-ai-dot data-state="checking" aria-hidden="true"></span><span class="chat-status-text" data-ai-status="chat">正在检测本地模型…</span></div>' +
        "</div>" +
        '<button class="ico-btn icon-btn chat-clear" type="button" data-action="chat-clear" aria-label="清空这段对话" title="清空这段对话">' + ico("trash") + "</button>" +
      "</div>" +
      '<div class="chat-modes" role="tablist" aria-label="陪练模式">' +
        '<button class="chat-mode' + (mode === "scene" ? " on" : "") + '" type="button" role="tab" aria-selected="' + (mode === "scene") + '" data-action="chat-mode" data-mode="scene">情景陪练 <span class="chat-mode-es">Escena</span></button>' +
        '<button class="chat-mode' + (mode === "qa" ? " on" : "") + '" type="button" role="tab" aria-selected="' + (mode === "qa") + '" data-action="chat-mode" data-mode="qa">学习答疑 <span class="chat-mode-es">Consulta</span></button>' +
      "</div>" +
      '<div class="chat-context">' +
        (mode === "qa"
          ? '<span class="chat-scene-label">学习答疑 · 经贸术语、语法与表达，先查案头再回答。</span>'
          : '<span class="chat-scene-label">当前场景：<b>' + esc(scene.name) + "</b> · Lucía 饰 " + esc(sceneRole(scene)) + "，你来说 B 的台词。</span>") +
        '<div class="chat-scene-chips">' +
          (mode === "qa"
            ? ""
            : ids.map(function (id) {
                var s = SCENE_MAP[id]; if (!s) return "";
                return '<button class="chip' + (id === scene.id ? " on" : "") + '" type="button" data-action="chat-scene" data-id="' + id + '"' + (id === scene.id ? ' aria-current="true"' : "") + ">" + esc(s.name) + (id === scene.id ? " " + ico("check") : "") + "</button>";
              }).join("") + '<button class="chip chip-ghost" type="button" data-action="open-scenes">全部情境 ' + ico("arrow-right") + "</button>") +
        "</div>" +
      "</div>" +
    "</header>";
  }

  function renderChat(opts) {
    opts = opts || {};
    var mode = chatState.mode;
    var focus = false;
    try { focus = window.matchMedia("(min-width: 1000px)").matches; } catch (e) {}
    var html = '<div class="page page-chat">' +
      chatHeadHtml() +
      kbPanelHtml() +
      '<div id="chatOfflineSlot" data-state="none"></div>' +
      '<div class="chat-stream" id="chatStream" aria-live="polite">' + chatStreamHtml() + "</div>" +
      chatChipsHtml() +
      chatComposeHtml() +
      '<footer class="chat-foot">' +
        '<p class="chat-foot-tech"><span class="kicker-es">LOCAL</span> Qwen 3-4B-Instruct · 本机 llama.cpp · 对话不落日志 · 零 API Key</p>' +
        '<p class="chat-foot-note">回答由本地模型生成，经贸术语以案头知识库与校对为准；重要决策请以正式合同/教材为准。</p>' +
      "</footer>" +
    "</div>";
    setView(html, { keepScroll: !!opts.keepScroll });
    paintAiStatus();
    paintChatOffline();
    var inp = $("#chatInput");
    if (inp && !chatState.busy && focus) { try { inp.focus(); } catch (e2) {} }
    scrollChatToEnd();
  }

  function scrollChatToEnd() {
    if (!chatState.pendingScroll) return;
    chatState.pendingScroll = false;
    var rows = document.querySelectorAll("#chatStream .chat-msg");
    var last = rows[rows.length - 1];
    if (!last) return;
    try {
      var r = last.getBoundingClientRect();
      var need = r.bottom - (window.innerHeight - 150);
      if (need > 0) window.scrollBy(0, need);
    } catch (e) {}
  }

  /* ---- 对话线程与发送 ---- */
  function seedSceneThread(scene) {
    var key = "scene:" + scene.id;
    if (chatState.threads[key] && chatState.threads[key].length) return;
    var firstA = null;
    for (var i = 0; i < scene.lines.length; i++) { if (scene.lines[i][0] === "A") { firstA = scene.lines[i]; break; } }
    if (!firstA) firstA = scene.lines[0];
    chatState.threads[key] = [{
      role: "ai",
      raw: firstA[1],
      opener: true,
      segs: [
        { label: "回应", text: firstA[1] },
        { label: "中文", text: firstA[2] },
        { label: "点评", text: "这是本场的第一句，我先开口。轮到你了——点下面的 B 台词，或用自己的西语回我。" }
      ],
      audit: []
    }];
  }

  ROUTES.chat = function (param) {
    if (param === "qa") {
      chatState.mode = "qa";
    } else {
      chatState.mode = "scene";
      chatState.sceneId = (param && SCENE_MAP[param]) ? param : "trade";
      if (!param || !SCENE_MAP[param]) {
        try { history.replaceState(null, "", "#/chat/" + chatState.sceneId); } catch (e) {}
      }
    }
    if (/[?&]kb=1/.test(location.search)) chatState.kbOpen = true;
    var scene = chatScene();
    if (chatState.mode === "scene") seedSceneThread(scene);
    var seedKey = threadKey();
    if (chatState.kbSeedKey !== seedKey) {
      chatState.kbSeedKey = seedKey;
      var seed = chatState.mode === "qa" ? QA_SEED
        : chatState.sceneId === "port" ? "港口 集装箱 到港 清关 提货"
        : chatState.sceneId === "trade" ? "外贸 报价 FOB 折扣 交期 付款"
        : scene.name + " " + esTitle(scene);
      chatState.kb = kbRetrieve(seed, chatState.mode === "scene" ? chatState.sceneId : null);
    }
    chatState.draft = "";
    chatState.pendingScroll = false;
    renderChat();
    refreshAiStatus(true);
  };

  function sendChat(text) {
    text = String(text || "").trim();
    if (!text || chatState.busy) return;
    var thread = currentThread();
    thread.push({ role: "user", content: text });
    chatState.draft = "";
    runAsk(text);
  }

  function runAsk(text) {
    if (chatState.busy) return;
    var thread = currentThread();
    var askKey = threadKey();
    var mode = chatState.mode;
    var scene = mode === "scene" ? chatScene() : null;
    var prior = thread.slice(0, Math.max(0, thread.length - 1)).filter(function (m) {
      return !m.error && (m.role === "user" || m.raw);
    }).slice(-8).map(function (m) {
      return m.role === "user" ? { role: "user", content: m.content } : { role: "assistant", content: m.raw };
    });
    chatState.busy = true;
    chatState.pendingScroll = true;
    markStudy();
    renderChat({ keepScroll: true });
    var ai = window.ES_AI;
    if (!ai || typeof ai.ask !== "function") {
      chatState.busy = false;
      chatState.ai = Object.assign({}, chatState.ai, { state: "offline", online: false, checkedAt: Date.now() });
      thread.push({ role: "ai", error: "本地陪练未连接：当前页面没有加载 ai.js。请在本机运行 node server.mjs 或「启动西语教练」，再点重试。", retryText: text });
      if (current.route === "chat" && threadKey() === askKey) {
        chatState.pendingScroll = true;
        renderChat({ keepScroll: true });
      }
      return;
    }
    var gotHits = false;
    var onHits = function (hits) {
      if (Array.isArray(hits)) {
        chatState.kb = hits;
        if (hits.length) gotHits = true;
        paintKb();
      }
    };
    var req;
    try {
      req = ai.ask({ mode: mode, scene: scene, query: text, history: prior, onHits: onHits });
    } catch (e) {
      req = Promise.resolve({ ok: false, error: "本地陪练暂时没有回应，请稍后重试。" });
    }
    Promise.resolve(req).then(function (res) {
      chatState.busy = false;
      res = res || {};
      if (Array.isArray(res.hits)) { chatState.kb = res.hits; if (res.hits.length) gotHits = true; }
      if (res.ok && res.reply) {
        var reply = String(res.reply);
        var issues = Array.isArray(res.audit) ? res.audit : ((window.ES_KB && window.ES_KB.audit) ? window.ES_KB.audit(reply) : []);
        thread.push({ role: "ai", raw: reply, segs: parseReply(reply), audit: issues || [] });
        state.totals.aiChats = (state.totals.aiChats || 0) + 1;
        if (gotHits) state.totals.kbTurns = (state.totals.kbTurns || 0) + 1;
        if (issues && issues.length) state.totals.kbFixes = (state.totals.kbFixes || 0) + 1;
        save();
        if (chatState.ai.state !== "online") chatState.ai = Object.assign({}, chatState.ai, { state: "online", online: true, checkedAt: Date.now() });
      } else {
        var errText = res.error || "本地陪练没有返回内容，请重试。";
        thread.push({ role: "ai", error: errText, retryText: text });
        if (res.code === "AI_OFFLINE") chatState.ai = Object.assign({}, chatState.ai, { state: "offline", online: false, checkedAt: Date.now() });
      }
      if (current.route === "chat" && threadKey() === askKey) {
        chatState.pendingScroll = true;
        renderChat({ keepScroll: true });
      }
      paintAiStatus();
    }).catch(function () {
      chatState.busy = false;
      thread.push({ role: "ai", error: "本地陪练暂时没有回应，请稍后重试。", retryText: text });
      if (current.route === "chat" && threadKey() === askKey) {
        chatState.pendingScroll = true;
        renderChat({ keepScroll: true });
      }
    });
  }

  function retryChat() {
    if (chatState.busy) return;
    var thread = currentThread();
    for (var i = thread.length - 1; i >= 0; i--) {
      if (thread[i].error) {
        var q = thread[i].retryText || "";
        thread.splice(i, 1);
        if (!q) { chatState.pendingScroll = true; renderChat({ keepScroll: true }); return; }
        runAsk(q);
        return;
      }
    }
  }

  function clearChat() {
    if (chatState.busy) return;
    delete chatState.threads[threadKey()];
    if (chatState.mode === "scene") seedSceneThread(chatScene());
    chatState.draft = "";
    chatState.pendingScroll = false;
    renderChat({ keepScroll: true });
    toast(chatState.mode === "qa" ? "答疑记录已清空" : "场景对话已清空，重新开场");
  }

  /* ---------------- 丝路之窗 · PAÍSES ---------------- */
  var COUNTRY_CODES = ["ES", "MX", "AR", "CL", "PE", "CO", "EC", "PA"];

  ROUTES.silk = function () {
    var html = '<div class="page page-silk">';
    html += pageHead({
      num: "06", es: "Países", title: "丝路之窗",
      sub: "一带一路 · 西语区 " + DATA.countries.length + " 国精选，每国一张邮票。",
      seal: DATA.countries.length + " 国邮票", sealCls: "seal-round"
    });
    html += '<div class="silk-intro"><p>西班牙语通行于 <b>20 余个国家和地区</b>、近 6 亿使用者，是「一带一路」合作中覆盖人口最多的小语种之一。拉美多个西语国家已同中国签署共建「一带一路」合作文件——学会西语，就拿到了从马德里到圣地亚哥的通行证。</p></div>';
    html += '<div class="country-grid">';
    DATA.countries.forEach(function (c, i) {
      var code = c.code || COUNTRY_CODES[i] || "··";
      html += '<article class="country-card">' +
        '<div class="country-head">' +
          '<span class="country-code" aria-hidden="true">' + esc(code) + "</span>" +
          '<div class="country-names">' +
            '<h2 class="country-es es-i">' + esc(c.es) + "</h2>" +
            '<div class="country-zh">' + esc(c.zh) + '<span class="country-tag">' + esc(c.tag) + "</span></div>" +
          "</div>" +
          speakBtn(c.line, "country-say", "朗读：" + c.es + " 的丝路句子") +
        "</div>" +
        '<p class="country-line es">' + esc(c.line) + "</p>" +
        '<p class="country-line zh">' + esc(c.lineZh) + "</p>" +
      "</article>";
    });
    html += "</div>";
    html += '<div class="detail-foot"><button class="btn btn-outline" type="button" data-action="home">回到首页</button><button class="btn btn-solid-ink" type="button" data-action="open-vocab">练外贸词汇 ' + ico("arrow-right") + "</button></div>";
    html += "</div>";
    setView(html);
  };

  /* ---------------- 行囊 · MI EQUIPAJE ---------------- */
  ROUTES.me = function () {
    var learned = learnedCount(), mastered = masteredCount(), due = dueWords().length;
    var acc = state.totals.answered ? Math.round((state.totals.correct / state.totals.answered) * 100) : 0;
    var d = dailyStats();
    var days = diffDays(state.created, today()) + 1;
    var badge = learned === 0 ? "A0 起步" : learned < 20 ? "A1 入门" : learned < 50 ? "A1 进阶" : mastered >= 48 ? "A2 稳了" : "A2 冲刺";
    var kbT = kbTotal();
    var html = '<div class="page page-me">';
    html += pageHead({ num: "05", es: "Mi equipaje", title: "行囊", sub: "你的西语进度、陪练记录与随身设置，都装在这只行囊里。", seal: '第 <b class="num">' + days + "</b> 天", sealCls: "seal-round" });

    html += '<section class="profile-card" aria-label="个人档案">' +
      '<span class="profile-seal" aria-hidden="true"><span class="profile-mark">旅</span><span class="profile-mark-sub">VIAJERO</span></span>' +
      '<div class="profile-main">' +
        '<div class="kicker"><span class="kicker-es">VIAJERO · APRENDIZ DE ESPAÑOL</span><span class="kicker-rule" aria-hidden="true"></span></div>' +
        '<h2 class="profile-name">旅人 <span class="profile-sub">西语学习者</span></h2>' +
        '<p class="profile-meta">第 ' + days + " 天 · 学习记录仅存本机 · 只属于你</p>" +
      "</div>" +
      '<span class="seal profile-badge">' + esc(badge) + "</span>" +
    "</section>";

    html += sectionHead({ num: "01", title: "学习账簿", es: "Libro de cuentas", side: '<span class="sh-note">学习记录记在本机</span>' });
    var ledger = [
      { label: "连续打卡", num: state.streak || 0, unit: "天", sub: state.lastStudy === today() ? "今日已打卡" : "今天还没打卡" },
      { label: "最长连续", num: state.bestStreak || 0, unit: "天", sub: "个人最好成绩" },
      { label: "已接触单词", num: learned, unit: "词", sub: "共 " + WORDS.length + " 词" },
      { label: "已掌握单词", num: mastered, unit: "词", sub: "进入长间隔" },
      { label: "测验正确率", num: acc, unit: "%", sub: "已答 " + (state.totals.answered || 0) + " 题" },
      { label: "待复习", num: due, unit: "词", sub: "今天到期" }
    ];
    html += '<div class="ledger ledger-me">' + ledger.map(function (x, i) {
      return '<div class="ledger-item ledger-item-' + i + '"><span class="ledger-num num">' + x.num + "<small>" + esc(x.unit) + '</small></span><span class="ledger-label">' + esc(x.label) + '</span><span class="ledger-sub">' + esc(x.sub) + "</span></div>";
    }).join("") + "</div>";

    var weakIds = Object.keys(state.weak || {}).sort(function (a, b) { return (state.weak[b] || 0) - (state.weak[a] || 0); }).slice(0, 5);
    var sp = state.speech || { tries: 0, passes: 0 };
    html += sectionHead({ num: "02", title: "学习档案", es: "Expediente", side: '<span class="sh-note">基于本机答题与陪练记录</span>' });
    html += '<div class="dossier-grid">';
    html += '<div class="dossier-block weak-block"><div class="dossier-head"><h3 class="dossier-title">弱词榜</h3><span class="dossier-es">Puntos débiles</span></div><p class="dossier-desc">出题算法会提高这些词的出现权重（弱项加权）。</p><div class="weak-list">';
    if (weakIds.length) {
      weakIds.forEach(function (id) {
        var w = WORD_MAP[id];
        if (!w) return;
        html += '<div class="weak-row"><span class="weak-es es">' + esc(w.es) + '</span><span class="weak-zh">' + esc(w.zh) + '</span><span class="weak-badge">错 ×' + (state.weak[id] || 1) + "</span></div>";
      });
    } else {
      html += '<div class="weak-row none">暂无弱词——去训练场来一轮测验，错题会记在这里。</div>';
    }
    html += "</div></div>";
    html += '<div class="dossier-block"><div class="dossier-head"><h3 class="dossier-title">口语与陪练</h3><span class="dossier-es">Voz y conversación</span></div>' +
      '<div class="mini-stats">' +
        '<div class="mini-stat"><b class="num">' + (sp.tries || 0) + '</b><span>累计跟读</span></div>' +
        '<div class="mini-stat"><b class="num">' + (sp.passes || 0) + '</b><span>达标次数</span></div>' +
        '<div class="mini-stat"><b class="num">' + (state.totals.aiChats || 0) + '</b><span>陪练对话轮次</span></div>' +
      "</div>" +
      '<p class="dossier-desc">浏览器语音识别 + 编辑距离评测 · 本地 Qwen 3-4B 情景陪练与学习答疑。</p></div>';
    html += '<div class="dossier-block"><div class="dossier-head"><h3 class="dossier-title">案头统计</h3><span class="dossier-es">Mesa de trabajo</span></div>' +
      '<div class="mini-stats">' +
        '<div class="mini-stat"><b class="num">' + (state.totals.kbTurns || 0) + '</b><span>命中知识的对话</span></div>' +
        '<div class="mini-stat"><b class="num">' + (state.totals.kbFixes || 0) + '</b><span>术语被纠正</span></div>' +
        '<div class="mini-stat"><b class="num">' + kbT + '</b><span>案头条目</span></div>' +
      "</div>" +
      '<p class="dossier-desc">中拉经贸西语条目 · 检索 → 装配 → 生成 → 审计 → 落档。</p></div>';
    html += "</div>";

    html += sectionHead({ num: "03", title: "本地模型 · Lucía", es: "Modelo local", side: '<span class="sh-note">零 API Key · 对话不落日志</span>' });
    html += '<div class="lucia-model">' +
      '<img class="lucia-seal" src="assets/img/lucia-seal.svg" alt="" width="84" height="84">' +
      '<div class="lucia-model-main">' +
        '<div class="lucia-model-status"><span class="status-dot" data-ai-dot data-state="checking" aria-hidden="true"></span><span class="lucia-model-state" data-ai-status="me">正在检测本地模型…</span></div>' +
        '<h3 class="lucia-model-name">Lucía <span>本地陪练 · 学习顾问</span></h3>' +
        '<dl class="model-facts">' +
          '<div class="model-fact"><dt>模型</dt><dd id="meAiLabel">Qwen3-4B-Instruct-2507</dd></div>' +
          '<div class="model-fact"><dt>引擎</dt><dd>llama.cpp · 127.0.0.1:11435（服务端本机）</dd></div>' +
          '<div class="model-fact"><dt>地址</dt><dd>同源 <code>/api/chat</code>（静态版经演示桥）</dd></div>' +
        "</dl>" +
        '<p class="lucia-model-note">零 API Key · 对话不落日志 · 本机完整版需运行 <code>node server.mjs</code> 或「启动西语教练」；线上静态站经演示桥连接本机模型（不可达时离线）。</p>' +
        '<div class="lucia-model-actions">' +
          '<button class="btn btn-outline btn-sm" type="button" data-action="ai-check">' + ico("refresh") + ' 检测连接</button>' +
          '<button class="btn btn-solid-ink btn-sm" type="button" data-action="open-chat" data-id="trade">去和 Lucía 聊聊 ' + ico("arrow-right") + "</button>" +
        "</div>" +
        '<p class="lucia-model-hint" id="meAiHint">正在检测本地模型…</p>' +
      "</div>" +
    "</div>";

    html += '<section class="heat-section" aria-label="最近 28 天">' +
      sectionHead({ num: "04", title: "最近 28 天", es: "Últimos 28 días", side: '<span class="sh-note">今日学习值 <b class="num">' + (d.words + d.quiz * 4 + d.scenes * 2) + "</b></span>" }) +
      '<div class="heatmap" role="img" aria-label="最近 28 天学习热力图：颜色越深，学习值越高">';
    for (var i = 27; i >= 0; i--) {
      var date = addDays(today(), -i);
      var hh = state.history[date] || {};
      var score = (hh.words ? unique(hh.words).length : 0) + (hh.quiz || 0) * 4 + (hh.scenes ? unique(hh.scenes).length * 2 : 0);
      var level = score === 0 ? 0 : score < 10 ? 1 : score < 25 ? 2 : score < 50 ? 3 : 4;
      html += '<div class="heat-cell' + (date === today() ? " today" : "") + '" data-l="' + level + '" title="' + date + " · 学习值 " + score + '"></div>';
    }
    html += "</div>" +
      '<div class="heat-legend"><span>少</span><i data-l="0"></i><i data-l="1"></i><i data-l="2"></i><i data-l="3"></i><i data-l="4"></i><span>多</span></div>' +
    "</section>";

    html += sectionHead({ num: "05", title: "设置", es: "Ajustes", side: '<span class="sh-note">随行偏好</span>' });
    html += '<div class="setting-card">';
    html += '<div class="setting-row"><div class="setting-info"><div class="setting-name">朗读语速</div><div class="setting-desc">0.6 慢速 — 1.4 快速</div></div>' +
      '<div class="range-row"><input type="range" id="rateRange" min="0.6" max="1.4" step="0.05" value="' + state.settings.rate + '" aria-label="朗读语速"><span class="range-val" id="rateVal">' + Number(state.settings.rate).toFixed(2) + "x</span></div></div>";
    html += '<div class="setting-row"><div class="setting-info"><div class="setting-name">默认隐藏对话中文</div><div class="setting-desc">打开场景时先练听力与跟读，中文留到卡住再看</div></div>' +
      '<label class="switch"><input type="checkbox" id="hideZhToggle"' + (state.settings.hideZh ? " checked" : "") + ' aria-label="默认隐藏中文"><span></span></label></div>';
    html += '<div class="setting-row"><div class="setting-info"><div class="setting-name">西语语音</div><div class="setting-desc" id="voiceStatus">' + (TTS.supported ? (TTS.hasSpanish ? "已就绪" : "检测中 / 未安装西语语音包") : "此浏览器不支持语音朗读") + "</div></div>" +
      '<button class="btn btn-outline btn-sm" type="button" data-action="test-voice">试听</button></div>';
    html += "</div>";

    html += sectionHead({ num: "06", title: "分享 · 明信片", es: "Compartir", side: '<span class="sh-note">扫码或转发</span>' });
    html += '<div class="share-card">' +
      '<div class="qr-box" id="qrBox"><div class="qr-fallback" id="qrFallback">正在获取本机访问地址<br>（需通过服务器打开）</div></div>' +
      '<div class="share-body"><h3 id="shareTitle">手机扫码打开</h3><p id="shareDesc">手机与电脑在同一 Wi-Fi，或用 Tailscale 外网访问。扫码即可开始。</p>' +
      '<div class="url-chips" id="shareUrls"><div class="url-chip" data-kind="local"><i></i><code>正在获取地址…</code></div></div>' +
      '<button class="btn btn-solid-ink btn-sm btn-block share-btn" type="button" data-action="share-app">' + ico("share") + ' 分享给朋友</button>' +
      '<div class="wx-hint">微信内如不能直接打开，点右上角「···」→「在浏览器打开」。</div>' +
      "</div></div>";

    html += '<div class="sound-card">' +
      '<div class="setting-row"><div class="setting-info"><div class="setting-name">声音自检</div><div class="setting-desc">没有声音？点这里依次检测内置录音与系统语音</div></div><button class="btn btn-outline btn-sm" type="button" data-action="sound-check">开始自检</button></div>' +
      '<div id="soundCheckBody" class="sound-body"></div>' +
    "</div>";

    html += '<section class="about" aria-label="关于西语教练">' +
      '<div class="kicker"><span class="kicker-es">COLOFÓN</span><span class="kicker-rule" aria-hidden="true"></span></div>' +
      '<h2 class="about-title">西语教练 <span class="about-ver">v4.0.0</span> · 小语种一带一路学习平台</h2>' +
      '<p class="about-date">RUTA · 西语行纪 · 2026-12-15</p>' +
      '<div class="about-grid">' +
        '<div class="about-block"><h3>内容</h3><p>' + WORDS.length + " 个核心词（含外贸丝路词库）· " + DATA.scenes.length + " 段情景对话（含外贸/港口场景）· 12 张语法卡 · 12 个动词变位 · " + DATA.countries.length + " 国丝路邮票 · " + TTS.audioCount() + " 条内置西语发音。</p></div>" +
        '<div class="about-block"><h3>陪练</h3><p>Lucía 由本机 Qwen3-4B-Instruct-2507（llama.cpp）驱动：先在 ' + kbT + " 条中拉经贸案头里检索，再装配、生成、审计后落档。零 API Key，对话不落日志；线上静态版经演示桥调用本机模型，桥不可达时自动离线。</p></div>" +
        '<div class="about-block"><h3>发音与评测</h3><p>优先播放内置西语 MP3（不依赖手机语音包），系统 TTS 仅作兜底；口语跟读的评分与词级对齐在浏览器完成；语音识别由浏览器 / 系统语音服务提供（Chrome / Edge 可能联网调用其语音服务），录音不上传到本项目服务器。</p></div>' +
        '<div class="about-block"><h3>数据</h3><p>学习记录与陪练对话保存在本机浏览器 localStorage；陪练消息仅在推理时经代理转发（不写日志），无需登录；清空后不可恢复。分享即把链接发到微信 / QQ，或让对方扫码。</p></div>' +
      "</div>" +
      '<div class="guide-strip">' +
        '<div class="guide-head"><div class="kicker"><span class="kicker-es">GUÍA DEL JURADO</span><span class="kicker-rule" aria-hidden="true"></span></div><h3 class="guide-title">作品导览 · 评审速览</h3><p class="guide-desc">现场答辩先走「评委模式」；再按需看本地陪练、案头工作流与学习闭环。</p></div>' +
        '<div class="guide-links">' +
          '<a class="guide-link" href="demo.html"><span class="guide-link-no">01</span><span class="guide-link-body"><b>评委模式 · 3 分钟看懂 RUTA</b><span>现场演示路线、断网兜底、对比与证据（答辩入口）</span><code>demo.html</code></span>' + ico("arrow-right") + "</a>" +
          '<a class="guide-link" href="?kb=1#/chat/trade"><span class="guide-link-no">02</span><span class="guide-link-body"><b>本地陪练演示</b><span>情景陪练 + 案头工作流（自动展开案头）</span><code>/?kb=1#/chat/trade</code></span>' + ico("arrow-right") + "</a>" +
          '<a class="guide-link" href="#/chat/qa"><span class="guide-link-no">03</span><span class="guide-link-body"><b>学习答疑</b><span>经贸术语 / 语法 / 表达，先查案头再回答</span><code>#/chat/qa</code></span>' + ico("arrow-right") + "</a>" +
          '<a class="guide-link" href="#/vocab"><span class="guide-link-no">04</span><span class="guide-link-body"><b>词册 · 情境 · 训练场</b><span>SM-2 闪卡、10 段情景、四种题型</span><code>#/vocab · #/scenes · #/drill</code></span>' + ico("arrow-right") + "</a>" +
        "</div>" +
      "</div>" +
      '<div class="about-actions"><button class="danger-btn" type="button" data-action="reset">' + ico("trash") + " 清空学习数据</button></div>" +
    "</section>";
    html += '<p class="me-signoff">Hecho con cariño · 每天 12 分钟，把西语练成习惯。</p>';
    html += "</div>";
    setView(html);
    loadShareInfo();
    paintAiStatus();
  };

  /* ---------------- 分享 / 二维码 / 声音自检 ---------------- */
  function isOnlineHosting() {
    return location.protocol === "https:" && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  }

  function loadShareInfo() {
    if (isOnlineHosting()) {
      // 在线静态托管（如 GitHub Pages）：展示当前分享链接 + 静态二维码，避免请求本机 /api 产生 404
      var box0 = $("#shareUrls");
      if (box0) box0.innerHTML = '<div class="url-chip" data-kind="online"><i></i><code>在线版：' + esc(location.href.split("#")[0]) + "</code></div>";
      var qb = $("#qrBox");
      if (qb) qb.innerHTML = '<img class="qr-static" alt="扫码打开西语教练" src="assets/pages-qr.png">';
      var st = $("#shareTitle"), sd = $("#shareDesc");
      if (st) st.textContent = "扫码或分享给朋友";
      if (sd) sd.textContent = "把链接发到微信 / QQ，同学点开就能用；学习数据各自保存在自己手机。";
      return;
    }
    if (typeof fetch !== "function") return;
    fetch("/api/health", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (info) {
      var box = $("#shareUrls");
      if (box && info.urls && info.urls.length) {
        box.innerHTML = info.urls.map(function (u) {
          return '<div class="url-chip" data-kind="' + esc(u.kind || "local") + '"><i></i><code>' + esc(u.label + " · " + u.url) + "</code></div>";
        }).join("");
      }
      var qrBox = $("#qrBox");
      if (qrBox && info.qr) {
        qrBox.innerHTML = '<img id="qrImg" alt="扫码在手机打开西语教练" src="' + esc(info.qr) + '">';
        var img = $("#qrImg");
        if (img) img.addEventListener("error", function () {
          qrBox.innerHTML = '<div class="qr-fallback">二维码生成失败<br>请直接输入下方网址</div>';
        });
      }
      var status = $("#voiceStatus");
      if (status && TTS.hasSpanish) status.textContent = "已就绪 · " + (TTS.voice ? TTS.voice.name : "es-ES");
    }).catch(function () {
      var box = $("#shareUrls");
      if (box) box.innerHTML = '<div class="url-chip" data-kind="error"><i></i><code>当前是本地文件模式，扫码不可用</code></div>';
      var qrBox = $("#qrBox");
      if (qrBox) qrBox.innerHTML = '<div class="qr-fallback">二维码需要本机服务器：双击「启动西语教练」后再打开</div>';
    });
  }

  function runSoundCheck() {
    var box = $("#soundCheckBody");
    if (!box) return;
    var ua = navigator.userAgent || "";
    var env = /MicroMessenger/i.test(ua) ? "微信内置浏览器" : /iPhone|iPad|iPod/i.test(ua) ? "iPhone / iPad" : /Android/i.test(ua) ? "Android" : "桌面浏览器";
    var voices = (TTS.supported && window.speechSynthesis.getVoices) ? window.speechSynthesis.getVoices() : [];
    var es = voices.filter(function (v) { return /^es([-_]|$)/i.test(v.lang); });
    var lines = [];
    lines.push("<b>环境</b>：" + esc(env) + " · " + (isOnlineHosting() ? "在线版" : "本机版"));
    lines.push("<b>内置录音</b>：" + (TTS.audioCount() ? TTS.audioCount() + " 条（优先播放，不依赖手机语音包）" : "未打包"));
    lines.push("<b>系统语音</b>：" + (TTS.supported ? (voices.length ? voices.length + " 个语音，其中西语 " + es.length + " 个" : "引擎在，但语音列表为空") : "此浏览器不支持 speechSynthesis"));
    box.innerHTML = lines.map(function (t) { return '<div class="sound-line">' + t + "</div>"; }).join("") +
      '<div class="sound-line sound-result" id="soundResult" role="status">正在播放测试音…</div>' +
      '<div class="sound-tips">自检会依次测试：内置录音 → 系统语音。完全无声时依次检查：① 手机媒体音量 / 静音键；② 微信内请点右上角「···」→「在浏览器打开」；③ 设置 → 文字转语音 → 安装西班牙语。</div>';
    var result = $("#soundResult");
    var got = false;
    var finishFail = function () {
      if (!got && result) result.textContent = "两种方式都没有声音：请检查媒体音量/静音键；微信内请改用浏览器打开。";
    };
    var ttsTest = function () {
      if (got) return;
      TTS.speakTTS("Hola. Esta es una prueba de sonido.", function () {
        got = true;
        if (result) result.textContent = "系统语音可以发声（内置录音未成功，可能是文件或网络问题）。";
      }, function () {
        if (!got && result) result.textContent = "系统语音没有回调：可能没有西语语音包，或当前浏览器不支持 TTS。";
      });
      setTimeout(finishFail, 5000);
    };
    if (TTS.hasAudio(TEST_AUDIO_TEXT)) {
      TTS.playAudio(TEST_AUDIO_TEXT, function () {
        got = true;
        if (result) result.textContent = "内置录音正常发声（若你仍听不到，请检查手机媒体音量与静音键）。";
      }, function () { }, ttsTest);
      setTimeout(function () { if (!got) ttsTest(); }, 3500);
    } else {
      ttsTest();
    }
  }

  /* ---------------- 交互事件 ---------------- */
  document.addEventListener("click", function (e) {
    var target = e.target && e.target.closest ? e.target.closest("[data-action]") : null;
    if (!target) return;
    var action = target.getAttribute("data-action");
    switch (action) {
      case "speak": {
        var txt = target.getAttribute("data-text") || "";
        target.classList.add("speaking");
        setTimeout(function () { target.classList.remove("speaking"); }, 900);
        TTS.speak(txt);
        break;
      }
      case "start-session": startSession(null); break;
      case "start-unit": startSession(target.getAttribute("data-unit")); break;
      case "flip":
        if (session && !session.done) {
          session.flipped = !session.flipped;
          var card = document.querySelector(".flashcard");
          if (card) card.classList.toggle("flipped", session.flipped);
        }
        break;
      case "grade-ok": advance(true); break;
      case "grade-bad": advance(false); break;
      case "skip": advance(null); break;
      case "close-session": {
        session = null;
        if (location.hash === "#/vocab") { ROUTES.vocab(); } else { nav("vocab"); }
        break;
      }
      case "again-session": {
        var u = session ? session.unitId : null;
        session = null;
        startSession(u);
        break;
      }
      case "open-vocab": nav("vocab"); break;
      case "open-scenes": nav("scenes"); break;
      case "open-grammar": nav("grammar"); break;
      case "open-drill": nav("drill"); break;
      case "open-speech": stopRecognition(); nav("speech"); break;
      case "open-silk": nav("silk"); break;
      case "home": nav("today"); break;
      case "open-me": nav("me"); break;
      case "speech-listen": {
        var spTarget = SPEECH_POOL[speechIdx % SPEECH_POOL.length];
        TTS.speak(spTarget.es);
        break;
      }
      case "speech-next": {
        stopRecognition();
        speechIdx = (speechIdx + 1 + Math.floor(Math.random() * 3)) % SPEECH_POOL.length;
        renderSpeechView();
        break;
      }
      case "speech-say": {
        var sayTarget = SPEECH_POOL[speechIdx % SPEECH_POOL.length];
        startRecognition(sayTarget);
        break;
      }
      case "speech-self-ok": {
        var okTarget = SPEECH_POOL[speechIdx % SPEECH_POOL.length];
        recordSpeech(okTarget.es, 80);
        var okBox = $("#speechResult");
        if (okBox) okBox.innerHTML = '<div class="speech-heard good">已记录。多听原声、模仿节奏；换 Chrome / Edge 浏览器可以体验逐词评分。</div>';
        renderSpeechStats();
        break;
      }
      case "speech-self-bad": {
        var badTarget = SPEECH_POOL[speechIdx % SPEECH_POOL.length];
        recordSpeech(badTarget.es, 40);
        var badBox = $("#speechResult");
        if (badBox) badBox.innerHTML = '<div class="speech-heard">已记录。先点「听原声」跟读两遍，再试一次。</div>';
        renderSpeechStats();
        break;
      }
      case "open-scene": nav("scene", target.getAttribute("data-id")); break;
      case "open-chat": nav("chat", target.getAttribute("data-id") || chatState.sceneId || "trade"); break;
      case "chat-mode": {
        var cm = target.getAttribute("data-mode") || "scene";
        if (cm === "qa") nav("chat", "qa"); else nav("chat", chatState.sceneId || "trade");
        break;
      }
      case "chat-scene": nav("chat", target.getAttribute("data-id") || "trade"); break;
      case "chat-clear": clearChat(); break;
      case "kb-audit-demo": {
        chatState.auditDemo = chatState.auditDemo ? null : kbAuditSample();
        chatState.pendingScroll = false;
        renderChat({ keepScroll: true });
        if (chatState.auditDemo && chatState.auditDemo.length) toast("已用固定样例跑完审计：命中 " + chatState.auditDemo.length + " 条");
        else if (chatState.auditDemo) toast("这段样例没有命中审计规则");
        break;
      }
      case "chat-retry": retryChat(); break;
      case "toggle-kb": {
        chatState.kbOpen = !chatState.kbOpen;
        chatState.pendingScroll = false;
        renderChat({ keepScroll: true });
        break;
      }
      case "chat-send": {
        var sendInput = $("#chatInput");
        if (sendInput) sendChat(sendInput.value);
        break;
      }
      case "chat-chip": sendChat(target.getAttribute("data-text")); break;
      case "chat-say": {
        var sayText = target.getAttribute("data-text") || "";
        TTS.speak(sayText);
        break;
      }
      case "ai-retry": {
        var rb = target;
        if (rb.disabled || rb.getAttribute("data-busy") === "1") break;
        rb.setAttribute("data-busy", "1");
        rb.disabled = true;
        refreshAiStatus(true).then(function (st) {
          var b = document.querySelector('[data-action="ai-retry"]');
          if (b) { b.disabled = false; b.removeAttribute("data-busy"); }
          toast(st && st.online ? "已连接本地模型 · " + (st.label || AI_DEFAULT_LABEL) : "仍未连接：请确认本机已运行 Qwen 3-4B，或稍后重试线上演示桥");
        });
        break;
      }
      case "ai-check": {
        var cb = target;
        if (cb.disabled) break;
        cb.disabled = true;
        cb.innerHTML = ico("refresh") + " 检测中…";
        refreshAiStatus(true).then(function (st) {
          var b2 = document.querySelector('[data-action="ai-check"]');
          if (b2) { b2.disabled = false; b2.innerHTML = ico("refresh") + " 检测连接"; }
          toast(st && st.online ? "已连接本地模型 · " + (st.label || AI_DEFAULT_LABEL) + " · " + (st.engine || "llama.cpp") : "未连接：请确认本机已运行 Qwen 3-4B，或线上演示桥可达");
        });
        break;
      }
      case "line": {
        var scene = SCENE_MAP[sceneState.sceneId];
        if (!scene) break;
        var idx = parseInt(target.getAttribute("data-idx"), 10);
        if (sceneState.roleplay && target.classList.contains("who-A")) {
          target.classList.add("revealed");
        }
        playSceneLine(scene, idx);
        break;
      }
      case "toggle-hidezh": {
        var chat = chatEl();
        if (!chat) break;
        sceneState.hideZh = !chat.classList.contains("hide-zh");
        chat.classList.toggle("hide-zh", sceneState.hideZh);
        target.classList.toggle("on", sceneState.hideZh);
        target.setAttribute("aria-pressed", String(sceneState.hideZh));
        target.textContent = sceneState.hideZh ? "显示中文" : "隐藏中文";
        break;
      }
      case "toggle-roleplay": {
        var chat2 = chatEl();
        if (!chat2) break;
        sceneState.roleplay = !chat2.classList.contains("roleplay");
        chat2.classList.toggle("roleplay", sceneState.roleplay);
        target.classList.toggle("on", sceneState.roleplay);
        target.setAttribute("aria-pressed", String(sceneState.roleplay));
        var rpTip = document.getElementById("roleplayTip");
        if (rpTip) rpTip.classList.toggle("hidden", !sceneState.roleplay);
        break;
      }
      case "play-all": {
        var sc = SCENE_MAP[sceneState.sceneId];
        if (!sc) break;
        if (sceneState.playingAll) { stopPlayAll(); target.textContent = "整段连播"; target.classList.remove("playing"); }
        else { startPlayAll(sc); target.textContent = "停止播放"; target.classList.add("playing"); }
        break;
      }
      case "next-scene": {
        var ids = DATA.scenes.map(function (s) { return s.id; });
        var cur = ids.indexOf(sceneState.sceneId);
        var next = ids[(cur + 1) % ids.length];
        nav("scene", next);
        break;
      }
      case "mode": startQuiz(target.getAttribute("data-kind")); speakQuizPrompt(); break;
      case "answer": answerQuestion(parseInt(target.getAttribute("data-i"), 10)); break;
      case "next-q": nextQuestion(); speakQuizPrompt(); break;
      case "replay-q": {
        if (!quizState) break;
        var curQ = quizState.questions[quizState.idx];
        if (curQ && curQ.speakText) TTS.speak(curQ.speakText);
        break;
      }
      case "test-voice":
        TTS.speak(TEST_AUDIO_TEXT);
        break;
      case "sound-check": runSoundCheck(); break;
      case "share-app": {
        var shareUrl = isOnlineHosting() ? location.href.split("#")[0] : "https://kleinblue-dev.github.io/spanish-coach/";
        var shareText = "西语教练 · RUTA 西语行纪：108 个核心词 SM-2 复习 + 10 段情景对话 + 口语跟读评测 + 本机 Qwen 3-4B 陪练（零 API Key）。打开即练。";
        if (navigator.share) {
          navigator.share({ title: "西语教练 · RUTA 西语行纪", text: shareText, url: shareUrl }).catch(function () {});
        } else if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(shareUrl).then(function () {
            toast(isOnlineHosting() ? "链接已复制，粘贴到微信 / QQ 即可" : "已复制在线版链接（本机地址别人打不开）");
          }).catch(function () { toast(shareUrl); });
        } else {
          toast(shareUrl);
        }
        break;
      }
      case "reset": {
        if (window.confirm("确定清空全部学习数据？连续天数、错词、进度都会归零，且无法恢复。")) {
          if (window.confirm("再确认一次：真的要清空吗？")) {
            try { localStorage.removeItem(LS_KEY); } catch (err) {}
            state = defaultState();
            session = null;
            quizState = null;
            chatState.threads = {};
            chatState.kbSeedKey = "";
            updateStreakChip(false);
            nav("today");
            toast("学习数据已清空");
          }
        }
        break;
      }
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    var t = e.target;
    if (!t || !t.getAttribute) return;
    if (t.tagName === "BUTTON" || t.tagName === "A" || t.tagName === "INPUT" || t.tagName === "SUMMARY" || t.tagName === "TEXTAREA" || t.tagName === "SELECT") return;
    var role = t.getAttribute("role");
    if (role === "button") { e.preventDefault(); t.click(); }
  });

  document.addEventListener("input", function (e) {
    if (e.target && e.target.id === "rateRange") {
      var v = clamp(parseFloat(e.target.value), 0.6, 1.4);
      state.settings.rate = v;
      var out = $("#rateVal");
      if (out) out.textContent = v.toFixed(2) + "x";
      save();
    }
    if (e.target && e.target.id === "chatInput") {
      chatState.draft = e.target.value;
    }
  });

  document.addEventListener("change", function (e) {
    if (e.target && e.target.id === "hideZhToggle") {
      state.settings.hideZh = !!e.target.checked;
      save();
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.target && e.target.id === "chatInput" && e.key === "Enter") {
      e.preventDefault();
      sendChat(e.target.value);
    }
  });

  window.addEventListener("scroll", function () {
    var bar = $("#appbar");
    if (bar) bar.classList.toggle("scrolled", window.scrollY > 6);
  }, { passive: true });

  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && current.route === "chat") refreshAiStatus(true);
  });

  window.addEventListener("hashchange", render);
  document.addEventListener("tts-ready", function () {
    var status = $("#voiceStatus");
    if (status && document.body.contains(status)) status.textContent = TTS.hasSpanish ? "已就绪 · " + (TTS.voice ? TTS.voice.name : "es-ES") : "未检测到西语语音包";
  });

  /* ---------------- 启动 ---------------- */
  document.querySelectorAll(".tab").forEach(function (btn) {
    btn.addEventListener("click", function () { nav(btn.getAttribute("data-route")); });
  });

  if (/MicroMessenger/i.test(navigator.userAgent || "")) document.documentElement.classList.add("wx");
  loadState();
  TTS.init();
  syncShell();
  paintAiStatus();
  refreshAiStatus();
  if (!location.hash) {
    location.hash = "#/today";
  } else {
    render();
  }
})();
