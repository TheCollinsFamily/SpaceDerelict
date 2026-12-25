/**
 * A picture on Collins's own ChatGPT plan (free, no RFab tokens), through the Station's draw-cli.js (Codex's built-in image tool).
 * Dec 25 2026: plain pictures go this way first; rfab.ai stays for what needs its own models or its picture-from-picture (img2img) route.
 *   const { draw } = require('./chatgpt.cjs');  const buf = await draw(prompt, '16:9');  // -> { buf, via, tokens, why } or throws
 * draw-cli falls back to rfab.ai by itself only when Codex is not signed in to a ChatGPT plan or the plan is out of pictures for now;
 * `via` says which way it went. Many at once are fine (each is its own Codex run).
 */
const fs = require('fs'), path = require('path'), os = require('os'), { execFile } = require('child_process');
const CLI = 'C:/Users/Merry/dev/claude-deck/src/draw-cli.js';
const SIZE = { '16:9': '1536x1024', '9:16': '1024x1536', '1:1': '1024x1024', '3:2': '1536x1024', '2:3': '1024x1536' };
exports.ready = () => fs.existsSync(CLI);
exports.draw = (prompt, ar = '1:1', refs = []) => new Promise((done, failed) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cambrian-draw-')), pf = path.join(dir, 'prompt.txt'), out = path.join(dir, 'out.png');
  fs.writeFileSync(pf, prompt);
  const args = [CLI, '--prompt-file', pf, '--out', out, '--size', SIZE[ar] || '1024x1024', '--tag', 'cambrian-art', '--json', ...refs.flatMap((r) => ['--ref', r])];
  execFile(process.execPath, args, { windowsHide: true, timeout: 8 * 60000, maxBuffer: 1 << 20 }, (e, so) => {
    let j = null; try { j = JSON.parse(String(so).trim().split(/\r?\n/).pop()); } catch { /* none */ }
    const clean = () => fs.rm(dir, { recursive: true, force: true }, () => {});
    if (!j || !j.ok) { clean(); return failed(new Error((j && j.error) || (e && e.message) || 'draw-cli gave no answer')); }
    const buf = fs.readFileSync(out); clean(); done({ buf, via: j.via, tokens: j.tokens, why: j.why });
  });
});
