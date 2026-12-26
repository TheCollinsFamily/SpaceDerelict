/** The words on screen are read by the game's narrator, never by a computer voice (Collins, Dec 23 2026: "whatever you used for audio is
 *  fucking awful and obviously a computer talking, we have way better on rfab"). Fails when a sentence the game can read has no narrator
 *  file (a new line added without `node tools/art/voice.cjs --walk`), when a file the bank names is missing, or when anything in src/
 *  reaches for the browser's voice again. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { clipFor, sentences, keyOf, hashOf } from '../src/readkey';
import { READ_BANK } from '../src/readvoice';

const G = process.cwd(), req = eval('require') as NodeRequire;
const bank = { exact: new Set(READ_BANK.exact), silent: new Set(READ_BANK.silent), patterns: READ_BANK.patterns.map(([k, h]) => [new RegExp(k), h] as [RegExp, string]) };

test('nothing in the game speaks with the browser voice', () => {
  const src = path.join(G, 'src');
  for (const f of fs.readdirSync(src).filter((x) => x.endsWith('.ts'))) {
    const t = fs.readFileSync(path.join(src, f), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    assert.ok(!/speechSynthesis|SpeechSynthesisUtterance/.test(t), `${f} uses the browser's voice`);
  }
});

test('every sentence the game can read has a narrator file (or is silent on purpose)', () => {
  const { all } = req(path.join(G, 'tools', 'art', 'read-collect.cjs')).collect() as { all: Map<string, { say: string; from: string }> };
  const none: string[] = [];
  for (const [k, v] of all) {
    // A pattern is looked up as itself; a sentence as the game shows it.
    const hit = k.includes('*') ? READ_BANK.patterns.some(([, h]) => h === hashOf(k)) : clipFor(bank, v.say) !== null;
    if (!hit) none.push(`${v.from}: ${v.say}`);
  }
  assert.equal(none.length, 0, `${none.length} sentences have no narrator file. Run: node tools/art/voice.cjs --walk\n  ` + none.slice(0, 40).join('\n  '));
});

test('every file the bank names is in public/voice, and is real sound', () => {
  const dir = path.join(G, 'public', 'voice'), missing: string[] = [];
  for (const h of [...READ_BANK.exact, ...READ_BANK.patterns.map(([, h]) => h).filter((h) => !bank.silent.has(h))]) {
    const f = path.join(dir, `read_${h}.webm`); if (!fs.existsSync(f) || fs.statSync(f).size < 1500) missing.push(f);
  }
  assert.equal(missing.length, 0, 'missing or empty: ' + missing.slice(0, 20).join(' '));
});

test('a sentence with live numbers finds its spoken form', () => {
  // The same sentence with other numbers is the same file.
  const a = sentences('The cell divides: 2 of 4. Your daughter cell gets the parts you put on her.'), b = sentences('The cell divides: 3 of 4.');
  assert.equal(a.length, 2); assert.equal(keyOf(a[0]), keyOf(b[0]));
  assert.notEqual(clipFor(bank, a[0]), null, 'the division card heading');
  assert.equal(clipFor(bank, 'The Stentor gets away, and tears off 12 DNA.'), clipFor(bank, 'The Stentor gets away, and tears off 30 DNA.'));
  assert.notEqual(clipFor(bank, 'The Stentor gets away, and tears off 12 DNA.'), null, 'a line with a live number');
  // "J. B. S. Haldane" is one sentence.
  assert.equal(sentences('In the 1920s, Alexander Oparin and J. B. S. Haldane imagined a young sea. In 1953 it changed.').length, 2);
});
