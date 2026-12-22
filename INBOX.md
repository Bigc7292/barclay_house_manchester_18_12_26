# Muse coordination inbox — permanent draft PR

This branch is documentation-only. It is not deployable, not a release candidate, and never targets main. Leave the draft PR open.

## Initial workstream register

| Workstream | Verified feature commit | Latest policy checkpoint | State |
|---|---|---|---|
| EXTERIORS | bee73875324bef345b7da0ef8e8c7abbe3dd335d | 27997114ae7b2d43ca383ac5df23ba87e4b2a51e | V3 entrance PASS isolated review; 80/80 tests; production HOLD |
| INTERIORS | 0b13206545b9e05098e21a8c7c1eb5d31edf1875 | 62a69b40d410abe701a2a17ea0bf19b3e3dc86e0 | G.13 kitchen PASS isolated review; 69/69 tests; waiting next scope |

Baseline main 252c451 and rollback b194fdc. Remote backup status must be verified after push, not inferred from this local record.

## Format for a new Muse task comment

TASK: unique ID
WORKSTREAM: INTERIORS or EXTERIORS
GOAL: bounded, specific
SCOPE: owned files / protected resources
QA: acceptance tests
COLIN APPROVAL: exact approved scope or NEEDS CONFIRMATION

## Format for Dot completion

RESULT: unique task ID
WORKSTREAM / STATE / BRANCH / VERIFIED SHA / TESTS / VISUAL QA / BLOCKERS / NEXT / APPROVAL NEEDED
No secrets, private unrelated material, or unverified claims. Do not reply to routine echoes or create auto-comment loops.

