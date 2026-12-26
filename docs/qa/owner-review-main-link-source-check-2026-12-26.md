# Owner-review entry link: source-only integration evidence (2026-12-26)

Status: CPU/SSR **PASS**; protected preview/browser/production **HOLD**. Existing public apartments and deployment aliases are unchanged.

- Immutable baseline `ace481a8b8fcda1e73f7b7fddc8a9c3e4296a7b2`; tested candidate `334696c9aeedfe8eeda18278ac69d7e38b1d512b`; exact changed blob `f658057205105f81334496cc3c16eb77f8d55d40`, `src/components/GuidedGalleryCatalogue.tsx`.
- 355 source/static asset entries restored in each arm, exact sole source diff. No other shader, model, plan, layout, loader, or route change. No private plans/photos/models in this change.
- React SSR: baseline and both `?ownerReview=0` renders are byte-identical; candidate minus the singular owner-link section is exactly the baseline. URL/new-tab/noopener/noreferrer, explicit draft and sign-in disclosure, no link preload all checked.
- Existing catalogue/route/modal regression suites: 14/14 in each arm. `node --import tsx --test src/data/guidedGalleryCatalogue.test.ts src/utils/guidedGallery.test.ts src/utils/interiorPlanDialog.test.ts`.
- Project TS: 0 errors in each arm with existing ambient override `node_modules/.bin/tsc --noEmit --types vite/client,google.maps`.
- Vite 8.4.2 source build: exit 0 in each arm, 2198 transformed modules, 17 compiled and 22 unchanged Building assets. Scope was a sparse exact Building asset set, not full production Maps/interiors. The owner URL occurs in candidate JS only. Build seconds are not user-performance measurements. No live interaction or visual claims.

Review branch has Vercel Git auto-deploy disabled for `review/**` per existing config. A manually requested **Preview** deployment must use the existing Git-linked project and immutable candidate source; do not change settings or promote/assign any production domains. Confirm actual deployment commit, non-production target, protected status, and exact native browser gallery link/rollback on supported viewport. Confirm authorized access to protected hub and every linked shard before any proposed release. Verify no anonymous draft data exposure. Preserve previous immutable production reference and source-level query rollback; a failed or inaccessible review is not publication approval.
