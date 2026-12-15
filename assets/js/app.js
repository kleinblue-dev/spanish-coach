/* ============================================================
   西语教练 · Español Coach — 应用逻辑
   纯前端、零依赖；学习数据只写入本机 localStorage。
   ============================================================ */
(function () {
  "use strict";

  var DATA = window.ES_DATA;
  if (!DATA) { document.getElementById("view").innerHTML = "<p style='padding:40px 20px;text-align:center'>内容数据加载失败，请刷新页面。</p>"; return; }

  /* ---------------- 基础工具 ---------------- */
  var LS_KEY = "escoach.v1";
  var INTERVALS = [0, 1, 2, 4, 7, 15, 30, 60]; // 按盒子索引（天）
  var DAY_MS = 86400000;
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
  function dayIndex(key) { for (var i = 0; i < DATA.quotes.length; i++) { if (i === key) return i; } return key % DATA.quotes.length; }

  var toastTimer = null;
  function toast(msg) {
    var el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2400);
  }

  /* ---------------- 本地存储 ---------------- */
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
          setTimeout(function () { toast("系统未装西语语音包：优先使用内置录音；若无声请到「我的 → 声音自检」排查。"); }, 400);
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
        toast("没有听到声音？检查媒体音量/静音键，或到「我的 → 声音自检」排查");
      }, 2200);
    },
    stop: function () {
      if (this.supported) { try { window.speechSynthesis.cancel(); } catch (e) {} }
      if (audioEl) { try { audioEl.pause(); } catch (e) {} audioToken++; }
    }
  };

  /* iOS 需要在用户手势内初始化/解锁音频通道：首次触摸即预热 HTMLAudio */
  document.addEventListener("pointerdown", function () { TTS.warm(); }, { once: true, capture: true });

  /* ---------------- 图标 ---------------- */
  var ICON = {
    back: '<svg viewBox="0 0 24 24"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>',
    speaker: '<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.2L12 18V6L7.2 9.5H4Z"/><path d="M15.5 9.2a4 4 0 0 1 0 5.6"/><path d="M18 6.9a7.2 7.2 0 0 1 0 10.2"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5Z" fill="currentColor" stroke="none"/></svg>',
    chevron: '<svg class="g-chevron" viewBox="0 0 24 24"><path d="m6 9.5 6 6 6-6"/></svg>',
    check: "✓",
    arrow: "→"
  };

  function speakBtn(text, cls) {
    return '<button class="icon-btn ' + (cls || "") + '" type="button" data-action="speak" data-text="' + esc(text) + '" aria-label="朗读：' + esc(text) + '">' + ICON.speaker + "</button>";
  }

  /* ---------------- 路由 ---------------- */
  var current = { route: "today", param: null };
  var scrollMem = {};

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
    current = r;
    TTS.stop();
    markTab(r.route);
    var fn = ROUTES[r.route] || ROUTES.today;
    try {
      fn(r.param);
    } catch (e) {
      console.error(e);
      view.innerHTML = '<div class="card" style="padding:24px;margin-top:20px">页面渲染出错：' + esc(e.message) + '<br><button class="btn btn-ghost btn-sm" style="margin-top:14px" type="button" data-action="home">回到首页</button></div>';
    }
    updateStreakChip(false);
  }

  function setView(html) {
    view.innerHTML = html;
    window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
  }

  /* ---------------- 共享组件 ---------------- */
  function pageHead(title, sub, tag) {
    return '<div class="page-head"><div><h1>' + title + "</h1>" + (sub ? "<p>" + sub + "</p>" : "") + "</div>" + (tag ? '<span class="head-tag">' + tag + "</span>" : "") + "</div>";
  }

  function ringSvg(done, total, cls) {
    var pct = total ? clamp(done / total, 0, 1) : 0;
    var r = 30, c = 2 * Math.PI * r;
    return '<div class="' + (cls || "hero-ring") + '"><svg viewBox="0 0 76 76" aria-hidden="true">' +
      '<circle class="track" cx="38" cy="38" r="' + r + '"></circle>' +
      '<circle class="bar" cx="38" cy="38" r="' + r + '" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + (c * (1 - pct)).toFixed(1) + '"></circle></svg>' +
      '<div class="hero-ring-label">' + done + "/" + total + "</div></div>";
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

  /* ---------------- 今日 ---------------- */
  var ROUTES = {};

  ROUTES.today = function () {
    var d = dailyStats();
    var h = getDay(today());
    var q = DATA.quotes[new Date().getDate() % DATA.quotes.length];
    var tip = DATA.tips[new Date().getDate() % DATA.tips.length];
    var due = dueWords().length;
    var ctaText = d.words === 0 ? "开始今天的学习" : (d.tasks.every(Boolean) ? "今日任务已完成" : "继续学习");
    var heroTitle = state.streak ? "连续学习 " + state.streak + " 天" : "今天开始你的西语";
    var ctaIcon = d.tasks.every(Boolean) ? ICON.check : ICON.arrow;
    var html = "";
    html += '<div class="hero">' +
      '<div class="hero-top"><div>' +
      '<div class="hero-greet">' + greetingEs() + ", 同学</div>" +
      '<div class="hero-title">' + heroTitle + "</div>" +
      '<div class="hero-sub">' + (d.words ? "今日已学 " + d.words + " 个词 · " + (due ? due + " 个旧词待复习" : "没有到期的复习") : "10 个词 + 1 轮测验 + 1 段对话，约 12 分钟") + "</div>" +
      "</div>" + ringSvg(d.done, 3) + "</div>" +
      '<div class="hero-foot"><button class="hero-cta" type="button" data-action="' + (d.tasks.every(Boolean) ? "open-vocab" : "start-session") + '"><span>' + ctaText + "</span><span class=\"arrow\">" + ctaIcon + "</span></button></div>" +
      '<div class="hero-note">数据仅保存在本机 · 每天一小步</div>' +
      "</div>";

    html += '<div class="section-head"><h2>今日任务</h2><button class="link" type="button" data-action="open-vocab">单词本</button></div>';
    html += '<div class="task-list">' +
      taskItem(d.tasks[0], "认识 10 个单词", d.words + " / 10", "闪卡 · 间隔复习") +
      taskItem(d.tasks[1], "完成 1 轮测验", Math.min(d.quiz, 1) + " / 1", "听力 / 选择 / 变位") +
      taskItem(d.tasks[2], "听 1 段情景对话", Math.min(d.scenes, 1) + " / 1", "真实生活场景") +
      "</div>";

    html += '<div class="section-head"><h2>每日一句</h2><button class="link" type="button" data-action="speak" data-text="' + esc(q[0]) + '">听发音</button></div>';
    html += '<div class="quote-card card"><div class="quote-es">' + esc(q[0]) + "</div><div class=\"quote-zh\">" + esc(q[1]) + "</div>" +
      '<div class="quote-bar"><span class="quote-tag">每日西语句</span>' + speakBtn(q[0]) + "</div></div>";

    html += '<div class="section-head"><h2>快捷入口</h2></div>';
    html += '<div class="quick-grid">' +
      quickTile("t-red", "🗂️", "单词闪卡", "今日 " + d.words + " 词", "start-session") +
      quickTile("t-yellow", "🎧", "听力训练", "听音选义", "mode", "listen") +
      quickTile("t-green", "💬", "情景对话", DATA.scenes.length + " 个场景", "open-scenes") +
      quickTile("t-blue", "📐", "语法卡片", "12 个要点", "open-grammar") +
      quickTile("t-red", "🎤", "口语跟读", "AI 发音评测", "open-speech") +
      quickTile("t-yellow", "🌍", "丝路之窗", "一带一路国家", "open-silk") +
      "</div>";

    html += '<div class="tip-card"><b>教练提示 · </b>' + esc(tip) + "</div>";
    setView(html);
    return html;
  };

  function taskItem(done, name, meta, desc) {
    return '<div class="card task-item' + (done ? " done" : "") + '">' +
      '<span class="task-check" aria-hidden="true">' + ICON.check + "</span>" +
      '<div class="task-body"><div class="task-name">' + esc(name) + '</div><div class="task-desc">' + esc(desc) + "</div></div>" +
      '<span class="task-meta">' + esc(meta) + "</span></div>";
  }

  function quickTile(cls, ico, name, desc, action, kind) {
    return '<button class="quick-tile card pressable ' + cls + '" type="button" data-action="' + action + '"' + (kind ? ' data-kind="' + kind + '"' : "") + '>' +
      '<span class="quick-ico" aria-hidden="true">' + ico + "</span>" +
      '<span class="quick-name">' + esc(name) + "</span><span class=\"quick-desc\">" + esc(desc) + "</span></button>";
  }

  /* ---------------- 单词本 ---------------- */
  var session = null;

  ROUTES.vocab = function () {
    if (session) { renderFlash(); return; }
    var d = dailyStats();
    var learned = learnedCount(), mastered = masteredCount(), due = dueWords().length;
    var html = pageHead("单词本", DATA.units.length + " 个主题 · " + WORDS.length + " 个核心词", learned + " / " + WORDS.length);
    html += '<div class="vocab-stats">' +
      '<div class="vstat card"><b>' + learned + "</b><span>已接触</span></div>" +
      '<div class="vstat card"><b>' + mastered + "</b><span>已掌握</span></div>" +
      '<div class="vstat card"><b>' + due + "</b><span>待复习</span></div>" +
      "</div>";
    html += '<div class="card" style="padding:16px;margin-bottom:14px">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px">' +
      '<div><div class="task-name">今日闪卡</div><div class="task-desc">' + (d.words >= 10 ? "目标已完成，可再巩固一组" : "还差 " + (10 - d.words) + " 个词达成今日目标") + "</div></div>" +
      '<button class="btn btn-primary btn-sm" type="button" data-action="start-session">开始一组</button>' +
      "</div></div>";
    html += '<div class="section-head"><h2>按主题学习</h2><span class="muted" style="font-size:11px">点右侧按钮开始</span></div>';
    html += '<div class="unit-list">';
    DATA.units.forEach(function (u) {
      var uw = WORDS.filter(function (w) { return w.unitId === u.id; });
      var got = uw.filter(function (w) { return !!srsInfo(w.id); }).length;
      var pct = Math.round((got / uw.length) * 100);
      html += '<div class="card unit-card">' +
        '<span class="unit-emoji" aria-hidden="true">' + u.emoji + "</span>" +
        '<div><div class="unit-name">' + esc(u.name) + '<span class="unit-level">' + u.level + "</span></div>" +
        '<div class="unit-bar"><i style="width:' + pct + '%"></i></div>' +
        '<div class="unit-progress">' + got + " / " + uw.length + " 词 · " + pct + "%</div></div>" +
        '<button class="unit-go" type="button" data-action="start-unit" data-unit="' + u.id + '" aria-label="开始学习' + esc(u.name) + '">' + ICON.arrow + "</button>" +
        "</div>";
    });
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
    var html = '<div class="flash-top">' +
      '<button class="flash-back" type="button" data-action="close-session" aria-label="返回单词本">' + ICON.back + "</button>" +
      '<div class="flash-progress"><i style="width:' + pct + '%"></i></div>' +
      '<span class="flash-count">' + (s.idx + 1) + " / " + s.queue.length + "</span></div>";
    html += '<div class="flash-wrap"><div class="flashcard' + (s.flipped ? " flipped" : "") + '" data-action="flip" role="button" tabindex="0" aria-label="点击翻转卡片">';
    html += '<div class="face front"><div class="flash-kicker"><span class="flash-unit">' + esc(w.unitEmoji) + " " + esc(w.unitName) + '</span><span class="flash-chip">' + (isDue ? "复习" : "新词") + "</span></div>" +
      '<div class="flash-word"><span class="es">' + esc(w.es) + '</span><span class="pos">' + esc(w.pos) + "</span></div>" +
      '<div class="flash-speak-row">' + speakBtn(w.es) + "</div>" +
      '<div class="flash-hint">点击卡片查看释义</div></div>';
    html += '<div class="face back"><div class="flash-kicker"><span class="flash-unit">释义</span><span class="flash-chip">' + esc(w.level) + '</span></div>' +
      '<div class="flash-word" style="justify-content:flex-start;padding-top:6px"><span class="back-zh">' + esc(w.zh) + "</span></div>" +
      '<div class="back-ex"><div class="es">' + esc(w.ex) + '</div><div class="zh">' + esc(w.exZh) + '</div><button class="tool-btn back-ex-audio" type="button" data-action="speak" data-text="' + esc(w.ex) + '">🔊 听例句</button></div>' +
      '<div class="back-actions"><button class="btn btn-soft-red" type="button" data-action="grade-bad">不熟</button>' +
      '<button class="btn btn-soft-green" type="button" data-action="grade-ok">认识</button></div></div>';
    html += "</div></div>";
    html += '<div class="flash-tools"><button class="tool-btn" type="button" data-action="speak" data-text="' + esc(w.es) + '">🔊 朗读单词</button>' +
      '<button class="tool-btn" type="button" data-action="skip">跳过 →</button></div>';
    setView(html);
  }

  function renderSummary() {
    var s = session;
    var total = s.ok + s.bad;
    var rate = total ? Math.round((s.ok / total) * 100) : 0;
    var html = '<div class="card summary">' +
      '<div class="summary-ico">' + (rate >= 70 ? "🎉" : "💪") + "</div>" +
      "<h2>" + (rate >= 70 ? "这一组很稳！" : "继续磨，会熟的") + "</h2>" +
      "<p>本组复习 " + total + " 个词，认识 " + s.ok + " 个（" + rate + "%）。<br>已按间隔复习规则安排好下次复习时间。</p>" +
      '<div class="summary-stats"><div><b>' + s.ok + "</b><span>认识</span></div><div><b>" + s.bad + "</b><span>不熟</span></div><div><b>" + state.streak + "</b><span>连续天数</span></div></div>" +
      '<button class="btn btn-primary btn-block" type="button" data-action="again-session">再来一组</button>' +
      '<button class="btn btn-ghost btn-block" style="margin-top:9px" type="button" data-action="close-session">回到单词本</button>' +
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
    try { ROUTES.vocab_save(); } catch (e) {}
    renderSummary();
  }

  /* 兼容：会话结束时确保已保存 */
  ROUTES.vocab_save = function () { save(); };

  /* ---------------- 情景对话 ---------------- */
  var sceneState = { hideZh: null, roleplay: false, playingAll: false, playingIdx: -1, sceneId: null };

  ROUTES.scenes = function () {
    var h = getDay(today());
    var html = pageHead("情景对话", DATA.scenes.length + " 个真实场景 · 点句子可听发音", "TTS");
    html += '<div class="scene-list">';
    DATA.scenes.forEach(function (s) {
      var heard = h.scenes.indexOf(s.id) >= 0 || (state.history && Object.keys(state.history).some(function (d) { return (state.history[d].scenes || []).indexOf(s.id) >= 0; }));
      html += '<div class="card scene-card pressable" data-action="open-scene" data-id="' + s.id + '" role="button" tabindex="0">' +
        '<span class="scene-emoji" aria-hidden="true">' + s.emoji + "</span>" +
        '<div><div class="scene-name">' + esc(s.name) + '<span class="scene-badge">' + s.level + "</span>" + (heard ? " " : "") + "</div>" +
        '<div class="scene-title">' + esc(s.title) + "</div>" +
        '<div class="scene-meta">' + s.lines.length + " 句对话" + (heard ? " · 已听过" : "") + "</div></div>" +
        '<span class="scene-play" aria-hidden="true">' + ICON.play + "</span></div>";
    });
    html += "</div>";
    html += '<div class="tip-card" style="margin-top:14px"><b>怎么练最有效：</b>先听整段 → 点「隐藏中文」跟读 → 打开「角色扮演」，A 的台词变模糊，轮到你说出来。</div>';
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
    var html = '<div class="detail-head">' +
      '<button class="flash-back" type="button" data-action="open-scenes" aria-label="返回场景列表">' + ICON.back + "</button>" +
      '<span class="scene-emoji" aria-hidden="true">' + s.emoji + "</span>" +
      "<div><h1>" + esc(s.name) + '</h1><div class="sub">' + esc(s.title) + " · " + s.lines.length + " 句</div></div></div>";
    html += '<div class="detail-tools">' +
      '<button class="chip-btn' + (hideZh ? " on" : "") + '" type="button" data-action="toggle-hidezh" aria-pressed="' + hideZh + '">' + (hideZh ? "显示中文" : "隐藏中文") + "</button>" +
      '<button class="chip-btn' + (sceneState.roleplay ? " on" : "") + '" type="button" data-action="toggle-roleplay" aria-pressed="' + sceneState.roleplay + '">角色扮演</button>' +
      '<button class="chip-btn' + (sceneState.playingAll ? " playing" : "") + '" type="button" data-action="play-all">' + (sceneState.playingAll ? "停止播放" : "整段连播") + "</button>" +
      '<button class="chip-btn ai-chip" type="button" data-action="open-chat" data-id="' + esc(s.id) + '">🤖 AI 陪练</button>' +
      "</div>";
    html += '<div class="chat' + (hideZh ? " hide-zh" : "") + (sceneState.roleplay ? " roleplay" : "") + '" id="chat">';
    s.lines.forEach(function (l, i) {
      html += '<div class="line who-' + l[0] + '" data-action="line" data-idx="' + i + '" role="button" tabindex="0" aria-label="播放第 ' + (i + 1) + ' 句，可点按朗读">' +
        '<span class="who">' + l[0] + "</span>" +
        '<div class="line-body"><div class="line-es">' + esc(l[1]) + '</div><div class="line-zh">' + esc(l[2]) + "</div></div>" +
        '<div class="line-actions">' + speakBtn(l[1]) + "</div></div>";
    });
    html += "</div>";
    html += '<div class="roleplay-tip' + (sceneState.roleplay ? "" : " hidden") + '" id="roleplayTip">A 的台词已模糊，轮到你说出来。点模糊句可查看答案。</div>';
    html += '<div class="detail-foot"><button class="btn btn-ghost" type="button" data-action="open-scenes">场景列表</button>' +
      '<button class="btn btn-primary" type="button" data-action="next-scene">下一个场景 →</button></div>';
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

  /* ---------------- 训练 / 测验 ---------------- */
  ROUTES.drill = function () {
    quizState = null;
    var html = pageHead("训练", "每轮 10 题 · 即时反馈", "10 题/轮");
    html += '<div class="mode-grid">' +
      '<button class="mode-card card pressable m1" type="button" data-action="mode" data-kind="listen"><span class="mode-ico">🎧</span><span class="mode-name">听力选义</span><span class="mode-desc">听西语发音，选中文意思</span></button>' +
      '<button class="mode-card card pressable m2" type="button" data-action="mode" data-kind="es2zh"><span class="mode-ico">🔤</span><span class="mode-name">西 → 中</span><span class="mode-desc">看西语单词，快速选义</span></button>' +
      '<button class="mode-card card pressable m3" type="button" data-action="mode" data-kind="zh2es"><span class="mode-ico">🀄</span><span class="mode-name">中 → 西</span><span class="mode-desc">看中文，回忆西语写法</span></button>' +
      '<button class="mode-card card pressable m4" type="button" data-action="mode" data-kind="conj"><span class="mode-ico">📐</span><span class="mode-name">动词变位</span><span class="mode-desc">12 个核心动词现在时</span></button>' +
      '<button class="mode-card card pressable m5" type="button" data-action="open-speech"><span class="mode-ico">🎤</span><span class="mode-name">口语跟读</span><span class="mode-desc">语音识别 · AI 发音评分</span></button>' +
      "</div>";
    var acc = state.totals.answered ? Math.round((state.totals.correct / state.totals.answered) * 100) : 0;
    html += '<div class="card" style="padding:16px;margin-top:12px;display:flex;align-items:center;justify-content:space-between;gap:10px">' +
      "<div><div class=\"task-name\">累计正确率 " + acc + "%</div><div class=\"task-desc\">已答 " + (state.totals.answered || 0) + " 题</div></div>" +
      '<button class="btn btn-ghost btn-sm" type="button" data-action="open-grammar">语法卡片</button></div>';
    html += '<div class="section-head"><h2>语法要点</h2><button class="link" type="button" data-action="open-grammar">全部 12 张</button></div>';
    html += '<div class="g-list">';
    DATA.grammar.slice(0, 3).forEach(function (g, i) {
      html += '<details class="card g-card"><summary><span class="g-num">' + (i + 1) + '</span><span class="g-title">' + esc(g.title) + '</span><span class="g-level">' + g.level + "</span>" + ICON.chevron + "</summary>" +
        '<div class="g-body">' + esc(g.body) + grammarExamples(g) + "</div></details>";
    });
    html += "</div>";
    html += '<div class="tip-card" style="margin-top:14px"><b>提示：</b>答错的题不会扣分，但会在下一轮更容易出现。连续答对 3 次以上的词，闪卡里会间隔更久才复习。</div>';
    setView(html);
  };

  function grammarExamples(g) {
    var html = '<ul class="g-ex">';
    (g.examples || []).forEach(function (ex) {
      html += '<li><span class="es">' + esc(ex[0]) + '</span><span class="zh">' + esc(ex[1]) + "</span></li>";
    });
    html += "</ul>";
    if (g.tip) html += '<div class="g-tip">💡 ' + esc(g.tip) + "</div>";
    return html;
  }

  var quizState = null;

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
    var html = '<div class="quiz-top">' +
      '<button class="quiz-back" type="button" data-action="open-drill" aria-label="退出测验">' + ICON.back + "</button>" +
      '<div class="quiz-progress"><i style="width:' + pct + '%"></i></div>' +
      '<span class="quiz-score">' + q.idx + " / " + q.questions.length + " · " + q.score + " 分</span></div>";
    html += '<div class="q-card">';
    html += '<div class="q-kicker">' + esc(item.kicker) + "</div>";
    if (item.type === "listen") {
      html += '<button class="q-listen" type="button" data-action="replay-q" aria-label="播放发音"><svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.2L12 18V6L7.2 9.5H4Z"/><path d="M15.5 9.2a4 4 0 0 1 0 5.6"/><path d="M18 6.9a7.2 7.2 0 0 1 0 10.2"/></svg></button>' +
        '<div class="q-hint">点击喇叭再听一遍</div>';
    } else if (item.type === "zh2es") {
      html += '<div class="q-zh">' + esc(item.zh) + "</div>";
      html += '<div class="q-hint">选出对应的西语</div>';
    } else if (item.type === "conj") {
      html += '<div class="q-sentence">' + esc(item.sentence).replace("___", "<u>___</u>") + "</div>";
      html += '<div class="q-hint">选择正确的动词变位</div>';
    } else {
      html += '<div class="q-es">' + esc(item.es) + "</div>";
      html += '<div class="q-hint">选出正确的中文意思</div>';
    }
    html += "</div>";
    html += '<div class="options">';
    item.options.forEach(function (o, i) {
      html += '<button class="option" type="button" data-action="answer" data-i="' + i + '"><span class="idx">' + "ABCD"[i] + '</span><span class="opt-text">' + esc(o.text) + "</span></button>";
    });
    html += "</div>";
    html += '<div class="feedback" id="feedback"></div>';
    html += '<div class="quiz-foot"><button class="btn btn-primary btn-block hidden" id="nextBtn" type="button" data-action="next-q">下一题 →</button></div>';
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
      fb.innerHTML = (correct ? "✅ 答对了！ " : "❌ 再记一下： ") + item.explain;
    }
    var next = $("#nextBtn");
    if (next) next.classList.remove("hidden");
    var last = q.idx === q.questions.length - 1;
    if (next) next.textContent = last ? "看结果 →" : "下一题 →";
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
    var title = pct === 100 ? "满分！¡Perfecto!" : pct >= 80 ? "很稳！¡Muy bien!" : pct >= 60 ? "不错，再练一轮" : "别急，慢慢来";
    var html = '<div class="card result">' +
      '<div class="result-score">' + q.score + "<small> / " + q.questions.length + "</small></div>" +
      "<h2>" + title + "</h2>" +
      "<p>正确率 " + pct + "% · 本轮已计入今日训练<br>错题会更容易在下一轮出现。</p>" +
      '<div style="display:flex;gap:9px;margin-top:22px"><button class="btn btn-ghost" style="flex:1" type="button" data-action="open-drill">换一种</button>' +
      '<button class="btn btn-primary" style="flex:1" type="button" data-action="mode" data-kind="' + q.kind + '">再来一轮</button></div>' +
      "</div>";
    setView(html);
  }

  /* ---------------- 语法卡片 ---------------- */
  ROUTES.grammar = function () {
    var html = pageHead("语法卡片", "12 个高频语法点 · 点开查看", "A1–A2");
    html += '<div class="g-list">';
    DATA.grammar.forEach(function (g, i) {
      html += '<details class="card g-card"' + (i === 0 ? " open" : "") + '><summary><span class="g-num">' + (i + 1) + '</span><span class="g-title">' + esc(g.title) + '</span><span class="g-level">' + g.level + "</span>" + ICON.chevron + "</summary>" +
        '<div class="g-body">' + esc(g.body) + grammarExamples(g) + "</div></details>";
    });
    html += "</div>";
    html += '<div class="detail-foot"><button class="btn btn-ghost" type="button" data-action="open-drill">返回训练</button><button class="btn btn-primary" type="button" data-action="mode" data-kind="conj">练变位 →</button></div>';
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
      pool.push({ es: p[0], zh: p[1], src: "常用句" });
    });
    DATA.scenes.forEach(function (s) {
      s.lines.forEach(function (l, idx) {
        pool.push({ es: l[1], zh: l[2], src: s.emoji + " " + s.name + " · 第 " + (idx + 1) + " 句" });
      });
    });
    return pool;
  })();
  var speechIdx = 0;
  var recog = null;
  var recogBusy = false;

  function speechPassThreshold() { return 75; }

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
      if (btn) { btn.classList.add("listening"); btn.innerHTML = '<span class="mic-pulse"></span>正在听你说… 点击停止'; }
      var box = $("#speechResult");
      if (box) box.innerHTML = '<div class="speech-heard">🎧 正在聆听…说完停顿一下就会评分。</div>';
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
        if (heardBox) heardBox.textContent = interim;
      }
      if (finals.length) gradeSpeech(target, finals);
    };
    recog.onerror = function (ev) {
      var box = $("#speechResult");
      var msg = ev.error === "not-allowed" ? "麦克风权限被拒绝：请在浏览器地址栏允许麦克风后重试"
        : ev.error === "no-speech" ? "没听清你说话：靠近一点，说完停顿一秒"
        : ev.error === "network" ? "识别服务需要联网：请检查网络后重试"
        : "识别出现问题（" + ev.error + "），可先听原声再跟读";
      if (box) box.innerHTML = '<div class="speech-heard warn">⚠️ ' + msg + "</div>";
    };
    recog.onend = function () {
      var btn = $("#speechMic");
      if (btn) { btn.classList.remove("listening"); btn.innerHTML = "🎤 再来一次"; }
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
        '<div class="speech-score ' + v.cls + '"><b>' + score + "</b><small>/100</small><span>" + v.label + "</span></div>" +
        '<div class="speech-words">' + wordsHtml + "</div>" +
        '<div class="speech-heard">识别到：「' + esc(bestHeard || "（空）") + "」</div>";
    }
    renderSpeechStats();
  }

  function renderSpeechStats() {
    var el = $("#speechStats");
    if (!el || !state.speech) return;
    var t = state.speech.tries || 0, p = state.speech.passes || 0;
    el.textContent = t ? "累计跟读 " + t + " 次 · 达标 " + p + " 次 · 达标率 " + Math.round((p / t) * 100) + "%" : "第一次开口，就从现在开始";
  }

  function renderSpeechView() {
    stopRecognition();
    var target = SPEECH_POOL[speechIdx % SPEECH_POOL.length];
    var supported = !!SRClass;
    var html = pageHead("口语跟读", "浏览器端语音识别 · 编辑距离评分", supported ? "AI 评测" : "自评模式");
    html += '<div class="card speech-card">';
    html += '<div class="speech-src">' + esc(target.src) + "</div>";
    html += '<div class="speech-target"><div class="line-es">' + esc(target.es) + "</div>";
    html += '<div class="line-zh">' + esc(target.zh) + "</div>";
    html += '<div class="speech-tools"><button class="chip-btn" type="button" data-action="speech-listen">🔊 听原声</button>' +
      '<button class="chip-btn" type="button" data-action="speech-next">换一句 →</button></div>';
    html += "</div>";
    if (supported) {
      html += '<button class="speech-mic" id="speechMic" type="button" data-action="speech-say">🎤 点击跟读这句话</button>';
    } else {
      html += '<div class="speech-unsupport">此浏览器不支持语音识别（需 Chrome / Edge / 安卓 Chrome）。<br>可以先听原声、大声跟读，再自评：</div>' +
        '<div class="speech-self"><button class="btn btn-soft-green" type="button" data-action="speech-self-ok">说得不错 👍</button>' +
        '<button class="btn btn-soft-red" type="button" data-action="speech-self-bad">再练练 💪</button></div>';
    }
    html += '<div id="speechResult"></div>';
    html += '<div class="speech-stat" id="speechStats"></div>';
    html += "</div>";
    html += '<div class="tip-card" style="margin-top:14px"><b>评分原理：</b>浏览器把你的语音识别成文本，与目标句计算归一化编辑距离得到相似度分；<span class="sw ok">绿色词</span>识别命中，<span class="sw miss">红色词</span>没读清——重读它们，分数立刻变化。</div>';
    setView(html);
    renderSpeechStats();
  }

  ROUTES.speech = function () { renderSpeechView(); };

  /* ---------------- AI 情景陪练 · 大语言模型实时对话 ----------------
   * 接入 OpenAI 兼容的 LLM 接口（智谱 GLM / DeepSeek / 自定义），
   * 用户自带密钥、密钥只存本机；无密钥时展示示例对话引导配置。 */
  var LLM_PRESETS = {
    zhipu: { label: "智谱 GLM（有免费模型）", baseUrl: "https://open.bigmodel.cn/api/paas/v4/chat/completions", model: "glm-4-flash" },
    deepseek: { label: "DeepSeek", baseUrl: "https://api.deepseek.com/chat/completions", model: "deepseek-chat" },
    custom: { label: "自定义（OpenAI 兼容）", baseUrl: "", model: "" }
  };

  function llmConfig() {
    var c = (state.settings && state.settings.llm) || {};
    var preset = LLM_PRESETS[c.provider] || LLM_PRESETS.zhipu;
    return {
      provider: c.provider || "zhipu",
      baseUrl: c.baseUrl || preset.baseUrl,
      apiKey: c.apiKey || "",
      model: c.model || preset.model
    };
  }

  /* 知识库检索（工作流第 1 步）：命中条目既用于装配提示，也直接展示给学习者 */
  function kbRetrieve(query, scene) {
    var KB = window.ES_KB;
    if (!KB) return { text: "", hits: [] };
    var sceneId = scene && (scene.id === "port" || scene.id === "trade") ? scene.id : null;
    return KB.contextBlock(query || "", { sceneId: sceneId, k: 4 });
  }

  function chatSystemPrompt(scene, query) {
    var refs = scene.lines.map(function (l) { return l[0] + ": " + l[1] + "（" + l[2] + "）"; }).join("\n");
    var kb = kbRetrieve(query, scene);
    return "你是一位耐心、鼓励式的西班牙语老师，正在与一位中文母语、西班牙语 A1-A2 水平的学习者进行情景对话练习。" +
      "对话场景：" + scene.title + "。场景参考台词：\n" + refs + "\n" +
      (kb.text ? "\n" + kb.text + "\n" : "") +
      "规则：1) 你扮演场景中的服务员/店员/客户等对方角色，用简单的西班牙语回应（每句不超过 15 个词，尽量复用场景词汇）；" +
      "2) 每次回复严格按以下格式：【回应】西语句子【中文】这句西语的中文翻译【点评】如果学习者的西语有拼写、变位或用词错误，温和指出并给出正确说法；没有错误就写一句鼓励的话（不超过 15 字）。" +
      "3) 不要一次说太多，每次只推进一小步对话，适当向学习者提问。" +
      "4) 涉及外贸、物流、通关术语时，必须使用知识库条目给出的西语说法，不要自创或混用近义词。";
  }

  var chatState = { sceneId: null, msgs: [], busy: false, kb: [], kbOpen: false };

  function parseLlmReply(text) {
    var segs = [], re = /【([^】]+)】([^【]*)/g, m;
    while ((m = re.exec(String(text || ""))) !== null) {
      segs.push({ label: m[1], text: m[2].trim() });
    }
    if (!segs.length) segs.push({ label: "回应", text: String(text || "").trim() });
    return segs;
  }

  function llmChat(messages, cb) {
    var c = llmConfig();
    if (!c.apiKey) { cb(null, "未配置 AI 服务密钥"); return; }
    var xhr = new XMLHttpRequest();
    xhr.open("POST", c.baseUrl, true);
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.setRequestHeader("Authorization", "Bearer " + c.apiKey);
    xhr.timeout = 30000;
    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4) return;
      try {
        if (xhr.status >= 200 && xhr.status < 300) {
          var data = JSON.parse(xhr.responseText);
          var text = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
          if (text) cb(text, null);
          else cb(null, "AI 返回内容为空");
        } else {
          var msg = "接口返回 " + xhr.status;
          try { var e = JSON.parse(xhr.responseText); if (e.error && e.error.message) msg += "：" + e.error.message; } catch (err) {}
          cb(null, msg);
        }
      } catch (err) { cb(null, "解析 AI 回复失败：" + err.message); }
    };
    xhr.onerror = function () { cb(null, "连接失败：请检查网络，或确认该服务商允许浏览器直接调用（CORS）"); };
    xhr.ontimeout = function () { cb(null, "请求超时，请重试"); };
    xhr.send(JSON.stringify({ model: c.model, messages: messages, temperature: 0.6, max_tokens: 400, stream: false }));
  }

  function sendChat(text) {
    var scene = SCENE_MAP[chatState.sceneId] || SCENE_MAP.trade;
    text = String(text || "").trim();
    if (!text || chatState.busy) return;
    if (!llmConfig().apiKey) { toast("请先在「我的 → AI 陪练设置」填入 API 密钥"); nav("me"); return; }
    chatState.busy = true;
    var kb = kbRetrieve(text, scene);
    chatState.kb = kb.hits;
    chatState.msgs.push({ role: "user", content: text });
    markStudy();
    if (kb.hits.length) state.totals.kbTurns = (state.totals.kbTurns || 0) + 1;
    var msgs = [{ role: "system", content: chatSystemPrompt(scene, text) }].concat(
      chatState.msgs.slice(-10).map(function (m) { return { role: m.role === "ai" ? "assistant" : "user", content: m.raw || m.content }; })
    );
    renderChat();
    llmChat(msgs, function (reply, err) {
      chatState.busy = false;
      if (err) {
        chatState.msgs.push({ role: "ai", error: err });
      } else {
        /* 工作流第 4 步：术语一致性审计（生成后校验，命中常见错译则提示） */
        var issues = (window.ES_KB && window.ES_KB.audit) ? window.ES_KB.audit(reply) : [];
        chatState.msgs.push({ role: "ai", raw: reply, segs: parseLlmReply(reply), audit: issues });
        state.totals.aiChats = (state.totals.aiChats || 0) + 1;
        if (issues.length) state.totals.kbFixes = (state.totals.kbFixes || 0) + 1;
        save();
      }
      renderChat();
    });
  }

  /* 无密钥时的示例对话：直接取当前场景的台词，避免"港口页放外贸对话"的错位 */
  function buildDemo(scene) {
    var out = [], i;
    for (i = 0; i + 1 < scene.lines.length && out.length < 4; i++) {
      var a = scene.lines[i], b = scene.lines[i + 1];
      if (a[0] !== "A" || b[0] !== "B") continue;
      out.push({ role: "user", content: b[1] });
      out.push({ role: "ai", segs: [
        { label: "回应", text: a[1] },
        { label: "中文", text: a[2] },
        { label: "点评", text: "台词取自本场景；配置密钥后可自由对话。" }
      ] });
      i++;
    }
    return out;
  }

  function chatBubble(m) {
    if (m.role === "user") {
      return '<div class="chat-row me"><div class="chat-bubble me-b"><div class="chat-text">' + esc(m.content) + "</div></div></div>";
    }
    if (m.error) {
      return '<div class="chat-row"><div class="chat-bubble ai-b err">⚠️ ' + esc(m.error) + "</div></div>";
    }
    var es = "", zh = "", tip = "";
    (m.segs || []).forEach(function (s) {
      if (s.label === "回应") es = s.text;
      else if (s.label === "中文") zh = s.text;
      else if (s.label === "点评") tip = s.text;
    });
    var html = '<div class="chat-row"><div class="chat-bubble ai-b">';
    if (es) html += '<div class="chat-es">' + esc(es) + '<button class="icon-btn chat-say" type="button" data-action="chat-say" data-text="' + esc(es) + '" aria-label="朗读">' + ICON.speaker + "</button></div>";
    if (zh) html += '<div class="chat-zh">' + esc(zh) + "</div>";
    if (tip) html += '<div class="chat-tip">💡 ' + esc(tip) + "</div>";
    if (m.audit && m.audit.length) {
      html += '<div class="chat-kbnote">🔎 术语审计：' + m.audit.map(function (a) {
        return "「" + esc(a.wrong) + "」应为 " + esc(a.right) + "（" + esc(a.zh) + "）";
      }).join("；") + "</div>";
    }
    html += "</div></div>";
    return html;
  }

  function renderChat() {
    var scene = SCENE_MAP[chatState.sceneId] || SCENE_MAP.trade;
    if (chatState.sceneId !== scene.id) { chatState.sceneId = scene.id; chatState.msgs = []; }
    var c = llmConfig();
    var html = '<div class="detail-head">' +
      '<button class="flash-back" type="button" data-action="open-scene" data-id="' + esc(scene.id) + '" aria-label="返回场景">' + ICON.back + "</button>" +
      '<span class="scene-emoji" aria-hidden="true">' + scene.emoji + "</span>" +
      "<div><h1>AI 情景陪练</h1><div class=\"sub\">" + esc(scene.title) + " · 大语言模型对话</div></div></div>";
    /* 知识库工作流可视化：命中条目既驱动提示，也摊开给学习者/评委看 */
    var kbHits = chatState.kb || [];
    var kbTotal = (window.ES_KB && window.ES_KB.size) || 0;
    html += '<div class="kb-bar' + (chatState.kbOpen ? " open" : "") + '" data-action="toggle-kb" role="button" tabindex="0">' +
      '<span class="kb-ico" aria-hidden="true">📚</span>' +
      '<span class="kb-main"><b>知识库</b> ' + kbTotal + ' 条 · BM25 检索</span>' +
      '<span class="kb-hit">' + (kbHits.length ? "命中 " + kbHits.length : "待检索") + "</span>" +
      '<span class="kb-chev">' + (chatState.kbOpen ? "收起 ▲" : "展开 ▼") + "</span></div>";
    if (chatState.kbOpen) {
      html += '<div class="kb-list">';
      if (!kbHits.length) {
        html += '<div class="kb-empty">发送一句西语或中文（例如「¿Cuál es el precio FOB?」），这里会显示检索命中的知识条目——AI 的回复就建立在这些条目之上。</div>';
      }
      kbHits.forEach(function (h) {
        var e = h.entry;
        html += '<div class="kb-item"><div class="kb-item-head"><span class="kb-cat">' +
          esc(((window.ES_KB && window.ES_KB.catLabel) || {})[e.cat] || e.cat) + '</span><span class="kb-score">' + h.score + "</span></div>" +
          '<div class="kb-zh">' + esc(e.zh) + '</div><div class="kb-es">' + esc(e.es) + "</div>" +
          '<div class="kb-note">' + esc(e.note) + "</div></div>";
      });
      html += '<div class="kb-flow">工作流：检索 → 提示装配 → 生成 → 术语审计 → 学情落档</div></div>';
    }
    html += '<div class="chat-ai" id="chatAi">';
    if (!chatState.msgs.length) {
      html += '<div class="chat-welcome card">用西班牙语和 AI 角色对话吧！可以直接打字（西语或中文都行），AI 会用简单西语回应并纠正你的表达。</div>';
      if (!c.apiKey) {
        html += '<div class="chat-setup card"><b>尚未配置 AI 服务</b><div class="chat-setup-desc">到「我的 → AI 陪练设置」选择服务商并填入 API 密钥（密钥只保存在本机浏览器）。智谱 GLM-4-Flash 有免费额度，适合课堂演示。</div><button class="btn btn-primary btn-sm" type="button" data-action="open-llm-settings">去配置 →</button></div>';
        html += '<div class="demo-banner">以下为示例对话（配置后可实时对话）</div>';
        var demo = buildDemo(scene);
        demo.forEach(function (m) { html += chatBubble(m); });
      }
    } else {
      chatState.msgs.forEach(function (m) { html += chatBubble(m); });
    }
    if (chatState.busy) html += '<div class="chat-row"><div class="chat-bubble ai-b typing">AI 正在思考…</div></div>';
    html += "</div>";
    var chips = scene.lines.filter(function (l) { return l[0] === "B"; }).slice(0, 3).map(function (l) {
      return '<button class="chip-btn chat-chip" type="button" data-action="chat-chip" data-text="' + esc(l[1]) + '">' + esc(l[1]) + "</button>";
    }).join("");
    html += '<div class="chat-chips">' + chips + "</div>";
    html += '<div class="chat-inputbar"><input type="text" id="chatInput" placeholder="用西语（或中文）回复…" autocomplete="off">' +
      '<button class="btn btn-primary chat-send" type="button" data-action="chat-send">发送</button></div>';
    html += '<div class="chat-foot-tip">AI 回复由大语言模型生成，密钥仅存本机；练习内容不会上传到任何第三方。</div>';
    setView(html);
    var box = $("#chatAi");
    if (box) box.scrollTop = box.scrollHeight;
    var inp = $("#chatInput");
    if (inp && !chatState.busy && !chatState.kbOpen) inp.focus();
  }

  ROUTES.chat = function (sceneId) {
    chatState.sceneId = sceneId || chatState.sceneId || "trade";
    if (chatState.sceneId && !SCENE_MAP[chatState.sceneId]) chatState.sceneId = "trade";
    /* 进入场景即预热一次检索：知识库面板默认就有条目可看（也便于答辩演示直开） */
    if (!chatState.kb || !chatState.kb.length) {
      var sc = SCENE_MAP[chatState.sceneId];
      var seed = sc.id === "port" ? "港口 集装箱 到港 清关 提货" : sc.id === "trade" ? "外贸 报价 FOB 折扣 交期 付款" : sc.name;
      chatState.kb = kbRetrieve(seed, sc).hits;
    }
    if (/[?&]kb=1/.test(location.search)) chatState.kbOpen = true;
    renderChat();
  };


  /* ---------------- 丝路之窗 · 一带一路西语区国家 ---------------- */
  ROUTES.silk = function () {
    var html = pageHead("丝路之窗", "一带一路 · 西语区 " + DATA.countries.length + " 国精选", "共建国家");
    html += '<div class="card silk-intro">西班牙语横跨 <b>21 个国家</b>、近 6 亿使用者，是「一带一路」沿线覆盖人口最多的小语种之一。拉美多个西语国家已同中国签署共建「一带一路」合作文件——学会西语，就拿到了从马德里到圣地亚哥的通行证。</div>';
    html += '<div class="silk-list">';
    DATA.countries.forEach(function (c) {
      html += '<div class="card silk-card">' +
        '<div class="silk-head"><span class="silk-flag">' + c.flag + "</span>" +
        '<div><div class="silk-name">' + esc(c.zh) + " <span class=\"silk-es\">" + esc(c.es) + "</span></div>" +
        '<span class="silk-tag">' + esc(c.tag) + "</span></div>" +
        '<button class="icon-btn" type="button" data-action="speak" data-text="' + esc(c.line) + '" aria-label="朗读">' + ICON.speaker + "</button></div>" +
        '<div class="silk-line es">' + esc(c.line) + "</div>" +
        '<div class="silk-line zh">' + esc(c.lineZh) + "</div></div>";
    });
    html += "</div>";
    html += '<div class="detail-foot"><button class="btn btn-ghost" type="button" data-action="home">回到首页</button>' +
      '<button class="btn btn-primary" type="button" data-action="open-vocab">练外贸词汇 →</button></div>';
    setView(html);
  };

  /* ---------------- 我的 ---------------- */
  ROUTES.me = function () {
    var learned = learnedCount(), mastered = masteredCount(), due = dueWords().length;
    var acc = state.totals.answered ? Math.round((state.totals.correct / state.totals.answered) * 100) : 0;
    var d = dailyStats();
    var badge = learned === 0 ? "A0 起步" : learned < 20 ? "A1 入门" : learned < 50 ? "A1 进阶" : mastered >= 48 ? "A2 稳了" : "A2 冲刺";
    var html = pageHead("我的", "只属于你的西语进度");
    html += '<div class="card profile-hero"><span class="avatar" aria-hidden="true">🧑‍🎓</span>' +
      '<div><div class="profile-name">西语学习者</div><div class="profile-sub">第 ' + (diffDays(state.created, today()) + 1) + " 天 · 数据仅存本机</div></div>" +
      '<span class="profile-badge">' + badge + "</span></div>";
    html += '<div class="stat-grid">' +
      '<div class="stat card red"><b>' + (state.streak || 0) + "</b><span>连续打卡（天）</span></div>" +
      '<div class="stat card"><b>' + (state.bestStreak || 0) + "</b><span>最长连续（天）</span></div>" +
      '<div class="stat card green"><b>' + learned + "</b><span>已接触单词</span></div>" +
      '<div class="stat card"><b>' + mastered + "</b><span>已掌握单词</span></div>" +
      '<div class="stat card"><b>' + acc + "%</b><span>测验正确率</span></div>" +
      '<div class="stat card"><b>' + due + "</b><span>待复习</span></div>" +
      "</div>";

    /* AI 学习画像：弱词榜（按加权出题记录的错误次数排序） */
    var weakIds = Object.keys(state.weak || {}).sort(function (a, b) { return (state.weak[b] || 0) - (state.weak[a] || 0); }).slice(0, 5);
    html += '<div class="section-head"><h2>AI 学习画像</h2><span class="muted" style="font-size:11px">基于你的答题记录</span></div>';
    html += '<div class="card weak-card"><div class="weak-head"><div class="task-name">弱词榜</div><div class="task-desc">出题算法已自动提高这些词的出现权重</div></div>';
    if (weakIds.length) {
      weakIds.forEach(function (id) {
        var w = WORD_MAP[id];
        if (!w) return;
        html += '<div class="weak-row"><span class="weak-es">' + esc(w.es) + '</span><span class="weak-zh">' + esc(w.zh) + '</span><span class="weak-badge">×' + (state.weak[id] || 1) + " 错</span></div>";
      });
    } else {
      html += '<div class="weak-row none">暂无弱词——去训练页来一轮测验，AI 会帮你揪出薄弱点。</div>';
    }
    html += "</div>";
    var sp = state.speech || { tries: 0, passes: 0 };
    html += '<div class="card weak-card"><div class="weak-head"><div class="task-name">口语与陪练</div><div class="task-desc">浏览器端语音识别评测 · 大语言模型情景陪练</div></div>' +
      '<div class="speech-mini"><div><b>' + (sp.tries || 0) + "</b><span>累计跟读</span></div><div><b>" + (sp.passes || 0) + "</b><span>达标次数</span></div><div><b>" + (state.totals.aiChats || 0) + "</b><span>AI 对话轮次</span></div></div></div>";
    /* 知识库工作流运行记录：检索引擎不是黑箱，命中与审计都可查 */
    var kbTotal = (window.ES_KB && window.ES_KB.size) || 0;
    html += '<div class="card weak-card"><div class="weak-head"><div class="task-name">知识库工作流</div><div class="task-desc">中拉经贸西语条目 ' + kbTotal + ' 条 · 检索 → 装配 → 生成 → 审计</div></div>' +
      '<div class="speech-mini"><div><b>' + (state.totals.kbTurns || 0) + "</b><span>命中知识的对话</span></div><div><b>" + (state.totals.kbFixes || 0) + "</b><span>术语被纠正</span></div><div><b>" + kbTotal + "</b><span>知识条目</span></div></div></div>";

    var llm = llmConfig();
    html += '<div class="section-head"><h2>AI 陪练设置</h2><span class="muted" style="font-size:11px">密钥只存本机</span></div>';
    html += '<div class="card setting-card">';
    html += '<div class="setting-row"><div class="setting-info"><div class="setting-name">服务商</div><div class="setting-desc">OpenAI 兼容接口，智谱有免费模型</div></div>' +
      '<select id="llmProvider" class="llm-select" aria-label="AI 服务商">' +
      Object.keys(LLM_PRESETS).map(function (k) {
        return '<option value="' + k + '"' + (llm.provider === k ? " selected" : "") + ">" + esc(LLM_PRESETS[k].label) + "</option>";
      }).join("") + "</select></div>";
    html += '<div class="setting-row"><div class="setting-info"><div class="setting-name">接口地址</div><div class="setting-desc">完整 chat/completions 地址</div></div>' +
      '<input type="text" id="llmUrl" class="llm-input" value="' + esc(llm.baseUrl) + '" placeholder="https://..." aria-label="接口地址"></div>';
    html += '<div class="setting-row"><div class="setting-info"><div class="setting-name">API 密钥</div><div class="setting-desc">仅保存在本机浏览器，不上传</div></div>' +
      '<input type="password" id="llmKey" class="llm-input" value="' + esc(llm.apiKey) + '" placeholder="粘贴 API Key" aria-label="API 密钥"></div>';
    html += '<div class="setting-row"><div class="setting-info"><div class="setting-name">模型</div><div class="setting-desc">如 glm-4-flash / deepseek-chat</div></div>' +
      '<input type="text" id="llmModel" class="llm-input" value="' + esc(llm.model) + '" aria-label="模型名"></div>';
    html += '<div class="setting-row"><div class="setting-info"><div class="setting-name">连接测试</div><div class="setting-desc">发送一句 Hola 验证配置</div></div>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-action="llm-test">测试</button></div>';
    html += "</div>";

    html += '<div class="card heat-card"><div class="heat-head"><h3>最近 28 天</h3><span>今日学习值 ' + (d.words + d.quiz * 4 + d.scenes * 2) + "</span></div>";
    html += '<div class="heatmap">';
    for (var i = 27; i >= 0; i--) {
      var date = addDays(today(), -i);
      var h = state.history[date] || {};
      var score = (h.words ? unique(h.words).length : 0) + (h.quiz || 0) * 4 + (h.scenes ? unique(h.scenes).length * 2 : 0);
      var level = score === 0 ? 0 : score < 10 ? 1 : score < 25 ? 2 : score < 50 ? 3 : 4;
      html += '<div class="heat-cell' + (date === today() ? ' today' : '') + '" data-l="' + level + '" title="' + date + ' · 学习值 ' + score + '"></div>';
    }
    html += "</div>";
    html += '<div class="heat-legend">少 <i style="background:#E3E9F4"></i><i style="background:#C3D5EE"></i><i style="background:#6FA1DC"></i><i style="background:#2C4A9E"></i><i style="background:#10173F"></i> 多</div></div>';

    html += '<div class="section-head"><h2>设置</h2></div>';
    html += '<div class="card setting-card">';
    html += '<div class="setting-row"><div class="setting-info"><div class="setting-name">朗读语速</div><div class="setting-desc">0.6 慢速 — 1.4 快速</div></div>' +
      '<div class="range-row"><input type="range" id="rateRange" min="0.6" max="1.4" step="0.05" value="' + state.settings.rate + '" aria-label="朗读语速"><span class="range-val" id="rateVal">' + Number(state.settings.rate).toFixed(2) + "x</span></div></div>";
    html += '<div class="setting-row"><div class="setting-info"><div class="setting-name">默认隐藏对话中文</div><div class="setting-desc">打开场景时先练听力与跟读</div></div>' +
      '<label class="switch"><input type="checkbox" id="hideZhToggle"' + (state.settings.hideZh ? " checked" : "") + ' aria-label="默认隐藏中文"><span></span></label></div>';
    html += '<div class="setting-row"><div class="setting-info"><div class="setting-name">西语语音</div><div class="setting-desc" id="voiceStatus">' + (TTS.supported ? (TTS.hasSpanish ? "已就绪" : "检测中 / 未安装西语语音包") : "此浏览器不支持语音朗读") + "</div></div>" +
      '<button class="btn btn-ghost btn-sm" type="button" data-action="test-voice">试听</button></div>';
    html += "</div>";

    html += '<div class="card share-card"><div class="qr-box" id="qrBox"><div class="qr-fallback" id="qrFallback">正在获取<br>本机访问地址<br>（需通过服务器打开）</div></div>' +
      '<div class="share-body"><h3 id="shareTitle">手机扫码打开</h3><p id="shareDesc">手机与电脑在同一 Wi-Fi，或用 Tailscale 外网访问。扫码即可开始。</p>' +
      '<div class="url-chips" id="shareUrls"><div class="url-chip"><i></i><code>正在获取地址…</code></div></div>' +
      '<button class="btn btn-primary btn-sm btn-block share-btn" type="button" data-action="share-app">分享给朋友</button>' +
      '<div class="wx-hint">微信内如不能直接打开，点右上角「···」→「在浏览器打开」。</div>' +
      "</div></div>";

    html += '<div class="card sound-card"><div class="setting-row"><div class="setting-info"><div class="setting-name">声音自检</div><div class="setting-desc">没有声音？点这里检测内置录音与系统语音</div></div><button class="btn btn-ghost btn-sm" type="button" data-action="sound-check">开始自检</button></div><div id="soundCheckBody" class="sound-body"></div></div>';
    html += '<div class="card about"><b>西语教练 v3.1 · 小语种一带一路学习平台</b> · 2026-12-15<br>' +
      "内容：" + WORDS.length + " 个核心词（含外贸丝路词库） · " + DATA.scenes.length + " 段情景对话（含外贸/港口场景） · 12 张语法卡 · 12 个动词变位。<br>" +
      "AI：口语跟读评测（浏览器语音识别 + 编辑距离评分） · AI 情景陪练（大语言模型实时对话） · SM-2 自适应复习 · 弱项加权出题。<br>" +
      "分享：点上方「分享给朋友」把链接发到微信 / QQ，或让对方扫码。<br>" +
      "所有学习数据只保存在本机浏览器 localStorage，不上传任何服务器。<br>" +
      "发音优先播放内置西语 MP3（" + TTS.audioCount() + " 条，按需加载，不依赖手机语音包）；系统 TTS 仅作兜底。<br>" +
      "没有声音时，点上方「声音自检」按提示排查。</div>";
    html += '<div style="display:flex;gap:9px;margin-top:12px"><button class="danger-btn" style="flex:1" type="button" data-action="reset">清空学习数据</button></div>';
    html += '<div style="text-align:center;font-size:10.5px;color:#8A93AB;margin:16px 0 4px">Hecho con cariño · 每天 12 分钟，一年也能开口</div>';
    setView(html);
    loadShareInfo();
  };

  function isOnlineHosting() {
    return location.protocol === "https:" && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  }

  function loadShareInfo() {
    if (isOnlineHosting()) {
      // 在线静态托管（如 GitHub Pages）：展示当前分享链接 + 静态二维码，避免请求本机 /api 产生 404
      var box0 = $("#shareUrls");
      if (box0) box0.innerHTML = '<div class="url-chip"><i style="background:#2f7d5d"></i><code>在线版：' + esc(location.href.split("#")[0]) + '</code></div>';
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
          return '<div class="url-chip"><i style="background:' + (u.kind === "lan" ? "#2f7d5d" : u.kind === "tailnet" ? "#2b5d8a" : "#c8102e") + '"></i><code>' + esc(u.label + " · " + u.url) + "</code></div>";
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
      if (box) box.innerHTML = '<div class="url-chip"><i style="background:#c8102e"></i><code>当前是本地文件模式，扫码不可用</code></div>';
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
      '<div class="sound-line" id="soundResult">正在播放测试音…</div>' +
      '<div class="sound-tips">自检会依次测试：内置录音 → 系统语音。完全无声时依次检查：① 手机媒体音量 / 静音键；② 微信内请点右上角「···」→「在浏览器打开」；③ 设置 → 文字转语音 → 安装西班牙语。</div>';
    var result = $("#soundResult");
    var got = false;
    var finishFail = function () {
      if (!got && result) result.textContent = "❌ 两种方式都没有声音：请检查媒体音量/静音键；微信内请用浏览器打开。";
    };
    var ttsTest = function () {
      if (got) return;
      TTS.speakTTS("Hola. Esta es una prueba de sonido.", function () {
        got = true;
        if (result) result.textContent = "✅ 系统语音：可以发声（内置录音未成功，可能是文件/网络问题）";
      }, function () {
        if (!got && result) result.textContent = "⚠️ 系统语音没有回调：可能没有西语语音包，或当前浏览器不支持 TTS。";
      });
      setTimeout(finishFail, 5000);
    };
    if (TTS.hasAudio(TEST_AUDIO_TEXT)) {
      TTS.playAudio(TEST_AUDIO_TEXT, function () {
        got = true;
        if (result) result.textContent = "✅ 内置录音：正常发声（若你仍听不到，请检查手机媒体音量与静音键）";
      }, function () { }, ttsTest);
      setTimeout(function () { if (!got) ttsTest(); }, 3500);
    } else {
      ttsTest();
    }
  }

  /* ---------------- 交互事件 ---------------- */
  document.addEventListener("click", function (e) {
    var target = e.target.closest("[data-action]");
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
        var unitId = session ? session.unitId : null;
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
        if (okBox) okBox.innerHTML = '<div class="speech-heard">👍 记录完成。多听原声、模仿节奏，换 Chrome / Edge 浏览器可以体验 AI 评分。</div>';
        renderSpeechStats();
        break;
      }
      case "speech-self-bad": {
        var badTarget = SPEECH_POOL[speechIdx % SPEECH_POOL.length];
        recordSpeech(badTarget.es, 40);
        var badBox = $("#speechResult");
        if (badBox) badBox.innerHTML = '<div class="speech-heard">💪 已记录。先点「听原声」跟读两遍，再试一次。</div>';
        renderSpeechStats();
        break;
      }
      case "home": nav("today"); break;
      case "open-scene": nav("scene", target.getAttribute("data-id")); break;
      case "open-chat": nav("chat", target.getAttribute("data-id") || (sceneState.sceneId || "trade")); break;
      case "open-llm-settings": nav("me"); break;
      case "toggle-kb": chatState.kbOpen = !chatState.kbOpen; renderChat(); break;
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
      case "llm-test": {
        var btn = target;
        btn.disabled = true;
        btn.textContent = "测试中…";
        llmChat([{ role: "user", content: "Responde solo con: Hola, ¿todo listo?" }], function (reply, err) {
          btn.disabled = false;
          btn.textContent = "测试";
          if (err) toast("❌ " + err);
          else toast("✅ 连接成功：" + reply.slice(0, 40));
        });
        break;
      }
      case "sound-check": runSoundCheck(); break;
      case "share-app": {
        var shareUrl = isOnlineHosting() ? location.href.split("#")[0] : "https://kleinblue-dev.github.io/spanish-coach/";
        var shareText = "西语教练 · 小语种一带一路学习平台：" + WORDS.length + " 个核心词自适应复习 + " + DATA.scenes.length + " 段情景对话（含外贸场景）+ AI 口语跟读评测，打开即练。";
        if (navigator.share) {
          navigator.share({ title: "西语教练 · Español Coach", text: shareText, url: shareUrl }).catch(function () {});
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
    if (t.tagName === "BUTTON" || t.tagName === "A" || t.tagName === "INPUT" || t.tagName === "SUMMARY") return;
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
  });

  document.addEventListener("change", function (e) {
    if (e.target && e.target.id === "hideZhToggle") {
      state.settings.hideZh = !!e.target.checked;
      save();
    }
    if (e.target && e.target.id === "llmProvider") {
      if (!state.settings.llm) state.settings.llm = {};
      state.settings.llm.provider = e.target.value;
      var preset = LLM_PRESETS[e.target.value] || LLM_PRESETS.zhipu;
      state.settings.llm.baseUrl = preset.baseUrl;
      state.settings.llm.model = preset.model;
      var url = $("#llmUrl"), model = $("#llmModel");
      if (url) url.value = preset.baseUrl;
      if (model) model.value = preset.model;
      save();
      toast("已切换到 " + preset.label);
    }
  });

  document.addEventListener("input", function (e) {
    if (e.target && (e.target.id === "llmUrl" || e.target.id === "llmKey" || e.target.id === "llmModel")) {
      if (!state.settings.llm) state.settings.llm = {};
      var map2 = { llmUrl: "baseUrl", llmKey: "apiKey", llmModel: "model" };
      state.settings.llm[map2[e.target.id]] = e.target.value.trim();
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
  updateStreakChip(false);
  if (!location.hash) {
    location.hash = "#/today";
  } else {
    render();
  }
})();
