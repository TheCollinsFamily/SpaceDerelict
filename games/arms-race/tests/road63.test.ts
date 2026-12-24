// Round 63 (R62a, a fresh critic: "Playing the 'intended' campaign leaves me four animals to pick from"): the cell's road is a gift, never a gate.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { onRoad, ROAD_GIFT, ROADS, type RoadKey } from '../src/deep';
import { STARTS } from '../src/data';

test("the cell's road gives a gift to its animals and never shuts the others", () => {
  assert.ok(ROAD_GIFT >= 20, 'a gift worth having');
  for (const rk of Object.keys(ROADS) as RoadKey[]) { const on = STARTS.filter((s) => onRoad(rk, s.key)); assert.ok(on.length >= 3, rk); assert.ok(on.length < STARTS.length, rk); }
  // The start screen: a start is shut only by its own deed (shut), never by the road; the hand-off adds the gift on the road.
  const main = readFileSync('src/main.ts', 'utf8');
  assert.ok(!/offRoad|Not on your cell's road/.test(main), 'no road gate left on the start screen');
  assert.match(main, /const no = shut\(p\.id\), b = document\.createElement\('button'\)/);
  assert.match(main, /sim\.dna \+= dna \+ gift;/);
});
