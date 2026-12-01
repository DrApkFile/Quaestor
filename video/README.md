# Quaestor V1 video — incomplete capture attempt

The full brief is [V1.md](../docs/briefs/V1.md); the fixed 140-second plan is [SPEC.md](SPEC.md). This attempt did not produce a finished composition or MP4. Do not submit its failed captures as the product video.

The builder manually funded the fresh account. The app showed 100 QOR, then 99.8 QOR after signing/encryption registration. Activation did not reach “Ready for private payments.” The demo auditor and attack lab displayed connection errors. A browser observer saw a QoreChain RPC -32000 missing-receipt error when reading the latest header. Basic EVM and native queries also succeeded; a later latest-block query succeeded. This is an observed intermittent failure, not a claim that all chain services were down.

Account setup and encrypted backup were performed without recording. Private profile, encrypted backup, passphrase, derived scan values and private DOM observations stay in ignored `.accounts/v1/`. No other account funded the payer. No deposit or payment was attempted. Supplier restore timed out waiting for its backup download. Northwind Books/Grants were not captured.

`session.mjs` creates a fresh payer against the deployed site and retains its browser on local CDP port 9322. It refuses to overwrite the existing session. Do not run it again to resume this payer. `capture.mjs` records real browser frames through Playwright's CDP session, with source-relative frame and click timestamps. `activate.mjs`, `retry-activation.mjs`, `payment-capture.mjs`, `restore-capture.mjs` and `public-capture.mjs` are capture drivers, not completed journeys. The failed capture's click log is partial. Some recordings were stopped during diagnosis, so their wall-clock intervals include gaps and must not be encoded as continuous footage.

The installed HyperFrames CLI scaffold is pinned to 0.10.6. Its skills were installed for Codex from upstream commit f298d2363e1b58ad09bed8b329c1256382dc6daf using a sparse checkout after direct installation failed writing checkout files. No finished `index.html` is supplied. Cursor animation, zoom, transitions, click synthesis, music mix, per-scene encoding, concat and final delivery remain unbuilt.

Music search found `/home/kingghidorah/sessiondesk-video/assets/music.mp3`; the broad search did not finish. Music selection is not finalized and no music is copied or committed.

Run `pnpm evidence --v1-video` from the repository root to derive the fresh account's known scan values locally, reuse the existing RapidOCR and known-secret collector on sampled available raw frames, and write the incomplete-attempt report. The partial scan cannot certify missing scenes or a final video. Reports: `evidence/v1-video.json` and `evidence/v1-video-secret-scan.json`.

Requested delivery paths, currently absent: `video/out/quaestor-screen.mp4` and a complete scene set under `video/out/stills/`. Diagnostic stills and raw frames are ignored by git. A new recording attempt needs stable live results; this delivery stops at the blocker handoff. No application, contract or deployment code changed.
