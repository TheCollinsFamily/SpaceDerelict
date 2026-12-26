/** Round 138 (the stand-in's round from Collins's own 17:31 direction: "flesh out parts that you can have organs and choices around stuff like that
 *  to make them intrestitng andd diverse looking at the parts people like from other games rember speculative bioloogy is fine"). The cell
 *  stage's organelles were all quiet numbers (heal a little, a life more, a turn a little faster) drawn as dots inside you. These are the
 *  other kind: a WILD ORGANELLE, one per run, chosen from three at the first division (the draft of a roguelite run), and each one changes
 *  what you DO and is seen on you. Real cells have them all, some in a form the game stretches (guess: true says so where it does).
 *  Three are open from the start; the other two open by a deed and stay open between runs (CellMeta.wild). */
import type { Deep, Thing } from './deep';

export type WildKey = 'scint' | 'muco' | 'hapto' | 'cocco' | 'myo';
export interface Wild { key: WildKey; name: string; does: string; science: string; color: string; guess: boolean; deed?: { k: 'near' | 'busy'; n: number; text: string } }
export const WILDS: Wild[] = [
  { key: 'scint', name: 'Light bags', color: '#7fd4ff', guess: false, does: 'Dash and you flash blue: every hunter near you is blinded for two seconds. Then they fill again.', science: 'Dinoflagellates carry scintillons, little bags that flash blue when the cell is shaken. It is the light of a breaking wave at night, and it startles what is about to eat them.' },
  { key: 'muco', name: 'Slime sacs', color: '#b9e28a', guess: true, does: 'Dash and a cloud of slime bursts out round you: anything caught in it is slowed to a crawl and cannot bite. Swim out of it; they cannot.', science: 'Many cells shoot mucus out of sacs under their skin, mucocysts. Using a cloud of it to slow a hunter is the game\u2019s stretch: the real use may be to build a cyst or to stick.' },
  { key: 'hapto', name: 'A coiling thread', color: '#ffd27a', guess: false, does: 'A long thread uncoils from your front, catches the nearest small food and reels it in to you.', science: 'Haptophytes have a haptonema, a third thread between their two whips. It catches food, carries it down to the cell and coils up like a spring when touched.' },
  { key: 'cocco', name: 'Chalk plates', color: '#f2ead6', guess: true, does: 'Three chalk plates round you: each one takes a whole bite and breaks off. A new one grows every 12 seconds.', science: 'Coccolithophores wear plates of chalk, coccoliths, and the white cliffs of Dover are made of them. Plates that break off to save the cell are the game\u2019s stretch.', deed: { k: 'busy', n: 1, text: 'Finish a cell run in Busy water or deeper' } },
  { key: 'myo', name: 'A spring band', color: '#ff9fb0', guess: false, does: 'When something bites you, a band inside you snaps tight and flings you clear, unhurt. Then it takes 8 seconds to stretch again.', science: 'Vorticella pulls its stalk into a coil in a few thousandths of a second with a spring of protein, the spasmoneme: among the fastest movements in all of life.', deed: { k: 'near', n: 25, text: 'Escape a hunter by a hair 25 times' } },
];
export const WILD = Object.fromEntries(WILDS.map((w) => [w.key, w])) as Record<WildKey, Wild>;
export const WILD_START: WildKey[] = ['scint', 'muco', 'hapto'];
export const PLATES = 3, PLATE_GROW = 12, FLASH = { r: 300, blind: 2.2, cool: 6 }, SLIME = { r: 110, life: 5, cool: 3 } /* round 139: a cloud behind you never met a hunter biting from the front (careless runs in the deepest waters: none saved, 5.0 bursts a run against 5.3 with nothing); it bursts out round you now, and a hunter held in it cannot bite */, HAPTO = { reach: 150, every: 5, pull: 260 } /* round 138, measured in real time: at 210 px every 1.3 s it halved a run (2:22, 2:53, 2:55 against 4:36 and 4:59 for the others) */, SNAP = { cool: 8, far: 150 };

/** Round 138, measured in real time: reeling in whole prey and fat drops every 3 s still made a run 2:39 to 3:09 against 4:36 to 4:59: the thread takes the small loose bits only. */
const SMALL = ['base', 'bact', 'blue', 'purple', 'spiro'];
/** Three of the open ones, in a random order (all of them if three or fewer are open). */
export function draft(open: WildKey[], rnd = Math.random): WildKey[] { const a = [...new Set(open)]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, 3); }

/** What a wild organelle needs kept on the cell this run. */
export interface WildState { key: WildKey | null; offer: WildKey[] | null; open: WildKey[]; cool: number; plates: number; plateT: number; slime: { x: number; y: number; t: number; hit?: boolean }[]; reel: { id: number; t: number } | null; flashT: number; snapT: number; snapA: number; used: number }
export const newWild = (open: WildKey[] = WILD_START): WildState => ({ key: null, offer: null, open, cool: 0, plates: 0, plateT: 0, slime: [], reel: null, flashT: 0, snapT: 0, snapA: 0, used: 0 });

export function choose(d: Deep, k: WildKey) { const w = d.wild; w.key = k; w.offer = null; w.cool = 0; if (k === 'cocco') { w.plates = PLATES; w.plateT = 0; } d.evs.push({ k: 'wild', w: k } as any); }

const hunter = (d: Deep, t: Thing) => t.hp > 0 && !t.ally && t.k !== 'kin' && (((t.k === 'didi' || t.k === 'lacry' || t.k === 'amoeba' || t.k === 'helio') && t.r > d.me.r * 0.8) || t.k === 'coleps');

/** A dash: light bags flash, slime sacs leave a cloud. */
export function onDash(d: Deep) { const w = d.wild, me = d.me; if (!w.key || w.cool > 0) return;
  if (w.key === 'scint') { let n = 0; for (const t of d.things) if (hunter(d, t) && Math.hypot(t.x - me.x, t.y - me.y) < FLASH.r + t.r) { t.stun = Math.max(t.stun ?? 0, FLASH.blind); t.lg = undefined; n++; } w.cool = FLASH.cool; w.flashT = 0.6; w.used += n; d.evs.push({ k: 'flash', x: me.x, y: me.y, n } as any); }
  else if (w.key === 'muco') { w.slime.push({ x: me.x, y: me.y, t: SLIME.life }); w.cool = SLIME.cool; d.evs.push({ k: 'slime', x: me.x, y: me.y } as any); }
}
/** A bite on you (before it lands): chalk plates take it whole; the spring band flings you clear. true: the bite is stopped. */
export function onBite(d: Deep, x: number, y: number): boolean { const w = d.wild, me = d.me; if (!w.key) return false;
  if (w.key === 'cocco' && w.plates > 0) { w.plates--; w.plateT = 0; w.used++; me.hurt = Math.max(me.hurt, 0.5); d.evs.push({ k: 'plate', x: me.x, y: me.y, a: Math.atan2(y - me.y, x - me.x), n: w.plates } as any); return true; }
  if (w.key === 'myo' && w.cool <= 0) { const a = Math.atan2(me.y - y, me.x - x); me.x += Math.cos(a) * SNAP.far; me.y += Math.sin(a) * SNAP.far; me.vx = Math.cos(a) * 320; me.vy = Math.sin(a) * 320; me.hurt = Math.max(me.hurt, 0.6); w.cool = SNAP.cool; w.snapT = 0.35; w.snapA = a; w.used++; d.evs.push({ k: 'snap', x: me.x, y: me.y } as any); return true; }
  return false;
}
/** Every step: cool-downs, plates growing back, the thread reeling, hunters wading through slime. */
export function tick(d: Deep, dt: number) { const w = d.wild, me = d.me; if (!w.key) return; w.cool = Math.max(0, w.cool - dt); w.flashT = Math.max(0, w.flashT - dt); w.snapT = Math.max(0, w.snapT - dt);
  if (w.key === 'cocco' && w.plates < PLATES) { w.plateT += dt; if (w.plateT >= PLATE_GROW) { w.plateT = 0; w.plates++; d.evs.push({ k: 'plateback', n: w.plates } as any); } }
  if (w.key === 'muco') { for (const s of w.slime) { s.t -= dt; for (const t of d.things) if (t.hp > 0 && !t.ally && t.k !== 'kin' && Math.hypot(t.x - s.x, t.y - s.y) < SLIME.r + t.r * 0.5) { const k = Math.exp(-dt * 7); t.vx *= k; t.vy *= k; if (hunter(d, t)) { t.stun = Math.max(t.stun ?? 0, 0.3); t.lg = undefined; if (!s.hit) { s.hit = true; w.used++; } } } } w.slime = w.slime.filter((s) => s.t > 0); }
  if (w.key === 'hapto') { const r = w.reel, t = r && d.things.find((q) => q.id === r.id && q.hp > 0);
    if (r && t) { r.t += dt; const dx = me.x - t.x, dy = me.y - t.y, q = Math.hypot(dx, dy) || 1; t.vx = dx / q * HAPTO.pull; t.vy = dy / q * HAPTO.pull; t.x += t.vx * dt * 0.5; t.y += t.vy * dt * 0.5; if (q > HAPTO.reach * 1.4 || r.t > 2.5) { w.reel = null; w.cool = HAPTO.every; } }
    else { if (r) { w.reel = null; w.cool = HAPTO.every; w.used++; } if (w.cool <= 0) { let best: Thing | undefined, bd = HAPTO.reach; for (const q of d.things) { if (q.hp <= 0 || q.stuck || q.ally || !SMALL.includes(q.k) || q.r > me.r * d.gulp || !d.canSwallow(q.k)) continue; const n = Math.hypot(q.x - me.x, q.y - me.y) - me.r; if (n < bd) { bd = n; best = q; } } if (best) w.reel = { id: best.id, t: 0 }; } } }
}

type C2 = CanvasRenderingContext2D;
/** Drawn in the world, over the cell: what each one looks like on you, and what it does when it does it. */
export function draw(c: C2, d: Deep) { const w = d.wild, me = d.me, t = d.time, k = w.key; if (!k || d.stage !== 1) return; const R = me.r; c.save();
  if (k === 'muco') { /* round 138: the sacs themselves, bulging at the rim, fuller as they refill */ const full = w.cool <= 0 ? 1 : 1 - w.cool / SLIME.cool; for (let i = 0; i < 9; i++) { const q = me.a + Math.PI + (i - 4) * 0.42, x = me.x + Math.cos(q) * R * 0.92, y = me.y + Math.sin(q) * R * 0.92, sr = R * (0.1 + 0.07 * full) * (1 + 0.08 * Math.sin(t * 2 + i)); const g = c.createRadialGradient(x - sr * 0.3, y - sr * 0.3, 0, x, y, sr); g.addColorStop(0, 'rgba(235,255,200,.95)'); g.addColorStop(1, 'rgba(150,205,100,.75)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, sr, 0, 7); c.fill(); c.strokeStyle = 'rgba(90,140,60,.6)'; c.lineWidth = 0.8; c.stroke(); } }
  if (k === 'muco') for (const s of w.slime) { const a = Math.min(1, s.t / 1.5) * Math.min(1, (SLIME.life - s.t) * 4), g = c.createRadialGradient(s.x, s.y, 4, s.x, s.y, SLIME.r); g.addColorStop(0, `rgba(190,230,140,${0.42 * a})`); g.addColorStop(0.7, `rgba(150,205,110,${0.24 * a})`); g.addColorStop(1, 'rgba(150,205,110,0)'); c.fillStyle = g; c.beginPath(); for (let i = 0; i <= 24; i++) { const q = i / 24 * Math.PI * 2, rr = SLIME.r * (0.86 + 0.14 * Math.sin(q * 5 + t * 1.3 + s.x)); c.lineTo(s.x + Math.cos(q) * rr, s.y + Math.sin(q) * rr); } c.fill(); c.strokeStyle = `rgba(220,250,180,${0.35 * a})`; c.lineWidth = 1.2; c.stroke(); }
  if (k === 'hapto') { const r = w.reel, q = r && d.things.find((o) => o.id === r.id); const fx = me.x + Math.cos(me.a) * R * 0.95, fy = me.y + Math.sin(me.a) * R * 0.95; c.strokeStyle = 'rgba(255,214,130,0.9)'; c.lineWidth = Math.max(1.2, R * 0.07); c.lineCap = 'round'; c.beginPath(); c.moveTo(fx, fy);
    if (q) { const n = 14; for (let i = 1; i <= n; i++) { const u = i / n, x = fx + (q.x - fx) * u, y = fy + (q.y - fy) * u, wv = Math.sin(u * 9 - t * 14) * 4 * (1 - u); c.lineTo(x - Math.sin(me.a) * wv, y + Math.cos(me.a) * wv); } }
    else { /* coiled, a spring at the front */ const L = R * 0.9; for (let i = 1; i <= 26; i++) { const u = i / 26, s = R * 0.22 * (1 - u * 0.4), along = L * u; c.lineTo(fx + Math.cos(me.a) * along + Math.cos(me.a + Math.PI / 2) * Math.sin(u * 22 + t * 2) * s, fy + Math.sin(me.a) * along + Math.sin(me.a + Math.PI / 2) * Math.sin(u * 22 + t * 2) * s); } }
    c.stroke(); c.fillStyle = '#ffe6a8'; c.beginPath(); c.arc(fx, fy, Math.max(1.5, R * 0.08), 0, 7); c.fill(); }
  if (k === 'scint') { /* round 138, seen in real-time frames: small pale dots read as any organelle; now glowing bags round the rim and a halo when charged */ const ready = w.cool <= 0, fill = ready ? 1 : 1 - w.cool / FLASH.cool; c.globalCompositeOperation = 'lighter';
    if (ready) { const h = c.createRadialGradient(me.x, me.y, R * 0.8, me.x, me.y, R * 1.45); h.addColorStop(0, `rgba(110,200,255,${0.22 + 0.1 * Math.sin(t * 2.4)})`); h.addColorStop(1, 'rgba(110,200,255,0)'); c.fillStyle = h; c.beginPath(); c.arc(me.x, me.y, R * 1.45, 0, 7); c.fill(); }
    for (let i = 0; i < 12; i++) { const q = me.a + i / 12 * Math.PI * 2 + Math.sin(t * 0.7 + i) * 0.05, x = me.x + Math.cos(q) * R * 0.8, y = me.y + Math.sin(q) * R * 0.8, p = (ready ? 0.75 + 0.25 * Math.sin(t * 3 + i * 1.7) : 0.2 + 0.45 * fill), br = R * 0.13 * (0.6 + 0.4 * fill); const g = c.createRadialGradient(x, y, 0, x, y, br * 2.2); g.addColorStop(0, `rgba(200,240,255,${p})`); g.addColorStop(0.45, `rgba(90,190,255,${p * 0.8})`); g.addColorStop(1, 'rgba(60,150,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, br * 2.2, 0, 7); c.fill(); }
    c.globalCompositeOperation = 'source-over';
    if (w.flashT > 0) { const u = 1 - w.flashT / 0.6, g = c.createRadialGradient(me.x, me.y, R, me.x, me.y, FLASH.r * (0.4 + 0.6 * u)); g.addColorStop(0, `rgba(170,230,255,${0.7 * (1 - u)})`); g.addColorStop(1, 'rgba(90,180,255,0)'); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.beginPath(); c.arc(me.x, me.y, FLASH.r, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over'; } }
  if (k === 'cocco') for (let i = 0; i < PLATES; i++) { const has = i < w.plates, grow = !has && i === w.plates ? w.plateT / PLATE_GROW : 0; if (!has && grow <= 0.02) continue; const q = me.a + Math.PI * 0.35 + i * (Math.PI * 2 / 3), x = me.x + Math.cos(q) * R * 0.98, y = me.y + Math.sin(q) * R * 0.98, pr = R * 0.42 * (has ? 1 : grow); c.save(); c.translate(x, y); c.rotate(q); c.globalAlpha = has ? 0.95 : 0.4;
    const g = c.createRadialGradient(-pr * 0.3, -pr * 0.3, 1, 0, 0, pr); g.addColorStop(0, '#fffdf4'); g.addColorStop(1, '#cfc4a6'); c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, pr * 0.55, pr, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(120,105,80,0.7)'; c.lineWidth = 1; c.stroke(); c.beginPath(); for (let j = 0; j < 10; j++) { const b = j / 10 * Math.PI * 2; c.moveTo(Math.cos(b) * pr * 0.18, Math.sin(b) * pr * 0.32); c.lineTo(Math.cos(b) * pr * 0.5, Math.sin(b) * pr * 0.9); } c.stroke(); c.restore(); }
  if (k === 'myo') { const tight = w.snapT > 0 ? 1 : w.cool > 0 ? 0.3 + 0.7 * (1 - w.cool / SNAP.cool) : 1; c.strokeStyle = w.cool > 0 ? 'rgba(255,160,180,0.55)' : 'rgba(255,150,175,0.9)'; c.lineWidth = Math.max(1.2, R * 0.06); c.beginPath(); const L = R * 0.75; for (let i = 0; i <= 40; i++) { const u = i / 40 - 0.5, along = u * 2 * L, s = Math.sin(i * 1.35) * R * 0.14 * tight; c.lineTo(me.x + Math.cos(me.a + 0.6) * along + Math.cos(me.a + 0.6 + Math.PI / 2) * s, me.y + Math.sin(me.a + 0.6) * along + Math.sin(me.a + 0.6 + Math.PI / 2) * s); } c.stroke();
    if (w.snapT > 0) { const u = w.snapT / 0.35; c.strokeStyle = `rgba(255,190,205,${0.6 * u})`; c.lineWidth = R * 0.5; c.beginPath(); c.moveTo(me.x, me.y); c.lineTo(me.x - Math.cos(w.snapA) * SNAP.far, me.y - Math.sin(w.snapA) * SNAP.far); c.stroke(); } }
  c.restore(); }
