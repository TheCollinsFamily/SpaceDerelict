// Round 170: a run's narration as a film transcript. Reads the json tools/scene.cjs writes (the narrator's log, audio.ts narr.log, and samples of
// the game): every line the narrator started, in order, with its time and where in the game it was, and the flags CUT (stopped mid-way),
// DROPPED (asked for, never said), REPEAT and SILENCE (over 60 s). Also the deaths and what dealt each killing blow.
//   node tools/film.cjs <log.json>            (prints the transcript; exits 0)
const fs = require('fs'), path = require('path'), VO = [path.join(__dirname, 'art/voice.cjs'), path.join(process.cwd(), 'tools/art/voice.cjs')].find((f) => fs.existsSync(f)), src = fs.readFileSync(VO, 'utf8');
const L = eval('(' + src.slice(src.indexOf('const LINES = ') + 14, src.indexOf('\n};', src.indexOf('const LINES = ')) + 2) + ')');
function film(o) {
  const log = o.log, sm = (o.samples ?? []).filter((x) => x.pn), out = [];
  const t0 = log[0]?.at ?? 0, mm = (ms) => { const s = Math.max(0, Math.round((ms - t0) / 1000)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
  const where = (at) => { const x = sm.reduce((b, q) => Math.abs(q.pn - at) < Math.abs((b?.pn ?? 1e18) - at) ? q : b, null); if (!x) return ''; return x.mode === 'deep' ? `cell ${x.deep?.div ?? ''}` : x.sea ? `sea ${x.sea.tier + 1}${x.sea.bout ? ' fight' : ''}` : x.mode; };
  const text = (e) => e.text ?? ((m) => m ? L[m[1]]?.[m[2]] : '')(/^(origin|sea|beast|plan)_(.+)$/.exec(e.name)) ?? e.name;
  const seen = new Map(); let lastEnd = null, said = 0, talk = 0; const f = { cut: 0, drop: 0, repeat: 0, gap: 0, beasts: 0 };
  for (let i = 0; i < log.length; i++) { const e = log[i];
    if (e.k === 'start') { const end = log.slice(i + 1).find((x) => (x.k === 'end' || x.k === 'cut') && x.name === e.name); const len = end ? (end.at - e.at) / 1000 : 0; said++; talk += len; if (/^beast_/.test(e.name)) f.beasts++;
      if (lastEnd !== null && e.at - lastEnd > 60000) { out.push(`          ---- SILENCE ${Math.round((e.at - lastEnd) / 1000)} s ----`); f.gap++; }
      const t = text(e), rep = seen.has(t) ? ` REPEAT (first at ${seen.get(t)})` : ''; if (rep) f.repeat++; else seen.set(t, mm(e.at));
      const gave = log.slice(i + 1, log.indexOf(end) + 1 || undefined).some((x) => x.k === 'yield' && x.name === e.name); out.push(`${mm(e.at)} [${where(e.at).padEnd(12)}] ${t}${end?.k === 'cut' ? `  <<CUT after ${len.toFixed(1)} s>>` : ''}${gave ? `  <<gave way at a sentence's end after ${len.toFixed(1)} s, to a story line>>` : ''}${rep}`); if (end?.k === 'cut') f.cut++; lastEnd = end ? end.at : e.at; }
    if (e.k === 'drop') { out.push(`${mm(e.at)} [${where(e.at).padEnd(12)}]   (DROPPED, never said: ${String(text(e)).slice(0, 110)})`); f.drop++; }
    if (e.k === 'death') out.push(`${mm(e.at)} [${where(e.at).padEnd(12)}]   (death ${e.n}: ${e.by})`); }
  const span = log.length ? (log.at(-1).at - t0) / 60000 : 0;
  out.push('', `${said} lines (${f.beasts} of them animals), ${(talk / 60).toFixed(1)} min of narration over ${span.toFixed(1)} min; cut ${f.cut}, dropped ${f.drop}, repeats ${f.repeat}, silences over 60 s ${f.gap}`);
  return { text: out.join('\n'), flags: f };
}
module.exports = { film };
if (require.main === module) console.log(film(JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))).text);
