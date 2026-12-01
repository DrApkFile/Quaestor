# V1 recording specification

Authority: ../docs/briefs/V1.md and ../docs/briefs/V1b.md. The supplied fixed sequence supersedes the older VIDEO_SCRIPT timing. No narration. V1b permits read resilience and deployment before filming. No contract changes.

Canvas: 1920 × 1080, 30 fps, 4200 frames, exactly 140 seconds. Real deployed UI only: https://use-quaestor.vercel.app. Separate Playwright browser contexts for fresh payer, supplier and restored Northwind business. Business Books and Grants are read-only.

| Scene | Start | Duration | Required observed result |
| --- | ---: | ---: | --- |
| landing | 0 | 10 | Landing hook |
| activation | 10 | 18 | Three real activation stages, ready, algorithms Details |
| deposit | 28 | 18 | 2 QOR deposit confirmation |
| payment | 46 | 14 | 0.5 QOR to supplier1; separate supplier Receive |
| business | 60 | 18 | Existing Northwind backup; Books then Grants |
| auditor | 78 | 24 | A/B readable, matched, holdings covered; C sealed; one entry expanded |
| attacks | 102 | 16 | All four real refusals |
| public | 118 | 10 | Public chain check |
| end | 128 | 12 | Audit scores, algorithms, classical-proof/testnet disclosure, cover and URL |

Every recorded click is logged with source-relative seconds and viewport x/y. Pointer follows those points with eased travel; zoom 1.45× around each click, 0.45-second approach and return. Click sounds are synthesized with FFmpeg. Scene transitions ease over 0.3 seconds. Labels use the app's Inter Tight font, ink #0d0d0c, cream #fbf6ef and sage #dfe9d4. No invented product states or decorative dashboards.

Proof/confirmation waits may be accelerated only with the visible “⏩ sped up” badge and a documented mapping between source and composition time. Results remain visible at readable speed. No recovery phrase, backup passphrase, backup download step, key or note secret is captured. Account setup and backup happen with recording disabled.

Music comes only from the builder's selected assets/music.mp3; keep it untracked. Music gain 0.1, fade in 2 seconds, fade out 3 seconds. Clicks above the bed. Encode each scene with identical H.264 settings; concat demuxer, then final audio mux. Publish the final filename only after successful FFmpeg exit. Inspect one busy still per scene before full render. Sample every raw and final scene for the existing RapidOCR known-secret scan; report scope honestly.

Human checkpoint completed: the builder confirmed manual faucet success for freshly created qor1gumuhsxa3r3t9f6e5pxc4dz5nqujtrfpaq0w4f, and the app showed 100 QOR. Refusal would stop V1. Never substitute another funding source.

V1b retiming preserves the first two and final four seconds at readable speed and compresses the middle wait. The original funded account resumes from registry state; no re-registration or substitute funding. The original first registration footage may be joined only to the new real resumed capture, with a network-retry-cut badge.
