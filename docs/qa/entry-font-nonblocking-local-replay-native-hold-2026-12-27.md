# Entry font scheduling — matched local replay HOLD, 27 December 2026

One sequential local Front/Noon desktop A/B pair on pinned Chromium 158/software WebGL, original desktop CSS and Latin WOFF2 exact, synthetic 1500 ms CSS delay. Not public, physical-device performance or a balanced repeated benchmark.

| Metric (ms unless stated) | A blocking | B nonblocking |
| --- | ---: | ---: |
| DOMContentLoaded | 1647.8 | 647.0 |
| First paint | 1656 | 544 |
| First contentful paint | 2568 | 1688 |
| Font-ready observation | 4179.6 | 5495.2 |
| First model post-two-RAF | 22133.9 | 28131.4 |
| Max long task | 7742 | 7608 |
| Observed long task count | 30 | 55 |
| Observed long task total | 15422 | 19633 |
| Shift sum through first model | 0.00357556 | 0.00364412 |

Both arms 39 exact preflight paths, 27 actual local responses, same 26 non-HTML identities, same original CSS and font bytes, no failed requests or page errors. CSS synthetic delay 1502/1503 ms. Both loaded same five font-face rows; B print-to-all switch correct. Complete 1440×900 settled screenshot raw RGBA (1,296,000 pixels) exact, PNG SHA256 0e49ca910de4353bdc5cd65e08e7b92c72581ef568dc92fe70fa4eaf5d725d7b, human inspected. Both browser/context/server cleaned up.
 
Earlier paint mechanism observed, but whole model was later by 5997.5 ms in this one sequential trial and font-ready observation also later. No causal speed gain or nonregression claim. Actual model interaction/early visual and balanced repeat gates still pending; no asynchronous font rollout. Distinguish substantial model asset wait and native main-thread rendering in later experiments. A raw independently recovered SHA256 2112e6e5daba72cf052402b8fc5133aabe7d405ccc77a525d4527fdfdca983c9 (4 members), B and comparison d80a26063b191be69972e06f394c356e481d530994277b963c735da746104ef8 (5 members). Main/backup unchanged, no public/paid/deletion.
