const { chromium } = require('playwright'), { pathToFileURL } = require('url'), path = require('path');
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.WALK_BROWSER || 'C:/Users/Merry/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--mute-audio'] });
  try {
    const p = await browser.newPage({viewport:{width:844,height:390}, hasTouch:true});
    const errors=[];
    p.on('pageerror', e=>errors.push(e));
    const check = require('node:assert/strict');
    await p.goto(pathToFileURL(path.resolve('dist/index.html')).href+'?mute&noblur');
    await p.waitForSelector('body.ready');
    await p.waitForTimeout(2300);
    await p.evaluate(()=>{
      const a=armsrace;
      a.begin('arrow','normal'); const s=a.sim; a.set.cards=false; s.dna+=90;
      ['eye','spine','plate','flaps','feeler','gill'].forEach(k=>s.parts.add(k));
      s.hatch(a.design()); document.getElementById('era').style.display='none';
      s.dna=120; s.npcs=[]; s.call(); s.mate.x=s.me.x+60; s.mate.y=s.me.y;
    });
    await p.waitForFunction(()=>armsrace.mode==='edit');
    await p.waitForTimeout(2700);
    const shot = name=>p.screenshot({path:'notes/f8/'+name+'.jpg',quality:91});
    await shot(process.argv[2] || 'nest');
    if(process.argv[2]) return;
    const dna=()=>p.locator('#ed-dna').textContent();
    const purse=await dna();
    const count = ()=>p.evaluate(()=>armsrace.editor.g.parts.length);
    const before=await count();
    await p.tap('#ed-next');
    check(await p.locator('#ed-parts').evaluate(el=>el.scrollTop>0));
    await shot('more');
    await p.tap('#ed-prev');
    await p.tap('.card[data-k=spine]');
    await p.waitForTimeout(350);
    check.equal(await count(),before+1);
    await shot('spine');
    for(const [width,height] of [[667,375],[740,360],[844,390],[960,540]]) {
      await p.setViewportSize({width,height});
      await p.waitForTimeout(350);
      const issues=await p.evaluate(()=>{
        const rect=id=>document.getElementById(id).getBoundingClientRect();
        const l=rect('ed-left'),r=rect('ed-right'), issues=[];
        for(const id of ['ed-title','ed-sub','ed-tool']){
          const b=rect(id);
          if(b.left<l.right || b.right>r.left || b.bottom>innerHeight) issues.push(id);
        }
        if(rect('ed-mem').bottom>rect('ed-info').top+1) issues.push('memory');
        if(rect('ed-parts').height<95) issues.push('parts');
        for(const id of ['ed-go','ed-undo','ed-next','tb-off']){
          const b=rect(id);
          if(!document.getElementById(id).contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))) issues.push(id);
        }
        return issues;
      });
      console.log(width,issues);
      if(width===667) await shot('small');
      check.deepEqual(issues,[]);
    }
    await p.setViewportSize({width:844,height:390});
    await p.tap('#tb-forms button:last-child');
    check.match(await p.locator('#ed-info').textContent(),/trident/i);
    await p.tap('#tb-off');
    check.equal(await dna(),purse);
    check.equal(await count(),before);
    await p.tap('#ed-t-look');
    await p.tap('#ed-skins button:nth-child(2)');
    await shot('looks');
    await p.tap('#ed-go');
    await p.waitForFunction(()=>armsrace.mode==='play');
    check.deepEqual(errors,[]);
    console.log('hatched');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e); process.exitCode=1;});
