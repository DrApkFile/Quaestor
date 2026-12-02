# Handoff V1b — resilient reads and a real-capture video

Superseded video delivery: [the correction handoff](V1b-video-fix.md) records fresh successful auditor, attack-lab and public-check filming. The pending-card limitations below describe the rejected first cut.

Date (UTC): 2026-12-02
Agent: Codex
Status: delivery artifact and final verification complete, with the filming limitations listed below.

## Done-when checklist

- [x] Preserve the complete V1b builder message before implementation.
- [x] Measure the six requested production query paths every 10 seconds for 15 minutes.
- [x] Implement shared bounded read retries, preserve pinned parameters, exclude broadcasts and signing, and show the retry line with the existing final network error/Retry UI.
- [x] Unit tests, gate and production build pass; push and verify the served retry build.
- [x] Record three completed live judge runs: nine failed checks, with the interrupted collector attempt kept separately.
- [x] Author all nine HyperFrames scenes, real click paths, synthesized clicks, 1.45× zooms, eased transitions, labels, retiming and the static end card.
- [x] Use the builder-identified project `assets/music.mp3`; exclude it from git.
- [x] Capture a loaded landing and the restored Northwind Books/Grants from the deployed app.
- [x] Attempt auditor, attack lab and public check twice each with a fresh healthy probe; use the prescribed pending cards for these three slots.
- [x] Read the original funded payer's confirmed Ready state without replaying registration or card publication; capture Ready/Details and transaction confirmations.
- [ ] Capture a new card-publication action: blocked because the card had already landed before this recording; no replay was attempted.
- [x] Capture the authorized 2 QOR deposit, 0.5 QOR payment and the supplier's exact received commitment in a separate context.
- [x] Review the final busy-moment still for every scene.
- [x] Render and verify exactly 140 seconds, 1920×1080, 30 fps, music/clicks, no voice.
- [x] Run the finished-video known-secret scan, pass the final full gate, and commit the implementation and evidence separately from this handoff.

## Network and judge results — material limitations

The requested 15-minute measurement completed with **0 errors in 540 requests (0%)**: `evidence/v1b-network.json`. This measures the specified small pool-log range and other probes, not every historical query used by an audit. An initial calibration run used two disallowed relay paths and an incorrect Books selector; it was corrected and restarted rather than reported as a QoreChain outage.

A later three-hour filming probe's real console counter ended at `round=1080 errors=62/6480` (0.96%). Its aggregate is retained in `/tmp/quaestor-v1b-network-live2.log`; detailed samples were not retained when the temporary live report was restarted. The original 15-minute report was not overwritten. The final filming probe used a separate ignored report and was deliberately stopped after filming: 419 completed rounds, 5 errors / 2514 requests (0.20%), last sample 2026-12-02T02:48:59.240Z. No completed probe exceeded 5%.

**All nine completed judge checks failed within their five-minute limits.** Three live audit/attack responses included JSON-RPC `-32000` from `eth_getLogs`, with “failed to fetch header”, “failed to get rpc block”, “failed to get receipts” and “tx not found”. The full messages are in `evidence/v1b-judge-path.json`. Hashes inside those messages are RPC diagnostics, not claimed V1b transactions. Other checks timed out without a recorded RPC error or visible verdict. These outcomes must not be described as successful audits or four demonstrated refusals.

The capture runs likewise did not obtain the auditor, attack-lab or public-check results in either six-minute attempt. Each attempt's fresh healthy probe is retained in the capture manifest. Their final slots are plain pending cards, not failed UI footage, fake results, historical screenshots or prior successful recordings. A one-minute diagnostic observed 31 `eth_getLogs` requests still progressing without an error; this does not establish whether node latency, scan volume or both caused the long waits.

The first judge collector waited only for a success label. It was repaired to observe any result/error, preserve its completed timeout, distinguish the interrupted attack attempt, and complete the remaining checks. The missing attack check was rerun; the final report has nine completed checks plus one separate interrupted attempt.

## What changed

- `packages/chain/src/readRetry.ts`: one bounded read retry implementation shared with the web client, an RPC method allowlist, relay GET handling, transient classification and retry notifications. HTTP 429/502/503/504 and fetch/network failures retry; non-transient RPC/HTTP failures do not.
- `apps/web/src/client.ts`, `RetryNotice.tsx`, `messages.ts`, `App.tsx`, CSS: resilient reads, an accessible calm retry notice and wrapped-error mapping back to NETWORK_UNAVAILABLE. Existing journals, OUTCOME_UNKNOWN, original-hash resolution and signing/broadcast behavior remain unchanged.
- Registry, window and native account reads use the shared GET retry. `packages/core` and contracts are unchanged.
- Tests cover transient recovery, immediate non-transient failure, no broadcast retry, pinned/latest parameters, exhaustion and wrapped UI errors. The deployed 390px diagnostic shows the retry line and final Retry check without document overflow; injected diagnostic failures are not film inputs.
- `JUDGES.md`: the exact requested busy-testnet/Retry sentence.
- `video/`: editable nine-scene HyperFrames composition, capture drivers, fresh healthy-probe gates, source-to-target timing, confirmed-state recovery, separate supplier capture, audio synthesis/mixing, per-scene encoding/concat, final settings validation and sampled video OCR.

Retry-count interpretation: four retries after the initial request, using all four specified delays (0.5/1/2/4 seconds plus up to 249ms jitter), for five total requests at most. The brief says both “4 attempts” and four backoffs; this implementation follows four retry attempts rather than four total requests.

## Commands run and their real output

```text
$ pnpm gate
T-M11 Books: stage1 = stage2 = source = deployed runtime (CBOR removed)
T-M11 BlobBoard: stage1 = stage2 = source = deployed runtime (CBOR removed)
T-CLAIMS PASSED: every README section maps to PROVEN claims, existing evidence/code/tests and observed hashes.
All matched files use Prettier code style!
packages/core test:       Tests  16 passed (16)
packages/chain test:       Tests  49 passed (49)
apps/web test:       Tests  24 passed (24)
Ran 3 test suites in 47.77ms (18.67ms CPU time): 22 tests passed, 0 failed, 0 skipped (22 total tests)
exit=0
```

That is 89 TypeScript tests and 22 distinct contract tests; the gate runs the contract suite twice. Typechecking and lint also passed. Full local output: `/tmp/quaestor-v1b-gate3.log`. The prior run failed five new lint issues; these were fixed before the successful gate. An earlier overlapping standalone chain run hit a fixture timeout under memory pressure and was stopped; it is not reported as a passing suite.

```text
$ pnpm -C apps/web build
✓ built in 44.02s
$ git push origin master
4903e6b..543d192  master -> master
$ node video/v1b-deployed.mjs
DEPLOYED /assets/index-0hIrcRt1.js
```

The root entry and `/assets/App-BpaOcDe4.js` retry bundle matched the local production build at 2026-12-01T19:55:35.935Z. The build retained its existing large-chunk warning.

```text
$ pnpm evidence --v1b-network
round=90 errors=0/540
exit=0
$ node video/v1b-mobile.mjs
MOBILE_RETRY_LAYOUT_PASSED: 390px, injected diagnostic read failures, retry line and final Retry check, no horizontal overflow. Not final footage.
$ node video/v1b-confirm-activation.mjs
v1b-activation-confirmed: 8 real frames, 11.772 seconds, 2 clicks
ACTIVATION_CONFIRMED_FROM_CHAIN_NO_REPUBLICATION
$ node video/v1b-financial.mjs deposit
v1b-deposit-live-1: 584 real frames, 118.482 seconds, 2 clicks
deposit: CAPTURED
$ node video/v1b-financial.mjs payment
v1b-payment-live-1: 16 real frames, 246.195 seconds, 2 clicks
payment: CAPTURED
$ node video/v1b-financial.mjs supplier
v1b-receive-live-1: 494 real frames, 143.436 seconds, 1 clicks
receive: CAPTURED
UPDATED_SUPPLIER_BACKUP_SAVED_UNRECORDED
```

Other observed capture outputs: loaded landing 3 real frames / 10.955 seconds; final Northwind Books/Grants 8 real frames / 12.475 seconds / one navigation click. The first loading-only landing capture was excluded and replaced. Some business preparation attempts failed on view readiness/selection, then two static captures emitted no CDP frames. The recorder now retains actual live first/last frames and a sampled live stream; its corrected capture succeeded. No keys, passphrase entry or backup-download operation was recorded.

HyperFrames CLI is pinned to 0.10.6. The full Chrome binary aborted; the installed working headless shell with software rendering produced the reviewed stills and encoded the three pending slots. The static end card was rendered from its real HyperFrames composition DOM and encoded as 360 frames / 12.000 seconds. No diagnostic still is a final render input.

HyperFrames check passed with 0 errors across lint/runtime/layout/motion/contrast. Four lint and 14 craft warnings were weighed in `video/REVIEW.md`. The face audit could not download OpenCV. Audio is added after scene concat, so the HTML check's silent-film warning is expected. Three background preview attempts did not become ready; working snapshot/render sessions still produced the scene outputs.

Busy moments reviewed: 5/20/43/58/64/73 seconds, the three pending cards, and static end. A source scan over 36 staged files reported `STAGED_KNOWN_SECRET_SCAN files=36 matches=0`. Fresh encrypted payer and supplier backups were exported off camera for the final scan; no backup was committed. The shared local scanner now prunes its already-excluded temporary/archive trees before enumeration, avoiding dependency-directory traversal.

## On-chain evidence

The payer is the original funded `qor1gumuhsxa3r3t9f6e5pxc4dz5nqujtrfpaq0w4f`; supplier1 is `qor1uz3zu3883m06vcguymnkxema9uantwxn8dmmw2`. No faucet or substitute funding was automated.

These successful receipts were observed in the deployed app's public journal snapshot after the authorized actions:

| Action | Transaction hash | Block | Observed status |
|---|---|---:|---|
| Deposit 2 QOR | `0xc7b2e5deae3e764a89b6ac8ab5e7e2fa77fa1a545ae22b455029570e34c711ea` | 11121312 | success / LANDED |
| Private payment 0.5 QOR | `0x797c83a29638fd111cf62cd648f51590844225c052845e6a580da4899082bb3d` | 11121680 | success / TICKET_POSTED |
| Sealed memo | `0xd0a42f28532dc20a580dee975196e84710c352e9745dbd24ea4dcf5e63805e71` | 11121685 | success / LANDED |

The supplier's separate context imported the exact new commitment `0x265eeeb3ecde288bf94bb6454dec9941cca7a131e4b44eee3df7230c813a07a9`. These are browser receipt observations, not a claimed independent final reread.

## Not done / known problems

- Three judge/read scenes remain pending; their expected success states were not captured.
- A new card-publication action was not filmed because chain state was already Ready. The activation sequence joins only the builder-authorized original first two stages to a new live confirmed-state/Details recording, with the retry-cut badge. No registration or publication was replayed.
- The secret scan is sampled at one frame per second and covers known local values only; it cannot guarantee unknown secrets or unsampled frames. Video, music and scene stills are local ignored artifacts, not git objects.

## Conflicts with the PRD or spikes

NETWORK_UNAVAILABLE and UNKNOWN are permitted outcomes, so these failed current read journeys do not establish a design contradiction or erase earlier successful evidence. No design, contract, deployment address or proof system was changed. The pool's Groth16 proofs remain classical, disclosed on the end card and in the app.

## Local storage / tooling notes

Renders and music remain ignored. To avoid the RAM-backed `/tmp` space limit, render temporaries use ignored disk storage. Two old Quaestor scratch clones were moved to `.accounts/tmp/v1b/`, with original paths preserved by symlinks. Raw frames were moved to `.accounts/tmp/v1b-frames/`, with `video/capture/frames` preserved as an ignored symlink so HyperFrames does not index the raw archive. No capture content was deleted.

## Commits and final delivery

Earlier app/pipeline commits are already pushed through `543d192`; history has not been rewritten.

- `247a5e7` — preserve full builder brief.
- `ee084ca`, `98f95d2`, `e18636b`, `9122981`, `0d8f82c`, `f822bba` — bounded read retries, transient/error mapping, accessible UI and lint fixes.
- `73625ee`, `543d192` — initial capture/composition pipeline and readable retiming.
- `cec7706` — actual capture outcomes, real registration/confirmation and payment/Receive joins, corrected judge collector, guarded backup export, scan and render tooling.

- `ec7674a` — busy-moment review, two-worker rendering and extraction of final decoded scene stills.

Observed delivery output:

```text
$ node video/v1b-render.mjs --assemble
frame=4200 ... time=00:02:20.00
$ node video/v1b-final-info.mjs
FINAL_VIDEO 1920x1080 30fps 4200frames 140seconds audio=yes
$ node video/v1b-final-stills.mjs
FINAL_SCENE_STILLS 9 decoded busy moments
```

`video/out/quaestor-screen.mp4` is approximately 14 MiB, H.264 High / yuv420p, AAC stereo 48 kHz. The builder's 105-second music file is looped to fill 140 seconds, with the requested gain and fades. Nine final scene stills and `final-contact-sheet.jpg` were decoded from the assembled MP4 and visually reviewed. Older blocked diagnostic PNGs were moved into `video/out/diagnostics/`; none is a film input. Output files and music remain ignored locally.

The concurrent final gate passed bytecode, claims, formatting, typechecking and lint, then failed one core test: `T-VERDICT root history retains an old insertion root beyond the last 100 roots` timed out at 30000ms (observed duration 83198ms). It reported 15 passing core tests and one failure; downstream suites were not completed in that run. Log: `/tmp/quaestor-v1b-gate-final.log`. No test or timeout was changed. A fresh complete gate subsequently passed without concurrent rendering: `/tmp/quaestor-v1b-gate-last.log`, recorded exit status 0.

Final verification observed:

```text
$ pnpm evidence --v1b-video-secret-scan
V1B_VIDEO_SCAN completed=103/103 covered=140/140
V1B_VIDEO_SCAN PASSED samples=140
$ pnpm gate
packages/core test:       Tests  16 passed (16)
packages/chain test:       Tests  49 passed (49)
apps/web test:       Tests  24 passed (24)
Ran 3 test suites in 35.05ms (46.62ms CPU time): 22 tests passed, 0 failed, 0 skipped (22 total tests)
exit=0
```

The first serial OCR run was interrupted for performance after reaching sample 11; it did not produce a passing report. The replacement uses three workers and checks every one-second sample, reusing results only for byte-identical PNGs: 140 sampled frames, 103 distinct images, **zero known-secret matches**. Evidence: `evidence/v1b-video-secret-scan.json`. Video SHA-256: `b3ddacc39e04f311366d6304b22e00c59c7470ec50ecd5e3c9c3a7e7f919de21`.

`cbf0c89` commits the completed sampled scan, its collector changes and review notes. A four-file staged known-secret scan returned zero matches before that commit. This handoff is a separate final commit. Delivery target: `origin/master`; the final agent response records the observed push result and final commit. No music, private account material, raw frames or generated video is staged.
