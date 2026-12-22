"""Cuts the two stage promo films. python promo_cut.py cell|cambrian
Segments are frame ranges of real game captures (virtual clock, 30 fps), cropped so no HUD shows, each with a short dip at its ends.
A stage word fades in over the first shot; the last card is the key art, the painted logo and 'Wishlist on Steam'. Music: our own instrumental."""
import os, sys, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageFilter

SP = 'C:/Users/Merry/AppData/Local/Temp/claude/s/895941042520/scratchpad'
G = 'C:/Users/Merry/dev/space-derelict/games/arms-race'
TF = G + '/promo/trailer/frames'; C4 = SP + '/promo-cell4k'
OUT = G + '/promo/stage-films'; W = SP + '/promo-work'; os.makedirs(OUT, exist_ok=True); os.makedirs(W, exist_ok=True)
FONT = 'C:/Windows/Fonts/georgia.ttf'; FPS = 30
ENC = ['-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', str(FPS), '-an']

def run(*a):
    r = subprocess.run(['ffmpeg', '-y', '-v', 'error', *a], capture_output=True, text=True)
    if r.returncode: raise SystemExit(r.stderr)

def word(text, name, size=120, sub=None):
    im = Image.new('RGBA', (1920, 1080), (0, 0, 0, 0)); f = ImageFont.truetype(FONT, size); d = ImageDraw.Draw(im)
    w = d.textlength(text, font=f); x = (1920 - w) / 2; y = 430
    lines = [(text, f, x, y)]
    if sub:
        f2 = ImageFont.truetype(FONT, 44); w2 = d.textlength(sub, font=f2); lines.append((sub, f2, (1920 - w2) / 2, y + size + 30))
    sh = Image.new('RGBA', im.size, (0, 0, 0, 0)); ds = ImageDraw.Draw(sh)
    for t, ff, xx, yy in lines: ds.text((xx + 3, yy + 4), t, font=ff, fill=(0, 0, 0, 240))
    sh = sh.filter(ImageFilter.GaussianBlur(8)); im = Image.alpha_composite(sh, im); d = ImageDraw.Draw(im)
    for t, ff, xx, yy in lines: d.text((xx, yy), t, font=ff, fill=(240, 228, 200, 255))
    p = f'{W}/{name}.png'; im.save(p); return p

def endcard(name):
    im = Image.open(G + '/promo/key-art/hero.jpg').convert('RGB'); s = max(1920 / im.width, 1080 / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS); l, t = (im.width - 1920) // 2, (im.height - 1080) // 2
    im = im.crop((l, t, l + 1920, t + 1080)); im = Image.blend(im, Image.new('RGB', im.size, (2, 10, 18)), 0.5).convert('RGBA')
    logo = Image.open(G + '/public/art/u_logo.webp').convert('RGBA'); lw = 1000; logo = logo.resize((lw, round(lw * logo.height / logo.width)), Image.LANCZOS)
    im.alpha_composite(logo, ((1920 - lw) // 2, 380 - logo.height // 2))
    d = ImageDraw.Draw(im); f = ImageFont.truetype(FONT, 64); t = 'Wishlist on Steam'; w = d.textlength(t, font=f); y = 380 + logo.height // 2 + 110
    d.text(((1920 - w) / 2 + 3, y + 4), t, font=f, fill=(0, 0, 0)); d.text(((1920 - w) / 2, y), t, font=f, fill=(240, 228, 200))
    p = f'{W}/{name}.png'; im.convert('RGB').save(p); return p

def seg(i, src, a, b, crop, cap=None):
    """Frames a..b-1 of src (a folder of %04d.jpg), cropped (w:h:x:y) and scaled to 1920x1080, dipped 0.15 s at each end."""
    n = b - a; secs = n / FPS; out = f'{W}/{i:02d}.mp4'
    vf = f'crop={crop},scale=1920:1080:flags=lanczos,fade=t=in:st=0:d=0.15,fade=t=out:st={secs - 0.15:.3f}:d=0.15'
    if cap:
        run('-framerate', str(FPS), '-start_number', str(a), '-i', f'{src}/%04d.jpg', '-loop', '1', '-i', cap, '-filter_complex',
            f'[0:v]{vf}[v];[1:v]format=rgba,fade=t=in:st=0.4:d=0.6:alpha=1,fade=t=out:st={secs - 1.0:.3f}:d=0.6:alpha=1[c];[v][c]overlay=0:0:shortest=1',
            '-frames:v', str(n), *ENC, out)
    else:
        run('-framerate', str(FPS), '-start_number', str(a), '-i', f'{src}/%04d.jpg', '-vf', vf, '-frames:v', str(n), *ENC, out)
    return out

def still(i, png, secs):
    out = f'{W}/{i:02d}.mp4'
    run('-loop', '1', '-i', png, '-vf', f'scale=1920:1080,fade=t=in:st=0:d=0.6', '-t', str(secs), *ENC, out); return out

K4 = '2560:1440:640:360'          # the middle of a 3840x2160 cell frame: 1.5 times closer than the game's own camera
SEA = '1600:900:160:0'            # a Cambrian frame without its bottom panels and the corner words
ED = '960:540:560:120'           # the editor: the creature only

def films(kind):
    if kind == 'cell':
        cap = word('THE CELL', 'w-cell', 130, '1,800 million years ago')
        plan = [(C4 + '/water', 0, 150, K4, cap), (C4 + '/veil', 20, 215, K4, None), (C4 + '/stalk', *STALK, K4, None), (C4 + '/bite', 0, 165, K4, None),
                (C4 + '/copy', *COPY, K4, None), (C4 + '/wall', *WALL, K4, None), (C4 + '/strand', 30, 170, K4, None), (C4 + '/death', *DEATH, K4, None)]
        music = G + '/promo/trailer/music/b-synth.mp3'
    else:
        cap = word('THE CAMBRIAN', 'w-cam', 120, '518 million years ago')
        plan = [(TF + '/a-chengjiang', 0, 90, SEA, cap), (TF + '/b-emu', 20, 95, SEA, None), (TF + '/c-burgess', 60, 135, SEA, None), (TF + '/d-marble', 30, 105, SEA, None),
                (TF + '/j-editor', 30, 130, ED, None), (TF + '/h-giant-pass', 170, 290, SEA, None), (TF + '/f-fezouata', 40, 115, SEA, None),
                (TF + '/h-giant-chase', 200, 320, SEA, None), (TF + '/e-last-sea', 40, 110, SEA, None), (TF + '/h-giant-arms', 120, 300, SEA, None)]
        music = G + '/promo/trailer/music/c-primal.mp3'
    segs = [seg(i, *p) for i, p in enumerate(plan)]
    segs.append(still(len(segs), endcard('end-' + kind), 4))
    lst = f'{W}/list-{kind}.txt'; open(lst, 'w').write(''.join(f"file '{s}'\n" for s in segs))
    silent = f'{W}/silent-{kind}.mp4'; run('-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', silent)
    d = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', silent], capture_output=True, text=True).stdout)
    name = {'cell': 'the-cell', 'cambrian': 'the-cambrian'}[kind]; full = f'{OUT}/{name}.mp4'
    run('-i', silent, '-i', music, '-filter_complex', f'[1:a]atrim=0:{d:.3f},afade=t=in:st=0:d=0.5,afade=t=out:st={d - 2.5:.3f}:d=2.5[a]', '-map', '0:v', '-map', '[a]',
        '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', full)
    run('-i', full, '-vf', 'scale=1280:720:flags=lanczos', '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', f'{OUT}/{name}-720p.mp4')
    print(name, round(d, 1), 's')

# frame ranges of the cell scenes, set after looking at their contact sheets
STALK = (150, 330); COPY = (110, 240); WALL = (0, 100); DEATH = (40, 100)
if __name__ == '__main__':
    for k in sys.argv[1:]: films(k)
