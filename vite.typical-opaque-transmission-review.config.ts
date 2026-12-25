import {defineConfig} from 'vite';import {opaqueTransmissionFixturePlugin,unifiedOutputSourceAlias} from './scripts/typical-opaque-transmission-fixture-transform.mjs';
export default defineConfig({publicDir:false,resolve:{alias:[unifiedOutputSourceAlias()]},plugins:[opaqueTransmissionFixturePlugin()],build:{rollupOptions:{input:'typical-opaque-transmission-review.html'}}});
