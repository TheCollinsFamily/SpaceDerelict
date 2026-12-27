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
/* Dec 25 2026: with the Station's clone behind (244 commits, no draw-cli.js yet), every picture went to rfab.ai and cost money without a word. Now it
   pulls the Station once and, if the tool is still missing, says so out loud. */
let said = false; exports.ready = () => { if (fs.existsSync(CLI)) return true; try { require('child_process').execFileSync('git', ['-C', path.dirname(path.dirname(CLI)), 'pull', '-q', '--rebase'], { stdio: 'ignore', timeout: 120000 }); } catch { /* offline or a dirty tree: told below */ } if (fs.existsSync(CLI)) return true; if (!said) { said = true; console.warn(`NOT FREE: ${CLI} is missing even after a pull, so pictures go to rfab.ai and cost RFab tokens. Pull C:/Users/Merry/dev/claude-deck.`); } return false; };
/* Dec 26 2026 (round 152): seven pictures at once met ChatGPT's rate limit (429 Too Many Requests); draw-cli read that as the plan being out of
   pictures, remembered it for an hour and drew the next fifteen on rfab.ai, paid. A 429 is a wait, not an empty plan: every picture here now asks
   for the ChatGPT way only (--via codex), and a rate limit is waited out and tried again (30 s, 1 min, 2 min, 4 min); only then does it fail, out
   loud. Set CAMBRIAN_DRAW_VIA=auto to allow the paid way on purpose. */
const VIA = process.env.CAMBRIAN_DRAW_VIA || 'codex', limited = (m) => /429|too many requests|rate.?limit|usage limit|try again/i.test(String(m || ''));
exports.draw = async (prompt, ar = '1:1', refs = []) => { for (let i = 0; ; i++) { try { return await drawOnce(prompt, ar, refs); } catch (e) { if (VIA !== 'codex' || i >= 4 || !limited(e.message)) throw e; await new Promise((r) => setTimeout(r, 30000 * 2 ** i)); } } };
const drawOnce = (prompt, ar = '1:1', refs = []) => new Promise((done, failed) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cambrian-draw-')), pf = path.join(dir, 'prompt.txt'), out = path.join(dir, 'out.png');
  fs.writeFileSync(pf, prompt);
  const args = [CLI, '--prompt-file', pf, '--out', out, '--size', SIZE[ar] || '1024x1024', '--tag', 'cambrian-art', '--json', '--via', VIA, ...refs.flatMap((r) => ['--ref', r])];
  execFile(process.execPath, args, { windowsHide: true, timeout: 8 * 60000, maxBuffer: 1 << 20 }, (e, so) => {
    let j = null; try { j = JSON.parse(String(so).trim().split(/\r?\n/).pop()); } catch { /* none */ }
    const clean = () => fs.rm(dir, { recursive: true, force: true }, () => {});
    if (!j || !j.ok) { clean(); return failed(new Error((j && j.error) || (e && e.message) || 'draw-cli gave no answer')); }
    const buf = fs.readFileSync(out); clean(); done({ buf, via: j.via, tokens: j.tokens, why: j.why });
  });
});
