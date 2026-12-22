# INT002 source-denied G.13 variant — local QA status

- Base: 41b52f06aa7ede6c951e0fc9b106ecfc24904f9a (original 168-frame dataset retained, not replaced).
- Variant implementation commit: 21b31346f0aea83ec9b4aa9d28a4935ab8ade89f.
- Static policy test: PASS (both transformed TS modules compile via existing dependency; strict marker drift refusal; network-denial tests).
- Original app source unchanged: buildLowerGfScene.ts SHA-256 88119953a03f8aaf23eaec35562319da6ee5cb597def34949f086870563a0ff9.
- Bounded smoke attempt on private port 5487/5488: BLOCKED, Chrome crashpad registration failed and CDP never became available (32.984 s; zero frames). No runtime texture, proxy, camera split, or visual QA claims. First port 5399 was occupied; not disturbed.
- Retry the eight-frame smoke on an authorised local Chrome runner, independent ports and fresh output directory. Run prior dense validator only once capture metadata is complete. Confirm actual dishwasher and soundbar proxy slots, zero model/image network requests, per-frame source audits, neutral backdrop and held-out camera separation. No full capture, export, upload or training until those gates and rights decisions are clear.
- No production edits, no external downloads, no GPU/cloud work, no push/deploy, no training; original image/model/UV/material files and existing 168 poses preserved.

The source-inventory JSON is conservative: all 65 catalogue entries, 11 old JPEGs and the procedural renderer/source families remain subject to provenance review. Original proxies eliminate dependencies on imported model bytes but catalog dimensions, architect-derived geometry and other renderer sources are not automatically granted ML rights. Local proof only; **external transfer/training HOLD**.

## Final bounded retry result — PASS local source-denial QA

After the escalated Chrome retry exposed a proxy lifecycle issue (synchronous callback before requestRender initialization), the callback was deferred until viewer initialization and policy source SHA refreshed. The final retry used a separate Chrome profile, local 5491/5492, blocked external DNS and browser network request policy, and no cloud/GPU.

8 unique frames + 1 identical repeat, 1024×683, 32.826 s, 6 train / 2 holdout from four camera centres. Prior validator PASS; 3.036 m nearest cross-split centre gap and 1.14e-13 px projection error. 174 proxy slots incl dishwasher and soundbar, stable 640 CanvasTexture + 577 DataTexture + 1 RenderTargetTexture references per frame, no rejected sources, no imported model responses, no unexpected local asset requests, no runtime errors, one blocked external fonts origin. Both backdrop maps detached. The complete pose plan has 42 centres but only eight views were rendered; not a dense dataset.

Metadata and compact audited metrics in INT-2026-12-22-002-G13-rights-smoke-proof.json. Raw smoke images remain in the isolated local QA directory only. Source-denial PASS is not ML rights clearance: architect-derived geometry, dimensions, procedural code and renderer rights remain HOLD. No training/upload/deploy/push.
