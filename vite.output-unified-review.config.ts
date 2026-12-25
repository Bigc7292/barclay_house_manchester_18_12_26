import {defineConfig} from 'vite';
import {createRequire} from 'node:module';
import {fixtureOutputPlugin} from './scripts/lgf-output-fixture-transform.mjs';
const require=createRequire(import.meta.url);
export default defineConfig({publicDir:false,resolve:{alias:[{find:/^three$/,replacement:require.resolve('three/src/Three.js')}]},plugins:[fixtureOutputPlugin()],build:{rollupOptions:{input:'lower-gf-output-unified-review.html'}}});
