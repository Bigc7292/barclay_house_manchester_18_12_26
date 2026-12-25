import {defineConfig} from 'vite';
import base from './vite.config';
import {standaloneWalkQaPlugin} from './scripts/standalone-walk-qa-transform.mjs';
export default defineConfig(async env=>{const cfg=await (typeof base==='function'?base(env):base);return {...cfg,publicDir:false as const,plugins:[...(cfg.plugins??[]),standaloneWalkQaPlugin()]};});
