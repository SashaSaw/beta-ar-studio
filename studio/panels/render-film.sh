#!/bin/sh
set -eu
node pack.cjs
node study.cjs
ffmpeg -v error -y -framerate 24 -i frames/%d.jpg -frames:v 480 -c:v libx264 -pix_fmt yuv420p -crf 17 -movflags +faststart study.mp4
ffprobe -v error -show_entries stream=width,height,duration,nb_frames study.mp4
