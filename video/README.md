# Quaestor screen video

The builder's narrated delivery is `out/quaestor-final.mp4`, with a subtitle sidecar at `out/quaestor-final.srt`. It pairs the corrected screen footage with the builder-provided `out/mine.mp4`, a presenter window on the right, and bottom subtitles using the exact replacement script in `narration.json` and `../docs/VIDEO_SCRIPT.md`. Both originals remain separate. Personal footage, audio, music, transcripts and outputs stay ignored.

`narration-edit.json` preserves the scene boundaries aligned to the spoken recording; `narration.ass` preserves the exact caption wording and timing. The 133.144-second presenter recording is slowed by 5.15% with pitch preserved, and each complete screen scene is retimed to its corresponding spoken section, for a 140-second final. No scenes are omitted. `narration-align.py` can rebuild the timing source from a local, ignored word-timestamp transcript; it is unnecessary for ordinary rerenders.

Prepare the narration and render from the repository root:

```sh
mkdir -p video/out/narrated
ffmpeg -y -i video/out/mine.mp4 -map 0:a:0 -af 'highpass=f=80,loudnorm=I=-16:TP=-1.5:LRA=9' -ar 48000 -ac 1 -c:a pcm_s24le video/out/narrated/voice-clean.wav
node video/narration-render.mjs --preview 96
node video/narration-render.mjs
pnpm evidence --v1b-narrated-video
```

The finishing pass uses FFmpeg over the existing HyperFrames screen render. It uses the voice-free `out/joined.mp4` to avoid doubling the original music, mixes the project music at 7% with a speech-frequency dip and sidechain ducking, preserves logged click timing after retiming, limits output peaks, and renames the temporary final only after FFmpeg succeeds. The scoped scan checks the new presenter region every second, one full encoded frame per scene and subtitle text, and verifies the underlying screen video stream against the previous passed scan. Its report states the sampling and OCR limits explicitly.

Authority: [V1](../docs/briefs/V1.md), [V1b](../docs/briefs/V1b.md), and the builder's [video correction](../docs/briefs/V1b-video-fix.md). The corrected delivery keeps all nine slots: 1920×1080, 30 fps, 140 seconds, music and clicks, no voice. See [the correction handoff](../docs/handoff/V1b-video-fix.md) for observed results and verification limits. The [original handoff](../docs/handoff/V1b.md) describes the rejected pending-card cut.

`v1b-compose.mjs` writes editable HyperFrames sub-compositions and the complete timeline. Real click logs drive eased cursor movement and 1.45× zooms. Accelerated waits have a speed badge. The end card is static. The required auditor, attack-lab and public-check recordings must be CAPTURED; final assembly also requires their rendered files to be newer than their recordings. Diagnostic stills are never inputs.

For new read-only filming, start this in its own terminal:

```sh
pnpm evidence --v1b-network-live
```

After verifying the intended deployment, run the recovery collector in another terminal. It requires a fresh healthy probe, observes actual live verdicts, preserves the financial recordings and writes `evidence/v1b-scene-recovery.json` through the evidence entry point:

```sh
set -e
node video/v1b-deployed.mjs
QUAESTOR_V1B_CAPTURE=1 pnpm evidence --v1b-judge-path
node video/v1b-compose.mjs
```

The original nine judge attempts remain in `evidence/v1b-judge-path.json`; they are not rewritten as successful checks. This recovery command uses separate evidence. It does not require an unlocked payer or send transactions. Never run `session.mjs` to resume a payer: it creates an account. The original funded profile and journals must be preserved.

Prepare each changed scene with `node video/v1b-render.mjs --prepare --only <scene>`. Run HyperFrames check and inspect busy-moment snapshots before rendering. Then render each with `--prepared --only <scene>`. `v1b-compose.mjs --only <scene>` can update an individual captured sub-composition during work. Keep HyperFrames jobs serial in this project. Use the installed headless shell and a disk-backed TMPDIR when necessary.

`v1b-render.mjs --concat-only` validates compatible H.264 1080p/30fps scene streams and fresh required renders, concatenates them without another encode, then mixes audio. The complete renderer can also render and normalize every scene. Outputs use temporary names until successful FFmpeg exit. Music is the builder-provided project `assets/music.mp3`, looped as needed at −20 dB with 2s/3s fades; clicks are synthesized at real logged times. Music is never committed.

The required final artifact is `out/quaestor-screen.mp4`; `out/quaestor-screen-fixed.mp4` is a fresh-name hard link to the same corrected bytes. Decode final stills with `node video/v1b-final-stills.mjs`; verify settings with `node video/v1b-final-info.mjs`. Run `pnpm evidence --v1b-video-secret-scan` on the finished file. It samples every second against known local secrets using three OCR workers. A prior result is reused only for a byte-identical PNG with the same known-secret fingerprint; fresh secret collection still runs. Unknown values, OCR misses and unsampled frames remain outside its guarantee.

Raw captures, private accounts, OCR caches, render temporaries, music, prepared footage and generated outputs are ignored. Only the builder-authorized original registration stages may be joined to the new confirmed-state capture; the already-completed publication was not replayed. See the handoff for that limitation.
