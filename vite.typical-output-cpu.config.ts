import {defineConfig} from 'vite';
import {fixtureOutputPlugin,unifiedOutputSourceAlias} from './scripts/lgf-output-fixture-transform.mjs';
export default defineConfig({publicDir:false,resolve:{alias:[unifiedOutputSourceAlias()]},plugins:[fixtureOutputPlugin()],build:{outDir:'dist-key-review',lib:{entry:'scripts/typical-output-key-proof.mjs',formats:['es'],fileName:()=> 'key-proof.mjs'},rollupOptions:{external:['node:assert/strict']}}});
