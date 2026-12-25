/**
 * Round 76: does a line at the bottom of the cell stage ever start over another one, in words or in voice? The game's pilot plays first
 * life and the cell (armsrace.drive) with the narrator's voice really playing, in a browser started with --mute-audio, so nothing is
 * heard anywhere (no ?mute: with it the voice code returns at once and no queue can be watched). Every 100 ms it reads the caption, its
 * seconds left, the stage tip's strength and the narrator's file playing; it shoots:
 *   cut   a new caption replaced one with more than 0.3 s left (two lines in a row with no end between them)
 *   voice a new caption came up while the narrator was still saying a sentence that is not in it (words and voice out of step): the
 *         file playing at that same reading is looked up in tools/art/read-lines.json (round 76's first count looked 0.1 s too early)
 *   tip   the stage's tip was still showing beside a caption
 *   held  (round 76 build) a second line was asked for while one was up, and waited: the frame shows the first line still alone
 *   click the dash prompt, and the division's fitting screen with its idle line (Click on a computer). At the end of the cell run both are
 *         FORCED (the Coleps' 'nibbled' event pushed, Deep.fit set), and say so, as the pilot rarely meets them in 90 s
 *   stale (round 77) the second purple bacterium is eaten while the first one's line is up: shot 0.35 s after, so before shows "1 of 3"
 *         under a counter at 2, and after shows the line leaving
 *   node tools/overlap76.cjs <out folder> <prefix> [dist folder or -] [width height] [seconds per stage] [--stages=0,1] [--kinds=stale,held] [--n=2] [--tries=1]
 *   Round 77: --stages plays only those stages; --kinds stops a stage as soon as each named kind has its shots (2 each), so a rerun
 *   covers only the frames that changed instead of 90 s at both sizes.
 */
const path = require('path'), fs = require('fs'), { chromium } = require('playwright'), { pathToFileURL } = require('url');
const POS = process.argv.slice(2).filter((a) => !a.startsWith('--')), FLAG = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const STAGES = (FLAG.stages ?? '0,1').split(',').map(Number), KINDS = FLAG.kinds ? FLAG.kinds.split(',') : null;
const G = path.join(__dirname, '..'), OUT = POS[0] || '.', PRE = POS[1] || 'x', DIST = POS[2] && POS[2] !== '-' ? POS[2] : path.join(G, 'dist');
const VW = +(POS[3] || 1600), VH = +(POS[4] || 900), SECS = +(POS[5] || 90);
fs.mkdirSync(OUT, { recursive: true });
const ks = fs.readFileSync(path.join(G, 'src', 'readkey.ts'), 'utf8').match(/export function hashOf\(key: string\): string \{[\s\S]*?\n\}/)[0].replace(/: string/g, '').replace('export ', ''), hashOf = eval('(' + ks + ')');
const LINES = JSON.parse(fs.readFileSync(path.join(G, 'tools', 'art', 'read-lines.json'), 'utf8')), SAYS = {}; for (const k of Object.keys(LINES)) SAYS['read_' + hashOf(k)] = LINES[k].say;
const flat = (t) => t.toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
  const log = [], count = { cut: 0, voice: 0, tip: 0, held: 0, stale: 0, captions: 0 }, shots = { cut: 0, voice: 0, tip: 0, held: 0, click: 0, stale: 0 }; let bad = 0, click = false, fit = false; const enough = () => !!KINDS && KINDS.every((k) => shots[k] >= (+FLAG.n || 2)); /* round 77 */
  for (const stage of STAGES) for (let tr = 0; tr < (+FLAG.tries || 1) && !(KINDS && enough()); tr++) { /* round 77: --tries plays the stage again until the wanted frames come */
    const p = await b.newPage({ viewport: { width: VW, height: VH } }); p.on('pageerror', (e) => { bad++; console.log('ERROR', e.message); });
    await p.addInitScript(() => { localStorage.setItem('arms-race.intro', '1'); localStorage.setItem('arms-race.film.a_garden', '1'); });
    await p.goto(pathToFileURL(path.join(DIST, 'index.html')).href + '?noblur'); await p.waitForSelector('body.ready');
    await p.evaluate((stage) => { armsrace.begin('arrow', 'normal', 0); armsrace.deepAt(stage, 'soup', false); armsrace.drive(true); }, stage);
    const st = () => p.evaluate(() => { const v = armsrace.dview, purples = armsrace.deep.purples, f = document.getElementById('fit-say'); return { purples, say: v.sayT > 0 ? v.say : '', sayT: +v.sayT.toFixed(2), tipA: +v.tipA.toFixed(2), beat: v.beat?.k ?? '', voice: armsrace.narr.playing || '', waited: v.waited ?? 0, fit: f && f.offsetParent ? f.innerText : '' }; });
    let prev = await st(); const end = Date.now() + SECS * 1000;
    const shoot = async (kind, s, note) => { const f = `${PRE}-${VW}-${kind}-${++shots[kind]}.jpg`; await p.screenshot({ path: path.join(OUT, f), type: 'jpeg', quality: 86 }); log.push({ shot: f, kind, stage, ...s, note }); };
    while (Date.now() < end && !enough()) {
      await p.waitForTimeout(100); const s = await st();
      if (s.say && s.say !== prev.say) { count.captions++;
        if (prev.say && prev.sayT > 0.3 && !s.beat) { count.cut++; if (shots.cut < 3) await shoot('cut', s, `"${prev.say}" had ${prev.sayT} s left when this line replaced it`); }
        const heard = /^read_/.test(s.voice) ? SAYS[s.voice] : ''; if (heard && !flat(s.say).includes(flat(heard).split(' ').slice(0, 3).join(' ')) && !s.beat) { count.voice++; if (shots.voice < 3) await shoot('voice', s, `as these words came up, the narrator was still saying "${heard}", from the line before`); }
        if (/nibbling/.test(s.say) && !click) { click = true; await p.waitForTimeout(300); await shoot('click', await st(), 'the dash prompt'); }
      }
      if (s.say && s.tipA > 0.05) { count.tip++; if (shots.tip < 2 && s.tipA > 0.2) await shoot('tip', s, `the tip at ${Math.round(s.tipA * 100)}% beside the caption`); }
      if (s.waited > prev.waited && (s.say || /^read_/.test(s.voice))) { count.held++; if (shots.held < 3) await shoot('held', s, s.say ? `a second line was asked for while "${s.say}" had ${s.sayT} s left; it waits` : 'a second line was asked for while the narrator was still talking; it waits'); }
      if (s.fit && !fit) { fit = true; await p.waitForTimeout(400); await shoot('click', await st(), 'the fitting screen at a division'); }
      if (stage === 0 && s.purples > prev.purples && /eaten: \d+ of/.test(prev.say)) { count.stale++; await p.waitForTimeout(350); const q = await st(); const was = prev.say.match(/eaten: (\d+) of/)[1]; await shoot('stale', q, `bacterium ${s.purples} was eaten while "${prev.say}" was up; 0.35 s later the line ${q.say === prev.say ? `still says ${was} of 3 (${q.sayT} s left)` : q.say ? 'has given way to another' : 'has gone'}`); }
      prev = s;
    }
    if (stage === 1 && (!KINDS || KINDS.includes('click'))) { /* FORCED, labelled: the dash prompt (the Coleps' own event) and the fitting screen */
      await p.evaluate(() => armsrace.deep.evs.push({ k: 'nibbled' })); for (let i = 0; i < 200; i++) { await p.waitForTimeout(100); const s = await st(); if (/nibbling/.test(s.say)) { await p.waitForTimeout(400); await shoot('click', await st(), 'FORCED: the Coleps\' nibbled event was pushed by the tool, as the pilot did not meet it'); break; } }
      if (!fit) { await p.evaluate(() => { armsrace.drive(false); armsrace.deep.fit = true; }); for (let i = 0; i < 40; i++) { await p.waitForTimeout(100); const s = await st(); if (s.fit) { await p.waitForTimeout(500); await shoot('click', await st(), 'FORCED: the fitting screen was opened by the tool (Deep.fit set), as the pilot did not divide in this run'); break; } } }
    }
    await p.close();
  }
  fs.writeFileSync(path.join(OUT, `${PRE}-${VW}-overlap.json`), JSON.stringify({ count, log }, null, 1));
  console.log(PRE, VW, JSON.stringify(count), 'fit screen', fit, 'dash prompt', click, 'errors', bad); for (const l of log) console.log(' ', l.shot, '|', l.say.slice(0, 70), '|', l.note.slice(0, 110));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
