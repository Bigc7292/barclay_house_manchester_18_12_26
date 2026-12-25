import {defineConfig} from 'vite';import base from './vite.config';import {embodiedWalkQaPlugin} from './scripts/embodied-walk-qa-transform.mjs';
export default defineConfig(async env=>{const cfg=await (typeof base==='function'?base(env):base);return {...cfg,publicDir:process.env.BH_EMBODIED_SPARSE_BUILD==='1'?false:cfg.publicDir,plugins:[...(cfg.plugins??[]),embodiedWalkQaPlugin()]};});
