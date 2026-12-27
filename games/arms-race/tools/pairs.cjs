const { chromium } = require('playwright'), { pathToFileURL } = require('url'), path = require('path');
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.WALK_BROWSER || 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio'] });
  try {
    const p = await browser.newPage({viewport:{width:1600,height:900}, hasTouch:true});
    const errors=[];
    p.on('pageerror', e=>errors.push(e));
    const check = require('node:assert/strict');
    await p.goto(pathToFileURL(path.resolve('dist/index.html')).href+'?mute&noblur');
    await p.waitForSelector('body.ready');
    await p.waitForTimeout(2300);
    await p.evaluate(()=>{
      const a=armsrace;
      a.begin('arrow','normal'); const s=a.sim; a.set.cards=false; s.dna+=90;
      ['eye','spine','plate','flaps','feeler','gill','adrenal','heart','tail'].forEach(k=>s.parts.add(k));
      s.hatch(a.design()); document.getElementById('era').style.display='none';
      s.dna=120; s.npcs=[]; s.call(); s.mate.x=s.me.x+60; s.mate.y=s.me.y;
    });
    await p.waitForFunction(()=>armsrace.mode==='edit');
    await p.waitForTimeout(2700);
    const shot = name=>p.screenshot({path:'notes/pairs/'+name+'.jpg',quality:91});
    const gland=p.locator('.card[data-k=adrenal]');
    const status=p.locator('.pair-line');
    await gland.hover();
    check.match(await gland.getAttribute('class'),/pair-ready/);
    check.match(await p.locator('.pair-note').innerText(),/Panic jet.*Whip tail/i);
    await shot('preview');
    await gland.click();
    await p.waitForTimeout(450);
    check.match(await status.textContent(),/New Panic jet/);
    await shot('new');
    await p.click('#ed-undo');
    check.equal(await status.count(),0);
    await gland.click();
    await p.click('#ed-go');
    await p.waitForFunction(()=>armsrace.mode==='play');
    check(await p.evaluate(()=>armsrace.sim.me.st.syns.has('panicjet')));
    // Reopen the hatched genome to exercise the parent comparison without waiting for courtship.
    await p.evaluate(()=>{
      const a=armsrace, e=a.editor;
      e.begin(a.sim,()=>{});
      e.pick(e.g.parts.findIndex(part=>part.k==='adrenal'));
    });
    check.match(await status.textContent(),/Active Panic jet/);
    await p.click('#tb-off',{timeout:4000});
    check.match(await status.textContent(),/Lost Panic jet/);
    await p.click('#ed-undo',{timeout:4000});
    check.match(await status.textContent(),/Active Panic jet/);
    check.deepEqual(errors,[]);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e); process.exitCode=1;});
