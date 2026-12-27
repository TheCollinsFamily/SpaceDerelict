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
