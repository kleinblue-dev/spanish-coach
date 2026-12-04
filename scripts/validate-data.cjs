const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = { window: {} }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(process.cwd(), 'assets/js/data.js'), 'utf8'), ctx);
const D = ctx.window.ES_DATA;
const errs = [];
const words = D.units.flatMap(u => u.words.map(w => ({ unit: u.id, es: w[0], zh: w[1] })));
if (D.units.length !== 8) errs.push('units != 8');
let total = 0;
D.units.forEach(u => { total += u.words.length; u.words.forEach((w, i) => {
  if (w.length !== 5) errs.push(`${u.id}[${i}] field count ${w.length}`);
  if (!w[0] || !w[1] || !w[3] || !w[4]) errs.push(`${u.id}[${i}] empty field`);
}); });
const dup = words.map(w => w.es.toLowerCase()).filter((v, i, a) => a.indexOf(v) !== i);
if (dup.length) errs.push('dup words: ' + dup.join(','));
if (D.scenes.length !== 8) errs.push('scenes != 8');
D.scenes.forEach(s => { if (s.lines.length !== 6) errs.push(`${s.id} lines ${s.lines.length}`); s.lines.forEach(l => { if (l.length !== 3 || !l[1] || !l[2]) errs.push(`${s.id} bad line`); }); });
if (D.grammar.length !== 12) errs.push('grammar != 12');
D.grammar.forEach(g => { if (!g.examples || g.examples.length < 2) errs.push(`${g.id} examples`); });
if (D.verbs.length !== 12) errs.push('verbs != 12');
let drillCount = 0;
D.verbs.forEach(v => {
  if (v.forms.length !== 5) errs.push(`${v.inf} forms ${v.forms.length}`);
  v.drills.forEach(([s, a, zh]) => { drillCount++; if (!v.forms.includes(a)) errs.push(`${v.inf} drill answer "${a}" not in forms`); if (!s.includes('___')) errs.push(`${v.inf} drill missing blank`); });
});
if (D.phrases.length !== 20) errs.push('phrases != 20');
if (D.quotes.length !== 10) errs.push('quotes != 10');
console.log(JSON.stringify({ units: D.units.length, words: total, scenes: D.scenes.length, sceneLines: D.scenes.reduce((n,s)=>n+s.lines.length,0), grammar: D.grammar.length, verbs: D.verbs.length, drills: drillCount, phrases: D.phrases.length, quotes: D.quotes.length, tips: D.tips.length, errors: errs }, null, 2));
if (errs.length) process.exitCode = 1;
