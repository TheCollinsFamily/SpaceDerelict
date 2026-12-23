"""The Steam trailer (round 49; round 50 adds the split and the hunted becoming food, and an editor shot of a plausible animal): one straightforward 16:9 film of both stages. python tools/trailer49.py
The cell part is new game footage (4K captures of the round 48-49 scenes, the HUD off, the middle cropped so no lens ring shows);
the Cambrian part reuses the trailer captures. Same cutting helpers as stage-films.py. Music: our own instrumentals, crossfaded."""
import importlib.util, os, subprocess
spec = importlib.util.spec_from_file_location('sf', os.path.join(os.path.dirname(__file__), 'stage-films.py')); sf = importlib.util.module_from_spec(spec); spec.loader.exec_module(sf)
SP = sf.SP; P = SP + '/p49-'; K4 = sf.K4; SEA = sf.SEA; TF = sf.TF; G = sf.G; W = sf.W; run = sf.run
OUT = G + '/promo/trailer-49'; os.makedirs(OUT, exist_ok=True)

def main():
    cell_word = sf.word('THE CELL', 'w49-cell', 130, '1,800 million years ago')
    sea_word = sf.word('THE CAMBRIAN', 'w49-sea', 120, '518 million years ago')
    cell = [(P + 'below', 0, 150, K4, cell_word),   # bigger life below you
            (P + 'below', 210, 390, K4, None),      # something huge passes behind
            (P + 'mouth', 30, 200, K4, None),       # in through a Paramecium's mouth
            (P + 'mouth', 200, 300, K4, None),      # digesting it from inside
            (P + 'carcass', 30, 200, K4, None),     # a dead trilobite on the mat; into a wound
            (P + 'carcass', 300, 470, K4, None),    # the hunters come for it
            (P + 'close', 30, 100, K4, None),       # a near miss, in slow motion
            (P + 'close', 240, 420, K4, None),      # hunted
            (SP + '/p50-payoff', 380, 455, K4, None),  # round 50: splitting while the hunter from below closes in
            (SP + '/p50-payoff', 612, 690, K4, None),  # then eating it, now your size
            (P + 'giant', 110, 280, K4, None),      # an animal of the next stage, right over you
            (P + 'mouth', 330, 480, K4, None)]      # and on, far behind
    sea = [(TF + '/a-chengjiang', 0, 90, SEA, sea_word), (TF + '/c-burgess', 60, 135, SEA, None), (TF + '/j-editor', 30, 130, sf.ED, None),
           (TF + '/h-giant-pass', 170, 290, SEA, None), (TF + '/f-fezouata', 40, 115, SEA, None), (TF + '/h-giant-arms', 120, 300, SEA, None)]
    segs = [sf.seg(100 + i, *p) for i, p in enumerate(cell)]
    ncell = sum(p[2] - p[1] for p in cell) / sf.FPS
    segs += [sf.seg(200 + i, *p) for i, p in enumerate(sea)]
    segs.append(sf.still(299, sf.endcard('end-49'), 5))
    lst = W + '/list-49.txt'; open(lst, 'w').write(''.join(f"file '{s}'\n" for s in segs))
    silent = W + '/silent-49.mp4'; run('-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', silent)
    d = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', silent], capture_output=True, text=True).stdout)
    # Dec 23 2026 (Collins: "I would also have the nature documentary feel for the trailer"): the documentary score he picked on Dec 21
    # all through (its opening for the cell, a later passage for the Cambrian), and the game's narrator over it (tools/trailer-voice.cjs),
    # the music dipping under each line (sidechain).
    import json, importlib.util as iu
    doc = G + '/promo/trailer/music/a-documentary.mp3'; x = 2.0
    lines = json.loads(subprocess.run(['node', '-e', "console.log(JSON.stringify(require(process.argv[1]).LINES))", G + '/tools/trailer-voice.cjs'], capture_output=True, text=True).stdout)
    vin = []; vf = []
    for i, (n, at, _) in enumerate(lines):
        vin += ['-i', G + '/promo/trailer-49/voice/' + n + '.mp3']; ms = int(at * 1000)
        vf.append(f'[{3 + i}:a]aresample=48000,adelay={ms}|{ms},volume=1.5[v{i}]')
    nv = len(lines); vmix = ''.join(f'[v{i}]' for i in range(nv)) + f'amix=inputs={nv}:normalize=0:duration=longest,apad,atrim=0:{d:.3f},asplit=2[vo][vk]'
    full = OUT + '/evolution-cambrian-explosion-trailer.mp4'
    run('-i', silent, '-i', doc, '-i', doc, *vin, '-filter_complex',
        f'[1:a]aresample=48000,atrim=0:{ncell + x / 2:.3f},afade=t=in:st=0:d=0.5[a1];[2:a]aresample=48000,atrim=start=36:duration={d - ncell + x:.3f},asetpts=PTS-STARTPTS[a2];[a1][a2]acrossfade=d={x}[am0];[am0]atrim=0:{d:.3f},afade=t=out:st={d - 3:.3f}:d=3,volume=0.9[am];'
        + ';'.join(vf) + ';' + vmix + ';[am][vk]sidechaincompress=threshold=0.02:ratio=8:attack=30:release=600:makeup=1[duck];[duck][vo]amix=inputs=2:normalize=0:duration=first[a]',
        '-map', '0:v', '-map', '[a]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-r', '30',
        '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', full)
    print('trailer', round(d, 1), 's', round(os.path.getsize(full) / 1e6, 1), 'MB ->', full)

if __name__ == '__main__': main()
