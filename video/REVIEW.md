# Corrected V1b render review

Authority: ../docs/briefs/V1b.md and ../docs/briefs/V1b-video-fix.md. The rejected 50-second pending section has been replaced by three successful current live captures. All nine fixed slots remain in the 140-second timeline. The original failed attempts are historical records, not successful footage.

Observed results: five matched auditor entries, two periods with holdings coverage, sealed C and an expanded proof; four attack-lab refusals with the first duplicate-case receipt matched; fifteen public fingerprint verifications. Evidence: ../evidence/v1b-scene-recovery.json. No response injection or simulated result was used. Previously successful real activation, deposit, payment/Receive and Books/Grants footage is preserved; no financial action was repeated.

Visual review: auditor B at 90s and expanded proof at 100s before rendering; additional decoded A at 86s, sealed C at 95s; attack lab at 110s and public anchors at 125s before their renders. All nine stills were decoded again from the assembled final MP4 and the contact sheet was reviewed. There are no pending cards. Diagnostic stills are not film inputs.

HyperFrames 0.10.6 check on 78–128s passed with zero lint/runtime/layout/motion/contrast errors and four lint warnings inherited from existing badge IDs/close zoom tweens. Craft is not swept under this range check; the earlier full-timeline small-label/static-end design findings remain documented in the original review history. Audio is mixed after concat. One parallel render was cancelled with render_cancelled_parent_exited while a separate check ran; the remaining HyperFrames commands then succeeded serially.

Final file settings passed: 1920×1080, 30 fps, 4200 frames, exactly 140 seconds, stereo audio. Music is the builder's ignored project assets/music.mp3 at gain 0.1 with 2s/3s fades; clicks are synthesized at real logged click times. No voice. Compatible scene streams were copied after format/frame-count validation, preserving the unchanged footage without another encode.

The finished-video scan covers one frame per second. Prior OCR results may be reused only for byte-identical PNGs and the same known-secret fingerprint; other frames are scanned afresh. This is a scoped known-secret check, with unknown values and unsampled frames outside its guarantee. See ../docs/handoff/V1b-video-fix.md for the final scan, gate and delivery results.

Final scan passed: all 140 one-second samples, zero known-secret matches. Ninety byte-identical samples used prior verified results with the same known-secret fingerprint; fifty changed images received fresh OCR. The report's SHA matches the corrected MP4 and its fixed-name hard link. Final full gate passed with 92 TypeScript tests and 22 distinct contract tests.
