import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
export function requirePreviewBuild(env){
 if(env.VERCEL_ENV==='production'||env.VERCEL_TARGET_ENV==='production')throw Error('Lower GF combined renderer review must not be built for Vercel production.');
 if(env.VERCEL_ENV&&env.VERCEL_ENV!=='preview'&&env.VERCEL_ENV!=='development')throw Error('Unrecognized Vercel deployment environment.');
}
function child(args,env){
 const result=spawnSync(process.execPath,args,{cwd:root,env,stdio:'inherit'});
 if(result.error)throw result.error;
 if(result.status!==0)throw Error('Review build step failed: '+args[0]+' ('+(result.signal??result.status)+')');
}
export function buildReview(args=[],env=process.env){
 requirePreviewBuild(env);
 // Build-time only, never persist a project-wide or production environment.
 child(['scripts/prepare-map.mjs'],env);
 child(['node_modules/vite/bin/vite.js','build',...args],{...env,BH_LGF_UNIFIED_OUTPUT_REVIEW:'1'});
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))buildReview(process.argv.slice(2));
