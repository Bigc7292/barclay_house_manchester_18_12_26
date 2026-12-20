# Barclay House exterior and apartment directory

The standalone building and Maps project layer share public/barclay-heritage.glb. This reviewed web export is 3,582,028 bytes with 40,272 triangles and 39 draw calls. The legacy prepare-map command still produces the earlier reference asset for regression tests. It does not overwrite the reviewed file. Update the fingerprint in heritageIntegration.test.ts only after reviewing a replacement.

The model retains the proposed stepped roof core and its provisional height. Masonry, door details and glazing are illustrative. The stone is based on [Sandstone Cracks](https://polyhaven.com/a/sandstone_cracks) and the reflections on [Urban Street 01](https://polyhaven.com/a/urban_street_01), both from Poly Haven under CC0. The separate Blender scene includes illustrative street context excluded from the map layer.

Open Explore interiors to access the shared Apt 02/03 layout and G.11, G.12 and G.13. The original plans, models, furnishings and camera presets remain in the project. A two-bed link uses ?space=interior&preset=interior and a lower-ground link uses ?space=lowergf&unit=g13&preset=g13_overview.

Run bun install --frozen-lockfile, npm run lint, npm test and npm run build. The local exterior and interiors run without a Maps key. Maps 3D uses the deployment's VITE_GOOGLE_MAPS_API_KEY.

The preceding preview was 326e96669d1e05d6d311fd13fc1a66c289c43260. Main previously pointed to 3c1769f69fbf4f72b37ce7b4b5395ea9f3b607a4. Revert the integration commit to return to the earlier preview without rewriting history.
