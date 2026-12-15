const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = { window: {} }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(process.cwd(), 'assets/js/data.js'), 'utf8'), ctx);
const D = ctx.window.ES_DATA;
const errs = [];
const words = D.units.flatMap(u => u.words.map(w => ({ unit: u.id, es: w[0], zh: w[1] })));
if (D.units.length !== 9) errs.push('units != 9');
let total = 0;
D.units.forEach(u => { total += u.words.length; u.words.forEach((w, i) => {
  if (w.length !== 5) errs.push(`${u.id}[${i}] field count ${w.length}`);
  if (!w[0] || !w[1] || !w[3] || !w[4]) errs.push(`${u.id}[${i}] empty field`);
}); });
const dup = words.map(w => w.es.toLowerCase()).filter((v, i, a) => a.indexOf(v) !== i);
if (dup.length) errs.push('dup words: ' + dup.join(','));
if (D.scenes.length !== 10) errs.push('scenes != 10');
const sceneLines = { trade: 8 }; // 外贸洽谈场景为 8 句，其余场景 6 句
D.scenes.forEach(s => { const want = sceneLines[s.id] || 6; if (s.lines.length !== want) errs.push(`${s.id} lines ${s.lines.length}`); s.lines.forEach(l => { if (l.length !== 3 || !l[1] || !l[2]) errs.push(`${s.id} bad line`); }); });
if (D.grammar.length !== 12) errs.push('grammar != 12');
D.grammar.forEach(g => { if (!g.examples || g.examples.length < 2) errs.push(`${g.id} examples`); });
if (D.verbs.length !== 12) errs.push('verbs != 12');
let drillCount = 0;
D.verbs.forEach(v => {
  if (v.forms.length !== 5) errs.push(`${v.inf} forms ${v.forms.length}`);
  v.drills.forEach(([s, a, zh]) => { drillCount++; if (!v.forms.includes(a)) errs.push(`${v.inf} drill answer "${a}" not in forms`); if (!s.includes('___')) errs.push(`${v.inf} drill missing blank`); });
});
if (D.phrases.length !== 20) errs.push('phrases != 20');
// 内置录音覆盖：每个可发音文本都应有 MP3 映射，且文件真实存在
vm.runInContext(fs.readFileSync(path.join(process.cwd(), 'assets/js/audio-map.js'), 'utf8'), ctx);
const AM = ctx.window.ES_AUDIO || {};
const audioDir = path.join(process.cwd(), 'assets/js', '..', 'audio');
const missingAudio = [];
const needAudio = (text, ref) => {
  if (!text || typeof text !== 'string') return;
  const f = AM[text.trim()];
  if (!f) missingAudio.push(ref + ': ' + text);
  else if (!fs.existsSync(path.join(audioDir, f))) missingAudio.push(ref + ' -> missing file ' + f);
};
D.units.forEach(u => u.words.forEach((w, i) => { needAudio(w[0], u.id + '[' + i + '].word'); needAudio(w[3], u.id + '[' + i + '].example'); }));
D.scenes.forEach(s => s.lines.forEach((l, i) => needAudio(l[1], s.id + '[' + i + '].line')));
(D.countries || []).forEach((c, i) => needAudio(c.line, 'country[' + i + ']'));
D.quotes.forEach((q, i) => needAudio(q[0], 'quote[' + i + ']'));
D.phrases.forEach((p, i) => needAudio(p[0], 'phrase[' + i + ']'));
needAudio('Hola. Esta es una prueba de sonido.', 'sound-check');
if (missingAudio.length) errs.push('audio missing: ' + missingAudio.length + ' (' + missingAudio.slice(0, 3).join('; ') + ')');
const audioFiles = fs.readdirSync(audioDir).filter(f => f.endsWith('.mp3'));
const mappedFiles = new Set(Object.values(AM));
audioFiles.forEach(f => { if (!mappedFiles.has(f)) errs.push('audio file not in map: ' + f); });

if (D.quotes.length !== 10) errs.push('quotes != 10');
console.log(JSON.stringify({ units: D.units.length, words: total, scenes: D.scenes.length, sceneLines: D.scenes.reduce((n,s)=>n+s.lines.length,0), grammar: D.grammar.length, verbs: D.verbs.length, drills: drillCount, phrases: D.phrases.length, quotes: D.quotes.length, tips: D.tips.length, audioMapped: Object.keys(AM).length, audioFiles: audioFiles.length, errors: errs }, null, 2));
if (errs.length) process.exitCode = 1;
