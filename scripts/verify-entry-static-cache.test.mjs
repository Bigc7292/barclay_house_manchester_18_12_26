import {test} from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {validateEntryCache} from './verify-entry-static-cache.mjs';
const SHA=b=>crypto.createHash('sha256').update(b).digest('hex');
const CACHE='public, max-age=31536000, immutable';
const MAP='/hybrid/canonical-review/native-scene-v3-approved-side-rear-cache-review-de38ef62b3d2.glb';
const fixturePaths=['/assets/index-Abc123xy.js','/assets/index-D3f456yz.css'];
const archivedHistory={
 '/assets/index-CtUveZVm.js':'90b55449305bffdb4d56422e3758aaba2b4aafa777c1e8635dc5a088ad953486',
 '/assets/index-BwQwxSaQ.css':'a30ebe8960ee49347ea8cfc9112648b40f6f204e947eae2c08513d18ab063da7',
};
function put(root,n,b){const p=path.join(root,n);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,b);}
function fixture(t){
 const root=fs.mkdtempSync(path.join(process.cwd(),'cache-fixture-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const script=Buffer.from('console.log("fixture only");\n'),css=Buffer.from('body{color:red;}\n');
 const html='<!doctype html><html><head><script type="module" crossorigin src="'+fixturePaths[0]+'"></script><link rel="stylesheet" crossorigin href="'+fixturePaths[1]+'"></head><body></body></html>';
 const p='{"scripts":{"build":"node scripts/prepare-map.mjs && vite build && node scripts/verify-entry-static-cache.mjs"}}\n';
 put(root,'package.json',p);put(root,'vite.config.ts','//fixture\n');put(root,'index.html','<html>source fixture</html>\n');
 put(root,'dist/index.html',html);put(root,'dist/'+fixturePaths[0],script);put(root,'dist/'+fixturePaths[1],css);
 fs.mkdirSync(path.join(root,'public','assets'),{recursive:true});
 const entries=[{path:fixturePaths[0],role:'module-entry',bytes:script.length,sha256:SHA(script)},{path:fixturePaths[1],role:'stylesheet-entry',bytes:css.length,sha256:SHA(css)}];
 const history={...archivedHistory,...Object.fromEntries(entries.map(e=>[e.path,e.sha256]))};
 const r={schemaVersion:1,approvedBaseline:'3f5dd08ac830286e5d63409162d0fbb9048a3948',index:{bytes:Buffer.byteLength(html),sha256:SHA(html)},entries,history,sourcePins:Object.fromEntries(['package.json','vite.config.ts','index.html'].map(n=>[n,SHA(fs.readFileSync(path.join(root,n)))]))};
 const c={'$schema':'https://openapi.vercel.sh/vercel.json',git:{deploymentEnabled:{'review/**':false}},headers:[MAP,...fixturePaths].map(source=>({source,headers:[{key:'Cache-Control',value:CACHE}]}))};
 const setConfig=()=>put(root,'vercel.json',JSON.stringify(c,null,2)+'\n');
 setConfig();
 const setHTML=(newHTML,updatePin=false)=>{
  put(root,'dist/index.html',newHTML);
  if(updatePin)r.index={bytes:Buffer.byteLength(newHTML),sha256:SHA(newHTML)};
 };
 return {root,r,c,html,setConfig,setHTML,check:()=>validateEntryCache(root,r)};
}
function reject(name,mutate,pattern){test(name,t=>{const f=fixture(t);mutate(f);assert.throws(f.check,pattern||/Entry cache refused/);});}
test('synthetic canonical exact-literal fixture + append-only history PASS',t=>{assert.equal(fixture(t).check().status,'PASS')});
reject('missing JS output',f=>fs.unlinkSync(path.join(f.root,'dist',fixturePaths[0])),/missing/);
reject('missing CSS output',f=>fs.unlinkSync(path.join(f.root,'dist',fixturePaths[1])),/missing/);
reject('same-length changed JS bytes',f=>{const p=path.join(f.root,'dist',fixturePaths[0]),b=fs.readFileSync(p);b[0]^=1;fs.writeFileSync(p,b)},/output bytes\/hash/);
reject('changed CSS byte length',f=>fs.appendFileSync(path.join(f.root,'dist',fixturePaths[1]),'x'),/output bytes\/hash/);
reject('wrong HTML byte length',f=>f.setHTML(f.html+' '),/HTML bytes\/hash/);
reject('malformed HTML canonical module tag even with new digest',f=>f.setHTML(f.html.replace(' type="module"',' type=module'),true),/noncanonical/);
reject('duplicate exact script even with new digest',f=>{const s='<script type="module" crossorigin src="'+fixturePaths[0]+'"></script>';f.setHTML(f.html.replace(s,s+s),true)},/duplicate/);
reject('duplicate exact stylesheet even with new digest',f=>{const s='<link rel="stylesheet" crossorigin href="'+fixturePaths[1]+'">';f.setHTML(f.html.replace(s,s+s),true)},/duplicate/);
reject('base element even with new digest',f=>f.setHTML(f.html.replace('<head>','<head><base href="/wrong/">'),true),/base element/);
reject('extra local stylesheet even with new digest',f=>f.setHTML(f.html.replace('</head>','<link href="/assets/unknown.css" rel="stylesheet"></head>'),true),/stylesheet count/);
reject('extra canonical module even with new digest',f=>f.setHTML(f.html.replace('</head>','<script type="module" src="/x.js"></script></head>'),true),/module reference/);
reject('public file collision',f=>put(f.root,'public/'+fixturePaths[0],'collision'),/public entry collision/);
reject('public index collision',f=>put(f.root,'public/index.html','collision'),/public HTML collision/);
reject('case-insensitive public path collision',f=>put(f.root,'public/assets/index-ABC123XY.JS','collision'),/case collision/);
reject('output symlink',f=>{const p=path.join(f.root,'dist',fixturePaths[0]);fs.renameSync(p,p+'.real');fs.symlinkSync(p+'.real',p)},/symlink/);
reject('public assets symlink',f=>{const p=path.join(f.root,'public/assets');fs.renameSync(p,p+'.real');fs.symlinkSync(p+'.real',p)},/symlink/);
reject('dist root symlink',f=>{const p=path.join(f.root,'dist');fs.renameSync(p,p+'.real');fs.symlinkSync(p+'.real',p)},/symlink/);
reject('hardlinked generated file',f=>{const p=path.join(f.root,'dist',fixturePaths[0]);fs.linkSync(p,p+'.alias')},/regular file/);
reject('changed pinned Vite source',f=>fs.appendFileSync(path.join(f.root,'vite.config.ts'),'x'),/source hash/);
reject('changed pinned HTML source',f=>fs.appendFileSync(path.join(f.root,'index.html'),'x'),/source hash/);
reject('missing package postbuild guard even with revised package pin',f=>{const p='{"scripts":{"build":"vite build"}}';put(f.root,'package.json',p);f.r.sourcePins['package.json']=SHA(p)},/guard invocation/);
reject('wildcard /assets header',f=>{f.c.headers[1].source='/assets/(.*)';f.setConfig()},/scope changed/);
reject('unknown raw URL header',f=>{f.c.headers.push({source:'/apt02_fp.png',headers:[{key:'Cache-Control',value:CACHE}]});f.setConfig()},/scope changed/);
reject('HTML immutable header',f=>{f.c.headers.push({source:'/',headers:[{key:'Cache-Control',value:CACHE}]});f.setConfig()},/scope changed/);
reject('additional GLB header',f=>{f.c.headers.push({source:'/unapproved.glb',headers:[{key:'Cache-Control',value:CACHE}]});f.setConfig()},/scope changed/);
reject('fallback rewrite',f=>{f.c.rewrites=[{source:'/(.*)',destination:'/index.html'}];f.setConfig()},/scope changed/);
reject('original map rule deleted',f=>{f.c.headers.shift();f.setConfig()},/scope changed/);
reject('review deployment exclusion changed',f=>{f.c.git.deploymentEnabled['review/**']=true;f.setConfig()},/scope changed/);
reject('duplicate top-level JSON field',f=>{const p=path.join(f.root,'vercel.json');const s=fs.readFileSync(p,'utf8');fs.writeFileSync(p,s.replace('"headers":','"headers": [],\n"headers":'))},/scope changed/);
reject('historical receipt path removed',f=>delete f.r.history['/assets/index-CtUveZVm.js'],/historical/);
reject('historical path changed',f=>f.r.history['/assets/index-CtUveZVm.js']='a'.repeat(64),/historical/);
reject('current path/history digest mismatch',f=>f.r.history[fixturePaths[0]]='a'.repeat(64),/entry\/history/);
reject('duplicate role',f=>{f.r.entries[1]={...f.r.entries[0],path:'/assets/index-zzzzzzzz.js'}},/duplicate/);
reject('path query alteration',f=>f.r.entries[0].path+='?x=1',/nonliteral/);
reject('path traversal',f=>f.r.entries[0].path='/assets/../../index-Abc123xy.js',/nonliteral/);
reject('unhashed URL',f=>f.r.entries[0].path='/assets/index.js',/nonliteral/);
reject('wrong path extension',f=>f.r.entries[0].path=fixturePaths[1],/extension/);
reject('old receipt cannot accept rotated generated entry',f=>{const p=path.join(f.root,'dist',fixturePaths[0]);fs.renameSync(p,path.join(f.root,'dist/assets/index-newentry.js'));f.setHTML(f.html.replace(fixturePaths[0],'/assets/index-newentry.js'),true)},/noncanonical/);
test('CLI rejects alternate flags, before filesystem access',()=>{
 const x=spawnSync(process.execPath,['candidate/scripts/verify-entry-static-cache.mjs','--override'],{encoding:'utf8'});
 assert.notEqual(x.status,0);assert.match(x.stderr,/no overrides permitted/);
});
test('CLI rejects unreviewed modified receipt',t=>{
 const root=fs.mkdtempSync(path.join(process.cwd(),'cache-cli-fixture-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 put(root,'scripts/verify-entry-static-cache.mjs',fs.readFileSync('candidate/scripts/verify-entry-static-cache.mjs'));
 put(root,'scripts/entry-static-cache-receipt.json','{}');
 const x=spawnSync(process.execPath,[path.join(root,'scripts/verify-entry-static-cache.mjs')],{encoding:'utf8'});
 assert.notEqual(x.status,0);assert.match(x.stderr,/unreviewed receipt integrity/);
});
test('CLI rejects aliased guard invocation',t=>{
 const root=fs.mkdtempSync(path.join(process.cwd(),'cache-cli-alias-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const alias=path.join(root,'alias.mjs');
 fs.symlinkSync(path.resolve('candidate/scripts/verify-entry-static-cache.mjs'),alias);
 const x=spawnSync(process.execPath,[alias],{encoding:'utf8'});
 assert.notEqual(x.status,0);assert.match(x.stderr,/aliased guard invocation/);
});
