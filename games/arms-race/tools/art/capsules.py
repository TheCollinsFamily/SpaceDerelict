"""Cuts promo/key-art into every Steam slot, with the painted name. python tools/art/capsules.py"""
import os, sys
from PIL import Image, ImageDraw, ImageFilter
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); K = os.path.join(G, 'promo', 'key-art'); O = os.path.join(G, 'promo', 'covers'); os.makedirs(O, exist_ok=True)
PAINTED = Image.open(os.path.join(G, 'tools', 'art', 'raw', '..', '..', '..', 'public', 'art', 'u_logo.webp')).convert('RGBA')

def cut(src, w, h, cx=.5, cy=.5, zoom=1.0):
    """Cover crop round a point of the picture."""
    im = Image.open(os.path.join(K, src)).convert('RGB'); s = max(w / im.width, h / im.height) * zoom; cw, ch = w / s, h / s
    x = min(max(cx * im.width - cw / 2, 0), im.width - cw); y = min(max(cy * im.height - ch / 2, 0), im.height - ch)
    out = im.resize((w, h), Image.LANCZOS, box=(x, y, x + cw, y + ch)); return out.filter(ImageFilter.UnsharpMask(1.6, 60, 2)) if s > 1.3 else out

def logo(w):
    """The painted name, w wide."""
    return PAINTED.resize((w, round(w * PAINTED.height / PAINTED.width)), Image.LANCZOS)

def shade(im, box, power=.55):
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).ellipse(box, fill=int(255 * power)); m = m.filter(ImageFilter.GaussianBlur(min(im.size) * .16)); im.paste(Image.new('RGB', im.size, (2, 10, 18)), (0, 0), m)

def cover(name, src, w, h, at, lw, quality=92, **crop):
    im = cut(src, w, h, **crop); L = logo(int(w * lw)); x, y = int(w * at[0] - L.width / 2), int(h * at[1] - L.height / 2); shade(im, (x - 20, y, x + L.width + 20, y + L.height)); im.paste(L, (x, y), L); im.save(os.path.join(O, f'{name}-{w}x{h}.jpg'), quality=quality); print(name, im.size)

cover('steam-header-capsule', 'wide-face.jpg', 920, 430, (.225, .34), .46, cy=.4)
cover('steam-small-capsule', 'wide-face.jpg', 462, 174, (.28, .50), .56, cx=.5, cy=.36)
cover('steam-main-capsule', 'wide-face.jpg', 1232, 706, (.225, .25), .46)
cover('steam-vertical-capsule', 'tall-face.jpg', 748, 896, (.5, .14), .92, cy=.62)
cover('steam-library-capsule', 'tall-face.jpg', 600, 900, (.5, .13), .94, cx=.5)
cut('hero.jpg', 3840, 1240, cy=.42).save(os.path.join(O, 'steam-library-hero-3840x1240.jpg'), quality=90)
bg = cut('hero.jpg', 1438, 810); bg = Image.blend(bg, Image.new('RGB', bg.size, (3, 14, 22)), .55); bg.save(os.path.join(O, 'steam-page-background-1438x810.jpg'), quality=90)
cut('tall-face.jpg', 184, 184, cx=.505, cy=.43, zoom=1.35).save(os.path.join(O, 'steam-community-icon-184x184.jpg'), quality=95)
# Steam's shortcut icon (and the desktop app icon): the same face, as a multi-size .ico.
cut('tall-face.jpg', 256, 256, cx=.505, cy=.43, zoom=1.35).save(os.path.join(O, 'steam-shortcut-icon.ico'), sizes=[(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (16, 16)])
L = logo(1180); c = Image.new('RGBA', (1280, 720), (0, 0, 0, 0)); c.paste(L, ((1280 - L.width) // 2, (720 - L.height) // 2), L); c.save(os.path.join(O, 'steam-library-logo-1280x720.png'))
