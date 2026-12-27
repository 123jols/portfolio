#!/usr/bin/env bash
# Turn one master video into everything the site needs. The master is never changed.
#
#   scripts/prepare-film.sh <slug> <master.mp4> [poster-seconds] [preview-start-seconds] ["still seconds…"]
#
# Writes assets/films/<slug>/: film.mp4, preview.mp4, poster.webp, thumb.webp, sprite.webp,
# still-1.webp… (frames for the case study)
# and prints the measured metadata to copy into assets/data/films.js.
# Set ONLY=film or ONLY=stills to make just one part. CRF and MAXRATE tune the film size.
set -euo pipefail
slug=${1:?slug}; src=${2:?master video}; at=${3:-1}; from=${4:-0}; stills=${5:-}
out="$(cd "$(dirname "$0")/.." && pwd)/assets/films/$slug"; mkdir -p "$out"
probe() { ffprobe -v error -select_streams v:0 -show_entries "$1" -of csv=p=0 "$src"; }
IFS=, read -r W H FPS < <(probe stream=width,height,r_frame_rate)
D=$(probe format=duration)
FF="ffmpeg -nostdin -v error -y"

if [ "${ONLY:-film}" = film ]; then
  # Same resolution and frame rate as the master; -movflags +faststart lets it play while loading.
  $FF -i "$src" -map 0:v:0 -map '0:a:0?' -c:v libx264 -preset slow -crf "${CRF:-25}" \
    -maxrate "${MAXRATE:-3200k}" -bufsize 6400k -profile:v high -pix_fmt yuv420p -g 60 \
    -c:a aac -b:a 128k -movflags +faststart "$out/film.mp4"
fi
if [ "${ONLY:-stills}" = stills ]; then
  if [ "$W" -gt "$H" ]; then pv=960; th=640; sp=160; else pv=406; th=480; sp=90; fi
  $FF -ss "$from" -t 6 -i "$src" -an -vf "scale=$pv:-2,fps=24" -c:v libx264 -preset slow -crf 28 \
    -pix_fmt yuv420p -movflags +faststart "$out/preview.mp4"
  $FF -ss "$at" -i "$src" -frames:v 1 -c:v libwebp -quality 84 "$out/poster.webp"
  $FF -ss "$at" -i "$src" -frames:v 1 -vf "scale=$th:-2" -c:v libwebp -quality 80 "$out/thumb.webp"
  # 25 evenly spaced frames, shown above the timeline while seeking
  $FF -i "$src" -vf "fps=25/$D,scale=$sp:-2,tile=5x5" -frames:v 1 -c:v libwebp -quality 62 "$out/sprite.webp"
  n=0; for t in $stills; do n=$((n+1))
    $FF -ss "$t" -i "$src" -frames:v 1 -vf "scale=$(( W > H ? 960 : 540 )):-2" -c:v libwebp -quality 78 "$out/still-$n.webp"
  done
fi
echo "$slug  duration: $D, resolution: '${W}x${H}', fps: $(( ${FPS%/*} / ${FPS#*/} )), audio: $(ffprobe -v error -select_streams a -show_entries stream=codec_name -of csv=p=0 "$src" | grep -q . && echo true || echo false)"
