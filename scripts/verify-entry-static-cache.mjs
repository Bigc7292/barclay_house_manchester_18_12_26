// Exact, initial-release review only. No computed header or path wildcard.
// This validator runs AFTER Vite and all closeBundle hooks through package.json.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';

const IMMUTABLE = 'public, max-age=31536000, immutable';
const ORIGINAL_MAP = '/hybrid/canonical-review/native-scene-v3-approved-side-rear-cache-review-de38ef62b3d2.glb';
const INITIAL_RECEIPT_SHA = '740d4ca45b21820323ff06b9ac6eb3f891d7c8504a34965dc7c26ea7ab571e33';
const REQUIRED_HISTORY = Object.freeze({
  '/assets/index-CtUveZVm.js': '90b55449305bffdb4d56422e3758aaba2b4aafa777c1e8635dc5a088ad953486',
  '/assets/index-BwQwxSaQ.css': 'a30ebe8960ee49347ea8cfc9112648b40f6f204e947eae2c08513d18ab063da7',
});
const hex64 = /^[0-9a-f]{64}$/;
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const fail = message => { throw new Error('Entry cache refused: '+message); };
const need = (condition, message) => { if (!condition) fail(message); };
const same = (a,b,message) => { try { assert.deepStrictEqual(a,b); } catch { fail(message); } };
const own = (o,k) => Object.hasOwn(o,k);
const regular = s => s.isFile() && !s.isSymbolicLink() && s.nlink === 1;

function canonicalPath(p, role) {
  need(typeof p==='string' && /^\/assets\/index-[A-Za-z0-9_-]{8}\.(js|css)$/.test(p),'nonliteral entry path');
  need(p.endsWith(role==='module-entry'?'.js':'.css'),'extension/role mismatch');
}
function exactKeys(o,keys,why){
  need(o && typeof o==='object' && !Array.isArray(o),why);
  same(Object.keys(o).sort(),keys.slice().sort(),why);
}
function verifyReceipt(r, requiredHistory){
  exactKeys(r,['schemaVersion','approvedBaseline','index','entries','history','sourcePins'],'receipt fields');
  need(r.schemaVersion===1 && /^[0-9a-f]{40}$/.test(r.approvedBaseline),'receipt version/base');
  exactKeys(r.index,['bytes','sha256'],'index pins');
  need(Number.isSafeInteger(r.index.bytes)&&r.index.bytes>0&&hex64.test(r.index.sha256),'index pins');
  need(Array.isArray(r.entries)&&r.entries.length===2,'two exact entries required');
  const roles=new Set(), names=new Set();
  for(const e of r.entries){
    exactKeys(e,['path','role','bytes','sha256'],'entry fields');
    need(['module-entry','stylesheet-entry'].includes(e.role),'entry role');
    canonicalPath(e.path,e.role);
    need(Number.isSafeInteger(e.bytes)&&e.bytes>0&&hex64.test(e.sha256),'entry bytes/hash');
    need(!roles.has(e.role)&&!names.has(e.path),'duplicate entry/role');
    roles.add(e.role);names.add(e.path);
  }
  need(roles.size===2,'roles');
  need(r.history && typeof r.history==='object'&&!Array.isArray(r.history),'history');
  for(const [p,h] of Object.entries(r.history)){
    canonicalPath(p,p.endsWith('.js')?'module-entry':'stylesheet-entry');
    need(typeof h==='string'&&hex64.test(h),'history hash');
  }
  for(const [p,h] of Object.entries(requiredHistory)){
    need(own(r.history,p)&&r.history[p]===h,'historical path removed or changed');
  }
  for(const e of r.entries) need(own(r.history,e.path)&&r.history[e.path]===e.sha256,'entry/history mismatch');
  exactKeys(r.sourcePins,['package.json','vite.config.ts','index.html'],'source pins');
  for(const v of Object.values(r.sourcePins))need(typeof v==='string'&&hex64.test(v),'source hash pin');
}
function exactConfig(r){
  return {'$schema':'https://openapi.vercel.sh/vercel.json',
    git:{deploymentEnabled:{'review/**':false}},
    headers:[ORIGINAL_MAP,...r.entries.map(e=>e.path)].map(source=>({
      source,headers:[{key:'Cache-Control',value:IMMUTABLE}],
    })),
  };
}
// Check every path component. Existing case-equivalent siblings fail as well,
// even on a case-sensitive filesystem (future cross-platform source checkout).
function walk(root,parts,{allowAbsent=false,file=true}={}){
  let cur=root;
  for(let i=0;i<parts.length;i++){
    const name=parts[i];need(name && name!=='.' && name!=='..','path component');
    const siblings=fs.readdirSync(cur).filter(x=>x.toLowerCase()===name.toLowerCase());
    need(siblings.length<=1,'ambiguous case path');
    if(!siblings.length){if(allowAbsent)return null;fail('missing '+parts.join('/'));}
    need(siblings[0]===name,'case collision '+parts.join('/'));
    const next=path.join(cur,name), st=fs.lstatSync(next);
    need(!st.isSymbolicLink(),'symlink '+parts.join('/'));
    if(i===parts.length-1 && file)need(regular(st),'not independent regular file '+parts.join('/'));
    else need(st.isDirectory(),'not directory '+parts.join('/'));
    need(fs.realpathSync(next)===next,'alias '+parts.join('/'));
    cur=next;
  }
  return cur;
}
function bytes(root,parts){return fs.readFileSync(walk(root,parts));}
function verifyHTML(html,r){
  // The full HTML digest pins the exact audited, generated Vite entry and is
  // deliberately NOT a general HTML parser. Confirm canonical tags separately.
  need(html.length===r.index.bytes&&sha(html)===r.index.sha256,'generated HTML bytes/hash');
  const h=html.toString('utf8');
  need(Buffer.from(h,'utf8').equals(html),'HTML UTF-8');
  const mod=r.entries.find(e=>e.role==='module-entry').path;
  const css=r.entries.find(e=>e.role==='stylesheet-entry').path;
  const script='<script type="module" crossorigin src="'+mod+'"></script>';
  const style='<link rel="stylesheet" crossorigin href="'+css+'">';
  for(const [tag,p] of [[script,mod],[style,css]]){
    need(h.split(tag).length===2&&h.split(p).length===2,'missing/duplicate/noncanonical entry reference');
  }
  need((h.match(/<script\s+type="module"\s/gi)||[]).length===1,'module reference count');
  need(!/<base\b/i.test(h),'base element');
  // Reject additional local generated stylesheet references even if an updated
  // reviewed digest were accidentally paired with a malformed HTML fixture.
  need((h.match(/\bhref\s*=\s*["']\/assets\/[^"']+\.css["']/gi)||[]).length===1,'local generated stylesheet count');
}
// Public CLI cannot supply alternate pins. The pure validator is exported for
// fixture CPU tests only; invoking package build always uses embedded pins.
export function validateEntryCache(root,r,requireHistory=REQUIRED_HISTORY){
  const project=fs.realpathSync(root);
  need(fs.lstatSync(root).isDirectory()&&!fs.lstatSync(root).isSymbolicLink(),'project alias');
  verifyReceipt(r,requireHistory);
  for(const [f,digest] of Object.entries(r.sourcePins))need(sha(bytes(project,[f]))===digest,'source hash '+f);
  const expected=JSON.stringify(exactConfig(r),null,2)+'\n';
  need(bytes(project,['vercel.json']).equals(Buffer.from(expected)),'header/git/routing scope changed');
  const pkg=JSON.parse(bytes(project,['package.json']));
  need(pkg.scripts?.build==='node scripts/prepare-map.mjs && vite build && node scripts/verify-entry-static-cache.mjs','postbuild guard invocation missing');
  const dist=walk(project,['dist'],{file:false});
  const pub=walk(project,['public'],{file:false,allowAbsent:true});
  if(pub) need(walk(pub,['index.html'],{allowAbsent:true})===null,'public HTML collision');
  verifyHTML(bytes(dist,['index.html']),r);
  for(const e of r.entries){
    const parts=e.path.slice(1).split('/');
    if(pub)need(walk(pub,parts,{allowAbsent:true})===null,'public entry collision');
    const b=bytes(dist,parts);
    need(b.length===e.bytes&&sha(b)===e.sha256,'entry output bytes/hash '+e.path);
  }
  return {status:'PASS',base:r.approvedBaseline,entries:r.entries,index:r.index};
}
function run(){
  need(process.argv.length===2,'no overrides permitted');
  const project=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
  const receipt=bytes(project,['scripts','entry-static-cache-receipt.json']);
  need(sha(receipt)===INITIAL_RECEIPT_SHA,'unreviewed receipt integrity');
  const result=validateEntryCache(project,JSON.parse(receipt),REQUIRED_HISTORY);
  console.log(JSON.stringify(result));
}
const invoked = process.argv[1] && fs.existsSync(process.argv[1]) && fs.realpathSync(process.argv[1])===fileURLToPath(import.meta.url);
if(invoked){
  try{
    need(path.resolve(process.argv[1])===fileURLToPath(import.meta.url),'aliased guard invocation');
    run();
  }catch(e){console.error(e.message);process.exitCode=1}
}
