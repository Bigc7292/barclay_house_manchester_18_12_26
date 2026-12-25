import {defineConfig} from 'vite';import {nestedFixturePlugin,unifiedOutputSourceAlias} from './scripts/typical-nested-output-fixture-transform.mjs';
export default defineConfig({publicDir:false,resolve:{alias:[unifiedOutputSourceAlias()]},plugins:[nestedFixturePlugin()],build:{rollupOptions:{input:'typical-nested-output-review.html'}}});
