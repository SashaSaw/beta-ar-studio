#!/bin/sh
set -eu
node pack.cjs
node study.cjs
node score.cjs
ffmpeg -v error -y -framerate 24 -i frames/%d.jpg -f s16le -ar 32000 -ac 2 -i frames/weather.pcm -t 20 -af 'volume=5dB,alimiter=limit=0.86:level=false:latency=true' -c:a aac -b:a 160k -c:v libx264 -pix_fmt yuv420p -crf 17 -movflags +faststart study.mp4
ffprobe -v error -show_entries stream=width,height,duration,nb_frames study.mp4
