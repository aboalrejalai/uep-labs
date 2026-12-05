#!/bin/bash
# Joins the v2 layers: background, footage (rounded mask), moving overlay, voice and sound effects.
# usage (from video/): tools/compose2.sh <out.mp4>         full video
#                      tools/compose2.sh still <t> <out.jpg>  one frame (needs raw/v2/still-ov-<t>.png)
set -e
cd "$(dirname "$0")/.."
V=raw/v2
if [ "$1" = still ]; then
  ffmpeg -loglevel error -y -i $V/bg.png -ss "$2" -i $V/footage.mp4 -i $V/mask.png -i $V/still-ov-$2.png \
    -filter_complex "[2:v]format=gray[mg];[1:v][mg]alphamerge[fa];[0:v][fa]overlay=264:164[b];[b][3:v]overlay=0:0" -frames:v 1 "$3"
  exit 0
fi
OUT=$1
SFX=~/.claude/skills/aboalrejal-sound
python3 $SFX/scripts/place_sfx.py --voice $V/voice.wav --cues $V/cues.json --out $V/sfx.wav --report $V/sfx-used.json
# Voice and effects 1:1, then -14 LUFS with a true-peak ceiling (the approved mix rule).
ffmpeg -loglevel error -y -i $V/voice.wav -i $V/sfx.wav -filter_complex \
  "[0:a][1:a]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.85:level=false" -ar 48000 $V/mix.wav
ffmpeg -loglevel error -y -loop 1 -framerate 30 -i $V/bg.png -i $V/footage.mp4 -loop 1 -framerate 30 -i $V/mask.png \
  -framerate 30 -i $V/ov/%05d.png -i $V/mix.wav \
  -filter_complex "[2:v]format=gray[m];[1:v][m]alphamerge[fa];[0:v][fa]overlay=264:164:shortest=1[b];[b][3:v]overlay=0:0:shortest=1,format=yuv420p[v]" \
  -map "[v]" -map 4:a -c:v libx264 -preset medium -crf 18 -c:a aac -b:a 192k -movflags +faststart -shortest "$OUT"
ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT"
