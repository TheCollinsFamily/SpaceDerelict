/**
 * Every sentence the game can read aloud (src/read.ts), for the narrator (tools/art/voice.cjs --read makes the files).
 * Three sources, merged:
 *   src   every string and template in src/*.ts that reads like words, its ${...} parts as * (a pattern), its HTML tags taken out;
 *   kids  every question, teaching and answer the children's tablet can ask (src/kidsask.ts ownQuestions, all its cases);
 *   walk  what a headless player actually heard (tools/readwalk.cjs writes tools/art/read-heard.json).
 * The split into sentences and the keys are src/readkey.ts, the same code the game runs.
 *   node tools/art/read-collect.cjs     prints the counts and writes nothing
 */
const fs = require('fs'), path = require('path');
const G = path.join(__dirname, '..', '..'), SRC = path.join(G, 'src'), HEARD = path.join(__dirname, 'read-heard.json');
const esbuild = require(path.join(G, 'node_modules', 'esbuild')), ts = require(path.join(G, 'node_modules', 'typescript'));

/** The game's own code, bundled for node: the sentence split and keys, and the tablet's questions. */
function gameCode() {
  const tmp = path.join(G, 'dist-test', '_readcode-' + process.pid + '.cjs'); fs.mkdirSync(path.dirname(tmp), { recursive: true });
  esbuild.buildSync({ stdin: { contents: "export * from './src/readkey'; export { ownQuestions, PART as KID_PART } from './src/kidsask'; export { SITES } from './src/data';", resolveDir: G, loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', outfile: tmp, loader: { '.json': 'json' }, logLevel: 'error', define: { 'window': 'globalThis' } });
  try { return require(tmp); } finally { try { fs.unlinkSync(tmp); } catch { /* in use */ } }
}

// The files that read words aloud (they import src/read.ts) and the ones whose words they put on the cards they read. Words read from
// elsewhere (the start screen's animals, from data.ts) come in by the walk; a sentence neither finds fails tests/readvoice.test.ts.
const READ_FROM = ['main.ts', 'deep.ts', 'deepdraw.ts', 'editor.ts', 'kidsask.ts', 'kids.ts', 'cellrun.ts', 'origins.ts', 'reel.ts' /* round 174: the epilogue's story */];
const ENT = { '&amp;': '&', '&nbsp;': ' ', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&rsquo;': '’', '&mdash;': '—', '&ndash;': '–', '&times;': '×', '&hellip;': '…' };
const H = '\u0001';

/** The words of one string or template: tags out, ${...} as the hole mark, or null if it is not words. */
function words(raw) {
  let t = raw.replace(/<\/?(h\d|p|li|ul|ol|div|br|dt|dd|dl|nav|button|small|section|header|footer|canvas|figure|figcaption|table|tr|td)\b[^>]*>/gi, ' | ').replace(/<[^>]*>/g, ' ').replace(/&[a-z#0-9]+;/gi, (e) => ENT[e] ?? ' ');
  return t.replace(/\s+/g, ' ').replace(/ ([,.;:!?])/g, '$1').trim();
}

/** A piece of code, a style, a file name or a key, not words. */
const codey = (s) => /[{};=\\_/<>]|=>|\b[a-z]+\.\w|\w\(|\b\d+(px|ms|vh|vw|em|deg|s)\b|#[0-9a-f]{3,6}\b|\b[a-z]+[A-Z][a-zA-Z]*\b|\b\w+\.(ts|js|webm|webp|png|jpg|json|mp3)\b|https?:/.test(s) || /^[a-z]+:[a-z]\w*$/.test(s) /* round 151: a key like more:div */;

function fromSource(R) {
  const out = new Map(); // key -> { say, from, file }
  for (const f of READ_FROM.filter((x) => fs.existsSync(path.join(SRC, x)))) {
    const text = fs.readFileSync(path.join(SRC, f), 'utf8'), sf = ts.createSourceFile(f, text, ts.ScriptTarget.Latest, true);
    const add = (raw, named) => {
      const w = words(raw); if (!w) return;
      for (const s of w.replace(new RegExp(H, 'g'), '*').split(/\s*\|\s*/).flatMap((b) => R.sentences(b))) {
        const k = R.keyOf(s); if (!k || codey(s)) continue;
        const lit = k.replace(/\*/g, ' ').replace(/#/g, ' '), ws = lit.match(/[a-z][a-z'’-]+/g) ?? [];
        if (k.includes('*')) { if (ws.length < 2 || lit.replace(/[^a-z]/g, '').length < 4 || /^\W*\*\W*$/.test(k)) continue; }
        else if (ws.length < 2 && !(named && /^[A-Z]/.test(s) && ws.length >= 1)) continue;
        if (!out.has(k)) out.set(k, { say: s, from: k.includes('*') ? 'pattern' : 'src', file: f });
      }
    };
    const visit = (n) => {
      if (ts.isImportDeclaration(n) || ts.isExportDeclaration(n) || ts.isLiteralTypeNode(n)) return;
      const p = n.parent;
      const skip = p && (ts.isElementAccessExpression(p) || ts.isCaseClause(p) || (ts.isBinaryExpression(p) && /===|!==|==|!=|in$/.test(p.operatorToken.getText())) || (ts.isPropertyAssignment(p) && p.name === n) || (ts.isBinaryExpression(p) && p.operatorToken.kind === ts.SyntaxKind.EqualsToken && /\.(className|id|dataset\.\w+)$/.test(p.left.getText())) /* round 151: a class name set by assignment */ || (ts.isCallExpression(p) && /\b(querySelector|querySelectorAll|getElementById|\$|getItem|setItem|addEventListener|test|startsWith|includes|log|warn|error|key|classList)\b|\.(add|remove|toggle|has|get|set)$/.test(p.expression.getText())));
      const named = p && ts.isPropertyAssignment(p) && /^(name|title)$/.test(p.name.getText());
      if (!skip && (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n))) add(n.text, named);
      else if (!skip && ts.isTemplateExpression(n)) add(n.head.text + n.templateSpans.map((s) => H + s.literal.text).join(''), false);
      else if (!skip && ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.PlusToken && !(p && ts.isBinaryExpression(p) && p.operatorToken.kind === ts.SyntaxKind.PlusToken)) {
        // 'You bring ' + n + ' DNA with you.': the whole sum, its parts that are not words as holes.
        const parts = [], flat = (x) => { if (ts.isBinaryExpression(x) && x.operatorToken.kind === ts.SyntaxKind.PlusToken) { flat(x.left); flat(x.right); } else if (ts.isParenthesizedExpression(x)) flat(x.expression); else parts.push(x); }; flat(n);
        if (parts.some((x) => ts.isStringLiteral(x) || ts.isNoSubstitutionTemplateLiteral(x))) add(parts.map((x) => ts.isStringLiteral(x) || ts.isNoSubstitutionTemplateLiteral(x) ? x.text : ts.isTemplateExpression(x) ? x.head.text + x.templateSpans.map((s) => H + s.literal.text).join('') : H).join(''), false);
      }
      ts.forEachChild(n, visit);
    };
    visit(sf);
  }
  return out;
}

/** Every own question the tablet can ask, in every case it has: each part, from each kind of cell, young and older. */
function fromKids(R) {
  const out = new Map(), parts = Object.keys(R.KID_PART), froms = ['prey', 'alga', 'foram', 'amoeba', 'didi', 'other'];
  const say = (t) => { for (const s of R.sentences(t ?? '')) { const k = R.keyOf(s); if (k && !out.has(k)) out.set(k, { say: s, from: 'kids' }); } };
  for (const older of [false, true]) for (const from of froms) for (const k of parts) {
    const qs = R.ownQuestions({ parts: [{ k, from }], vacuole: true, hunter: true, divided: true, copied: true }, older);
    for (const q of qs) { say(q.teach); say(q.text); say(q.why); for (const c of q.choices) say(c.spoken || c.label); }
  }
  return out;
}

/** Round 169: each sea's twist, said in quiet water (main.ts quietSea): read from the data, so no literal in the source carries it. */
function fromSeas(R) {
  const out = new Map(); for (const T of R.SITES.flat()) for (const s of R.sentences(T.twist ?? '')) { const k = R.keyOf(s); if (k && !out.has(k)) out.set(k, { say: s, from: 'src' }); }
  return out;
}

function fromWalk(R) {
  const out = new Map(); if (!fs.existsSync(HEARD)) return out;
  for (const s of JSON.parse(fs.readFileSync(HEARD, 'utf8'))) { const k = R.keyOf(s); if (k && !out.has(k)) out.set(k, { say: s, from: k.includes('#') ? 'walk#' : 'walk' }); }
  return out;
}

/** All of it: key -> { say (the words as shown), from: src | pattern | kids | walk | walk# }. A walk line a pattern already covers is left out
 *  when it has a number in it (the pattern's spoken line says it without), kept when it is plain words (a name said in full beats the pattern). */
function collect() {
  const R = gameCode(), all = new Map();
  for (const m of [fromSource(R), fromKids(R), fromSeas(R), fromWalk(R)]) for (const [k, v] of m) if (!all.has(k)) all.set(k, v);
  const pats = [...all].filter(([k]) => k.includes('*')).map(([k]) => R.patternRe(k));
  for (const [k, v] of [...all]) if (v.from === 'walk#' && pats.some((re) => re.test(k))) all.delete(k);
  return { R, all };
}
module.exports = { collect };
if (require.main === module) {
  const { all } = collect(), by = {}; let chars = 0;
  for (const [, v] of all) { by[v.from] = (by[v.from] ?? 0) + 1; chars += v.say.length; }
  console.log(all.size + ' sentences, ' + chars + ' characters', JSON.stringify(by));
  if (process.argv[2] === '--list') for (const [k, v] of all) console.log(v.from.padEnd(7), (v.file ?? '').padEnd(12), v.say);
}
