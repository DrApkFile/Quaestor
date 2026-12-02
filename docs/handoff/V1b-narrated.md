# Handoff V1b — builder narration and bottom subtitles

Date (UTC): 2026-12-02
Agent: Codex
Source commit: `6088d9e` — `video: pair builder narration with demo and bottom subtitles`
Status: rendered and verified; source and this handoff committed separately for one push.

## Delivery

`video/out/quaestor-final.mp4` combines the corrected, complete screen video with the builder's `video/out/mine.mp4`. The camera appears in the right margin; subtitles appear at the bottom. `video/out/quaestor-final.srt` is the subtitle sidecar. The originals remain separate. Footage, music, transcripts and all generated outputs remain ignored by Git.

The supplied replacement script is preserved word for word in `docs/VIDEO_SCRIPT.md` and `video/narration.json`. The burned captions contain exactly its 313 words. The presenter recording lasts 133.143944 seconds; a uniform 5.15% slowdown preserves voice pitch and camera synchronization. All nine complete screen scenes are retimed to their spoken sections. The finished video is exactly 140 seconds. There are no pending-scene cards or omitted scenes.

Source: `video/narration-edit.json`, `video/narration.ass`, `video/narration-render.mjs`, optional local transcript alignment in `video/narration-align.py`, scoped secret scan in `video/narration-scan.py`. The original screen render remains a HyperFrames composition; FFmpeg performs this finishing pass over its existing rendered output.

## Commands and observed output

```text
$ node video/narration-render.mjs
NARRATED_FINAL_READY video/out/quaestor-final.mp4

$ ffprobe -v error -show_entries stream=index,codec_name,codec_type,width,height,r_frame_rate,nb_frames,duration:format=duration,size -of json video/out/quaestor-final.mp4
{
  "programs": [],
  "stream_groups": [],
  "streams": [
    {"index":0,"codec_name":"h264","codec_type":"video","width":1920,"height":1080,"r_frame_rate":"30/1","duration":"140.000000","nb_frames":"4200"},
    {"index":1,"codec_name":"aac","codec_type":"audio","r_frame_rate":"0/0","duration":"140.000000","nb_frames":"6564"}
  ],
  "format": {"duration":"140.000000","size":"20148601"}
}

$ ffmpeg -hide_banner -nostats -threads 1 -i video/out/quaestor-final.mp4 -vn -af ebur128=peak=true -f null -
Integrated loudness: I: -16.9 LUFS
Loudness range: LRA: 3.5 LU
True peak: Peak: -4.2 dBFS

$ python - <<'PY'
import json,re
s=json.load(open('video/narration.json'))
a=open('video/narration.ass').read().split('[Events]')[1]
words=' '.join(l.split(',',9)[9].replace('\\N',' ') for l in a.splitlines() if l.startswith('Dialogue:'))
assert re.sub(r'\s+',' ',words).strip()==' '.join(x['text'] for x in s)
print('CAPTION_SCRIPT_EXACT words='+str(len(words.split())))
PY
CAPTION_SCRIPT_EXACT words=313

$ pnpm evidence --v1b-narrated-video
V1B known-secret values collected for three existing accounts; values excluded.
NARRATED_SCAN PASSED presenter=140 full-scenes=9

$ .accounts/m8-ocr/bin/python - <<'PY'
import sys,json,pathlib,subprocess
root=pathlib.Path.cwd();sys.path.insert(0,str(root/'scripts'))
from m8_scan_values import local_secrets
values=local_secrets(root)
files=subprocess.check_output(['git','diff','--cached','--name-only','-z']).decode().split('\0')
files+=['docs/handoff/V1b-narrated.md','evidence/v1b-narrated-video-secret-scan.json']
matches=0
for name in filter(None,files):
 data=(root/name).read_bytes()
 matches+=sum(s.encode() in data for s in values if len(s)>20)
print('CHANGED_FILES_SECRET_MATCHES',matches)
assert matches==0
r=json.load(open('evidence/v1b-narrated-video-secret-scan.json'))
print(json.dumps({k:r[k] for k in ['status','videoSha256','technical','presenterSamples','fullSceneSamples']},indent=2))
print('FRAME_SECRET_MATCHES',sum(x['secretMatches'] for x in r['frames']))
PY
CHANGED_FILES_SECRET_MATCHES 0
... scan status PASSED and technical fields shown in the report ...
FRAME_SECRET_MATCHES 0
```

Finished-video SHA-256: `22c564f3ab8cbe47db0dff20e5f1dc6748f9760168e887a6a56e9c4348885703`. The scan report is `evidence/v1b-narrated-video-secret-scan.json`; all 149 sampled images and the three checked subtitle/script files have zero known-secret matches. No secret values are included in the report.

The complete gate exited 0. The outer pnpm launcher initially stalled; the installed project version 9.15.0 was placed first on PATH. An earlier attempt caught a formatting warning while the evidence dispatch was being edited; that was resolved before this complete successful rerun:

```text
$ QUAESTOR_PNPM_DIRECTORY=/home/kingghidorah/.local/share/pnpm/package-manager-store/v11/links/@pnpm/exe/9.15.0/0cb0bed5359cd168a914de4ae70b4e04bc16c903df0764391acdba407e24b0c2/node_modules/@pnpm/exe
$ PATH="$QUAESTOR_PNPM_DIRECTORY:$PATH" pnpm gate > /tmp/quaestor-narrated-gate.log 2>&1
T-CLAIMS PASSED: every README section maps to PROVEN claims, existing evidence/code/tests and observed hashes.
All matched files use Prettier code style!
packages/core test:       Tests  16 passed (16)
packages/chain test:       Tests  52 passed (52)
apps/web test:       Tests  24 passed (24)
Ran 3 test suites in 25.72ms (26.59ms CPU time): 22 tests passed, 0 failed, 0 skipped (22 total tests)
```

The input voice measured -36.70 LUFS. High-pass filtering and loudness normalization bring it forward. Music uses 7% gain, a 7 dB dip around 2.2 kHz, sidechain ducking, and 2-second/3-second fades. Clicks follow the original logged interactions after scene retiming. The verified voice-free `joined.mp4` prevents doubling the previous music mix. The encoder writes a temporary file and renames it only after successful completion.

Nine layout previews were reviewed before encoding at 8, 26, 42, 54, 75, 96, 110, 120 and 133 seconds, under `video/out/narrated/stills/`. A finished encoded attack-lab frame was inspected afterward. The new presenter region remains outside the main result cards.

## Limits

The builder's recording is underexposed; a small brightness/gamma adjustment improves visibility without replacing it. Captions use the requested canonical script, aligned with speech timestamps; ASR spellings are not used as caption text. The spoken greeting, connective additions and final sign-off outside the supplied script are not transcribed into the captions.

Audio loudness and true peaks were measured; no independent human listening review was recorded.

No app behavior, contracts, deployment, registration, funding or transfers changed. No fresh financial transaction or dashboard audit was run for this finishing pass. The original activation-publication capture limitation remains as documented in `V1b-video-fix.md`.

The secret check is scoped: presenter region every second, one full encoded frame per scene, exact subtitle text, and the previously passed screen-source scan. It verifies the screen's video stream matches that prior source before retiming. It is not a full-frame 1 Hz scan of every part of the new composite; unknown secrets, OCR misses and unsampled frames remain outside its guarantee.
