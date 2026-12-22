/** Read-only local provenance inventory; no network fetches or rights conclusions from a label alone. */
import { MASTER_ASSET_CATALOG, LOWER_GF_CORE_REPLACEMENTS, LOWER_GF_EXTRA_PLACEMENTS, LOWER_GF_EXTERIOR_PLACEMENTS } from '../../src/data/furnishingManifest.ts';
import { LOWER_GF_FURNITURE } from '../../src/data/lowerGfPlan.ts';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
const root=path.resolve('public');
const sha=b=>createHash('sha256').update(b).digest('hex');
const safe=p=>{const r=path.relative(root,p);return !r.startsWith('..')&&!path.isAbsolute(r);};
const relative=p=>'public/'+path.relative(root,p).replaceAll('\\','/');
const localRecord=p=>safe(p)&&fs.existsSync(p)?{file:relative(p),bytes:fs.statSync(p).size,sha256:sha(fs.readFileSync(p))}:null;
const licenseFiles=p=>{let dir=path.dirname(p), out=[];while(safe(dir)&&dir!==root){for(const name of ['LICENSE.txt','CREDITS.txt','LICENSE','README.txt']){const f=path.join(dir,name);if(fs.existsSync(f))out.push(localRecord(f));}dir=path.dirname(dir);}return out;};
function inspect(url){
  if(!url)return null;
  if(!url.startsWith('/models/'))return {url,classification:'unresolved nonlocal URL; do not fetch'};
  const p=path.resolve(root,url.slice(1));const info=localRecord(p);if(!info)return {url,classification:'missing local model'};
  const b=fs.readFileSync(p);let j;
  try{if(p.endsWith('.glb')){if(b.toString('ascii',0,4)!=='glTF'||b.readUInt32LE(16)!==0x4e4f534a)throw Error('invalid GLB');j=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));}else j=JSON.parse(b.toString('utf8'));}
  catch(e){return {...info,classification:'unreadable model JSON',error:e.message,licenseFiles:licenseFiles(p)};}
  const images=(j.images||[]).map(i=>{
    if(i.bufferView!==undefined||i.uri?.startsWith('data:'))return {embedded:true,mimeType:i.mimeType||null};
    if(!i.uri||/^\w+:|^\/\//.test(i.uri))return {externalOrUnknown:true};
    const f=path.resolve(path.dirname(p),decodeURIComponent(i.uri));return localRecord(f)||{missingOrOutsideRoot:true};
  });
  return {...info,images,licenseFiles:licenseFiles(p)};
}
const relevant=new Set();for(const f of LOWER_GF_FURNITURE.filter(f=>f.roomId==='g13_living')){const rule=LOWER_GF_CORE_REPLACEMENTS[f.kind];if(rule){relevant.add(rule.assetKey);for(const item of rule.decorProps||[])relevant.add(item.assetKey);}}
for(const e of LOWER_GF_EXTRA_PLACEMENTS.filter(x=>x.space==='g13'))relevant.add(e.assetKey);
for(const e of LOWER_GF_EXTERIOR_PLACEMENTS)relevant.add(e.assetKey);
const catalogue=Object.entries(MASTER_ASSET_CATALOG).map(([key,spec])=>({key,potentialG13OrContext:relevant.has(key),attribution:spec.attribution,rightsGate:spec.attribution.startsWith('3DAssets')?'UNRESOLVED: normalization is not a license':spec.attribution.startsWith('Vinish')?'CC BY 4.0 local terms/credits; attribution and derived-output policy review required':spec.attribution.startsWith('Poly Haven')?'CC0 catalog label; source provenance/reuse confirmation still required for external ML transfer':'procedural in-app label; source code origin review',model:inspect(spec.url),alternates:(spec.alternateUrls||[]).map(inspect)}));
const textures=fs.readdirSync(path.join(root,'tex')).sort().map(name=>({...localRecord(path.join(root,'tex',name)),rightsGate:name==='whitworth.jpg'?'UNRESOLVED source photo; both backdrop maps detached in dataset QA only; never upload raw source':'UNRESOLVED standalone image provenance in current local repo; source license required for external transfer'}));
const report={task:'INT-2026-12-22-002',base:'6b5cd57ac4b0d48122188e3b71b8641020129ff9',scope:'Conservative full LowerGF catalogue + standalone public/tex images, not an as-built or ML rights clearance. Visibility may include other rooms/exterior in raw rendering; do not infer absence from placement label.',externalTransfer:'HOLD until owner authorization and source/rights review; local synthetic QA only; no raw image, model or dataset upload',catalogue,standaloneTextures:textures,notes:['G13 locally generated cabinet maps and other procedural canvas textures do not add external source images. getCanalBackdropTexture is procedural but both backdrop materials are neutralized for consistency. Whitworth JPG exists only in lowerGF backdrop references found by source search; QA runtime audit verifies no sample remains.','Unknown 3DAssets dishwasher/soundbar licenses and standalone oak/teddy JPG provenance are hard external-transfer blockers. Existing furniture model pictures/texture rights and third-party ML service terms require separate verification. Local licence files are evidence, not a legal conclusion.']};
const out=process.argv[2];if(!out)throw Error('Supply local JSON report path');fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log('models',catalogue.length,'texture files',textures.length,'potential G13/context keys',relevant.size,'unresolved model labels',catalogue.filter(x=>x.attribution.startsWith('3DAssets')).length);
