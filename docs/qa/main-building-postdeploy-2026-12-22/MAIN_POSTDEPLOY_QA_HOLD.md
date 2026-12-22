# Post-deployment verification HOLD
**Public deployment:** dpl_8wV2D9sZ9bZ98phL38hBtH5LbgG7, commit e8057217d465e0283bbd72a9529979e2c1c518af (orchestrator verified). App tree matches locally tested db49256; public deployment adds approved release note.

Actual public root desktop verification 2026-12-22 UTC. First launch 19:38:04.281 stopped before DOM readiness due a nullable harness snapshot; app document HTTP200, no native tile/API responses and no screenshot. Corrected null-safe launch explicitly approved at 19:38:58.599. One fresh private profile, desktop 1360x850. Corrected launch ended with 18-sec CDP Runtime.evaluate timeout during cold map polling; no reliable ready marker or screenshot, Building never mounted, diagnostic flag never applied. No subsequent mobile or retry.

Observed corrected session:
- Public app 5 status200, 2 favicon404; fonts.googleapis.com 3 status200, fonts.gstatic.com 3 status200.
- Maps API 16 status200, keyhole native tiles 288 status200. No 401/403/429 or quota/auth error observed.
- Native V4 resource initial range206 bytes0–131071 / total20,245,304; encoded131,389B completed1,417.7ms. Full transfer and steady visual not captured.
- Six existing polygon outerCoordinates deprecation warnings; no observed application JS exception.
- Runtime.evaluate timed out at cold map phase; exact cause not established. The performance-only patch runs in Building, which was never mounted, so no causal attribution to candidate compile or measured Building regression possible.

**HOLD full actual post-deploy acceptance:** server/Maps responses successful but cold visual, default compile outcome, transitions and mobile unverified. This is neither a confirmed production failure nor a pass. Previous live baseline transition audit and local candidate desktop/mobile evidence are separate and remain valid. No key exposure; no additional public requests, no rollout/rollback actions, no changes to source/assets. Private automation terminated. Orchestrator owns release/rollback decision.
