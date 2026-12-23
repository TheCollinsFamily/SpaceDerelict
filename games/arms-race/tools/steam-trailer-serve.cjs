// Serves the Steam trailer to the Steamworks page in the browser, so an agent can upload a file bigger than the browser tool's 10 MB limit.
// node tools/steam-trailer-serve.cjs [file]   (port 47391; stop it when the upload is done)
// Then, in the Steamworks trailers tab (javascript_tool), with the page's file input as `inp`:
//   const b = await (await fetch('http://127.0.0.1:47391/trailer.mp4')).blob();
//   const f = new File([b], 'evolution-cambrian-explosion-trailer.mp4', { type: 'video/mp4' });
//   const dt = new DataTransfer(); dt.items.add(f); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true }));
// The headers let an https page read it (CORS, and Chrome's Private Network Access preflight).
const http = require('http'), fs = require('fs'), path = require('path');
const FILE = process.argv[2] || path.join(__dirname, '..', 'promo', 'trailer-49', 'evolution-cambrian-explosion-trailer.mp4');
const H = { 'Access-Control-Allow-Origin': 'https://partner.steamgames.com', 'Access-Control-Allow-Private-Network': 'true', 'Access-Control-Allow-Methods': 'GET', 'Access-Control-Allow-Headers': '*' };
http.createServer((q, r) => {
  if (q.method === 'OPTIONS') { r.writeHead(204, H); return r.end(); }
  if (q.url !== '/trailer.mp4') { r.writeHead(404, H); return r.end(); }
  r.writeHead(200, { ...H, 'Content-Type': 'video/mp4', 'Content-Length': fs.statSync(FILE).size }); fs.createReadStream(FILE).pipe(r);
}).listen(47391, '127.0.0.1', () => console.log('serving', FILE, 'on http://127.0.0.1:47391/trailer.mp4'));
