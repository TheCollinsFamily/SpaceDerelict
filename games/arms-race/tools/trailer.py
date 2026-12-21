"""Cuts the Steam trailer from real game frames (tools/trailer-shots.cjs) and the game's own films.
    node tools/build.cjs && node tools/trailer-shots.cjs && python tools/trailer.py
Writes promo/trailer/evolution-trailer.mp4 (1080p30 master) and evolution-trailer-steam-upload-720p.mp4 (under 10 MB).
Sound: the films' own sea ambience (they were made with no music and no voices). Nothing is played aloud."""
import os, subprocess, json
from PIL import Image, ImageDraw, ImageFont, ImageFilter

G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
T = os.path.join(G, 'promo', 'trailer'); F = os.path.join(T, 'frames'); W = os.path.join(T, 'work'); os.makedirs(W, exist_ok=True)
FILM = os.path.join(G, 'public', 'film'); KEY = os.path.join(G, 'promo', 'key-art'); FPS = 30
FONT = 'C:/Windows/Fonts/georgia.ttf'

def run(*a):
    r = subprocess.run(['ffmpeg', '-y', '-v', 'error', *a], capture_output=True, text=True)
    if r.returncode: raise SystemExit(r.stderr)

def dur(f):
    return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout)

def caption(text, name, size=64):
    """A line of words, centred near the top, with a soft shadow: a transparent 1920 x 1080 PNG."""
    im = Image.new('RGBA', (1920, 1080), (0, 0, 0, 0)); f = ImageFont.truetype(FONT, size); d = ImageDraw.Draw(im)
    w = d.textlength(text, font=f); x, y = (1920 - w) / 2, 120
    sh = Image.new('RGBA', im.size, (0, 0, 0, 0)); ImageDraw.Draw(sh).text((x + 3, y + 4), text, font=f, fill=(0, 0, 0, 230)); sh = sh.filter(ImageFilter.GaussianBlur(6))
    im = Image.alpha_composite(sh, im); ImageDraw.Draw(im).text((x, y), text, font=f, fill=(240, 228, 200, 255))
    p = os.path.join(W, name + '.png'); im.save(p); return p

def card(name, lines, under=None):
    """A still: key art darkened, the painted name, and words under it."""
    im = Image.open(os.path.join(KEY, 'hero.jpg')).convert('RGB'); s = max(1920 / im.width, 1080 / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS); im = im.crop(((im.width - 1920) // 2, (im.height - 1080) // 2, (im.width - 1920) // 2 + 1920, (im.height - 1080) // 2 + 1080))
    im = Image.blend(im, Image.new('RGB', im.size, (2, 10, 18)), 0.45).convert('RGBA')
    logo = Image.open(os.path.join(G, 'public', 'art', 'u_logo.webp')).convert('RGBA'); lw = 1000; logo = logo.resize((lw, round(lw * logo.height / logo.width)), Image.LANCZOS)
    im.alpha_composite(logo, ((1920 - lw) // 2, 330 - logo.height // 2 + 60))
    d = ImageDraw.Draw(im); f = ImageFont.truetype(FONT, 54); y = 330 + logo.height // 2 + 120
    for t in lines:
        w = d.textlength(t, font=f); d.text(((1920 - w) / 2 + 2, y + 3), t, font=f, fill=(0, 0, 0)); d.text(((1920 - w) / 2, y), t, font=f, fill=(240, 228, 200)); y += 80
    p = os.path.join(W, name + '.png'); im.convert('RGB').save(p); return p

ENC = ['-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', str(FPS), '-an']
segs = []

def clip(name, start, secs, text):
    """Frames start..start+secs of a captured clip, a caption fading in and out over it."""
    out = os.path.join(W, f'{len(segs):02d}-{name}.mp4'); cap = caption(text, f'cap-{name}')
    fo = secs - 0.6
    run('-framerate', str(FPS), '-start_number', str(start), '-i', os.path.join(F, name, '%04d.jpg'), '-loop', '1', '-i', cap,
        '-filter_complex', f'[1:v]format=rgba,fade=t=in:st=0.3:d=0.5:alpha=1,fade=t=out:st={fo}:d=0.5:alpha=1[c];[0:v][c]overlay=0:0:shortest=1,fade=t=in:st=0:d=0.25,fade=t=out:st={secs - 0.25}:d=0.25',
        '-t', str(secs), *ENC, out); segs.append(out)

def still(name, png, secs, zoom=False):
    out = os.path.join(W, f'{len(segs):02d}-{name}.mp4')
    vf = (f"scale=3840:-1,zoompan=z='1+0.06*on/{secs * FPS}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={secs * FPS}:s=1920x1080:fps={FPS}," if zoom else 'scale=1920:1080,') + f'fade=t=in:st=0:d=0.5,fade=t=out:st={secs - 0.5}:d=0.5'
    run('-loop', '1', '-i', png, '-vf', vf, '-t', str(secs), *ENC, out); segs.append(out)

INTRO = 11.0
def intro():
    out = os.path.join(W, f'{len(segs):02d}-intro.mp4')
    run('-i', os.path.join(FILM, 'intro.webm'), '-t', str(INTRO), '-vf', f'scale=1920:1080:flags=lanczos,fps={FPS},fade=t=in:st=0:d=0.8,fade=t=out:st={INTRO - 0.5}:d=0.5', *ENC, out); segs.append(out)

intro()
still('title', card('title', ['545 million years ago, something grew teeth.']), 3.5)
clip('a-chengjiang', 0, 4.5, 'Start as a real Cambrian animal.')
clip('b-emu', 20, 4.5, 'Eat what you can catch.')
clip('h-giant-pass', 140, 5.5, 'Hide from what can catch you.')
clip('c-burgess', 40, 4.5, 'Take the parts of what you kill.')
editor = caption('Rebuild your body.', 'cap-editor'); ed = Image.open(os.path.join(G, 'promo', 'screenshots', '08-editor.jpg')).convert('RGBA'); ed.alpha_composite(Image.open(editor)); ep = os.path.join(W, 'editor.png'); ed.convert('RGB').save(ep)
still('editor', ep, 4.5, zoom=True)
clip('d-marble', 30, 4.5, 'The sea evolves back.')
clip('e-last-sea', 20, 4.5, '25 real fossil seas.')
clip('f-fezouata', 10, 4.5, '204 real species.')
clip('h-giant-chase', 170, 5.5, 'Outgrow your hunters.')
clip('g-ice', 30, 4.5, 'Until the ice.')
still('end', card('end', ['Wishlist now on Steam']), 5)

lst = os.path.join(W, 'list.txt'); open(lst, 'w').write(''.join(f"file '{s.replace(os.sep, '/')}'\n" for s in segs))
video = os.path.join(W, 'video.mp4'); run('-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', video)
total = dur(video)

# Sound: the intro film's own sound, then a bed of the other films' sea ambience, crossfaded; faded out at the end.
bed = [os.path.join(FILM, n) for n in ['a_eyes.webm', 'ordovician.webm', 'a_garden.webm', 'a_burrow.webm', 'last.webm']]
ins = ['-i', os.path.join(FILM, 'intro.webm')]; [ins.extend(['-i', b]) for b in bed]
chain = '[1:a][2:a]acrossfade=d=2[b1];[b1][3:a]acrossfade=d=2[b2];[b2][4:a]acrossfade=d=2[b3];[b3][5:a]acrossfade=d=2[bed]'
rest = total - INTRO + 1
fc = (f'[0:a]atrim=0:{INTRO + 1},afade=t=out:st={INTRO - 0.5}:d=1.5[in];{chain};'
      f'[bed]atrim=0:{rest},asetpts=PTS-STARTPTS,volume=0.8,afade=t=in:st=0:d=1.5,afade=t=out:st={rest - 3}:d=3,adelay={int((INTRO - 1) * 1000)}|{int((INTRO - 1) * 1000)}[b];'
      f'[in][b]amix=inputs=2:normalize=0,atrim=0:{total},loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[a]')
audio = os.path.join(W, 'audio.m4a'); run(*ins, '-filter_complex', fc, '-map', '[a]', '-c:a', 'aac', '-b:a', '192k', audio)

master = os.path.join(T, 'evolution-trailer.mp4'); run('-i', video, '-i', audio, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'copy', '-shortest', '-movflags', '+faststart', master)
# Upload copy for the browser tool's 10 MB cap: 720p, two-pass to about 9.3 MB.
kb = int(9.3 * 8 * 1024 / dur(master)) - 96; up = os.path.join(T, 'evolution-trailer-steam-upload-720p.mp4'); nul = 'NUL' if os.name == 'nt' else '/dev/null'
run('-i', master, '-vf', 'scale=1280:720:flags=lanczos', '-c:v', 'libx264', '-b:v', f'{kb}k', '-pass', '1', '-passlogfile', os.path.join(W, 'p'), '-an', '-f', 'mp4', nul)
run('-i', master, '-vf', 'scale=1280:720:flags=lanczos', '-c:v', 'libx264', '-b:v', f'{kb}k', '-pass', '2', '-passlogfile', os.path.join(W, 'p'), '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', up)
print(json.dumps({'master': master, 'seconds': round(dur(master), 2), 'MB': round(os.path.getsize(master) / 1e6, 1), 'upload': up, 'uploadMB': round(os.path.getsize(up) / 1e6, 2)}))
