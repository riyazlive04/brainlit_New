#!/usr/bin/env bash
# Encode the homepage story film (components/sections/StoryVideo.tsx) for
# adaptive streaming, so it starts fast and keeps playing on slow networks.
#
#   scripts/encode-story-video.sh <version> <16:9 source> <9:16 source> [poster second]
#
# <version> is a new folder name for this encode, e.g. v2. The streams are
# cached by browsers for a year, so a re-encode MUST go in a new folder; then
# set VIDEO_VERSION in components/sections/StoryVideo.tsx to match and delete
# the old folder once the new one is live.
#
# Writes into public/video/:
#   hls/<version>/landscape/master.m3u8 (+ one folder per level)   16:9 cut
#   hls/<version>/portrait/master.m3u8  (+ one folder per level)   9:16 cut
#   brainlit-idea-flies-16x9.mp4 / -9x16.mp4   small 480p fallback files
#   brainlit-idea-flies-*-poster.webp          stills shown before playback
#
# ─────────────────────────────────────────────────────────────────────────────
# WHY HLS. One MP4 has one size: on a weak 3G/4G connection a 4-7MB file
# cannot arrive as fast as it plays, so it stalls. HLS cuts the film into 2s
# segments at five quality levels (a "ladder"); the player starts on a light
# level and switches level every segment to match the network. Safari/iOS
# plays HLS natively; other browsers use hls.js (loaded only where needed).
#
# Settings that matter:
#   -profile main      H.264 Main plays on effectively every phone in use,
#                      including old/low-end Android. AAC-LC audio, likewise.
#   -g 60 + no scenecut   a keyframe exactly every 2s (30fps source), so every
#                      level's segments line up and switching is seamless.
#   capped CRF         -crf for steady quality, -maxrate/-bufsize as a ceiling
#                      so no segment spikes past what its level promises.
#   fmp4 segments      .m4s rather than .ts: smaller, and .ts is served as
#                      TypeScript by some hosts.
#   144p rung          ~120 kbps all-in (32k mono voice), for 2G-class links.
#                      Measured: the 240p rung (~230 kbps) could not keep up
#                      with a 150 kbps link and took 27s to show a frame.
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

usage="usage: $0 <version> <16:9 source> <9:16 source> [poster second]"
version="${1:?$usage}"
land="${2:?$usage}"
port="${3:?$usage}"
poster_at="${4:-4}"
out="$(cd "$(dirname "$0")/.." && pwd)/public/video"
mkdir -p "$out"

# ladder <source> <out dir> "<w>x<h>:<maxrate kbps>:<audio kbps>:<level>[:<channels>]" ...
ladder() {
  local src="$1" dir="$2"; shift 2
  local n=$# i=0 split="" filters="" maps=() streams=""
  rm -rf "$dir"; mkdir -p "$dir"
  for rung in "$@"; do
    IFS=: read -r size rate abr level ac <<<"$rung"
    ac="${ac:-2}"
    local w="${size%x*}" h="${size#*x}"
    split+="[s$i]"
    filters+=";[s$i]scale=$w:$h:flags=lanczos[v$i]"
    maps+=(-map "[v$i]" -map 0:a:0
      "-c:v:$i" libx264 "-profile:v:$i" main "-level:v:$i" "$level"
      "-crf:v:$i" 23 "-maxrate:v:$i" "${rate}k" "-bufsize:v:$i" "$((rate * 2))k"
      "-c:a:$i" aac "-b:a:$i" "${abr}k" "-ac:a:$i" "$ac")
    streams+="v:$i,a:$i,name:${h}p "
    i=$((i + 1))
  done
  ffmpeg -v error -y -i "$src" \
    -filter_complex "[0:v]split=$n$split$filters" \
    "${maps[@]}" \
    -preset slow -pix_fmt yuv420p -g 60 -keyint_min 60 -sc_threshold 0 \
    -f hls -hls_time 2 -hls_playlist_type vod -hls_segment_type fmp4 \
    -hls_flags independent_segments \
    -hls_segment_filename "$dir/%v/seg_%03d.m4s" \
    -master_pl_name master.m3u8 \
    -var_stream_map "${streams% }" \
    "$dir/%v/index.m3u8"
}

#            size        max kbps  audio  H.264 level
if [[ -e "$out/hls/$version" ]]; then
  echo "public/video/hls/$version already exists: pick a new version" >&2
  exit 1
fi

ladder "$land" "$out/hls/$version/landscape" \
  1920x1080:3000:128:4.0 \
  1280x720:1600:128:3.1 \
  854x480:800:96:3.0 \
  640x360:450:64:3.0 \
  426x240:250:48:3.0 \
  256x144:90:32:3.0:1

ladder "$port" "$out/hls/$version/portrait" \
  1080x1920:3000:128:4.0 \
  720x1280:1600:128:3.1 \
  480x854:800:96:3.0 \
  360x640:450:64:3.0 \
  240x426:250:48:3.0 \
  144x256:90:32:3.0:1

# Fallback for the rare browser with neither native HLS nor Media Source
# Extensions: one small, universally playable file per cut.
fallback() {
  ffmpeg -v error -y -i "$1" -vf "scale=$2:flags=lanczos" \
    -c:v libx264 -profile:v main -level 3.0 -preset slow -crf 26 \
    -maxrate 900k -bufsize 1800k -pix_fmt yuv420p \
    -c:a aac -b:a 96k -ac 2 -movflags +faststart "$3"
}
fallback "$land" 854:480 "$out/brainlit-idea-flies-16x9.mp4"
fallback "$port" 480:854 "$out/brainlit-idea-flies-9x16.mp4"

ffmpeg -v error -y -ss "$poster_at" -i "$land" -frames:v 1 \
  -vf "scale=1280:-2" -c:v libwebp -quality 75 \
  "$out/brainlit-idea-flies-16x9-poster.webp"
ffmpeg -v error -y -ss "$poster_at" -i "$port" -frames:v 1 \
  -vf "scale=720:-2" -c:v libwebp -quality 75 \
  "$out/brainlit-idea-flies-9x16-poster.webp"

du -sh "$out/hls/$version"/* "$out"/*.mp4 "$out"/*.webp
echo "Now set VIDEO_VERSION = \"$version\" in components/sections/StoryVideo.tsx"
