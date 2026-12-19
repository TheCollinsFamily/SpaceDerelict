"""Cuts promo/key-art into every Steam slot, with the name set in type. python tools/art/capsules.py ["First Teeth"]"""
import os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); K = os.path.join(G, 'promo', 'key-art'); O = os.path.join(G, 'promo', 'covers'); os.makedirs(O, exist_ok=True)
NAME = (sys.argv[1] if len(sys.argv) > 1 else 'First Teeth').upper(); FONT = 'C:/Windows/Fonts/palab.ttf'

def cut(src, w, h, cx=.5, cy=.5, zoom=1.0):
    """Cover crop round a point of the picture."""
    im = Image.open(os.path.join(K, src)).convert('RGB'); s = max(w / im.width, h / im.height) * zoom; cw, ch = w / s, h / s
    x = min(max(cx * im.width - cw / 2, 0), im.width - cw); y = min(max(cy * im.height - ch / 2, 0), im.height - ch)
    out = im.resize((w, h), Image.LANCZOS, box=(x, y, x + cw, y + ch)); return out.filter(ImageFilter.UnsharpMask(1.6, 60, 2)) if s > 1.3 else out

def logo(w, lines):
    """The name in bone-colored type with a soft dark edge. Transparent, w wide."""
    S = 2; W = w * S; f = ImageFont.truetype(FONT, 100); long = max(lines, key=f.getlength); size = int(100 * W * .94 / f.getlength(long)); f = ImageFont.truetype(FONT, size); lh = int(size * .86)
    im = Image.new('L', (W, lh * len(lines) + int(size * .42)), 0); d = ImageDraw.Draw(im)
    for i, t in enumerate(lines): d.text((W / 2, int(size * .08) + lh * i + size * .42), t, font=f, fill=255, anchor='mm')
    H = im.height; grad = Image.new('RGB', (1, H)); [grad.putpixel((0, y), tuple(int(a + (b - a) * y / H) for a, b in zip((255, 250, 232), (222, 176, 120)))) for y in range(H)]
    glow = im.filter(ImageFilter.GaussianBlur(size * .07)).point(lambda v: min(255, int(v * 1.7))); edge = im.filter(ImageFilter.MaxFilter(max(3, int(size * .02) | 1)))
    out = Image.new('RGBA', im.size, (2, 10, 16, 0)); out.putalpha(glow.point(lambda v: int(v * .82))); dark = Image.new('RGBA', im.size, (4, 14, 20, 255)); out.paste(dark, (0, 0), edge); out.paste(grad.resize(im.size), (0, 0), im); return out.resize((w, H // S), Image.LANCZOS)

def shade(im, box, power=.55):
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).ellipse(box, fill=int(255 * power)); m = m.filter(ImageFilter.GaussianBlur(min(im.size) * .16)); im.paste(Image.new('RGB', im.size, (2, 10, 18)), (0, 0), m)

def cover(name, src, w, h, at, lw, lines, quality=92, **crop):
    im = cut(src, w, h, **crop); L = logo(int(w * lw), lines); x, y = int(w * at[0] - L.width / 2), int(h * at[1] - L.height / 2); shade(im, (x - 20, y, x + L.width + 20, y + L.height)); im.paste(L, (x, y), L); im.save(os.path.join(O, f'{name}-{w}x{h}.jpg'), quality=quality); print(name, im.size)

one, two = [NAME], NAME.split(' ', 1)
cover('steam-header-capsule', 'wide-face.jpg', 920, 430, (.225, .34), .40, two, cy=.4)
cover('steam-small-capsule', 'wide-face.jpg', 462, 174, (.28, .50), .52, two, cx=.5, cy=.36)
cover('steam-main-capsule', 'wide-face.jpg', 1232, 706, (.225, .25), .40, two)
cover('steam-vertical-capsule', 'tall-face.jpg', 748, 896, (.5, .14), .86, one, cy=.62)
cover('steam-library-capsule', 'tall-face.jpg', 600, 900, (.5, .13), .90, one, cx=.5)
cut('hero.jpg', 3840, 1240, cy=.42).save(os.path.join(O, 'steam-library-hero-3840x1240.jpg'), quality=90)
bg = cut('hero.jpg', 1438, 810); bg = Image.blend(bg, Image.new('RGB', bg.size, (3, 14, 22)), .55); bg.save(os.path.join(O, 'steam-page-background-1438x810.jpg'), quality=90)
cut('tall-face.jpg', 184, 184, cx=.505, cy=.43, zoom=1.35).save(os.path.join(O, 'steam-community-icon-184x184.jpg'), quality=95)
L = logo(1180, two); c = Image.new('RGBA', (1280, 720), (0, 0, 0, 0)); c.paste(L, ((1280 - L.width) // 2, (720 - L.height) // 2), L); c.save(os.path.join(O, 'steam-library-logo-1280x720.png'))
