/** Round 175 (the RFab Station stand-in on round 174: "compose every epilogue frame around the subject, so a viewer can tell whose story it
 *  is ... hide the floating body pieces and other clutter in kept frames"; and the narration's timing "worked out, not measured": "read the
 *  real lengths of the ... voice files and log how long each frame is held against its line"). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const main = fs.readFileSync('src/main.ts', 'utf8'), draw = fs.readFileSync('src/draw.ts', 'utf8'), reelSrc = fs.readFileSync('src/reel.ts', 'utf8');
(globalThis as unknown as { document: unknown }).document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ drawImage() {} }), toDataURL: () => 'data:image/jpeg;base64,AAAA' }) };

test('a frame is cut round its subject: 16:9, with room, never narrower than its kind allows, never past the edges', async () => {
  const { frameOn } = await import('../src/reel');
  for (const [W, H] of [[960, 540], [844, 390], [1920, 1080]]) {
    const [x, y, w, h] = frameOn(W, H); assert.ok(Math.abs(w / h - 16 / 9) < 1e-6 && x >= 0 && y >= 0 && x + w <= W + 1e-6 && y + h <= H + 1e-6, 'no subject: the middle');
    const box = { x: W * 0.8, y: H * 0.1, w: 60, h: 30, min: 0.42 }, [a, b, c, d] = frameOn(W, H, box);
    assert.ok(Math.abs(c / d - 16 / 9) < 1e-6 && a >= 0 && b >= 0 && a + c <= W + 1e-6 && b + d <= H + 1e-6, `${W}x${H}: inside`);
    assert.ok(c >= W * 0.42 - 1e-6 && c < Math.min(W, H * 16 / 9), 'pushed in, not past its narrowest');
    assert.ok(box.x >= a && box.x + box.w <= a + c && box.y >= b && box.y + box.h <= b + d, 'the subject is in it');
  }
  const big = { x: 100, y: 100, w: 700, h: 300, min: 0.4 }, [, , bw] = frameOn(960, 540, big); assert.equal(Math.round(bw), 960, 'a subject too big for a push-in keeps the whole width');
});

test('kept frames are drawn clean: no torn meat, sparks, rings, hurt flicker, red flash or bars', () => {
  for (const s of ["if (!this.clean) { this.war(s, dt); this.particles(dt, L, R, U, D, 'under'); }", "!(this.clean && f.kind === 'meat' && f.beast !== this.keepMeat)", 'f.rich && !this.clean', 'if (this.clean) c.globalAlpha = 1; else if (me.hurt', "if (this.words && !this.clean) this.particles(dt, L, R, U, D, 'over')", 'this.flash > 0 && !this.clean', 'if (!this.clean) this.acting(s, dt, true)', 'if (!this.clean) this.acting(s, dt, false)', 'n.stun > 0 && !this.clean', '!n.apex && !this.clean', "/* round 171: a shot's letterbox */ if (!this.clean"]) assert.ok(draw.includes(s), s);
  const organs = fs.readFileSync('src/organs.ts', 'utf8'); assert.ok(draw.includes('drawOrgans(c, s, this.now, this.clean);') && organs.includes('for (const f of clean ? [] : o.fx)') && organs.includes('for (const m of clean ? [] : o.marks)'), 'no stars, rings or bursts from the parts');
  assert.ok(main.includes('scene.clean = true; scene.words = false; scene.draw(sim, 0, { still: true });') && main.includes("scene.clean = false; scene.keepMeat = ''; scene.words = w; scene.draw(sim, 0, { still: true });"), 'drawn clean, kept, and drawn again as it was');
});

test('framed on the subject: your animal in a sea, the giant at its arrival and fall, the killer and your animal at the end', () => {
  assert.ok(main.includes("const g = k === 'giant' || k === 'fall' ? giantNow() : undefined, h = scene.shot, cc = k === 'fall' && !g ? carcass() : [], f = g ? boxOf(g.spine, k === 'fall' ? 0.42 : 0.55) : cc.length ? both(boxOf(sim.me.spine, 0.42), boxOf(cc, 0.42), 0.42)") && main.includes("if (ks.includes('fall')) scene.keepMeat = takeGiantKind;") && main.includes('/* gone: where the shot looks */ : boxOf(sim.me.spine, k === \'sea\' ? 0.62 : 0.5)'));
  assert.ok(main.includes('const giantNow = () => sim.npcs.find((n) => n.id === takeGiantId || n.id === sim.bout?.id);'), 'the giant of the bout, by its id, also once its bout is over');
  assert.ok(main.includes("near = sim.npcs.filter((n) => n.b.hunts && n.hp > 0 && Math.hypot(n.x - me.x, n.y - me.y) < 650)"), 'the last living moment is kept while a hunter is near');
  assert.ok(main.includes("keepTake('end', a.cv, T.ma, T.title, foe ? both(a.me, a.foe, 0.4) : a.me, old)"), 'the killer and your animal, or your animal');
  assert.ok(main.includes('takeOwed(); watchAlive();'), 'after the frame is drawn, never inside it');
  assert.ok(fs.readFileSync('src/deepdraw.ts', 'utf8').includes("{ x: sx - R * 2.6, y: sy - R * 2.6, w: R * 5.2, h: R * 5.2, min: 0.45 }"), 'the colony, round you');
});

test('each frame is held for its line and a breath, by the narrator files\' own lengths: none cut off, no dead air', async () => {
  const { holdFor, TOLD } = await import('../src/reel'), { READ_BANK } = await import('../src/readvoice'), { sentences, clipFor } = await import('../src/readkey');
  const bank = { exact: new Set(READ_BANK.exact), silent: new Set(READ_BANK.silent), patterns: READ_BANK.patterns.map(([k, h]) => [new RegExp(k), h] as [RegExp, string]) };
  const lines = Object.values(TOLD).flat(), card = new Set([...TOLD.lost, ...TOLD.won]);
  for (const l of lines) {
    const names = sentences(l).map((s) => clipFor(bank, s)); assert.ok(names.every((n) => n), `a file for every sentence: "${l}"`);
    const secs = names.reduce((a, n) => a + Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', `public/voice/${n}.webm`]).toString().trim()), 0), held = holdFor(secs, card.has(l));
    assert.ok(held >= secs + 0.5, `"${l}": ${secs.toFixed(2)} s held ${held.toFixed(2)} s: not cut off`);
    if (!card.has(l)) assert.ok(held - secs <= 1.2, `"${l}": ${secs.toFixed(2)} s held ${held.toFixed(2)} s: no dead air after it`);
  }
  assert.ok(reelSrc.includes('dwell = said ? Math.max(plan, Math.min(plan + 4, heard)) : plan + 4'), 'a late narrator is waited for');
  /* a full reel (the colony, the first sea, two seas, two giants, a fall, the end) and its card, as long as its files say: 30 to 45 s, as asked */
  const len = (l: string) => sentences(l).map((x) => clipFor(bank, x)).reduce((a, n) => a + Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', `public/voice/${n}.webm`]).toString().trim()), 0);
  const full = [TOLD.colony[0], TOLD.first[0], TOLD.sea[0], TOLD.giant[0], TOLD.sea[1], TOLD.giant[1], TOLD.fall[0], TOLD.end[0]].reduce((a, l) => a + holdFor(len(l)), 0) + holdFor(len(TOLD.lost[0]), true);
  assert.ok(full >= 30 && full <= 45, `a full reel runs ${full.toFixed(1)} s`);
});
