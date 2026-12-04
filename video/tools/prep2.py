#!/usr/bin/env python3
"""Timing data for the v2 overlay and its sound effects.

usage (from video/): python3 tools/prep2.py
Reads raw/v2/timeline.json, captions.json and the Whisper word times in raw/words/L??.json.
Writes comp/data.js (captions, chapters, labels, stat cards, end card) and raw/v2/cues.json
(sound effect cues for aboalrejal-sound's place_sfx.py).
"""
import json, re

TL = json.load(open('raw/v2/timeline.json'))
CAPS = json.load(open('captions.json'))
M = {m['name']: m['t'] for m in json.load(open('raw/marks.json'))}

def whisper_starts(n):
    d = json.load(open(f'raw/words/L{n:02d}.json'))
    return [s['offsets']['from'] / 1000 for s in d['transcription'] if s['text'].strip()]

lines = []
for sc in TL['scenes']:
    for ln in sc['lines']:
        n = ln['n']
        words = CAPS[n - 1].split()
        ws = whisper_starts(n)
        starts = [ln['t0'] + ws[min(len(ws) - 1, (k * len(ws)) // len(words))] for k in range(len(words))]
        out = []
        for k, w in enumerate(words):
            e = starts[k + 1] if k + 1 < len(words) else ln['t0'] + ln['dur']
            out.append({'w': w, 's': round(starts[k], 3), 'e': round(e, 3)})
        lines.append({'n': n, 'scene': sc['i'], 't0': ln['t0'], 'dur': ln['dur'], 'words': out})

# Caption pages: at most 6 words, broken after punctuation.
pages = []
for ln in lines:
    cur = []
    for k, w in enumerate(ln['words']):
        cur.append(k)
        if len(cur) >= 6 or re.search(r'[،.؟:!]$', w['w']) or k == len(ln['words']) - 1:
            pages.append({'line': ln['n'], 'idx': cur})
            cur = []
for p in pages:
    ln = next(l for l in lines if l['n'] == p['line'])
    p['s'] = ln['words'][p['idx'][0]]['s']
    p['e'] = ln['words'][p['idx'][-1]]['e'] + 0.15
    p['words'] = [ln['words'][k] for k in p['idx']]
    del p['idx']

def word_time(scene, needle, nth=0):
    hits = [w['s'] for l in lines if l['scene'] == scene for w in l['words'] if needle in w['w']]
    return hits[nth] if hits else None

S = {sc['i']: sc for sc in TL['scenes']}
CHAPTERS = [(0, 'المشكلة', ''), (1, 'السبورة ', 'الذكية'), (4, 'يشرح ', 'ويرسم'), (8, 'المعمل ', 'داخل السبورة'),
            (9, '', 'اختبرني'), (10, 'على قد ', 'سؤالك'), (11, 'وش ', 'يميزنا'), (12, '', 'الخلاصة')]
chapters = [{'t': S[i]['t0'], 'a': a, 'b': b} for i, a, b in CHAPTERS]

# Labels: (scene, word it lands on, text, x, y, tone). x, y are the pill's centre on the 1920x1080 frame.
LABELS = [
    (1, 'سؤالك', 'اكتب · قل بصوتك · صوّر الكتاب', 960, 250, ''),
    (2, 'تنكتب', 'الكتابة مع الصوت', 1440, 840, ''),
    (5, 'التيار', 'التيار يمشي في الدائرة', 1430, 840, ''),
    (6, 'تنطفئ', 'احترق واحد ← انطفأت كلها', 960, 860, 'red'),
    (7, 'والباقي', 'فصلنا جهاز ← والباقي يشتغل', 960, 860, ''),
    (8, '١٢٢', '١٢٢ معمل تفاعلي', 960, 905, 'dark'),
    (9, 'اختبرني', 'الأسئلة وقت ما تبغى', 1380, 840, ''),
    (10, 'القصير', 'سؤال قصير ← جواب قصير', 1300, 840, ''),
]
labels = []
for sc, needle, text, x, y, tone in LABELS:
    t = word_time(sc, needle)
    if t is None:
        raise SystemExit(f'label word not found: {needle} in scene {sc}')
    labels.append({'t': round(t, 3), 'end': round(S[sc]['t0'] + S[sc]['dur'] - 0.2, 3), 'text': text, 'x': x, 'y': y, 'tone': tone})

# Scene 12: four facts land on their words.
STATS = [('فيديو', '0', 'بث فيديو'), ('ملف', 'JSON', 'ملف خطوات صغير'), ('كيلوبايت', '100–300', 'كيلوبايت للدرس'), ('ضعيف', 'نت ضعيف', 'ويشتغل عادي')]
stats = [{'t': round(word_time(11, n), 3), 'big': big, 'small': small} for n, big, small in STATS]
stats_end = S[11]['t0'] + S[11]['dur']

end = {'t': S[12]['t0'] + 0.2, 'team': round(word_time(12, 'فريق'), 3),
       'tags': [round(word_time(12, w), 3) for w in ('يشرح', 'يرسم', 'تجرّب')]}

data = {'dur': TL['dur'], 'pages': pages, 'chapters': chapters, 'labels': labels, 'stats': stats, 'statsEnd': stats_end, 'end': end}
open('comp/data.js', 'w').write('window.DATA = ' + json.dumps(data, ensure_ascii=False) + '\n')

# Sound effects.
cues = []
for sc in TL['scenes'][1:]:
    cues.append({'t': sc['t0'], 'k': 'load'})
for c in chapters[1:]:
    cues.append({'t': c['t'] + 0.05, 'k': 'reveal'})
for l in labels:
    cues.append({'t': l['t'], 'k': 'off' if l['tone'] == 'red' else 'ring'})
for i, s in enumerate(stats):
    cues.append({'t': s['t'], 'k': 'title' if i == 0 else 'item'})
# Typing the question, then the click on send (scene 2 plays ask → send+1.6 at its own speed).
s1 = S[1]
speed = (M['send'] + 1.6 - M['ask']) / s1['dur']
cues.append({'t': s1['t0'] + 0.6, 'k': 'type', 'd': 3.0})
cues.append({'t': round(s1['t0'] + (M['send'] - M['ask']) / speed, 3), 'k': 'click'})
cues.append({'t': end['t'], 'k': 'title'})
cues.append({'t': end['team'], 'k': 'approve'})
cues.sort(key=lambda c: c['t'])
json.dump(cues, open('raw/v2/cues.json', 'w'), indent=1)
print(len(pages), 'caption pages,', len(labels), 'labels,', len(cues), 'cues')
