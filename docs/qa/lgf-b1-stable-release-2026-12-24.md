# B1 G.13 startup release gate — 24 December 2026

Scope: the Lower Ground Floor initialization guard and truthful 2D fallback only. No model, Maps asset, footprint, key, or other feature changes.

Review source: `470625f8677a7d014111787b64697a2a9df9ac7c`. Isolated hosted preview was READY. Independent seeded and clean desktop/phone-size deep links rendered the lounge, with the synthetic saved measurement preserved. Exit Walk passed in all four repeat cases. Forced WebGL-unavailable fallback opened the plan modal; actual plan image completion in that forced context remains unverified. Physical-phone and paid Maps testing are excluded from this gate; no measured speed claim.

Previous stable commit: `af4a768f5eca6646b4e5e18df2dcd993de295599`; previous stable Vercel deployment: `dpl_BVpHB11CpY9XzCvmgLgDU9y9igpW`. Preserve both. Release only via normal fast-forward and verify the actual stable alias before claiming live. If the isolated startup fix regresses the verified behavior, restore the previous deployment. Muse browser confirmation of the exact stable URL and version is required before closing B1.
