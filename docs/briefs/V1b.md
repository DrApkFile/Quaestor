Read AGENTS.md, then docs/handoff/V1.md and docs/briefs/V1.md. First save this whole message as docs/briefs/V1b.md, then do V1b. Commit separately, write docs/handoff/V1b.md, push, and stop only at the end. If one step is blocked, record it and carry on with every other step. Never stop the whole job for one blocked scene. No contract changes; no secrets on screen or in git.

A. Measure the network (15 minutes, in the background). Probe the endpoints the app uses every 10 s: EVM eth_blockNumber, eth_getBlockByNumber("latest"), a small eth_getLogs range on the pool, an eth_call to Books, and the relay's REST and consensus routes. Record the error rate and sample errors in evidence/v1b-network.json. If the error rate is above 5%, say so prominently in the handoff so the builder can report it to QoreChain.

B. Make reads resilient (deploy before filming). In packages/chain and the web client, add one shared bounded retry for read-only requests (eth_blockNumber, getBlock, getLogs, call, getTransactionReceipt, estimateGas, relay GETs):

4 attempts with backoff of 0.5, 1, 2 and 4 s plus jitter;
retry only transient errors: JSON-RPC -32000 whose message contains "failed to fetch header", "failed to get receipts", "tx not found" or "failed to get rpc block"; HTTP 429/502/503/504; and fetch/network errors;
re-resolve "latest" on each retry;
pinned-block reads keep their pinned block.

Never retry broadcasts or signing. Sends keep the existing journal, OUTCOME_UNKNOWN and original-hash rules unchanged.

In the UI, during retries show a calm line: "QoreChain testnet is slow to respond, retrying…". After the final failure, keep NETWORK_UNAVAILABLE with the existing Retry button. Add unit tests (transient errors retried and then succeed; non-transient errors fail at once; broadcasts never retried; a pinned block is kept). Run the gate, push, and wait until the Vercel deployment serves the new build. Then run the judge path live three times (demo auditor, attack lab, public check) and record the results in evidence/v1b-judge-path.json. Update JUDGES with one line: "If QoreChain testnet is busy, the app retries automatically; press Retry if a check still can't connect."

C. Build the whole video pipeline now, independent of the network.

Write the full HyperFrames composition for all nine V1 scenes: cursor path from the click log, synthesised click sounds, 1.3–1.6× zooms, eased transitions, Muuve-style scene labels, the "⏩ sped up" badge, and the end card (fully static, so render it completely now).
Music: the builder confirms the path (proposed: /home/kingghidorah/sessiondesk-video/assets/music.mp3). Mix it at about −20 dB with a 2 s fade-in and 3 s fade-out; never commit it.
Use the existing diagnostic stills only to check layout. They must never appear in the final render.

D. Live capture after B is deployed, while the probe shows the network healthy. Capture the scenes in this order, the safest first: 1 landing; 6 demo auditor; 7 attack lab; 8 public check; 5 Northwind Books/Grants; then 2–4 with the already-funded fresh account qor1gumuhsxa3r3t9f6e5pxc4dz5nqujtrfpaq0w4f.

Its keys are already registered, so activation resumes from chain state. Cut the real first recording (the first two stages) together with the real resumed recording (card publication → Ready). Show a small "⏩ network retry cut" badge at the join. Never re-register or fund from another account.
Then deposit 2 QOR, pay 0.5 QOR to supplier1 qor1uz3zu3883m06vcguymnkxema9uantwxn8dmmw2, and capture the supplier's Receive (the download-wait fix from V1 is now live).
If a scene still fails after two healthy-network attempts, render that scene's slot as a plain card saying "Scene pending: QoreChain testnet unavailable during filming". Never use fake or historical footage, and report it.

E. Render video/out/quaestor-screen.mp4: exactly 140 s, 1920×1080, 30 fps, music and clicks, no voice. Use one file per scene with identical settings, concat, then audio, with temporary names until ffmpeg succeeds. Check a still at the busiest moment of each scene first. Put scene stills in video/out/stills/. Run the frame secret scan over the finished video and record it in evidence/v1b-video-secret-scan.json. Push, stop.
