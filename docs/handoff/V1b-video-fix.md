# Handoff V1b video correction — all required checks filmed

Date (UTC): 2026-12-02
Agent: Codex
Status: corrected all-live video, sampled secret scan and full gate complete.

## Requested correction

The builder rejected the 50 seconds of pending cards and explicitly required the important scenes, including the auditor check. The full 140-second sequence is retained. The corrected cut contains the live auditor, attack-lab and public-check results in their original slots. No scene is omitted or replaced with an explanatory card.

## What changed

The client was scanning every BlobBoard page again for each separate entry, grant and close lookup. `cacheBlobBoard` now lazily reads that public history once within one decision at its pinned block and filters subsequent lookups locally. A fresh decision gets a fresh snapshot; a different block cannot reuse it. Failed history is unavailable, not an empty successful result. Existing blob rehashing, signatures, full pool-root history, historical nullifier checks and closed verdict sets remain in place. Contracts, core verdicts and transaction journals were not changed.

Tests cover shared concurrent reads with continued hash verification, isolation between blocks and decisions, and failure followed by recovery in a fresh decision. Six blob tests passed. The production gate passed 16 core, 52 chain and 24 web tests (92 TypeScript tests), plus 22 distinct contract tests; typechecking, lint, formatting, claims and bytecode checks passed. Log: `/tmp/quaestor-film-gate.log`. Web build output: `✓ built in 59.27s` (`/tmp/quaestor-film-build.log`).

Pushed through `f3133ce` before filming. The served build was verified at 2026-12-02T07:18:55.034Z: entry `/assets/index-eXz8Lb_C.js`, retry/application bundle `/assets/App-xaceoWk6.js`. Captures used that deployed app, ordinary live network requests and a fresh healthy probe before each scene. No response substitution or simulated verdict was used.

## Observed live results

Collected by `QUAESTOR_V1B_CAPTURE=1 pnpm evidence --v1b-judge-path`. Report: `evidence/v1b-scene-recovery.json`, `complete: true`.

| Scene | Observed result | Raw seconds | Real frames | Log requests |
|---|---|---:|---:|---:|
| Auditor | Five MATCHED, two HOLDINGS_COVER_BOOKS, C NOT_GRANTED; proof details expanded | 150.635 | 856 | 161 |
| Attack lab | TAMPERED, UNBACKED: WRONG_CONTEXT, UNBACKED: DUPLICATE_PAYMENT, HOLDINGS_SHORT; first duplicate-case receipt MATCHED | 207.448 | 1219 | 278 |
| Public check | Fifteen VERIFIED statuses; public anchors and ciphertext fingerprints | 83.940 | 445 | 129 |

The extra filming probe was deliberately stopped after capture: 259 rounds, 3 errors / 1554 requests (0.193%), last sample 2026-12-02T07:37:58.099Z. It is an ignored live-health report, not a replacement for the original requested 15-minute evidence. The original nine timed-out judge checks and failed capture attempts remain historical evidence; they were not rewritten as successful runs.

## Video and review

- Original schedule retained: auditor 78–102s, attacks 102–118s, public 118–128s. The other successful real footage and static end card remain intact.
- Real click logging now survives the landing-to-auditor navigation, including the proof-details click. Network waits are visibly accelerated; result tours are retained at readable speed.
- Frame preparation samples actual captured frames at the output clock instead of decoding every intermediate wait frame. A synthetic timing check passed: 3000 fixture spans → 720 output samples, exact 24 seconds. Film inputs remain actual captured images.
- Delivery refuses missing required captures and refuses scene files older than their new recording. Compatible H.264 1080p/30fps scenes are validated and concatenated without re-encoding the unchanged footage, then music/clicks are mixed again.
- Busy stills reviewed before the changed scene renders: auditor coverage and expanded proof; attack-lab refusals; public fingerprints. Additional decoded still confirms period A. Sealed C was reviewed at 95s. The final decoded nine-scene contact sheet was reviewed and contains no pending cards.
- HyperFrames check on the changed range passed: zero lint/runtime/layout/motion/contrast errors, four lint warnings. One attack render was cancelled with `render_cancelled_parent_exited` while a check was active; rerunning the remaining HyperFrames operations serially succeeded. No live scene had to be filmed again for that tooling failure.

Observed final outputs:

```text
FINAL_VIDEO 1920x1080 30fps 4200frames 140seconds audio=yes
FINAL_SCENE_STILLS 9 decoded busy moments
```

Final artifact: `video/out/quaestor-screen.mp4`; stills: `video/out/stills/`. Music remains the builder-provided project `assets/music.mp3`, −20 dB, 2s fade-in / 3s fade-out; no voice. Music, raw frames and rendered files remain ignored.

The secret scanner can reuse a prior result only for a byte-identical sampled PNG and the same normalized known-secret fingerprint. Seeding required a matching previously passed video SHA, unchanged samples and unchanged private input material; the cache contains results/fingerprints only and is ignored with mode 0600. Fresh collection still runs before the final scan. This preserves the one-second / 140-sample scope while avoiding repeat OCR of unchanged verified footage. It does not guarantee unknown secrets or unsampled frames.

## Commits

- `99e521b` — reuse pinned BlobBoard history per audit/public decision; tests and correction brief.
- `a159298` — require live check captures and add the real recovery collector.
- `e9d8580` — preserve cursor logging across navigation.
- `c079561` — prepare actual frames at the output clock.
- `f3133ce` — require complete expected verdicts before accepting footage.
- `3bab20e` — commit all three successful live captures and observed evidence.
- `1ee4207` — validate/copy compatible scene streams and cache identical verified scan frames.

## Final verification and delivery

The final full gate passed with exit 0 (`/tmp/quaestor-film-final-gate.log`): 16 core + 52 chain + 24 web tests, plus 22 distinct contract tests. Formatting, types, lint, bytecode and claims passed. Contract output: `Ran 3 test suites in 62.34ms (125.39ms CPU time): 22 tests passed, 0 failed, 0 skipped (22 total tests)`. OCR workers were briefly suspended during the core suite to avoid the earlier resource timeout and then resumed; no test or timeout was changed.

The finished-video scan passed and matches the current corrected MP4:

```text
$ pnpm evidence --v1b-video-secret-scan
V1B_VIDEO_SCAN prior identical verified samples=90; fresh images=50
V1B_VIDEO_SCAN completed=50/50 covered=140/140
V1B_VIDEO_SCAN PASSED samples=140
```

All 140 one-second samples have zero known-secret matches. There are 137 byte-distinct images: 90 sampled frames reused eligible prior results, and all 50 frames in the replaced scenes received fresh OCR. Report: `evidence/v1b-video-secret-scan.json`. Corrected video SHA-256: `4881455a9f1ecb0261a3a4057ca41420ffa9ba631672bc777daadd46d0f484db`. Both final filenames have matching bytes. `5193abb` commits the completed evidence and review; its three-file known-secret source scan returned zero matches. This handoff is committed separately for delivery to `origin/master`; the final agent message records the observed push result. A fresh-name hard link, `video/out/quaestor-screen-fixed.mp4`, points to the same corrected bytes as the required original filename, avoiding an already-open player retaining the rejected file. The earlier activation-publication capture limitation remains as documented in the original V1b handoff; this correction does not replay registration/publication or send any new transaction. No contracts changed and no additional funding or faucet action occurred.
