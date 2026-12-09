#!/usr/bin/env bash
# SAN-16 — 720p copies of the two home-page videos (silent background loops).
# Usage:  ./compress_720p.sh  hero.mp4  plugs.mp4   (the two original files)
# Output: hero-720p.mp4, plugs-720p.mp4 next to this script.
#
# Settings
#   H.264 High, CRF 23 (visually the same as the source at this size),
#   preset slow, yuv420p, +faststart (starts playing before it is fully loaded),
#   no sound track (both videos play muted on the page), 30 fps kept / 60 → 30.
#   hero  (1920×1080, 30 s, 5.75 MB) → 1280×720
#   plugs (1920×732,  42 s, 4.60 MB) → 1280×488  (same wide shape, 720p width)
# Expected size: about 2–2.5 MB and 1.5–2 MB. Check each file by eye before use.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
enc() {  # $1 in, $2 out, $3 scale
  ffmpeg -hide_banner -y -i "$1" -an \
    -vf "scale=$3:flags=lanczos,fps=fps='min(30,source_fps)'" \
    -c:v libx264 -profile:v high -preset slow -crf 23 \
    -maxrate 1500k -bufsize 3000k -pix_fmt yuv420p -movflags +faststart \
    "$2"
  ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate \
    -show_entries format=duration,size -of compact "$2"
}
enc "$1" "$here/hero-720p.mp4"  "1280:720"
enc "$2" "$here/plugs-720p.mp4" "1280:-2"
