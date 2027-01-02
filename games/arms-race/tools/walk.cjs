/**
 * Walks the built page in a hidden, muted browser with a real mouse and keyboard, and photographs every screen.
 *   node tools/build.cjs && node tools/walk.cjs [outDir] [parts: run start seas1 seas2 seas3 giants screens fps] [--size=1280x800] [--frame=200: late frames while the editor's wheel, click and Copy are walked, as on a loaded machine]
 */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), { pathToFileURL } = require('url'), { listen, probe } = require('./editprobe.cjs');
const G = path.join(__dirname, '..'), OUT = process.argv[2] || path.join(G, 'notes', 'screens'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ headless: true, executablePath: process.env.WALK_BROWSER || 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const SIZE = (process.argv.find((a) => a.startsWith('--size=')) ?? '--size=1600x900').slice(7).split('x').map(Number) /* round 77 */, bad = [], only = process.argv.slice(3).filter((a) => !a.startsWith('--')), part = async (name, go) => {
    if (only.length && !only.includes(name)) return; const p = await b.newPage({ viewport: { width: SIZE[0], height: SIZE[1] } }); p.on('pageerror', (e) => bad.push(name + ': ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 4).join(' '))); p.on('requestfailed', (r) => { if (!/\/w_|\/e_|\.webm/.test(r.url())) bad.push(name + ': missing ' + r.url().split('/').pop()); }); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND/.test(m.text())) bad.push(name + ': ' + m.text()); });
    await p.addInitScript(() => Object.defineProperty(window, 'speechSynthesis', {value:{speak(){}, cancel(){}, getVoices(){return []}}}));
    await p.addInitScript(listen);
    await p.goto(pathToFileURL(path.join(G, 'dist/index.html')).href + '?mute&noblur'); await p.waitForSelector('body.ready'); await p.waitForTimeout(2500);
    const shot = async (n) => { await p.screenshot({ path: path.join(OUT, n + '.jpg'), quality: 84, type: 'jpeg' }); console.log('shot', n); };
    const state = () => p.evaluate(() => { const s = armsrace.sim; return { mode: armsrace.mode, tier: s.tier, growth: s.growth, dna: s.dna, hp: s.me.hp, x: s.me.x | 0, y: s.me.y | 0, gen: s.gen, deaths: s.deaths, npcs: s.npcs.length, food: s.food.length }; });
    try { await go(p, shot, state); } catch (e) { bad.push(name + ' stopped: ' + e.message.slice(0, 500)); } await p.close();
  };
  const hatched = (p) => p.evaluate(async () => { armsrace.begin('arrow', 'normal'); armsrace.set.cards = false; const s = armsrace.sim; document.getElementById('era').style.display = 'none'; s.dna += 90; ['eye', 'spine', 'plate', 'flaps', 'feeler', 'gill'].forEach((k) => s.parts.add(k)); s.hatch(armsrace.design()); });
  /* Round 37 (Collins: "plays through the crossings instead of building a fresh body for each sea"): one line, played by the bot from the
     first egg, through every crossing it makes. Shot at each crossing (the banner names the sea's mark, the body before beside you) and in
     each sea it reaches. The body it had in each sea is kept, so the per-sea shots below show the played animal, not a fresh design. */
  const LINE = path.join(OUT, 'line.json'), lineage = { bodies: {}, marks: [] };
  /* Round 69 (R67b): the end screens come from these played lines, not from a game jumped to the last sea: 'line' plays free on through
     the shore (40-cambrian-end) to the last sea (43-end); 'linerun' is a counted run on the gentle rung, played by the same bot to its grave
     (65-won, or 62-extinct-played if its eggs run out). */
  const line = (counted) => async (p, shot) => {
    const ev = (f, a) => p.evaluate(f, a), st = () => ev(() => { const s = armsrace.sim; return { mode: armsrace.mode, tier: s.tier, fork: !!s.fork, cross: s.crossT, time: s.time | 0, gen: s.gen, key: s.T.key, hue: s.me.g.hue, gift: s.me.g.gift ?? [], mark: s.mark && { what: s.mark.what, why: s.mark.why } }; });
    await ev((c) => { armsrace.begin('arrow', 'normal', c ? 0 : -1); armsrace.set.cards = false; }, counted); const t0 = Date.now(), since = {}; let shotTier = -1;
    const keep = async (t) => { if (counted) return; lineage.bodies[t] = await ev(() => armsrace.clone(armsrace.sim.me.g)); fs.writeFileSync(LINE, JSON.stringify(lineage)); };
    while (Date.now() - t0 < 75 * 60e3) {
      const s = await ev(() => { const q = armsrace.sim; for (let i = 0; i < 20 && armsrace.mode === 'play' && !q.fork; i++) armsrace.step(30, true, true); return armsrace.mode; });
      const now = await st(); if (!counted && now.tier !== shotTier && now.mode === 'play' && !now.fork && now.time > (since[now.tier] ??= now.time) + 20) { shotTier = now.tier; await p.waitForTimeout(700); await ev(() => armsrace.quiet()); await p.waitForTimeout(120); const n = `L${String(now.tier).padStart(2, '0')}-${now.key}`; await shot(n); const w = await ev(() => armsrace.where()), half = Math.max(170, Math.min(420, w.len * 1.3)); await p.screenshot({ path: path.join(OUT, n + '-close.jpg'), quality: 88, type: 'jpeg', clip: { x: Math.max(0, Math.min(1600 - half * 2, w.x - half)), y: Math.max(0, Math.min(900 - half * 1.25, w.y - half * 0.62)), width: half * 2, height: half * 1.25 } }); await keep(now.tier); console.log(JSON.stringify(now)); }
      if (now.fork && now.mode === 'play') { await p.waitForTimeout(1100); await ev(() => armsrace.quiet()); await p.waitForTimeout(120); if (!counted) await shot(`L${String(now.tier).padStart(2, '0')}-crossing`); lineage.marks.push({ tier: now.tier, ...now.mark, gift: now.gift, hue: now.hue }); await p.waitForFunction(() => armsrace.mode !== 'play' || !armsrace.sim.fork, null, { timeout: 15000 }); continue; }
      if (s === 'fork') { await p.waitForTimeout(1300); const ft = await ev(() => armsrace.sim.tier); if (!counted) await shot(`L${String(ft).padStart(2, '0')}-chose`); /* round 38: what the sea chose, over the ways on */ await ev(() => { const w = [...document.querySelectorAll('.way')]; w[Math.floor(Math.random() * w.length)].click(); }); await p.waitForTimeout(500); continue; }
      if (s === 'film') { await ev(() => document.getElementById('film').dispatchEvent(new PointerEvent('pointerdown'))); await p.waitForTimeout(400); continue; }
      if (s === 'age') { await ev(() => document.getElementById('ag-go').click()); await p.waitForTimeout(300); continue; }
      if (s === 'ask') { await ev(() => document.getElementById('a-no').click()); continue; }
      if (s === 'draft') { await ev(() => document.querySelector('.pick')?.click()); continue; }
      if (s === 'end') { await p.waitForTimeout(1500); const last = await ev(() => document.getElementById('e-head').textContent !== 'The shore'); await shot((last ? '43-end' : '40-cambrian-end') + (counted ? '-counted' : '')); /* round 70: the counted run's shore had overwritten the free line's */ if (last) break; await ev(() => document.getElementById('e-on').click()); await p.waitForTimeout(600); continue; }
      if (s === 'grave') { await p.waitForTimeout(3000); const won = await ev(() => armsrace.meta.wins > 0); await shot(won ? '65-won' : '62-extinct-played'); break; }
      if (s !== 'play') { await ev(() => armsrace.show('play')); }
      if (now.tier >= 10 && now.time > 60 * 120) break;
    }
    const fin = await st(); console.log(counted ? 'counted line ended' : 'line ended', JSON.stringify(await ev(() => { const s = armsrace.sim; return { tier: s.tier, kills: s.kills, deaths: s.deaths, min: Math.round(s.time / 60), gen: s.gen }; }))); if (counted) return; lineage.end = fin; fs.writeFileSync(LINE, JSON.stringify(lineage, null, 1)); console.log('line ended', JSON.stringify(lineage.end), 'marks', JSON.stringify(lineage.marks));
  };
  // Both attackers share a synthetic species ID. Force their bites even on a fresh save.
  await part('relict', async (p, shot) => {
    await p.evaluate(() => { armsrace.begin('arrow', 'normal', 0); armsrace.set.cards = false; });
    await p.waitForFunction(() => {
      if (armsrace.mode === 'draft') document.querySelector('.pick')?.click();
      if (armsrace.mode === 'film') document.getElementById('film').dispatchEvent(new PointerEvent('pointerdown'));
      if (armsrace.mode === 'age') document.getElementById('ag-go').click();
      return armsrace.mode === 'play';
    });
    await p.waitForTimeout(800);
    await p.evaluate(() => {
      const a = armsrace, s = a.sim, me = s.me;
      s.npcs = []; s.run.muts = []; s.tally(); s.run.owed = [];
      s.run.relict = { g: a.clone(me.g), tier: s.tier, muts: ['warn'], name: 'The lost line', by: 'Hurdia', gens: 5, level: 1, min: 9 };
      s.run.relict.g.hue = 150;
      a.scene.snap(s); s.haunt(s.run.relict); s.rivals(1);
      a.quiet(); s.zoomLeft = 1;
      const render = a.scene.attacker, portraits = new Map();
      a.scene.attacker = function(g, sib) {
        const portrait = render.call(this, g, sib);
        portraits.set(portrait, g);
        return portrait;
      };
      for (const n of [s.npcs.find(o => o.sib), s.npcs.find(o => o.g && !o.sib)]) {
        n.x = me.x + (n.sib ? -220 : 220); n.y = me.y; n.a = n.sib ? 0 : Math.PI; s.lay(n);
        me.hurt = 0; s.hurt(me, 2, n.b.name, me.x, me.y, false, n); a.step(1);
        const f = a.scene.fx.filter(f => f.kind === 'text' && f.text.startsWith('\u2212')).pop();
        if (!f) throw Error('No damage indicator for ' + n.b.name);
        if (!(f.pic instanceof HTMLCanvasElement) || portraits.get(f.pic) !== n.g)
          throw Error('Wrong damage portrait for ' + n.b.name);
      }
      a.scene.attacker = render;
    });
    await p.waitForTimeout(180); await shot('relict-bites');
  });
  if (!only.length || only.includes('line') || only.includes('linerun')) { await part('line', line(false)); await part('linerun', line(true)); } /* one after the other: a page behind another does not animate, and a crossing waits on its animation */ else if (fs.existsSync(LINE)) Object.assign(lineage, JSON.parse(fs.readFileSync(LINE, 'utf8')));
  /** The body the played line had in sea t (or the nearest one before it); null if no line was played. */
  const played = (t) => { const ks = Object.keys(lineage.bodies).map(Number).filter((k) => k <= t).sort((a, b) => b - a); return ks.length ? lineage.bodies[ks[0]] : null; };
  // Every sea, with a grown body, played by the bot for a while: the played line's body where there is one.
  const seas = (from, to) => async (p, shot, state) => {
    await hatched(p); const all = await p.evaluate(() => armsrace.SITES.flatMap((p, t) => p.map((_, i) => [t, i])));
    for (const [t, site] of all.slice(from, to)) {
    await p.evaluate(async ([t, site, pg]) => { const s = armsrace.sim.save(); s.tier = t; s.sites = armsrace.SITES.map(() => 0); s.sites[t] = site; s.giant = armsrace.SITES[t][site].giants[0]; s.answers = site ? { shell: 2, thorn: 2, toxin: 2 } : {}; s.growth = 30 + t * 10; s.dna = 40 + t * 45; s.gen = 2 + t * 2; await armsrace.load(s); const q = armsrace.sim; ['grasp', 'eye', 'spine', 'plate', 'flaps', 'feeler', 'gill', 'cone', 'shock', 'venom', 'siphon', 'probo', 'comb', 'tail', 'lateral', 'paddle', 'helmet', 'chamber'].slice(0, 5 + t * 2).forEach((k) => q.parts.add(k)); q.dna = 400; const g = pg ? armsrace.clone(pg) : armsrace.design(); q.hatch(g); q.dna = 60; q.banked = 30; armsrace.step(60 * 14, true); armsrace.quiet(); }, [t, site, played(t)]);
    await p.waitForTimeout(900); await p.evaluate(() => armsrace.quiet()); await p.waitForTimeout(120); await shot(`s${String(t).padStart(2, '0')}${'abc'[site]}-${await p.evaluate(() => armsrace.sim.T.key)}`); if (await p.evaluate(() => armsrace.mode === 'fork')) await p.evaluate(() => document.querySelector('.way').click()); else if (await p.evaluate(() => armsrace.mode !== 'play')) await p.evaluate(() => armsrace.show('play')); console.log(JSON.stringify(await state()));
  }
  };
  // A counted run, from the first choice to the fossil record, by mouse where a player uses the mouse.
  const counted = async (p, shot, state) => {
    const ev = (f, a) => p.evaluate(f, a), need = (ok, t) => { if (!ok) bad.push('run: ' + t); };
    const mode = async (target) => {
      const until = Date.now() + 15000;
      while (Date.now() < until) {
        const current = await ev(() => armsrace.mode);
        if (current === target) return;
        if (target !== 'film' && target !== 'age' && current === 'film') await p.click('#film');
        else if (target !== 'film' && target !== 'age' && current === 'age') await p.click('#ag-go');
        else if (target === 'play' && current === 'draft') await p.locator('.pick').first().click();
        else if (target === 'play' && current === 'ask') await p.click('#a-no');
        else if (current === 'event') {
          await p.waitForTimeout(400); // Arrival cards ignore input for the first 350 ms.
          const pick = p.locator('#ev-box .rpk:enabled').first();
          console.log('arrival', await pick.locator('b').innerText());
          await pick.click();
          if (await ev(() => armsrace.mode === 'event' || armsrace.sim.run.arrive !== undefined)) throw new Error('arrival choice did not resolve');
        } else if (current === 'shed') {
          const before = await ev(() => armsrace.sim.sheds.length);
          for (const card of await p.locator('#sh-picks button:enabled').all()) {
            await card.click();
            if (await p.isDisabled('#sh-go')) continue; // Some parts do not fit this body.
            const part = await card.getAttribute('data-k');
            await p.click('#sh-go');
            if (!await ev(([i, k]) => !armsrace.sim.shed && armsrace.sim.sheds[i] === k, [before, part])) throw new Error('moult did not grow ' + part);
            console.log('grew', part, 'in tier', await ev(() => armsrace.sim.tier));
            break;
          }
          if (await ev(() => armsrace.mode === 'shed')) throw new Error('no offered part fits');
        } else await p.waitForTimeout(100);
      }
      throw new Error('waited for ' + target + ', still ' + JSON.stringify(await state()));
    };
    await ev(() => { armsrace.set.cards = false; armsrace.meta.deep = 1; /* round 38: the trip to the past at 50 DNA is walked by tools/deep.cjs */ }); await p.click('#t-new'); await p.click('#hub-new') /* round 165: the stage's own front end */; await p.waitForTimeout(800); await shot('50-start-counted'); await p.click('#s-less'); need((await p.textContent('#s-level')) === 'Gentle', 'the ladder does not step down'); await p.click('#s-more'); need(await p.isDisabled('#s-more'), 'the ladder is open too high'); await p.click('#s-free'); need(await p.isVisible('#s-easy'), 'the endless game lost its three settings'); await p.click('#s-run');
    await p.fill('#s-code', 'MOULT'); await p.click('.plan[data-p=radio]'); await p.click('#s-go'); await mode('draft'); await p.waitForTimeout(900); await shot('51-birth'); const k = await p.locator('.pick').first().getAttribute('data-m'); await p.locator('.pick').first().click(); await mode('play'); need(await ev((k) => armsrace.sim.run.muts[0] === k, k), 'the card did not give its mutation');
    await p.waitForTimeout(600); need((await p.locator('#h-eggs img:not(.gone)').count()) === (k === 'eggs' ? 4 : 3), 'egg count does not match the birth mutation'); await p.evaluate(() => document.querySelectorAll('.go').forEach((e) => e.classList.remove('go'))); await shot('52-eggs');
    // Outgrow a sea: a mutation, then two or three ways on, each with its weather.
    await ev(() => { const s = armsrace.sim; s.run.muts = ['pack']; s.run.owed = []; s.tally(); s.dealT = 0; armsrace.step(2); s.gain(400, true); }); await mode('draft'); await ev(() => { armsrace.sim.run.draft.picks = ['clutch', 'ghost', 'ram']; armsrace.drafting(); }); await p.waitForTimeout(900); await shot('53-draft-pair'); await p.keyboard.press('Escape'); await mode('pause'); await p.waitForTimeout(200); await p.keyboard.press('Escape'); await mode('draft'); await p.waitForTimeout(600);
    await p.click('.pick[data-m=clutch]'); await mode('fork'); need(await ev(() => armsrace.sim.pair('swarm')), 'two halves do not make a pair'); await p.waitForTimeout(900); await ev(() => { armsrace.sim.fork.forEach((w, i) => { w.cond = ['old', 'feast', 'night'][i]; }); armsrace.choose(); }); await p.waitForTimeout(900); await shot('54-ways');
    // Take a stop with an arrival card. Play briefly resumes before the card opens.
    const stop = await ev(() => armsrace.sim.fork.find(w => ['danger', 'strange', 'bought'].includes(armsrace.sim.run.map.nodes[w.node].kind))?.node);
    if (stop === undefined) throw new Error('seed has no arrival card at the first fork');
    await p.click('.way[data-n="' + stop + '"]');
    await mode('event'); await mode('play'); need((await state()).tier === 1, 'the way on does not lead on');
    // What mutations do to a body.
    const looks = [['spite', 'jaw'], ['sun', 'fat'], ['warn', 'reach'], ['hot', 'static'], ['ghost', 'ink'], ['thick', 'giant', 'toxin']];
    await ev(async (looks) => { const s = armsrace.sim; s.tier = 4; s.sites[4] = 0; s.run.conds[4] = 'calm'; s.zoomLeft = 1; s.quiet = 99; await armsrace.art([]); ['grasp', 'eye', 'spine', 'flaps', 'tail', 'gill', 'feeler'].forEach((k) => s.parts.add(k)); s.dna = 300; s.hatch(armsrace.design()); s.run.muts = looks.flat(); s.tally(); s.growth = s.need / 2; s.me = s.body(s.me.g, 0, 300, 120); s.npcs = []; s.populate(true); s.npcs = s.npcs.filter((n) => !n.b.hunts); s.populateFood(true); s.me.hurt = 99; armsrace.scene.snap(s); }, looks);
    // At half growth the simulation deals the moult. Commit a fitting part before the gallery.
    await mode('shed'); await mode('play'); await p.waitForTimeout(900);
    await ev(() => { const c = document.createElement('canvas'); c.id = 'looks'; c.width = 1600; c.height = 900; c.style.cssText = 'position:fixed;inset:0;z-index:99;background:#0d3a40'; document.body.append(c); });
    await ev((looks) => armsrace.gallery(document.getElementById('looks'), looks), looks); await shot('55-looks'); await ev(() => document.getElementById('looks').remove()); await ev(() => { document.getElementById('era').classList.remove('go'); document.querySelectorAll('.toast').forEach((e) => e.remove()); armsrace.sim.me.hurt = 0; }); await p.waitForTimeout(300); await shot('56-many');
    await mode('play'); await p.keyboard.press('Escape'); await mode('pause'); await p.waitForTimeout(300); await shot('57-pause'); await p.keyboard.press('Escape'); await mode('play');
    // A lost line comes back, and is eaten.
    await ev(() => { const s = armsrace.sim; s.run.muts = ['spite']; s.tally(); s.run.relict = { g: armsrace.clone(s.me.g), tier: 4, muts: ['warn', 'ram', 'hot'], name: 'Ottoia the unlucky', by: 'Hurdia', gens: 5, level: 1, min: 9 }; s.run.relict.g.hue = 90; armsrace.scene.snap(s); s.haunt(s.run.relict); const n = s.npcs.find((n) => n.g); n.x = s.me.x + 330; n.y = s.me.y - 60; n.a = Math.PI; s.lay(n); s.me.hurt = 9; }); await p.waitForTimeout(700); await shot('58-lost-line');
    await ev(() => { const s = armsrace.sim, n = s.npcs.find((n) => n.g); s.harm(n, 999, true, 0); }); await mode('draft'); need((await ev(() => armsrace.sim.run.draft.picks.slice(0, 3).join())) === 'warn,ram,hot', 'eating a lost line does not offer what it was'); await p.waitForTimeout(900); await shot('59-inherit'); await p.waitForTimeout(400); await p.locator('#d-pass').click(); await mode('play');
    // Leave and come back: the run is still there.
    await p.keyboard.press('Escape'); await p.click('#p-quit'); await p.waitForTimeout(400); need(await p.isVisible('#t-go'), 'no run to go on with'); await shot('60-title-run'); await p.click('#t-go'); await mode('play'); need(await ev(() => armsrace.sim.run.muts[0] === 'spite' && armsrace.sim.tier === 4), 'the run came back changed');
    // Let the live loop process each death and hatch the next egg. The epilogue
    // plays over the sea (still in play mode) before either grave opens.
    const grave = async () => {
      await p.waitForFunction(() => armsrace.reel.on || armsrace.mode === 'grave', null, { timeout: 15000 });
      if (await ev(() => armsrace.reel.on)) await p.keyboard.press('Space');
      await mode('grave');
    };
    const eggs = await ev(() => armsrace.sim.run.eggs);
    for (let left = eggs; left >= 0; left--) {
      await p.waitForFunction(() => {
        const s = armsrace.sim;
        return armsrace.mode === 'play' && !armsrace.replayNow() && s.me.alive && s.deadT <= 0 && s.zoomLeft >= 1;
      }, null, { timeout: 15000 });
      await ev(left => {
        const s = armsrace.sim;
        s.me.hurt = 0; s.me.hp = 0.1;
        s.hurt(s.me, 5, 'Amplectobelua', s.me.x + 20, s.me.y, false);
        if (!s.evs.some(e => e.k === 'die') || (left ? s.run.eggs !== left - 1 || s.run.over :
            s.run.over !== 'lost' || !s.evs.some(e => e.k === 'extinct'))) throw Error('Death failed with ' + left + ' eggs');
      }, left);
      if (left === eggs - 1) { await p.waitForTimeout(250); await shot('61-death'); }
    }
    await grave(); await p.waitForTimeout(3000); await shot('62-extinct'); need(await ev(() => !localStorage.getItem('arms-race.run') && armsrace.meta.lines.length === 1 && armsrace.meta.feats.includes('extinct')), 'the lost line was not written down'); await p.click('#g-lines'); await p.waitForTimeout(1200); await shot('63-collection'); await ev(() => { document.querySelector('#n-list h3:last-of-type').scrollIntoView(); }); await p.waitForTimeout(300); await shot('64-lost-lines'); await p.click('#n-back'); await mode('grave'); await p.click('#g-again'); await mode('draft'); need(await ev(() => armsrace.sim.run.relict && armsrace.sim.run.open.includes('throes') && armsrace.sim.run.eggs === 3), 'the next line does not know what the last one found');
    // And a line that makes it.
    await p.waitForTimeout(500); await p.locator('.pick').first().click(); await mode('play'); await ev(() => { const s = armsrace.sim; s.tier = 10; s.sites[10] = 0; s.run.conds[10] = 'calm'; s.zoomLeft = 1; s.run.muts = ['ghost', 'still', 'hot', 'blood', 'twin', 'tail']; s.tally(); s.shore = true; s.me.y = -1460; s.me.x = 0; }); await mode('film'); await p.waitForTimeout(300); await p.keyboard.press('Space'); await grave(); await p.waitForTimeout(3000); /* round 69: 65-won is the played counted line's */ const result = await ev(() => ({ wins: armsrace.meta.wins, top: armsrace.meta.top }));
    console.log('counted ending', result);
    need(result.top === 2 && result.wins === 1, 'winning does not open the ladder');
  };
  await Promise.all([part('run', counted), part('seas1', seas(1, 9)), part('seas2', seas(9, 17)), part('seas3', seas(17, 25)), part('start', async (p, shot, state) => {
  await shot('01-title');
  await p.click('#t-new'); await p.click('#hub-new') /* round 165: the stage's own front end */; await p.waitForTimeout(400); await p.click('#s-free'); await p.waitForTimeout(500); await shot('02-start'); await p.click('.plan[data-p=mandi]'); await p.waitForTimeout(500); await shot('02b-start-omnivore');
  await p.click('.plan[data-p=arrow]'); await p.click('#s-go'); await p.waitForFunction(() => armsrace.mode === 'play'); await p.waitForTimeout(1500); await shot('03-era');
  // Swim by hand: the mouse leads, a click dashes.
  const a = await state(); await p.mouse.move(1300, 350); await p.waitForTimeout(1500); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(1500); const z = await state(); console.log('swam', a.x, a.y, '->', z.x, z.y); if (Math.hypot(z.x - a.x, z.y - a.y) < 100) bad.push('the mouse does not steer');
  await p.mouse.move(500, 500); await p.waitForTimeout(2500);
  await shot('04-garden');
  // The swim can earn the first spotlight. Further kills during its cooldown
  // only get toasts, so keep that discovery even if its replay is still running.
  const prey = await p.evaluate(() => {
    const s = armsrace.sim;
    const first = Object.keys(s.log)[0];
    if (first) return { id: first, source: 'swim' };
    const n = s.npcs.find(n => n.hp > 0 && !n.apex && !n.sib && !n.g && !s.log[n.b.id] && !armsrace.book[n.b.id]);
    if (!n || !armsrace.set.cards) throw Error('Garden needs an undiscovered animal and enabled cards');
    n.x = s.me.x + 60; n.y = s.me.y;
    s.harm(n, n.hp, true, 0);
    if (!s.evs.some(e => e.k === 'log' && e.b.id === n.b.id)) throw Error('No first kill event for ' + n.b.name);
    return { id: n.b.id, source: 'scripted bite' };
  });
  try {
    await p.waitForFunction(() => armsrace.mode === 'card', null, { timeout: 30000 });
  } catch (e) {
    const status = await p.evaluate(() => ({ mode: armsrace.mode, shot: armsrace.scene.shot?.k,
      replay: armsrace.replayWhy(), moment: armsrace.momentNow, time: armsrace.sim.time }));
    throw Error('Waiting for ' + prey.id + ' after ' + prey.source + ' ' + JSON.stringify(status) + ': ' + e.message);
  }
  const name = await p.textContent('#c-text h2');
  if (!await p.evaluate(([id, name]) => armsrace.sim.log[id] > 0 && armsrace.book[id] > 0 &&
      armsrace.BEAST[id].name === name, [prey.id, name])) throw Error('Expected first kill ' + prey.id + ', saw ' + name);
  console.log('Garden first kill', name, 'from', prey.source);
  await p.waitForTimeout(900); await shot('04b-first-kill');
  // Turn off further cards with the discovery's own control before calling.
  await p.evaluate(() => document.querySelector('#c-stop').click());
  await p.keyboard.press('Space'); await p.waitForFunction(() => armsrace.mode === 'play', null, { timeout: 3000 });
  await p.evaluate(() => { const s = armsrace.sim; armsrace.set.cards = false; s.dna += 90; ['eye', 'spine', 'plate', 'flaps', 'feeler', 'gill'].forEach((k) => s.parts.add(k)); });
  await p.keyboard.press('KeyE'); await p.waitForTimeout(700); await shot('05-call');
  await p.evaluate(() => { const s = armsrace.sim; s.mate.x = s.me.x + 60; s.mate.y = s.me.y; }); await p.waitForFunction(() => armsrace.mode === 'edit', null, { timeout: 20000 }); await p.waitForTimeout(700); await shot('06a-first-change'); await p.waitForTimeout(2200); await shot('06-editor');
  // Drag parts on by hand, at the places the editor itself says they go.
  const ed = (f, arg) => p.evaluate(f, arg), at = (s, side) => ed(([s, side]) => { const E = armsrace.editor, { cx, cy, L, U } = E.geo(); return { x: cx - L / 2 + s * L, y: cy + side * U * 0.1 }; }, [s, side]);
  let late = false; const drag = async (k, s, side) => { const r = await p.locator(`.card[data-k=${k}]`).boundingBox(), q = await at(s, side); await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await p.mouse.down(); await p.mouse.move(700, 500, { steps: 5 }); await p.mouse.move(q.x, q.y, { steps: 5 }); await p.waitForTimeout(80); if (k === 'plate' && !late) await shot('06b-dragging'); await p.mouse.up(); };
  const count = () => ed(() => armsrace.editor.g.parts.length), n0 = await count(); for (const [k, s, side] of [['eye', 0.82, -1], ['spine', 0.35, -1], ['plate', 0.6, 1]]) await drag(k, s, side);
  const n = await count(); console.log('parts', n0, '->', n); if (n !== n0 + 3) bad.push('dragging parts on failed: ' + n); await p.waitForTimeout(250); await shot('07-editor-built');
  // Wheel = size, click = the little bar, Copy = another one, the dots = shape.
  const spot = (k) => ed((k) => { const E = armsrace.editor, i = E.g.parts.findIndex((q) => q.k === k), o = E.pos(E.g.parts[i]); return { x: o.x, y: o.y, size: E.g.parts[i].size }; }, k);
  /* Jan 2 2027: a wheel reaches the page with a frame, and sizing a part moves its neighbours. On a loaded machine the old fixed 120 ms read the eye too soon and the spine before it moved, then clicked empty water. So each action is seen to land before the next place is read. */
  const LATE = +(process.argv.find((a) => a.startsWith('--frame=')) ?? '--frame=0').slice(8);
  if (LATE) await ed((ms) => { const E = armsrace.editor, d = E.draw; E.draw = function (dt) { const t = performance.now(); while (performance.now() - t < ms); return d.call(this, dt); }; }, LATE);
  const lands = (f, arg) => p.waitForFunction(f, arg, { timeout: 10000 }).then(() => true, () => false), sized = (k, n) => lands(([k, n]) => armsrace.editor.g.parts.find((q) => q.k === k)?.size === n, [k, n]);
  let q = await spot('eye'); await p.mouse.move(q.x, q.y); await p.mouse.wheel(0, -100); if (!await sized('eye', 2)) { bad.push('the wheel does not size a part'); console.log('MISS wheel', JSON.stringify(await probe(p, 'eye'))); }
  /* The wheel works on the part just clicked, with the mouse held still: it sized its neighbour in the list. The plate has room to grow. */
  q = await spot('plate'); await p.mouse.move(q.x, q.y); await p.mouse.down(); await p.mouse.up(); await lands(() => armsrace.editor.g.parts[armsrace.editor.sel]?.k === 'plate'); await p.mouse.wheel(0, -100);
  if (await sized('plate', 2)) { await p.click('#tb-less'); await sized('plate', 1); } else { bad.push('the wheel does not size the part just clicked'); console.log('MISS wheel after click', JSON.stringify(await probe(p, 'plate'))); }
  q = await spot('spine'); await p.mouse.move(q.x, q.y); await p.mouse.down(); await p.mouse.up(); await lands(() => armsrace.editor.g.parts[armsrace.editor.sel]?.k === 'spine');
  await p.click('#tb-copy', { timeout: 10000 }).catch(async (e) => { console.log('MISS copy', JSON.stringify(await probe(p, 'spine'))); await shot('07b-miss'); throw e; }); if (!await lands((n) => armsrace.editor.g.parts.length === n, n + 1)) bad.push('Copy did not add one'); if (LATE) await ed(() => { delete armsrace.editor.draw; }); await shot('07b-toolbar');
  const h = await ed(() => { const E = armsrace.editor, { cx, cy, L } = E.geo(); return { x: E.hx(2, cx, L), y: cy }; }); await p.mouse.move(h.x, h.y + 4); await p.mouse.down(); await p.mouse.move(h.x, h.y + 60, { steps: 5 }); await p.mouse.up(); const r = await ed(() => { const r = armsrace.editor.ruler(); return { x: r.b, y: r.y }; }); await p.mouse.move(r.x, r.y); await p.mouse.down(); await p.mouse.move(r.x + 45, r.y, { steps: 5 }); await p.mouse.up();
  const sh = await ed(() => ({ len: armsrace.editor.g.len, girth: armsrace.editor.g.girth })); console.log('shape', JSON.stringify(sh)); if (sh.girth[2] <= 1.1 || sh.len <= 1) bad.push('the shape handles do nothing'); await p.waitForTimeout(150); await shot('07c-shaped');
  q = await spot('plate'); const m = await count(); await p.mouse.move(q.x, q.y); await p.mouse.down(); await p.mouse.move(q.x, 60, { steps: 5 }); await p.mouse.up(); if (await count() !== m - 1) bad.push('pulling a part off failed');
  await p.click('#ed-go'); await p.waitForTimeout(1200); await shot('08-hatched');
  await p.waitForFunction(() => armsrace.mode === 'play', null, { timeout: 9000 }); await p.evaluate(() => { const s = armsrace.sim; s.tier = 3; s.dna += 300; ['plate', 'valve'].forEach((k) => s.parts.add(k)); }); await p.keyboard.press('KeyE'); await p.evaluate(() => { const s = armsrace.sim; s.mate.x = s.me.x + 60; s.mate.y = s.me.y; }); await p.waitForFunction(() => armsrace.mode === 'edit', null, { timeout: 20000 }); late = true; await p.waitForTimeout(2600); await drag('plate', 0.6, 1); await p.waitForTimeout(300);
  // Round 30, rival parts, one age in (no pair is complete in the first age): a plate goes on, then the hinged shell card names the plate it rules out; held over the body the plate is gone and the warning says so; dropped, the plate is off and its DNA back.
  { const card = await p.locator('.card[data-k=valve]').boundingBox(); await p.mouse.move(card.x + card.width / 2, card.y + card.height / 2); await p.waitForTimeout(250); await shot('07d-rival-card');
    const info = await p.evaluate(() => document.getElementById('ed-info').textContent); if (!/sclerite plate/i.test(info)) bad.push('the hinged shell card does not name the plate it takes off: ' + info.slice(0, 120));
    const left = await ed(() => armsrace.editor.left()), was = await count(), to = await at(0.45, 1); await p.mouse.down(); await p.mouse.move(700, 500, { steps: 5 }); await p.mouse.move(to.x, to.y, { steps: 5 }); await p.waitForTimeout(250); await shot('07e-rival-held');
    const warn = await p.evaluate(() => document.getElementById('ed-warn').textContent); if (!/plate comes off/i.test(warn)) bad.push('holding the hinged shell over the body does not warn about the plate: ' + warn);
    await p.mouse.up(); await p.waitForTimeout(250); await shot('07f-rival-dropped');
    const after = await ed(() => ({ ks: armsrace.editor.g.parts.map((q) => q.k), left: armsrace.editor.left() })); if (after.ks.includes('plate') || !after.ks.includes('valve') || await count() !== was) bad.push('the hinged shell did not take the plate\'s place: ' + after.ks.join());
    if (!(after.left > left - 35)) bad.push('the plate\'s DNA did not come back: ' + left + ' -> ' + after.left); }
  // Round 31, the sea's answer seen: the sea has answered (shells), so the hatch shows it in the water: a banner and marked shelled prey near you.
  await p.evaluate(() => { const s = armsrace.sim; s.owedAnswer = 'shell'; s.shownAnswer = -1; }); await p.click('#ed-go'); await p.waitForTimeout(1300); await shot('08b-sea-answers');
  { const r = await p.evaluate(() => ({ b: document.getElementById('banner').textContent, n: armsrace.sim.npcs.filter((n) => n.marked && n.wears.shell).length, d: armsrace.sim.npcs.filter((n) => n.marked).map((n) => [Math.round(n.x - armsrace.sim.me.x), Math.round(n.y - armsrace.sim.me.y), n.b.id, n.state, Math.round(n.len)]), z: armsrace.sim.zoomLeft, me: [Math.round(armsrace.sim.me.x), Math.round(armsrace.sim.me.y)], ev: armsrace.sim.npcs.filter((n) => n.marked).map((n) => Math.round(n.y)) })); console.log('answer', JSON.stringify(r)); if (!/sea answers/i.test(r.b) || r.n < 2) bad.push('the sea\'s answer was not shown: ' + JSON.stringify(r)); }
  await p.waitForTimeout(2600); await shot('08c-sea-answers-later');
  // Every part, close up, on three bodies.
  const sets = { radio: [['hooks', 1, 0, 2], ['flagellum', 0, 0, 2], ['cilia', 0.25, 1, 2], ['bristle', 0.5, 1, 2], ['leg', 0.72, 1, 2], ['spot', 0.88, -1, 2], ['hairs', 0.7, -1, 2], ['slime', 0.5, -1, 2], ['pigment', 0.3, -1, 2]], trilo: [['mandible', 1, 0, 2], ['tail', 0, 0, 2], ['eye', 0.85, -1, 2], ['lens', 0.7, -1, 2], ['plate', 0.5, -1, 2], ['spine', 0.25, -1, 2], ['gnath', 0.85, 1, 2], ['flaps', 0.55, 1, 2], ['siphon', 0.2, 1, 2]], moll: [['grasp', 1, 0, 2], ['feeler', 0.9, -1, 2], ['ribbon', 0.45, -1, 3], ['venom', 0.1, -1, 1], ['gut', 0.5, 1, 2], ['heart', 0.75, 1, 2], ['gill', 0.2, 1, 1]], arrow: [['tentacle', 1, 0, 2], ['stalk', 0.86, -1, 2], ['lateral', 0.6, -1, 2], ['chamber', 0.4, -1, 2], ['glow', 0.2, -1, 2], ['pouch', 0.55, 1, 2], ['paddle', 0.3, 1, 2], ['tail', 0, 0, 2]], chord: [['helmet', 1, 0, 2], ['shears', 0.85, 1, 2], ['enroll', 0.5, -1, 2], ['ink', 0.2, 1, 2], ['paddle', 0.5, 1, 1], ['chamber', 0.25, -1, 1]], mandi: [['pincer', 1, 0, 2], ['helmet', 0.8, -1, 2], ['stalk', 0.6, -1, 1], ['tentacle', 0.9, 1, 1], ['enroll', 0.35, -1, 1], ['glow', 0.5, 1, 1]], lobo: [['comb', 1, 0, 2], ['cone', 0.85, 1, 2], ['rasp', 0.6, 1, 2], ['shock', 0.3, -1, 2], ['probo', 0.7, -1, 2], ['spine', 0.5, -1, 4], ['pore', 0.35, 1, 2]] };
  for (const [plan, set] of Object.entries(sets)) { await p.evaluate(([plan, set]) => { const E = armsrace.editor, s = armsrace.sim, g = armsrace.clone(s.me.g); g.plan = plan; delete g.first; s.tier = 5; g.len = 1; g.girth = [1, 1, 1, 1, 1]; g.parts = set.map(([k, s, side, size]) => ({ k, s, side, size, rot: 0 })); E.begin(s, () => {}); E.g = g; E.morph = 0; E.refresh(); let t = 0; const f = () => { if (t++ < 30) { E.draw(0.016); requestAnimationFrame(f); } }; document.getElementById('hud').hidden = true; f(); }, [plan, set]); await p.waitForTimeout(700); await shot('09-parts-' + plan); await p.evaluate(() => armsrace.editor.close()); }
  }), part('giants', async (p, shot, state) => { await hatched(p);
  await p.evaluate(() => { armsrace.sim.dna = 206; armsrace.show('play'); armsrace.step(3); });
  await p.waitForTimeout(300);
  const advice = await p.locator('#h-next').textContent();
  if (!/build next|growth spurt|call a mate/.test(advice)) bad.push('no DNA action: ' + advice);
  await shot('19-dna-action');
  // A choice of two seas: made with the mouse.
  await p.evaluate(() => { const s = armsrace.sim; s.tier = 4; s.sites[4] = 0; s.growth = s.need - 1; armsrace.step(3); s.gain(3, true); }); await p.waitForFunction(() => armsrace.mode === 'fork', null, { timeout: 5000 });
  const portrait = p.locator('#f-chose .now .sample');
  await portrait.locator('.reveal').waitFor({ state: 'attached', timeout: 5000 });
  await p.waitForTimeout(1600); await shot('20-choose-sea');
  const box = await portrait.boundingBox();
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  const cut = await portrait.evaluate(el => parseFloat(el.style.getPropertyValue('--cut')));
  if (!(Math.abs(cut - 50) < 2)) bad.push('selection comparison missed the pointer');
  await shot('20-compare');
  await p.mouse.move(5, 5);
  if (await p.locator('#f-chose .comparing').count()) bad.push('selection comparison stuck');
  await p.keyboard.press('Escape'); await p.waitForTimeout(150); if ((await state()).mode !== 'pause') bad.push('Esc does not pause at the choice'); await p.keyboard.press('Escape'); await p.waitForTimeout(700); /* the cards take no click in their first 0.35 s */ if ((await state()).mode !== 'fork') bad.push('the choice was lost by pausing'); await p.locator('.way').nth(1).click(); await p.waitForTimeout(100); const at = await p.evaluate(() => armsrace.sim.T.key + ' ' + armsrace.sim.tier + ' ' + armsrace.mode + ' ' + !!armsrace.sim.fork); if (!at.startsWith('kaili')) bad.push('the second sea was not the one entered: ' + at);
  for (const [i, w] of [[1, 350], [2, 900], [3, 1500]]) { await p.waitForTimeout(w); await shot('2' + i + '-growing'); }
  // Each kind of giant at the moments that matter.
  for (const [g, t, when] of [['anomalocaris', 5, 'wind'], ['anomalocaris', 5, 'rush'], ['titanokorys', 6, 'suck'], ['omnidens', 7, 'under'], ['omnidens', 7, 'burst'], ['timorebestia', 2, 'fade'], ['endoceras', 10, 'reach'], ['endoceras', 10, 'haul'], ['pentecopterus', 9, 'rush'], ['anomalocaris', 5, 'tired']]) {
    const ok = await p.evaluate(async ([g, t, when]) => { const s = armsrace.sim; armsrace.show('play'); await armsrace.art([g]); s.tier = t; s.sites[t] = 0; s.growth = 100; s.fork = null; s.quiet = 0; s.zoomLeft = 1; s.deadT = 0; s.npcs = []; s.populate(true); s.npcs = s.npcs.filter((n) => !n.b.hunts); const Y = g === 'omnidens' ? 1290 : 900; s.me.y = Y; s.me.hp = 20; document.querySelectorAll('.go').forEach((e) => e.classList.remove('go')); s.me.x += 0; s.me.spine.forEach((q, i) => { q.x = s.me.x - i * 9; q.y = Y; }); armsrace.scene.snap(s); const n = s.spawn(g, s.me.x + 330, Y - 60, true); n.a = Math.PI; n.state = "hunt"; n.rest = 0.6; s.me.st.hide = 1; s.lay(n); for (let i = 0; i < 900; i++) { s.me.hurt = 9; s.me.st.hide = 1; if (when === 'haul' || when === 'reach') { s.me.x = n.spine[0].x - 420; s.me.y = n.spine[0].y; s.me.dashT = 0; } armsrace.step(1); if (n.move === when || (when === 'tired' && n.state === 'tired')) { for (let k = 0; k < (when === 'burst' || when === 'suck' || when === 'under' ? 14 : 6); k++) armsrace.step(1); return true; } } return JSON.stringify({ hp: n.hp, st: n.state, mv: n.move, rest: n.rest, here: s.npcs.includes(n), d: Math.hypot(n.x - s.me.x, n.y - s.me.y), mode: armsrace.mode, dead: s.deadT, fork: !!s.fork }); }, [g, t, when]); if (ok !== true) bad.push(g + ' never did ' + when + ' ' + ok); await p.evaluate(() => { armsrace.scene.draw(armsrace.sim, 0.01); armsrace.speed(0); }); await p.waitForTimeout(250); await shot('24-giant-' + g + '-' + when); await p.evaluate(() => armsrace.speed(1));
  }
  // The sea's answer, met in the editor, where it can be designed against.
  await p.evaluate(() => { const s = armsrace.sim; s.npcs = s.npcs.filter((n) => !n.b.hunts); s.answers = { crack: 1 }; s.press = { shell: 14 }; s.dna = 400; ['slime', 'venom', 'feeler', 'hairs'].forEach((k) => s.parts.add(k)); s.mate = null; s.call(); s.mate.x = s.me.x + 60; s.mate.y = s.me.y; }); await p.waitForFunction(() => armsrace.mode === 'edit', null, { timeout: 20000 }); await p.waitForTimeout(500); await p.evaluate(() => { const E = armsrace.editor, g = E.g; ['venom', 'slime'].forEach((k) => armsrace.addPart(g, armsrace.sim.tier, k, 1, 0.4, 1)); E.refresh(); }); await p.hover('.kit >> nth=1'); await p.waitForTimeout(300); await shot('27-answered'); if (!(await p.evaluate(() => armsrace.sim.answers.shell === 1 && !!document.querySelector('#ed-sea .new')))) bad.push('the sea did not answer'); if (!(await p.locator('.kit.on').count())) bad.push('no combination lit up'); await p.click('#ed-go'); await p.waitForTimeout(400);
  await p.evaluate(() => { const s = armsrace.sim; s.me.y = 620; s.event('slide'); s.me.hurt = 9; for (let i = 0; i < 280; i++) { s.me.y = 620; armsrace.step(1); } }); await p.waitForTimeout(200); await shot('25-slide');
  await p.evaluate(() => { const s = armsrace.sim; s.me.y = 0; s.slide = null; s.npcs.filter((n) => Math.hypot(n.x - s.me.x, n.y - s.me.y) < 900).slice(0, 4).forEach((n, i) => { n.x = s.me.x + 130 + i * 50; n.y = s.me.y + 40 - i * 30; s.harm(n, 99, true, 0); }); armsrace.step(8); }); await shot('26-slope-card'); /* round 71: it was named 26-kills, but it shows the slope's banner and the card over it */
  }), part('screens', async (p, shot, state) => { await hatched(p); await p.evaluate(() => { for (const id of Object.keys(armsrace.BEAST).filter((_, i) => i % 3)) armsrace.book[id] = 1; });
  await p.keyboard.press('Tab'); await p.waitForTimeout(3000); await shot('30-book'); await p.locator('.spec:not(.unknown)').first().click(); await p.waitForTimeout(600); await shot('30b-book-entry'); for (let i = 0; i < 4 && (await state()).mode !== 'play'; i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(250); } if ((await state()).mode !== 'play') bad.push('the book did not close'); /* round 77 (R70b): round 70's settings frame showed only the sea; the walk now waits for each screen: Escape until play (an open entry takes two), then Escape opens pause */ await p.keyboard.press('Escape'); if (!(await p.waitForSelector('#pause:not([hidden])', { timeout: 3000 }).catch(() => null))) bad.push('Escape in play does not open pause'); await p.waitForTimeout(300); await shot('31-pause'); await p.click('#p-set'); if (!(await p.waitForSelector('#set:not([hidden])', { timeout: 3000 }).catch(() => null))) bad.push('Settings does not open from pause'); await p.waitForTimeout(300); await shot('32-settings'); await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
  await p.evaluate(() => { const s = armsrace.sim; s.tier = 7; s.sites[7] = 0; { const D = s.dna; for (let t = 1; t < 11; t++) { s.tier = t; s.dna = 120 + 110 * t; s.hist.push({ tier: t, gen: t * 2, g: armsrace.design() }); } s.tier = 7; s.dna = D; } /* each step designed for its own sea (round 27: ten copies of one body made the line look like the same pill) */ armsrace.ending(false); }); await p.waitForTimeout(900); /* round 69: 40-cambrian-end is the played line's */ await p.evaluate(() => { armsrace.sim.ashore = true; }); await p.click('#e-on'); await p.waitForTimeout(2500); if ((await state()).mode !== 'film') bad.push('no film between the ages'); if (!(await p.evaluate(() => document.getElementById('film-v').currentTime > 0.5))) bad.push('the film does not run'); await shot('41-film'); await p.keyboard.press('Space'); await p.waitForFunction(() => armsrace.mode === 'fork', null, { timeout: 5000 }); await p.waitForTimeout(900); await shot('42-into-the-ordovician'); await p.evaluate(() => { const s = armsrace.sim; s.go(s.fork[0]); s.tier = 10; s.sites[10] = 0; armsrace.ending(true); }); await p.waitForTimeout(900); /* round 69: 43-end is the played line's */
  // A controller, faked: it swims, opens a menu, and its pointer clicks.
  await p.evaluate(() => { const G = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false })) }; window.fakepad = G; window.padPolls = 0; navigator.getGamepads = () => { window.padPolls++; return [G]; }; });
  // Keep each edge visible to the game even when parallel captures stall a frame.
  const tap = async (i) => {
    for (const pressed of [true, false]) {
      const count = await p.evaluate(([i, pressed]) => { fakepad.buttons[i].pressed = pressed; return padPolls; }, [i, pressed]);
      await p.waitForFunction(n => padPolls > n, count, { timeout: 5000 });
    }
  };
  // Steer once per rendered frame. Match pad.ts's hit test, including nested
  // labels, and park the stick before A so both edges land on the same button.
  const padClick = async (selector, next) => {
    await p.waitForSelector(selector, { timeout: 5000 });
    await p.waitForFunction(sel => {
      const target = document.querySelector(sel), r = target.getBoundingClientRect();
      const c = document.querySelector('#cursor').getBoundingClientRect();
      const x = c.left + c.width / 2, y = c.top + c.height / 2;
      const dx = r.left + r.width / 2 - x, dy = r.top + r.height / 2 - y;
      const d = Math.hypot(dx, dy);
      const ready = d < 14 && document.elementFromPoint(x, y)?.closest('button') === target;
      const speed = ready || !d ? 0 : Math.min(1, 0.4 + d / 220) / d;
      fakepad.axes[0] = dx * speed;
      fakepad.axes[1] = dy * speed;
      return ready;
    }, selector, { timeout: 15000 }).catch(async () => {
      const detail = await p.evaluate(() => [armsrace.mode, document.querySelector('.padover')?.id]);
      throw new Error('controller missed ' + selector + ' in ' + detail[0] + ', hovering ' + detail[1]);
    });
    await tap(0);
    const mode = (await state()).mode;
    if (mode !== next) throw new Error('controller pressed ' + selector + ': expected ' + next + ', got ' + mode);
    console.log('controller pressed', selector, '->', mode);
  };
  await tap(1);
  await padClick('#e-new', 'start'); // New lineage on the ending
  await tap(1); // Back to the title
  await padClick('#t-new', 'hub'); // The Cambrian
  await padClick('#hub[data-g="s"] #hub-new', 'start'); // New run, even with a saved line
  await p.waitForSelector('#start #s-go');
  await shot('33-controller');
  await p.evaluate(() => armsrace.begin('arrow', 'easy')); await p.waitForTimeout(300); const g0 = await state(); const swimStart = await p.evaluate(() => { fakepad.axes[0] = 1; return armsrace.sim.time; }); await p.waitForFunction(t => armsrace.sim.time >= t + 1.2, swimStart, { timeout: 15000 }); await p.evaluate(() => { fakepad.axes[0] = 0; }); const g1 = await state(); if (g1.x - g0.x < 100) bad.push('the controller does not swim: ' + (g1.x - g0.x)); await tap(9); if ((await state()).mode !== 'pause') bad.push('Start does not pause'); await p.evaluate(() => { navigator.getGamepads = () => []; });
  })]);
  // How fast it draws, with nothing else running.
  await part('fps', async (p) => { await hatched(p);
  const fps = await p.evaluate(async () => { armsrace.show('play'); let n = 0; const t = performance.now(); await new Promise((ok) => { const f = () => { n++; performance.now() - t > 3000 ? ok() : requestAnimationFrame(f); }; f(); }); return n / 3; }); console.log('frames a second', fps.toFixed(0)); });
  await b.close(); console.log(bad.length ? 'PROBLEMS\n' + [...new Set(bad)].join('\n') : 'no page errors'); process.exit(bad.length ? 1 : 0);
})();
