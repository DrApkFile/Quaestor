# V1b render review

Authority: ../docs/briefs/V1b.md. All nine fixed slots are authored as editable HyperFrames sub-compositions. Captured slots use real frame sequences explicitly marked CAPTURED in the manifest. Activation includes only the builder-authorized original first registration stages and a new confirmed-state recording. Diagnostic stills are excluded. Three failed read scenes use the prescribed pending card.

Busy-moment snapshots reviewed before their scene renders: landing at 5s, activation at 20s, deposit at 43s, supplier Receive at 58s, Northwind Books at 64s and Grants at 73s, plus the three pending cards and the static end card. The loading-only first landing capture and the poorly framed initial Books capture were replaced by new live recordings. Supplier Receive shows the exact new 0.5 QOR commitment; an older failed ticket remains visible below it and is not presented as the new receipt.

HyperFrames 0.10.6 check passed: lint 0 errors/4 warnings; runtime, layout, motion and contrast 0 errors. Four lint warnings concern two missing badge edit IDs and overlapping zoom-return tweens around close clicks. These do not block rendering; the reviewed compositions remain deterministic. Craft warnings concern deliberately held pending/end cards, small scene labels, a brief initial fade and absent in-composition audio. Audio is deliberately mixed after per-scene concat. The face audit could not download OpenCV; this is screen footage with no presenter. The separate known-secret OCR is required on the finished file.

Registry search failed with a network timeout, so the simple cursor and eased zooms were authored locally. Music is the builder-identified project assets/music.mp3 and is ignored. GSAP is bundled locally. Full Chrome aborted; installed headless shell produces the reviewed snapshots and renders. Three background preview attempts did not become ready; snapshot and render browser sessions work. The source remains editable with the HyperFrames desktop app.

Final encoding, technical verification and secret-scan results are recorded in ../docs/handoff/V1b.md; this review does not assert an unfinished artifact passed.

Delivery completed: final MP4 verified at 1920×1080, 30 fps, 4200 frames and exactly 140 seconds, with stereo audio. All nine decoded final stills were reviewed. The finished-video scan passed 140 one-second samples (103 byte-distinct images), with zero known-secret matches. A fresh full gate passed after the concurrent run timed out. See the handoff for evidence and limits.
