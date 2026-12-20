"""
Makes a backdrop repeat sideways without a seam and without mirroring: its right end is laid over its left end, cut along the path where the
two differ least, and blended wide for light and color, narrow for detail. The picture loses the width of the overlap.
    python tools/art/tile.py <in dir of untouched bg_*.webp> <out dir> [name ...]      run it on untouched pictures only, never twice
The untouched pictures of the first 25 seas are in git, before round 8.
"""
import glob, os, sys
import numpy as np
from PIL import Image

def size(x, w, h, how=Image.BILINEAR): return np.stack([np.asarray(Image.fromarray(x[..., i].astype(np.float32), 'F').resize((w, h), how)) for i in range(x.shape[2])], 2)
def blur(x, s):
    n = int(3 * s) + 1; k = np.exp(-np.arange(-n, n + 1) ** 2 / (2 * s * s)); k /= k.sum()
    for ax in (0, 1): q = np.pad(x, [(n, n) if i == ax else (0, 0) for i in range(3)], mode='edge'); x = sum(k[i] * np.take(q, np.arange(i, i + x.shape[ax]), axis=ax) for i in range(2 * n + 1))
    return x.astype(np.float32)
down = lambda x: blur(x, 1.0)[::2, ::2]
up = lambda x: size(x, x.shape[1] * 2, x.shape[0] * 2)

src, out, only = sys.argv[1], sys.argv[2], sys.argv[3:]; os.makedirs(out, exist_ok=True)
SHARE = {'emu': 0.2, 'burgess': 0.22, 'greenland': 0.22, 'kaili': 0.15, 'utah': 0.15}  # where a cliff runs off one end, a short overlap leaves it a clean edge
def tile(a, share=0.3):
    h, w, _ = a.shape; n = int(w * share); A = a[:, w - n:].astype(np.float32); B = a[:, :n].astype(np.float32)  # A goes on into B
    s = 4; a4, b4 = (blur(x, 3)[::s, ::s] for x in (A, B)); g = lambda x: 4 * sum(np.abs(v) for v in np.gradient(x.mean(2)))
    m = n // s; e = np.abs(a4 - b4).sum(2)[:, :m] + 1.2 * (g(a4) + g(b4))[:, :m]; H, M = e.shape; c = e.copy(); c[:, :int(M * .18)] += 1e5; c[:, int(M * .82):] += 1e5
    for y in range(1, H): q = np.pad(c[y - 1], 1, constant_values=1e9); c[y] += np.minimum(np.minimum(q[:-2], q[1:-1]), q[2:])
    path = np.zeros(H, int); path[-1] = c[-1].argmin()
    for y in range(H - 2, -1, -1): x = path[y + 1]; lo = max(0, x - 1); path[y] = lo + c[y, lo:x + 2].argmin()
    p = np.interp(np.arange(h), np.arange(H) * s, path * s + s / 2); mask = (np.arange(n)[None] >= p[:, None]).astype(np.float32)[..., None]  # 1: B
    L = 6; H2, W2 = (int(np.ceil(v / 2 ** L) * 2 ** L) for v in (h, n)); pad = lambda x: np.pad(x, ((0, H2 - h), (0, W2 - n), (0, 0)), mode='edge')
    P, Q, K = pad(A), pad(B), pad(mask); res = []
    for _ in range(L):
        P1, Q1, K1 = down(P), down(Q), down(K)
        res.append((P - up(P1)) * (1 - K) + (Q - up(Q1)) * K); P, Q, K = P1, Q1, K1
    r = P * (1 - K) + Q * K
    for d in reversed(res): r = up(r) + d
    r = r[:h, :n]; t = np.linspace(0, 1, n)[None, :, None]; edge = np.clip(np.minimum(t, 1 - t) / 0.12, 0, 1); raw = np.where(t < .5, A, B); r = r * edge + raw * (1 - edge)  # the ends are exactly the picture's own
    return np.concatenate([r, a[:, n:w - n].astype(np.float32)], 1).clip(0, 255).astype(np.uint8)
for f in sorted(glob.glob(os.path.join(src, 'bg_*.webp'))):
    k = os.path.basename(f)[3:-5]
    if only and k not in only: continue
    a = np.array(Image.open(f).convert('RGB')); t = tile(a, SHARE.get(k, 0.3)); Image.fromarray(t).save(os.path.join(out, f'bg_{k}.webp'), quality=90, method=6); print(k, a.shape[1], '->', t.shape[1])
