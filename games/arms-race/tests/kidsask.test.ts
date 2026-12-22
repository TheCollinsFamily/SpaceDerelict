/** The tablet's questions in the cell stage (src/kidsask.ts, Dec 22 2026: "The Cell earns Mudpuppy coins, the same way the other Learning
 *  Lab games do"): every question the page can ask has one right answer among different choices, a real curriculum item and a stable key,
 *  the right answer is never the only longest button, and nothing is asked that the go did not teach. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ownQuestions, PART } from '../src/kidsask';
import { SOURCE, type DeepPart, type Kind } from '../src/deep';

const ITEMS = new Set(['sci.6.cells', 'sci.8.genetics', 'sci.3.food-chains']);
const giver = (k: DeepPart) => (Object.keys(SOURCE) as Kind[]).find((q) => SOURCE[q]!.gives.includes(k))!;

test('every own question: one right answer, different choices, a real item, a stable key, never the longest', () => {
  const parts = Object.keys(PART) as DeepPart[];
  let n = 0;
  for (let run = 0; run < 400; run++) {
    const some = parts.filter(() => Math.random() < 0.4);
    for (const older of [false, true]) {
      const qs = ownQuestions({ parts: some.map((k) => ({ k, from: giver(k) })), vacuole: Math.random() < 0.5, hunter: Math.random() < 0.5, divided: true, copied: Math.random() < 0.5 }, older);
      for (const q of qs) {
        n++;
        assert.ok(ITEMS.has(q.curr), q.key);
        assert.match(q.key, /^[a-z:-]+$/);
        assert.equal(q.choices.length, 3, q.key);
        assert.ok(q.right >= 0 && q.right < 3);
        const ids = q.choices.map((c) => c.part ?? c.nuc ?? c.label);
        assert.equal(new Set(ids).size, 3, `${q.key}: ${ids.join(' / ')}`);
        assert.ok(q.choices.every((c) => c.spoken), q.key);
        if (!q.choices[0].part && !q.choices[0].nuc) { const L = q.choices.map((c) => c.label.length), r = L[q.right]; assert.ok(L.some((l, i) => i !== q.right && l >= r), `${q.key}: the right answer is the longest`); }
        assert.ok(q.teach.length > 20 && q.text.endsWith('?'));
      }
    }
  }
  assert.ok(n > 1000);
});

test('nothing is asked that the go did not teach', () => {
  assert.deepEqual(ownQuestions({ parts: [], vacuole: false, hunter: false, divided: false }, false), []);
  const qs = ownQuestions({ parts: [{ k: 'cilia', from: 'prey' }], vacuole: false, hunter: false, divided: true }, false).map((q) => q.key);
  assert.deepEqual(qs, ['part:cilia', 'genes-from-food', 'divide']);
  // a child of six and up is asked what the part does, in words; a younger one finds it among three pictures
  assert.deepEqual(ownQuestions({ parts: [{ k: 'cilia', from: 'prey' }], vacuole: false, hunter: false, divided: false }, true).map((q) => q.key), ['does:cilia', 'genes-from-food']);
  const g = ownQuestions({ parts: [{ k: 'eyespot', from: 'alga' }], vacuole: false, hunter: false, divided: false }, false).find((q) => q.key === 'genes-from-food')!;
  assert.match(g.choices[g.right].label, /Euglenas/);
});

test('round 47: the nucleus he watched copy itself is asked first, in pictures for the young and in words from six', () => {
  const young = ownQuestions({ parts: [{ k: 'cilia', from: 'prey' }], vacuole: false, hunter: false, divided: true, copied: true }, false);
  assert.deepEqual(young.map((q) => q.key), ['nucleus-copy', 'part:cilia', 'genes-from-food', 'divide']);
  const y = young[0]; assert.equal(y.choices[y.right].nuc, 'two'); assert.deepEqual(new Set(y.choices.map((c) => c.nuc)), new Set(['two', 'none', 'food']));
  const old = ownQuestions({ parts: [], vacuole: false, hunter: false, divided: true, copied: true }, true)[0];
  assert.equal(old.key, 'nucleus-copy'); assert.match(old.choices[old.right].label, /^Its nucleus/);
  assert.equal(ownQuestions({ parts: [], vacuole: false, hunter: false, divided: false, copied: false }, true).length, 0);
});
