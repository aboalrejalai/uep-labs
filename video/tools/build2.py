#!/usr/bin/env python3
"""Version 2 of the submission video, in the aboalrejal screen-walkthrough look.

usage (from video/): python3 tools/build2.py <voice-dir>
Writes raw/v2/footage.mp4 (the take, cut per scene, with a camera that zooms on what is
being said, 1392x784), raw/v2/voice.wav (narration plus the lesson's own voice in scene 4)
and raw/v2/timeline.json (scene and line times) for the overlay (tools/overlay.html).
"""
import json, subprocess, sys, os
VOICE = sys.argv[1]
M = {m['name']: m['t'] for m in json.load(open('raw/marks.json'))}
TMP = 'raw/v2'; os.makedirs(TMP, exist_ok=True)
STEP1 = '../public/demo/series-parallel/step_1.m4a'
GAP, FPS, OW, OH = 0.45, 30, 1392, 784

def dur(f):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).decode())

def L(n): return f'{VOICE}/L{n:02d}.wav'

send = M['send']
# (footage windows, lines, tail seconds, app audio, camera keyframes as (fraction, cx, cy, zoom))
SCENES = [
    ([(M['blank'] + .3, M['ask'])], [1, 2, 3], 1.4, None, [(0, .5, .45, 1.0), (1, .5, .45, 1.5)]),
    ([(M['ask'], send + 1.6)], [4], .4, None, [(0, .5, .6, 1.2), (.12, .5, .9, 2.0), (.85, .5, .9, 2.0), (1, .5, .55, 1.3)]),
    ([(send + .6, send + 5.2)], [5], .2, None, [(0, .5, .4, 1.3), (.15, .52, .2, 2.1), (1, .52, .22, 2.2)]),
    ([(send + 5.2, M['page2'])], [], 0, (STEP1, 4.6), [(0, .52, .22, 2.2), (1, .52, .3, 1.8)]),
    ([(M['page2'], M['page2'] + 6.2)], [6], .8, None, [(0, .55, .3, 1.4), (.2, .55, .25, 1.9), (1, .55, .28, 1.95)]),
    ([(M['page2'] + 6.2, M['page2'] + 13.5)], [7], 3.0, None, [(0, .55, .28, 1.95), (.2, .5, .38, 2.3), (1, .5, .4, 2.4)]),
    ([(M['burnt'] - 2.5, M['burnt'] + 4.5)], [8], 2.2, None, [(0, .5, .5, 1.3), (.45, .5, .55, 1.4), (.65, .49, .67, 2.2), (1, .49, .67, 2.3)]),
    ([(M['parallel_open'] - 4.8, M['parallel_open'] + 3.2)], [9], 2.4, None, [(0, .5, .5, 1.3), (.5, .5, .55, 1.4), (.68, .49, .69, 2.2), (1, .49, .69, 2.3)]),
    ([(M['page4'], M['lab_done'])], [10], 4.5, None, [(0, .55, .3, 1.4), (.18, .55, .3, 1.4), (.3, .49, .58, 1.8), (1, .49, .58, 1.9)]),
    ([(M['quiz'] - .8, M['quiz'] + 8.5)], [11], 1.8, None, [(0, .4, .4, 1.3), (.15, .15, .25, 2.2), (1, .15, .25, 2.3)]),
    ([(M['map'] - .5, M['map'] + 4.5), (M['short_ask'], M['short_answer'] + 4)], [12], 1.5, None,
     [(0, .5, .5, 1.15), (.3, .5, .5, 1.25), (.37, .5, .85, 1.9), (.7, .5, .85, 1.9), (.78, .56, .18, 2.2), (1, .56, .18, 2.3)]),
    ([(M['page3'] + 6, M['page3'] + 20)], [13], 1.0, None, [(0, .5, .25, 1.6), (1, .5, .55, 1.6)]),
    ([(M['home'], M['end'])], [14], 2.5, None, [(0, .5, .5, 1.0), (1, .5, .5, 1.08)]),
]

def ease(expr_u):
    return f'(({expr_u})*({expr_u})*(3-2*({expr_u})))'

def cam_expr(keys, D, k):
    """Piecewise smoothstep between keyframes, as an ffmpeg expression of the output time."""
    t = f'(on/{FPS})'
    expr = str(keys[-1][k])
    for (fa, *a), (fb, *b) in reversed(list(zip(keys, keys[1:]))):
        ta, tb = fa * D, fb * D
        va, vb = a[k - 1], b[k - 1]
        u = f'clip(({t}-{ta:.3f})/{max(tb - ta, .01):.3f},0,1)'
        expr = f'if(lt({t},{tb:.3f}),{va}+({vb}-({va}))*{ease(u)},{expr})'
    return expr

timeline, parts, voices, at = [], [], [], 0.0
for i, (wins, lines, tail, app, keys) in enumerate(SCENES):
    vlen = sum(dur(L(n)) for n in lines) + GAP * max(0, len(lines) - 1)
    flen = sum(b - a for a, b in wins)
    D = round((vlen + tail) if lines else min(flen, dur(app[0]) - app[1]), 3)
    speed = flen / D
    z = cam_expr(keys, D, 3)
    cx, cy = cam_expr(keys, D, 1), cam_expr(keys, D, 2)
    fc = [f'[0:v]trim={a:.3f}:{b:.3f},setpts=PTS-STARTPTS[w{k}]' for k, (a, b) in enumerate(wins)]
    fc.append(''.join(f'[w{k}]' for k in range(len(wins))) + f'concat=n={len(wins)}:v=1:a=0,setpts=PTS/{speed:.5f},fps={FPS},'
              f'scale=3840:2160:flags=lanczos,'
              f"zoompan=z='{z}':x='clip(({cx})*iw-iw/zoom/2,0,iw-iw/zoom)':y='clip(({cy})*ih-ih/zoom/2,0,ih-ih/zoom)':d=1:s={OW}x{OH}:fps={FPS},format=yuv420p[v]")
    out = f'{TMP}/s{i:02d}.mp4'
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', 'raw/take.webm', '-filter_complex', ';'.join(fc), '-map', '[v]', '-t', str(D),
                    '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', out], check=True)
    parts.append(out)
    t, lt = 0.25 if lines else 0, []
    for n in lines:
        d = dur(L(n))
        voices.append((L(n), at + t, 0))
        lt.append({'n': n, 't0': round(at + t, 3), 'dur': round(d, 3)})
        t += d + GAP
    if app:
        voices.append((app[0], at, app[1]))
    timeline.append({'i': i, 't0': round(at, 3), 'dur': D, 'lines': lt})
    print(f'scene {i + 1:2d}: {at:6.1f}s +{D:5.1f}s speed {speed:.2f}')
    at += D

with open(f'{TMP}/list.txt', 'w') as f:
    f.writelines(f"file '{os.path.abspath(p)}'\n" for p in parts)
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'{TMP}/list.txt', '-c', 'copy', f'{TMP}/footage.mp4'], check=True)

# The voice track: every line at its time, plus the lesson's own voice in scene 4.
args, fc = [], []
for k, (f, t0, ss) in enumerate(voices):
    if ss: args += ['-ss', str(ss)]
    args += ['-i', f]
    ms = int(t0 * 1000)
    fc.append(f'[{k}:a]aresample=48000,aformat=channel_layouts=stereo,adelay={ms}|{ms}[a{k}]')
fc.append(''.join(f'[a{k}]' for k in range(len(voices))) + f'amix=inputs={len(voices)}:normalize=0,apad,atrim=0:{at:.3f}[a]')
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *args, '-filter_complex', ';'.join(fc), '-map', '[a]', f'{TMP}/voice.wav'], check=True)
json.dump({'dur': round(at, 3), 'scenes': timeline}, open(f'{TMP}/timeline.json', 'w'), indent=1)
print('total', round(at, 1), 's')
