# One actual descriptor-only native diagnostic — loading/visual PASS, release HOLD

Actual dedicated desktop Iris Xe hardware ANGLE D3D11, CDP about:blank/Runtime health PASS before Google. Exact prior trace e845a218 app shell unchanged; registered five app-shell intercept hashes independently checked against earlier baseline trace. Existing browser-public restricted origin credential used in memory only; no logs or setting changes. Same original production URL/deployment remains unchanged. Local browser-only candidate asset interception, SHA256 523cfe7b9751a83d808b5328f0ac6cc3c88ca037389d6c693f9f8e2ce3123125, same22,511,836 bytes as V3. Actual SDK and Google tiles live. Exactly one prefix206 (196,608 bytes, explicit Content-Range), then SDK-issued one full200 local fulfillment. Exact intercepted byte hashes recorded, no duplicate or extra requests. Important: candidate local transfer is not equivalent to baseline live CDN delivery, so not a controlled paired hosted speed release gate.

| Document clock | Prior e845 original live-asset trace | Equal-length descriptor candidate (local asset) |
|---|---:|---:|
| First actual append return | 2.7591s | 2.9407s |
| SDK full request start | 61.6417s | 46.6793s |
| Append return → SDK-issued request | 58.8826s | 43.7386s |
| Full response end | 67.0586s | 49.1387s |
| Full transfer duration | 5.4169s live CDN | 2.4594s local route, not comparable |
| Full observer delivery | 67.3459s | 49.5420s |
| Observer lag | 0.2873s | 0.4033s |
| First post-observer long task | 5.712s | 3.264s |
| Second closely following long task | 8.235s | 7.053s |
| Total those two tasks | 13.947s | 10.317s |
| Maximum RAF gap | 13.9502s | 10.3168s |
| RAF p95 | 84.7ms | 116.6ms |
| Gaps >250ms | 14 | 14 |
| Genuine native steady | HOLD by final sampled82.2153s | 66.933s |
| Guard cleared | No | yes, observed event→guard87.8ms |

Candidate app timestamps: effect2.6987/preflight2.6991→2.8983; cached SDK import2.8991→2.8993; gate install2.8994; src constructor2.9035→2.9066; mask elements prepared2.9308; append end2.9407. True steady event timestamp66.9319s, delivered66.9324, ready RAF request66.9326, callback66.9365. Actual screenshot saved, custom building rendered and original pose10/68/86; PNG SHA256 45202690a278cfab434f54f96f559d368ad150b5426652fd5747807bf73aad9b byte-identical to earlier successful exact V3 baseline desktop speed A/B cold screenshot, not to prior timeout trace (no baseline trace screenshot). One native mount, four camera events, two history calls, one URL change. 891 Google tiles200, 15 Maps API200, no page/auth/quota errors. Session ended78.644s wall and browser closed. No mobile, warm or extra native call.

Interpretation: actual target metadata-only variant reaches native steady with exact correct visual outcome on this one diagnostic. Candidate after-attach SDK-request interval was smaller by15.144s, but cannot attribute this to descriptor metadata because SDK scheduling varied materially before any full payload arrived and app timing changed slightly. Candidate post-observer two long tasks smaller by3.630s and max RAF gap smaller, encouraging targeted evidence but actual SDK memory/texture decode count unmeasured; p95 worse, stalls still substantial. Earlier independent original cold baseline had35.530s genuine steady (and other historic variable runs); this 66.933s is not robust speed win. Candidate local route transfer is fundamentally unlike prior live transfer. No claim of 64MiB observed allocation or hosted speed benefit. Production release remains HOLD; no additional Google calls on this task. Any future approved matched pair must use equivalent transport on both arms, repeated bounded evidence only as justified, unchanged pose/visuals, genuine steady and control QA plus hosted rollback gate. Source candidate optional, never change app readiness or overwrite original V3 to rescue timing.
