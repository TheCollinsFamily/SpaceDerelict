/**
 * Loaded first by every tool that calls the RFab API: puts the key Windows holds NOW (HKCU\Environment) into this process's RFAB_API_KEY.
 *
 * Why (Dec 25 2026, Collins: "I keep noticing claims like art failed ... as a recurring issue whats going on"): a Claude session keeps the
 * environment it was started with. When the key was replaced in Windows, every session already open kept the old one, and every picture and
 * narrator line asked from it came back 401, reported as "art failed" or "owed on the key". Windows had the working key all along.
 * The key itself is never written here; off Windows, or with no value in the registry, the process's own variable is kept.
 */
const { execFileSync } = require('node:child_process');
if (process.platform === 'win32') {
  try {
    const out = execFileSync('reg', ['query', 'HKCU\\Environment', '/v', 'RFAB_API_KEY'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true });
    const m = /RFAB_API_KEY\s+REG_(?:EXPAND_)?SZ\s+(\S+)/.exec(out);
    if (m && m[1].trim()) process.env.RFAB_API_KEY = m[1].trim();
  } catch { /* no value in the registry: keep the process's own */ }
}
module.exports = () => (process.env.RFAB_API_KEY || '').trim();
