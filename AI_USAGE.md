# AI usage

## In short

Solo student builder, 12 days (20 Nov – 2 Dec 2026).

Two models from two vendors held fixed roles: Claude (Anthropic) researched, planned, wrote milestone briefs and reviewed every handoff; Codex (OpenAI) implemented, tested, ran live evidence and wrote handoffs ([builder's account](docs/briefs/M14.md), [day 1 log](docs/ai-log/2026-11-20.md)). The builder owned product decisions and milestone approvals and alone supplied manual funding, claimed the faucet and ran the QCAI audits ([signup log](docs/ai-log/2026-11-25.md), [audit exports](docs/AUDIT.md), [role record](docs/briefs/M14.md)). No AI runs inside the product: its [PRD non-goals](briefing/PRD.md) exclude AI features and its [architecture](README.md#architecture-and-verification) places cryptography and verdicts in browser/core/chain code. Nothing an AI wrote counted as a proven product claim until tests, applicable live receipts and the [claims gate](scripts/checkClaims.ts) agreed; [M13's handoff](docs/handoff/M13.md) records that final verification.

## The loop

```mermaid
flowchart LR
  B[Builder] --> C[Claude brief]
  C --> X[Codex build / test / evidence]
  X --> H[Handoff]
  H --> R[Claude review]
  R --> D[Builder decision]
  D --> N[Next brief]
  N --> X
```

[AGENTS.md](AGENTS.md) and [CLAUDE.md](CLAUDE.md) assign responsibilities. The builder relayed chat reviews into saved [milestone briefs](docs/briefs/); Codex made separate behavioral commits and wrote [handoffs](docs/handoff/) using a [template requiring exact commands, output, hashes and unfinished work](docs/handoff/TEMPLATE.md). The [review index](docs/reviews/INDEX.md) distinguishes explicit approvals from progression without a recorded verdict.

Stopping was part of execution. [M10b](docs/briefs/M10b.md) required a deployed-modal check, then a new builder go-ahead before signup. Funding waited for the builder's manual faucet action; the [retry amendment](docs/briefs/M10b-retry.md) separately authorized another account after timeout. These boundaries made human decisions visible in the record.

## By the numbers

[Reproducible statistics](evidence/m14-ai-usage-stats.json) come from [this script](scripts/ai-usage-stats.ts), invoked with `pnpm evidence --m14-ai-usage-stats`. The frozen M13 snapshot excludes M14; the report lists source files and hashes.

| Measure | Recorded count |
|---|---:|
| Milestones, M0–M13 plus M1b/M2b/M7b/M10b | 18 |
| Saved briefs / handoffs | 15 / 15 |
| Commits through M13 | 200 |
| Passing TypeScript / distinct contract tests | 83 / 22 |
| Evidence files / failure-bearing records | 429 / 59 |
| Unique recorded live transaction hashes | 480 |
| Review correction examples in the frozen census | 12 |

“Failed attempts” means failure-bearing evidence records under the report's explicit rules, not unique executions: one interrupted run can leave several records. Transaction hashes are deduplicated live references in typed transaction fields, including failed/unconfirmed broadcasts, not a claim that every hash succeeded. Expected refusal controls are not automatically counted as failed runs. See the [methodology](evidence/m14-ai-usage-stats.json).

## Guardrails that made AI output trustworthy

- [CLAIMS ledger](CLAIMS.md): README/JUDGES repeat only PROVEN scope; the [gate](scripts/checkClaims.ts) mechanically checks README mappings and drift.
- Numbers come from [recorded runs](docs/handoff/M13.md), with repeated Forge invocations counted once.
- Failed runs stay on record, including the [funding timeout](evidence/m10-fresh-signup-attempt-1795595160341.json) and [presubmit failures](docs/ai-log/2026-11-23.md).
- Known-secret scans cover exercised [traffic](evidence/m8-privacy-browser.json) and [screenshots](evidence/m7b-image-secret-scan.json), with explicit scope.
- [Pinned-block checks](evidence/m4-verdicts.json) preserve close-time holdings even after a backing note is spent later.
- UNKNOWN never means success: [closed verdict rules](briefing/PRD.md) refuse missing evidence.
- [Human-only checkpoints](AGENTS.md) assign funding, faucet, dashboard audits and milestone decisions to the builder; [M10b](docs/briefs/M10b.md) records the original gate.

## Where review changed the build

| Finding | What changed | Record |
|---|---|---|
| Public-key hints in Claude's original ticket brief identified recipients | Codex switched to two-recipient anonymous hybrid envelopes, rejected non-anonymous inputs and tested zero hints against every demo registry key | [M2 review](docs/reviews/M2-review.md), [anonymous run](evidence/m2b-ticket-anonymous.json) |
| M4's plaintext-hash opening anchors allowed guesses of small demo balances | The builder required ciphertext anchors for all new records; legacy mappings verify both hashes and explicitly treat old openings as disclosed | [M5 brief](docs/briefs/M5.md), [D15](DECISIONS.md), [legacy test](packages/core/test/legacy.test.ts) |
| A valid receipt can still describe an already booked payment | Verdicts track payment commitments across openable periods; M7 anchored two fresh, correctly bound receipts for one payment and refused the second | [M5 brief](docs/briefs/M5.md), [M7 duplicate](evidence/m7-duplicate.json) |
| The first Northwind screenshots showed privacy canaries instead of a believable ledger | The builder required a separate Privacy test (demo) book, a fresh fictional Northwind run and unmasked judge screenshots with a secret scan | [M8 brief](docs/briefs/M8.md) |
| Receive errors were collapsed into network errors | Non-network refusals retain their original codes, including JOURNAL_LOCKED; outsider anonymous opening reports DECRYPTION_FAILED | [M2 review](docs/reviews/M2-review.md), [ticket receive source](packages/chain/src/tickets/receive.ts) |
| A fixed 3M gas limit overpaid under Diana's 50% floor | Gas uses ceil(estimate × 1.25), a cap and checks against the signed window budget; the live fee-market query confirmed 0.5 | [M1 review](docs/reviews/M1-review.md), [gas evidence](evidence/m1-gas.json), [policy](evidence/m1-gas-policy.json) |
| M10 cancellation looked like expiry | Added WINDOW_DECLINED and an accessible in-app modal replacing confirm(), with distinct cancellation/expiry tests | [M10b brief](docs/briefs/M10b.md), [handoff](docs/handoff/M10b.md) |
| Automatic windows assumed reopening worked | S-WINDOW-REOPEN proved live replacement and a spend using the larger budget before signup relied on it | [Spike evidence](evidence/m10b-window-reopen.json), [M10b log](docs/ai-log/2026-11-25.md) |
| Builder brought QDay Network's ML-DSA explainer (Nov 2026) | M11 inspected installed libraries and found deterministic signing; M12 hedged our own ML-DSA-87 signatures, FIPS 204's default, and proved a live close | [M14 attribution](docs/briefs/M14.md), [settings](evidence/m11-pq-settings.json), [live close](evidence/m12-hedged-close.json) |
| Builder questioned Claude's upstream audit assertion | M11 removed “audited upstream”; AUDIT makes no vendor audit-status claim either way | [Original M10 prompt](docs/briefs/M10.md), [M11 correction](docs/briefs/M11.md), [AUDIT](docs/AUDIT.md) |
| QCAI reported 11 findings across four runs | Each received source analysis and a test or live check; none was accepted or dismissed without one. No logic change; bytecode equivalence proven | [All responses and PDFs](docs/AUDIT.md), [equivalence](evidence/m11-bytecode-equivalence.json), [live signature checks](evidence/m13-short-signature.json) |
| M10b manual funding timed out | Kept the failure; explicitly authorized retry used a new account and uninterrupted run, never resumed that failed session | [Retry brief](docs/briefs/M10b-retry.md), [failed record](evidence/m10-fresh-signup-attempt-1795595160341.json), [log](docs/ai-log/2026-11-25.md) |
| V1 hit intermittent QoreChain RPC errors (“failed to fetch header … tx not found”); Codex refused to fake footage but wrongly stopped the whole job, and acknowledged that mistake | V1b added bounded retries for read-only calls only; broadcasts are never retried. After a further fix reused public history within each pinned decision, the judge path passed live and real footage was filmed | [Failed V1](docs/handoff/V1.md), [builder correction](docs/briefs/V1b.md), [retry handoff](docs/handoff/V1b.md), [live judge-path recovery](evidence/v1b-scene-recovery.json), [corrected filming](docs/handoff/V1b-video-fix.md), [builder account](docs/briefs/M15.md) |

## What the AI got wrong

| Author / stage | Error | Correction and record |
|---|---|---|
| Claude, initial ideas | Initial ideas missed the intended product | Builder rejected ideas and set scope; [day 1](docs/ai-log/2026-11-20.md) |
| Claude, ticket brief | Recipient hints linked payments to public keys | Anonymous envelopes; original evidence retained; [M2 review](docs/reviews/M2-review.md) |
| Claude, M6 brief | Self-send described as consolidation | One input/two outputs cannot merge; four-note refusal; [D16](DECISIONS.md) |
| Claude, scaffold | Script named pnpm's built-in env | First live run failed; renamed write-env; [day 1](docs/ai-log/2026-11-20.md) |
| Codex, M1 | Oversized fixed gas; lost rejection diagnostics | Estimated gas and structured errors; [M1 review](docs/reviews/M1-review.md) |
| Codex, M2 | Non-network receive errors became NETWORK_UNAVAILABLE | Preserve closed codes; [M2 review](docs/reviews/M2-review.md) |
| Codex, M4 | Guessable opening plaintext hashes | New ciphertext anchors; legacy disclosure; [M5](docs/briefs/M5.md) |
| Codex, browser relay | Missing SDK hash-only receipt query | Failed browser spike; narrow allowlist fix; [M5 handoff](docs/handoff/M5.md) |
| Codex, M8 setup | Repeated optional top-ups exhausted deployer funds | Retained code-5 receipt; checked funded balances; [day 4](docs/ai-log/2026-11-23.md) |
| Codex, M7 evidence | Canary judge book and masked ledger | Separate privacy/fictional books; [M8](docs/briefs/M8.md) |
| Codex, M7 browser test | Unconsumed health responses blocked inspection | Consume bodies and rerun; [M7 handoff](docs/handoff/M7.md) |
| Claude/Codex, AI_USAGE draft | Planned QCAI audit described as completed | Removed in M8; actual PDFs recorded in M13; [log](docs/ai-log/2026-11-22.md), [handoff](docs/handoff/M13.md) |
| Claude, M10 prompt | Said Gloam contracts were audited upstream without a source | Removed in M11 after builder challenged it; [M10](docs/briefs/M10.md), [M11](docs/briefs/M11.md) |

## Human contribution

- Rejected several ideas, chose Quaestor and set the payment product: [day 1](docs/ai-log/2026-11-20.md).
- Required the private rail and honest “our deployment of Gloam's open-source pool” wording: [day 1](docs/ai-log/2026-11-20.md).
- Required global scope, with no Nigeria-specific specialization, and a normal web app: [day 1](docs/ai-log/2026-11-20.md).
- Required Muuve's visual style and a UX upgrade beyond rubric compliance: [M6](docs/briefs/M6.md), [M9](docs/briefs/M9.md), [M14 attribution](docs/briefs/M14.md).
- Demanded separate privacy and realistic fictional judge books: [M8](docs/briefs/M8.md).
- Ran and exported QCAI audits: [M11](docs/briefs/M11.md), [M13](docs/briefs/M13.md), [PDF records](docs/AUDIT.md).
- Brought QDay Network's ML-DSA explainer (Nov 2026), prompting inspection of signing settings and hedged application signatures: [builder's account](docs/briefs/M14.md), [final docs brief](docs/briefs/M15.md).
- Questioned the unsupported audit claim: [M14 attribution](docs/briefs/M14.md), [M11 removal instruction](docs/briefs/M11.md).
- Supplied live-account funding manually, including fresh signup; subsequent scripted transfers used existing funds: [day 1](docs/ai-log/2026-11-20.md), [funding log](docs/ai-log/2026-11-25.md).

## Generated vs human

| Area | AI generated / executed | Human contribution / record |
|---|---|---|
| Product | Claude research, proposals, briefing pack | Builder chose name, scope, rail; [day 1](docs/ai-log/2026-11-20.md) |
| Infrastructure | Claude scaffold and offline spikes; Codex integration | Builder first deployment/funding; [day 1](docs/ai-log/2026-11-20.md) |
| Payments and books | Codex wrappers, tickets, verdicts, tests and live runners | Builder approved briefs; Claude reviewed; [milestones](docs/MILESTONES.md) |
| Storage and recovery | Codex BlobBoard, legacy checks, encrypted backups | Builder chose chain storage and disclosure boundaries; [M5](docs/briefs/M5.md), [M7](docs/briefs/M7.md) |
| UI and demo | Codex React screens, journeys, responsive captures | Builder supplied style and fictional-book requirements; [M6](docs/briefs/M6.md), [M8](docs/briefs/M8.md) |
| Submission | Codex docs, gate, cover and clean-clone checks | Builder supplies audit exports and owns external submission; [M13 handoff](docs/handoff/M13.md) |

## Limits

Tests and receipts establish scoped behavior; agreement between models does not certify security. Browser interception/OCR detect known values and encodings in exercised flows, not every possible leak. The claims checker verifies mappings, existing support and text drift, not semantic truth automatically ([scan limits](evidence/m13-secret-scan.json), [checker](scripts/checkClaims.ts)).

QCAI is an AI audit, not certification; all four runs left quantum safety unscored ([AUDIT](docs/AUDIT.md)). The pool's Groth16/BN254 proofs remain classical, and metadata, authorized copying and declared-opening limits remain explicit ([threat model](THREAT_MODEL.md)). The [final 2:20 video](https://youtu.be/8xrbtRvCViY?si=mRxQE9NYlOlPuXgm) is delivered, with [technical checks and sampled scan limits](docs/handoff/V1b-narrated.md). Independent human judge walkthrough and external submission verification remain unperformed in the [M13 handoff](docs/handoff/M13.md); this account does not close them.
