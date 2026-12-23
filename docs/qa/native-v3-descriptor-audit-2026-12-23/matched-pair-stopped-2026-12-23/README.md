# Actual bounded matched pair STOPPED; baseline diagnostic only; no candidate

Predeclared SpeedBot harness exact ef5994780ae42094e2fc3dd1decd1c0cf7ca8f28, pair UUID59bdba71-0ed1-430a-a258-7fc82962a1be. Baseline first, original exact6910f02 V3 22,511,836-byte asset local same-origin interception, exact e845a trace app shell; production alias verified e0/dpl_71zGSt9zhSAFQpLWUPoYC9oMRN48, no production changes. Chrome hardware Iris Xe D3D11 and CDP health passed before Google. Both input assets and prefix hashes and five shell hashes independently checked, no candidate started. Baseline screenshot actual SHA256 45202690a278cfab434f54f96f559d368ad150b5426652fd5747807bf73aad9b byte-identical to exact reference. One native mount, expected pose H10/T68/R86, 909 Keyhole tile host200, 15 Maps API200, exact prefix206 and full200 locally fulfilled. No page/auth/quota errors. Actual visible scene guard cleared and screenshot passed; predeclared pair-level arm validator rejected READINESS_ORDER_INVALID, child exit1, browser/context teardown confirmed, candidate deliberately cancelled. No retry or pair comparison.

Document monotonic timings in seconds:

| Event | Time |
|---|---:|
| App attach completed | 2.5437 |
| Actual SDK full XHR started | 23.3259 |
| Local full response end | 24.9655 |
| Full resource observer delivered | 33.9357 |
| First genuine true event original timestamp | 37.4812 |
| True event delivery | 37.4814 |
| Ready frame requested | 37.4815 |
| Ready frame callback | 37.4826 |
| Subsequent SDK steady=false | 37.5040 |
| Subsequent SDK steady=true | 37.5743 |
| Latest true event observed | 37.575 |
| Guard cleared observed wall | 37.792 |
| Final known ready/visible state sample | 38.7452 |

Post-append SDK request gap20.7822s. Local transfer1.6396s. Resource observer lag8.9702s. Two contiguous long tasks3.784s and4.378s, whole-document RAF p95 133.3ms/max8.1668s, >250ms 13, diagnostic only. Final static lat/heading/preset unchanged. Browser teardown elapsed43.682s. Baseline independent endpoint-sweep metrics (for examination only, **not retroactive ARM_PASS**): responseEnd→latest true 12,608.8ms, four clipped long tasks sum/union8,384ms, max4,378ms; RAF gap union12,608.8ms, coverage100%, p95 83.4ms/max8,166.8ms. No candidate metrics, no speed claim.

Root cause of rejection: validator demanded ready request occur after latest true at final sample. Actual valid earlier true37.4812 authorized current ready callback37.4826, **before** a normal same-instance later false37.5040/true37.5743. Both observers captured exact event original timestamps. No false between actual first true and RAF callback, no stale/prefix-only bypass demonstrated. This is an overstrict harness definition on a legitimate ready→SDK transient false→true sequence. Respect predeclared fail-closed result, do not retroactively rescue it. Future source-only validator should bind ready request/callback to most recent genuine current true before ready request and exact full response end; reject any false between authorization and ready RAF (or invalid source instance/response); independently require latest genuine true at final snapshot, maintain latest true for primary overlap metric and cross-check independent events. SpeedBot owns correction; no new browser/Google call without separate authorization. Preserve production and candidate asset unchanged.
