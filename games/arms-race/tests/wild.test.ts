/** Round 138: the wild organelles of the cell stage (src/wild.ts): one per run, offered at the first division, each changing what you do. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Deep, type Thing } from '../src/deep';
import { WILDS, WILD_START, draft, choose, onDash, onBite, tick, PLATES, PLATE_GROW, SNAP, FLASH, HAPTO } from '../src/wild';
import { newCellMeta, wildOpen, countDeed, openWilds, endRun } from '../src/cellrun';

const hunterAt = (d: Deep, dx: number, r = 40): Thing => { const t = { id: 9000 + Math.round(dx), k: 'didi', x: d.me.x + dx, y: d.me.y, vx: 0, vy: 0, a: Math.PI, r, hp: 3, t: 0, got: 0, stuck: false, c: 0 } as Thing; d.things.push(t); return t; };
const cell = () => { const d = new Deep(1); d.things = []; d.calm = 0; return d; };

test('wild organelles: five, each with a painting name, what it does and its science; three open from the start, two by a deed', () => {
  assert.equal(WILDS.length, 5); for (const w of WILDS) assert.ok(w.name && w.does && w.science && /^#/.test(w.color), w.key);
  assert.deepEqual(WILDS.filter((w) => !w.deed).map((w) => w.key).sort(), [...WILD_START].sort());
  const o = draft(['scint', 'muco', 'hapto', 'cocco', 'myo']); assert.equal(o.length, 3); assert.equal(new Set(o).size, 3, 'three different');
});

test('wild organelles: the first division offers three, and the pick stays for the run', () => {
  const d = cell(); d.me.got = d.need; d.divide(); assert.equal(d.div, 1); assert.equal(d.wild.offer?.length, 3);
  choose(d, d.wild.offer![0]); assert.ok(d.wild.key && !d.wild.offer); const k = d.wild.key;
  d.fit = false; d.divide(); assert.equal(d.wild.offer, null, 'only at the first'); assert.equal(d.wild.key, k);
  const kids = cell(); kids.wild.open = []; kids.divide(); assert.equal(kids.wild.offer, null, 'none open (the children\'s page): no offer');
});

test('light bags: a dash blinds every hunter near you, then they need time to fill', () => {
  const d = cell(); choose(d, 'scint'); const near = hunterAt(d, 150), far = hunterAt(d, FLASH.r + 400);
  onDash(d); assert.ok((near.stun ?? 0) >= 2, 'blinded'); assert.ok(!(far.stun ?? 0), 'too far');
  near.stun = 0; onDash(d); assert.ok(!(near.stun ?? 0), 'not again at once'); tick(d, FLASH.cool + 0.1); onDash(d); assert.ok((near.stun ?? 0) >= 2, 'again once filled');
});

test('slime sacs: a dash leaves a cloud, and a hunter in it slows to a crawl', () => {
  const d = cell(); choose(d, 'muco'); onDash(d); assert.equal(d.wild.slime.length, 1); const s = d.wild.slime[0];
  const t = hunterAt(d, 0); t.x = s.x; t.y = s.y; t.vx = 200; tick(d, 0.25); assert.ok(t.vx < 50, `slowed (${t.vx.toFixed(0)})`); assert.equal(d.wild.used, 1, 'a cloud that caught a hunter counts once'); tick(d, 0.25); assert.equal(d.wild.used, 1);
});

test('a coiling thread: it reaches out for the nearest small food and reels it in', () => {
  const d = cell(); choose(d, 'hapto'); const f = { id: 77, k: 'bact', x: d.me.x + 150, y: d.me.y, vx: 0, vy: 0, a: 0, r: 4, hp: 1, t: 0, got: 0, stuck: false, c: 0 } as Thing; d.things.push(f);
  tick(d, 0.05); assert.equal(d.wild.reel?.id, 77); const was = f.x - d.me.x; for (let i = 0; i < 10; i++) tick(d, 0.05); assert.ok(f.x - d.me.x < was - 60, 'pulled in');
});

test('chalk plates: each takes a whole bite and breaks off; one grows back every 12 s', () => {
  const d = cell(); choose(d, 'cocco'); assert.equal(d.wild.plates, PLATES); const hp = d.me.hp;
  d.harm(1, d.me.x + 30, d.me.y, true); assert.equal(d.me.hp, hp, 'the plate took it'); assert.equal(d.wild.plates, PLATES - 1);
  tick(d, PLATE_GROW + 0.01); assert.equal(d.wild.plates, PLATES, 'grew back');
  d.wild.plates = 0; d.me.hurt = 0; d.harm(1, d.me.x + 30, d.me.y, true); assert.ok(d.me.hp < hp, 'no plate: it bites');
});

test('a spring band: a bite flings you clear unhurt, then it needs 8 s', () => {
  const d = cell(); choose(d, 'myo'); const hp = d.me.hp, x0 = d.me.x;
  assert.ok(onBite(d, d.me.x + 30, d.me.y)); assert.equal(d.me.hp, hp); assert.ok(x0 - d.me.x >= SNAP.far - 1, 'flung away from the biter');
  d.me.hurt = 0; d.harm(1, d.me.x + 30, d.me.y, true); assert.ok(d.me.hp < hp, 'stretched: the next bite lands'); tick(d, SNAP.cool); assert.ok(onBite(d, d.me.x + 30, d.me.y), 'ready again');
});

test('wild organelles: the two shut ones open by their deeds and stay open', () => {
  const m = newCellMeta(); assert.deepEqual(wildOpen(m).sort(), [...WILD_START].sort());
  countDeed(m, 'near', 24); assert.equal(openWilds(m).length, 0); countDeed(m, 'near'); assert.deepEqual(openWilds(m).map((w) => w.key), ['myo']); assert.equal(openWilds(m).length, 0, 'once');
  assert.ok(!wildOpen(m).includes('cocco')); const r = endRun(m, true, 300, 1); assert.deepEqual(r.wilds.map((w) => w.key), ['cocco']); assert.equal(wildOpen(m).length, 5);
  const m2 = newCellMeta(); endRun(m2, true, 300, 0); assert.ok(!wildOpen(m2).includes('cocco'), 'shallow water does not count');
});

test('cell runs: a road to aim for starts one meal ahead on its gene, and the record counts it when the cell gets there', async () => {
  const { startRun, AIMS } = await import('../src/cellrun');
  const h = new Deep(1); startRun(h, 'plain', 0, 'hunt'); assert.equal(h.aim, 'hunt'); assert.equal(h.ate.amoeba, 1); assert.equal(h.next('amoeba')!.left, 1, 'one Amoeba away');
  const a = new Deep(1); startRun(a, 'plain', 0, 'armour'); assert.equal(a.next('foram')!.left, 1, 'one Foram away'); const p = new Deep(1); startRun(p, 'plain', 0); assert.equal(p.aim, null); assert.equal(p.next('foram')!.left, 2);
  assert.ok(Object.values(AIMS).every((x) => x.need));
  const m = newCellMeta(); assert.equal(endRun(m, true, 200, 0, 'garden', 'garden').reached, true); assert.equal(m.roads!.garden, 1);
  assert.equal(endRun(m, true, 200, 0, 'garden', 'hunt').reached, false); assert.equal(endRun(m, false, 200, 0, 'hunt', null).reached, false); assert.equal(m.roads!.garden, 1);
});

test('round 139: in the two deepest waters the wild organelle is offered as the run starts; a burst keeps its time and its cause', async () => {
  const { startRun } = await import('../src/cellrun');
  const deep = new Deep(1); deep.wild.open = ['cocco']; startRun(deep, 'plain', 4); assert.deepEqual(deep.wild.offer, ['cocco']);
  const shallow = new Deep(1); startRun(shallow, 'plain', 3); assert.equal(shallow.wild.offer, null, 'shallower: at the first division');
  const d = cell(); const t = hunterAt(d, 30); d.me.hp = 1; d.harm(1, t.x, t.y, true); assert.deepEqual(d.bursts.map((b) => b.by), ['didi']);
});

test('round 140: the thread ties every hunter in its reach: held off at its length and dragged after you, then let go', () => {
  const d = cell(); choose(d, 'hapto'); const t = hunterAt(d, 60), u = hunterAt(d, -70); tick(d, 0.01);
  const far = (q: Thing) => Math.hypot(q.x - d.me.x, q.y - d.me.y) - d.me.r - q.r;
  assert.equal(d.wild.ties.length, 2, 'both tied'); assert.ok(far(t) >= HAPTO.gap - 0.01 && far(u) >= HAPTO.gap - 0.01, 'pushed out to the thread\u2019s length'); assert.equal(d.wild.marks.filter((m) => m.k === 'tie').length, 2, 'each marked'); assert.equal(d.wild.saves, 1);
  for (let i = 0; i < 60; i++) { t.x -= 5; d.me.x += 3; tick(d, 1 / 60); } assert.ok(far(t) >= HAPTO.gap - 0.01, 'it swims at you and cannot close');
  for (let i = 0; i < 60 * (HAPTO.hold - 0.9); i++) tick(d, 1 / 60); assert.equal(d.wild.ties.length, 0, 'let go after the hold, before its next lash');
});

test('round 140: each save leaves something to see: a blinded mark, a gripping blob, chalk flying, a trail', () => {
  const a = cell(); choose(a, 'scint'); const h = hunterAt(a, 70); onDash(a); assert.equal(a.wild.marks[0]?.k, 'blind'); assert.equal(a.wild.marks[0]?.id, h.id); assert.equal(a.wild.saves, 1);
  const b = cell(); choose(b, 'cocco'); onBite(b, b.me.x + 20, b.me.y); assert.ok(b.wild.shards.length >= 5); tick(b, 2); assert.equal(b.wild.shards.length, 0, 'gone in a moment');
  const s = cell(); choose(s, 'myo'); const x0 = s.me.x; onBite(s, s.me.x + 20, s.me.y); assert.equal(s.wild.snapX, x0); assert.ok(s.wild.snapT > 0.5);
});

test('round 140: each wild organelle becomes a real organ on the first animal when the cell goes on into the Cambrian', async () => {
  const { WILD_TO } = await import('../src/wild'); const { PART } = await import('../src/data'); const { CELL_TO } = await import('../src/deep'); const { Sim, newGenome } = await import('../src/sim');
  for (const w of WILDS) { const p = WILD_TO[w.key] as keyof typeof PART; assert.ok(PART[p], `${w.key} names a real part`);
    /* first in the list, as the card puts it, ahead of a full cell's parts: it must land (round 140: with no spot on the body all but the plate came back as DNA) */
    const s = new Sim(newGenome('arrow'), 'normal', 0, null), h = s.fromCell([w.key, 'eyespot', 'shell', 'whip', 'darts', 'mouth', 'cilia'], 5, { ...CELL_TO, ...WILD_TO });
    assert.deepEqual(h.placed[0], [w.key, p], `${w.name} becomes ${PART[p].name}: ${JSON.stringify(h.refund)}`); s.takeCell(h); assert.ok(s.me.g.parts.some((q) => q.k === p)); }
});
