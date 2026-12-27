/** Round 167 (the stand-in: "go through it as a player would: the first minute, the tenth run, a death, Continue after a crash, a phone
 *  screen"): Continue goes on into play, the run under way is counted, the page asks for nothing that is not there. Shots: notes/round-167. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('a cell run is kept again the moment a choice on screen is answered, so Continue after it is play, not the same card', () => {
  const m = fs.readFileSync('src/main.ts', 'utf8'), k = m.match(/const keptKey = \(d: Deep\) => `([^`]*)`/)?.[1] ?? '';
  for (const w of ['d.fit', 'd.wild.offer', 'd.draft', 'd.arrive', 'd.placeOffer', 'd.div', 'd.route.length', 'd.time / 30']) assert.ok(k.includes(w), w);
  assert.equal((m.match(/keptKey\(d\)/g) ?? []).length, 2, 'kept and continued by the same key');
});

test('Records count a cell run once it is begun, and the one under way', () => {
  const m = fs.readFileSync('src/main.ts', 'utf8'); assert.match(m, /m\.begun = Math\.max\(m\.begun \?\? 0, m\.runs\) \+ 1/); assert.match(m, /k: 'runs', v: String\(Math\.max\(m\.begun \?\? 0, m\.runs \+ under\)\)/);
  assert.ok(m.includes("k: 'run under way'"));
});

test('the page has its icon, so the browser is not answered with a 404', () => {
  assert.ok(fs.readFileSync('public/index.html', 'utf8').includes('<link rel="icon" href="favicon.ico">')); assert.ok(fs.statSync('public/favicon.ico').size > 1000);
});

test('each of the six cell families has its own outline drawn round the cell, and the engulfer\'s mouth opens for what it can swallow', () => {
  const s = fs.readFileSync('src/deepdraw.ts', 'utf8'), f = s.slice(s.indexOf('  famFx(d: Deep, t: number) {'), s.indexOf('  grown(d: Deep) {'));
  for (const k of ['urchin', 'rocket', 'engulfer', 'lighthouse', 'harpooner', 'sentinel']) assert.ok(f.includes(`F.has('${k}')`), k);
  assert.match(f, /q\.r > r \* d\.gulp/, 'the mouth opens only for what fits'); assert.ok(f.includes('this.mouthO'));
});

test('four synergies: an organelle inside with a part outside; each forms, is told once a run, and does what it says', async () => {
  const { Deep } = await import('../src/deep'); const { SYNERGIES } = await import('../src/families');
  assert.equal(SYNERGIES.length, 4); for (const y of SYNERGIES) assert.ok(y.name && y.does && y.look && y.part.length, y.key);
  const d = new Deep(1); d.has.add('whip'); d.guests.push('mito', 'mito'); assert.ok(d.syns.has('powerhouse'));
  d.has.add('shell'); d.org.perox = 1; assert.ok(d.syns.has('ironwall')); d.evs = []; d.step(1 / 60, { dx: 0, dy: 0, dash: false }); assert.deepEqual(d.evs.filter((e) => e.k === 'syn').map((e) => (e as { key: string }).key).sort(), ['ironwall', 'powerhouse']);
  d.evs = []; d.step(1 / 60, { dx: 0, dy: 0, dash: false }); assert.equal(d.evs.filter((e) => e.k === 'syn').length, 0, 'told once');
  const e = new Deep(1); e.has.add('shell'); const before = e.me.hp; e.me.hurt = 0; e.harm(1, e.me.x, e.me.y, true); const plain = before - e.me.hp;
  const f = new Deep(1); f.has.add('shell'); f.org.perox = 1; f.me.hurt = 0; const b2 = f.me.hp; f.harm(1, f.me.x, f.me.y, true); assert.ok(b2 - f.me.hp < plain, `iron wall: ${b2 - f.me.hp} < ${plain}`);
  const m = fs.readFileSync('src/main.ts', 'utf8'); assert.ok(m.includes("case 'syn':") && m.includes('Synergies: what you build inside'));
});

test('no two elements of the page share an id (the campaign\'s button and the species card\'s were both c-go: the card\'s never closed from its button)', () => {
  const ids = [...fs.readFileSync('public/index.html', 'utf8').matchAll(/ id="([^"]+)"/g)].map((m) => m[1]), dup = ids.filter((x, i) => ids.indexOf(x) !== i); assert.deepEqual(dup, []);
});

test('a phone held sideways: the title and the front ends scroll, the map cards\' text is 14 px with danger and gain icons, the cell\'s HUD has a floor', () => {
  const css = fs.readFileSync('public/style.css', 'utf8'), r = css.slice(css.indexOf('round 167 (the stand-in: "Make the node info card readable'));
  assert.match(r, /#deep-ui \.place em[^{]*\{ font-size: 14px/); assert.ok(r.includes("content: '\\26A0\\FE0E'") && r.includes("content: '\\2726'"));
  assert.match(css, /@media \(max-height: 520px\) \{\s*#title, #hub \{ overflow-y: auto;/);
  assert.match(fs.readFileSync('src/deepdraw.ts', 'utf8'), /hudU\(H: number\) \{[^}]*0\.75 \* k\)/);
});
