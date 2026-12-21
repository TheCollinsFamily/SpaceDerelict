"""Cuts the Steam trailer from real game frames (tools/trailer-shots.cjs) and the game's own films.
    node tools/build.cjs && node tools/trailer-shots.cjs && python tools/trailer.py
Writes promo/trailer/evolution-trailer-<music>.mp4 (1080p30) and evolution-trailer-<music>-steam-upload-720p.mp4 (under 10 MB),
one pair per piece in promo/trailer/music/ (or only those named: python tools/trailer.py d-tiny-to-giant). Nothing is played aloud."""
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

def caption(text, name, size=64, y=120):
    """A line of words, centred near the top, with a soft shadow: a transparent 1920 x 1080 PNG."""
    im = Image.new('RGBA', (1920, 1080), (0, 0, 0, 0)); f = ImageFont.truetype(FONT, size); d = ImageDraw.Draw(im)
    w = d.textlength(text, font=f); x = (1920 - w) / 2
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

def clip(name, start, secs, text, y=120, size=64):
    """Frames start..start+secs of a captured clip, a caption fading in and out over it."""
    out = os.path.join(W, f'{len(segs):02d}-{name}.mp4'); cap = caption(text, f'cap-{name}', size, y)
    fo = secs - 0.6
    run('-framerate', str(FPS), '-start_number', str(start), '-i', os.path.join(F, name, '%04d.jpg'), '-loop', '1', '-i', cap,
        '-filter_complex', f'[1:v]format=rgba,fade=t=in:st=0.3:d=0.5:alpha=1,fade=t=out:st={fo}:d=0.5:alpha=1[c];[0:v][c]overlay=0:0:shortest=1,fade=t=in:st=0:d=0.25,fade=t=out:st={secs - 0.25}:d=0.25',
        '-t', str(secs), *ENC, out); segs.append(out)

def still(name, png, secs, zoom=False):
    out = os.path.join(W, f'{len(segs):02d}-{name}.mp4')
    vf = (f"scale=3840:-1,zoompan=z='1+0.06*on/{secs * FPS}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={secs * FPS}:s=1920x1080:fps={FPS}," if zoom else 'scale=1920:1080,') + f'fade=t=in:st=0:d=0.5,fade=t=out:st={secs - 0.5}:d=0.5'
    run('-loop', '1', '-i', png, '-vf', vf, '-t', str(secs), *ENC, out); segs.append(out)

def film(name, src, start, secs, text):
    """A stretch of one of the game's own films, with a caption."""
    out = os.path.join(W, f'{len(segs):02d}-{name}.mp4'); cap = caption(text, f'cap-{name}'); fo = secs - 0.6
    run('-ss', str(start), '-i', os.path.join(FILM, src), '-loop', '1', '-i', cap, '-filter_complex',
        f'[0:v]scale=1920:1080:flags=lanczos,fps={FPS}[v];[1:v]format=rgba,fade=t=in:st=0.3:d=0.5:alpha=1,fade=t=out:st={fo}:d=0.5:alpha=1[c];[v][c]overlay=0:0:shortest=1,fade=t=in:st=0:d=0.25,fade=t=out:st={secs - 0.25}:d=0.25',
        '-t', str(secs), *ENC, out); segs.append(out)

import glob, sys
for f in glob.glob(os.path.join(W, '[0-9][0-9]-*.mp4')): os.remove(f)
# Collins (Dec 21 2026): music; into gameplay sooner; lay out the inspiration clearly and early.
clip('a-chengjiang', 0, 4, 'As a kid, I played the first stage of Spore again and again.')
clip('b-emu', 20, 4, 'I always wanted it to be a whole game.')
still('title', card('title', ['So I made one.']), 3)
# Collins (Dec 21 2026, watching it): "no cell stage animations or organs or anything". The deep past opens the game, the body is built
# part by part (organs included) in the editor, and the sea's answer is shown with its own banner.
clip('i-life', 30, 3.5, 'Begin as the first life, four billion years ago.', y=180)
clip('i-cell', 40, 3.5, 'Become a cell. Swallow what is smaller.', y=180)
clip('c-burgess', 40, 4, 'Then a real Cambrian animal.')
clip('h-giant-pass', 145, 4, 'Eat what you can catch. Hide from what can catch you.')
# Collins (Dec 21 2026): parts popping on by themselves 'does not look natural'; the editor is now used by hand, a pointer dragging each part on.
clip('i-editor', 10, 5, 'Build from what you kill: shells, eyes, a heart.', y=730, size=50)
clip('d-marble', 30, 4, 'The sea evolves back.')
clip('k-answer', 0, 4, 'Bite the soft ones, and the hard ones breed.')
clip('h-giant-arms', 190, 4.5, 'Survive the giants.')
clip('e-last-sea', 20, 4, '204 real species. 25 historic environments.')
film('ordovician', 'ordovician.webm', 2, 3.5, '100 million years.')
clip('h-giant-chase', 170, 4, 'Outgrow your hunters.')
clip('g-ice', 30, 4, 'From the first cells to the first mass extinction.')  # Collins (Dec 21 2026): the end-Ordovician ice, the first of the five great dyings, as the game's ending names it
still('end', card('end', ['Wishlist now on Steam']), 5)

lst = os.path.join(W, 'list.txt'); open(lst, 'w').write(''.join(f"file '{s.replace(os.sep, '/')}'\n" for s in segs))
video = os.path.join(W, 'video.mp4'); run('-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', video)
total = dur(video)

# Sound: the music (promo/trailer/music/<id>.mp3, tools/trailer-music.mjs) over a low bed of the films' own sea ambience.
bed = [os.path.join(FILM, n) for n in ['a_eyes.webm', 'ordovician.webm', 'a_garden.webm', 'a_burrow.webm', 'last.webm']]
chain = '[1:a][2:a]acrossfade=d=2[b1];[b1][3:a]acrossfade=d=2[b2];[b2][4:a]acrossfade=d=2[b3];[b3][5:a]acrossfade=d=2[bed]'
nul = 'NUL' if os.name == 'nt' else '/dev/null'; made = {}
for m in (sys.argv[1:] or sorted(os.path.splitext(f)[0] for f in os.listdir(os.path.join(T, 'music')) if f.endswith('.mp3'))):
    ins = ['-i', os.path.join(T, 'music', m + '.mp3')]; [ins.extend(['-i', b]) for b in bed]
    fc = (f'[0:a]atrim=0:{total},afade=t=out:st={total - 3}:d=3[m];{chain};[bed]atrim=0:{total},volume=0.25,afade=t=out:st={total - 3}:d=3[b];'
          f'[m][b]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]')
    audio = os.path.join(W, f'audio-{m}.m4a'); run(*ins, '-filter_complex', fc, '-map', '[a]', '-c:a', 'aac', '-b:a', '192k', audio)
    master = os.path.join(T, f'evolution-trailer-{m}.mp4'); run('-i', video, '-i', audio, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'copy', '-shortest', '-movflags', '+faststart', master)
    # Upload copy for the browser tool's 10 MB cap: 720p, two-pass to about 9.3 MB.
    kb = int(9.3 * 8 * 1024 / dur(master)) - 128; up = os.path.join(T, f'evolution-trailer-{m}-steam-upload-720p.mp4')
    run('-i', master, '-vf', 'scale=1280:720:flags=lanczos', '-c:v', 'libx264', '-b:v', f'{kb}k', '-pass', '1', '-passlogfile', os.path.join(W, 'p'), '-an', '-f', 'mp4', nul)
    run('-i', master, '-vf', 'scale=1280:720:flags=lanczos', '-c:v', 'libx264', '-b:v', f'{kb}k', '-pass', '2', '-passlogfile', os.path.join(W, 'p'), '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', up)
    made[m] = {'seconds': round(dur(master), 2), 'uploadMB': round(os.path.getsize(up) / 1e6, 2)}
print(json.dumps(made))
