#!/usr/bin/env python3
"""Cut the UEP Labs submission video from raw/take.webm on a narration folder.

usage: python3 tools/build.py <voice-dir> <out.mp4>
<voice-dir> holds L01.wav … L14.wav, one file per line of lines.json.
Each scene takes a window of the take (raw/marks.json gives the times), stretched or sped up
to the length of its line; the caption image of the line shows while it is spoken.
"""
import json, subprocess, sys, os
VOICE, OUT = sys.argv[1], sys.argv[2]
M = {m['name']: m['t'] for m in json.load(open('raw/marks.json'))}
TMP = 'raw/build'; os.makedirs(TMP, exist_ok=True)
STEP1 = '../public/demo/series-parallel/step_1.m4a'
GAP = 0.45

def dur(f):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).decode())

def L(n): return f'{VOICE}/L{n:02d}.wav'

# Scenes: (footage windows, [lines], extra seconds of footage after the voice, app audio)
send = M['send']
SCENES = [
    ([(M['blank'] + .3, M['ask'])], [1, 2, 3], 1.4, None),
    ([(M['ask'], send + 1.6)], [4], .4, None),
    ([(send + .6, send + 5.2)], [5], .2, None),
    # The lesson's own voice, so the sync is heard: step 1 from 4.4 s in.
    ([(send + 5.2, M['page2'])], [], 0, (STEP1, 4.6)),
    ([(M['page2'], M['page2'] + 6.2)], [6], .8, None),
    ([(M['page2'] + 6.2, M['page2'] + 13.5)], [7], 3.0, None),
    ([(M['burnt'] - 2.5, M['burnt'] + 4.5)], [8], 2.2, None),
    ([(M['parallel_open'] - 4.8, M['parallel_open'] + 3.2)], [9], 2.4, None),
    ([(M['page4'], M['lab_done'])], [10], 4.5, None),
    ([(M['quiz'] - .8, M['quiz'] + 8.5)], [11], 1.8, None),
    ([(M['map'] - .5, M['map'] + 4.5), (M['short_ask'], M['short_answer'] + 4)], [12], 1.5, None),
    ([(M['page3'] + 6, M['page3'] + 20)], [13], 1.0, None),
    ([(M['home'], M['end'])], [14], 2.5, None),
]

parts = []
for i, (wins, lines, tail, app) in enumerate(SCENES):
    vlen = sum(dur(L(n)) for n in lines) + GAP * max(0, len(lines) - 1)
    flen = sum(b - a for a, b in wins)
    D = (vlen + tail) if lines else min(flen, dur(app[0]) - app[1])
    D = round(D, 3)
    speed = flen / D
    inputs, fc = [], []
    for k, (a, b) in enumerate(wins):
        fc.append(f'[0:v]trim={a:.3f}:{b:.3f},setpts=PTS-STARTPTS[w{k}]')
    fc.append(''.join(f'[w{k}]' for k in range(len(wins))) + f'concat=n={len(wins)}:v=1:a=0,setpts=PTS/{speed:.5f},fps=30,scale=1920:1080,format=yuv420p[v0]')
    args = ['-i', 'raw/take.webm']
    # Narration: lines one after another with a short gap; their captions on top.
    alabels, t, last = [], 0.25 if lines else 0, 'v0'
    for j, n in enumerate(lines):
        ai = len(args) // 2
        args += ['-i', L(n)]
        ci = len(args) // 2
        args += ['-i', f'raw/captions/C{n:02d}.png']
        d = dur(L(n))
        fc.append(f'[{ai}:a]aresample=48000,aformat=channel_layouts=stereo,adelay={int(t*1000)}|{int(t*1000)}[a{j}]')
        fc.append(f'[{last}][{ci}:v]overlay=enable=\'between(t,{t:.2f},{t+d+.15:.2f})\'[v{j+1}]')
        alabels.append(f'[a{j}]'); last = f'v{j+1}'; t += d + GAP
    if app:
        ai = len(args) // 2
        args += ['-ss', str(app[1]), '-i', app[0]]
        fc.append(f'[{ai}:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.9[a9]')
        alabels.append('[a9]')
    if alabels:
        fc.append(''.join(alabels) + f'amix=inputs={len(alabels)}:normalize=0,apad,atrim=0:{D}[aout]')
    else:
        fc.append(f'anullsrc=r=48000:cl=stereo,atrim=0:{D}[aout]')
    out = f'{TMP}/s{i:02d}.mp4'
    cmd = ['ffmpeg', '-loglevel', 'error', '-y', *args, '-filter_complex', ';'.join(fc), '-map', f'[{last}]', '-map', '[aout]', '-t', str(D),
           '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-c:a', 'aac', '-b:a', '192k', out]
    subprocess.run(cmd, check=True)
    parts.append(out)
    print(f'scene {i+1:2d}: {D:5.1f}s  speed {speed:.2f}')

with open(f'{TMP}/list.txt', 'w') as f:
    f.writelines(f"file '{os.path.abspath(p)}'\n" for p in parts)
# A quiet CC0 piano bed under everything, ducked under the voice (sidechain), faded in and out.
MUSIC = os.path.expanduser('~/Desktop/Project/kickoff-motion/reference/sound/music/kickoff-cc0-music/music-ambient-piano.mp3')
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'{TMP}/list.txt', '-c', 'copy', f'{TMP}/joined.mp4'], check=True)
total = dur(f'{TMP}/joined.mp4')
mix = (f'[0:a]asplit=2[voice][key];'
       f'[1:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.1,afade=t=in:d=2,afade=t=out:st={total-3:.2f}:d=3[bed];'
       f'[bed][key]sidechaincompress=threshold=0.04:ratio=6:attack=20:release=900[duck];'
       f'[voice][duck]amix=inputs=2:normalize=0,atrim=0:{total:.3f},loudnorm=I=-16:TP=-1.5:LRA=11[a]')
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', f'{TMP}/joined.mp4', '-stream_loop', '-1', '-i', MUSIC,
                '-filter_complex', mix, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', OUT], check=True)
print('total', round(dur(OUT), 1), 's →', OUT)
