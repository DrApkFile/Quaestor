# Quaestor screen video

The complete builder briefs are [V1](../docs/briefs/V1.md) and [V1b](../docs/briefs/V1b.md). The fixed schedule remains [SPEC.md](SPEC.md): 1920×1080, 30 fps, 140 seconds, no voice. See [V1b handoff](../docs/handoff/V1b.md) for observed completion and blockers; source files alone do not establish successful filming or rendering.

`v1b-compose.mjs` writes the nine editable HyperFrames sub-compositions and the full timeline. Each scene has a separate render wrapper under `render-scenes/`. The end card is static. Captured scenes use the recorded click log for eased cursor travel and 1.45× zooms, with a speed badge when retimed. The composition accepts only CAPTURED scene entries in `capture/v1b-manifest.json`; other slots display the explicit pending card. Diagnostic stills are never inputs.

Run from the repository root:

```sh
pnpm evidence --v1b-network
pnpm evidence --v1b-network-live
node video/v1b-resume.mjs
pnpm evidence --v1b-judge-path
node video/v1b-live.mjs
node video/v1b-compose.mjs
node video/v1b-render.mjs --prepare
```

The network measurement runs for 15 minutes without retrying its probes. Live health uses a separate ignored report. Capture requires the new production build and a recent healthy probe. Payer activation uses the original funded profile; setup, unlock and backup remain unrecorded. Do not run `session.mjs` to resume: it creates an account and deliberately refuses an existing session.

Run the HyperFrames check and busy-moment snapshot review before delivery encoding. `v1b-render.mjs --end-only` renders the static end card independently. `v1b-render.mjs --prepared --only <scene>` renders one previously prepared scene; `--assemble` normalizes and joins completed scene files. The renderer uses the cached pinned CLI without an npm network lookup. `v1b-render.mjs` encodes each scene, concatenates identical video settings, synthesizes click sounds and mixes the builder's project `assets/music.mp3` at −20 dB, with two-second and three-second fades. Set TMPDIR to disk storage when `/tmp` has insufficient space. FFmpeg outputs use temporary names until successful exit.

The required final artifact is `out/quaestor-screen.mp4`; scene stills are in `out/stills/`. Run `pnpm evidence --v1b-video-secret-scan` only on the finished video. It checks a frame every second against known local secrets, using three OCR workers and reusing results only for byte-identical PNG samples; this is a scoped sampled check, not a guarantee about unknown secrets or unsampled frames. Raw captures, render temporaries, private accounts, music and output files are ignored by git.

The original V1 attempt remains documented in [its handoff](../docs/handoff/V1.md). Its failed diagnostic stills cannot be used as successful footage. Only the explicitly authorized first real registration recording may be joined to the new real confirmed-state capture, with a network-retry-cut badge and source-time mapping. The publication action was already complete and was not replayed; see the manifest and handoff for this limitation.
