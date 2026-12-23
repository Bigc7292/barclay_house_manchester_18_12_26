import test from 'node:test';
import assert from 'node:assert/strict';
import {hostedReviewBuildHost,exactHostedG13Entry,createHostedG13EntryGate,G13_REVIEW_BRANCH} from './g13HostedSpeedReview';
const host='barclayhousemanchester181226-git-a1b2c3-colin-loaders-projects.vercel.app';
const env={VERCEL:'1',VERCEL_ENV:'preview',VERCEL_TARGET_ENV:'preview',VERCEL_PROJECT_ID:'prj_BjJh30oxlsHsdbzpBmG4Qr9mleb6',VERCEL_PROJECT_NAME:'barclay_house_manchester_18_12_26',VERCEL_GIT_PROVIDER:'github',VERCEL_GIT_REPO_OWNER:'Bigc7292',VERCEL_GIT_REPO_SLUG:'barclay_house_manchester_18_12_26',VERCEL_GIT_COMMIT_REF:G13_REVIEW_BRANCH,VERCEL_GIT_COMMIT_SHA:'a'.repeat(40),VERCEL_PROJECT_PRODUCTION_URL:'barclayhousemanchestergf.vercel.app',VERCEL_BRANCH_URL:host};
const query='space=lowergf&unit=g13&preset=g13_lounge&walk=1&model=project&tod=noon&g13SpeedReview=1';
const href='https://'+host+'/?'+query;
test('exact preview system fields only, every absent/mismatch fails closed',()=>{
 assert.equal(hostedReviewBuildHost(env),host);
 for(const key of Object.keys(env)){const wrong={...env,[key]:'wrong'},missing={...env,[key]:undefined};assert.equal(hostedReviewBuildHost(wrong),'',key+' wrong');assert.equal(hostedReviewBuildHost(missing),'',key+' missing');}
 assert.equal(hostedReviewBuildHost({...env,VERCEL_ENV:'production',VERCEL_TARGET_ENV:'production'}),'');assert.equal(hostedReviewBuildHost({...env,VERCEL_GIT_COMMIT_REF:'main'}),'');
 for(const bad of ['barclayhousemanchestergf.vercel.app','barclayhousemanchester181226-git-main-colin-loaders-projects.vercel.app',host+'.evil.test','https://'+host,host+':443','lookalike.vercel.app'])assert.equal(hostedReviewBuildHost({...env,VERCEL_BRANCH_URL:bad}),'',bad);
});
test('exact HTTPS default port canonical query, no production/lookalike/credentials/path/hash',()=>{
 assert.ok(exactHostedG13Entry(href,host));assert.ok(exactHostedG13Entry(href.replace(host,host+':443'),host));assert.ok(exactHostedG13Entry('https://'+host+'/?'+query.split('&').reverse().join('&'),host));
 for(const bad of [href.replace('https:','http:'),href.replace(host,host+':444'),href.replace(host,'u:p@'+host),href.replace(host,host+'.evil.test'),href.replace(host,'barclayhousemanchestergf.vercel.app'),href.replace('/?','/wrong?'),href+'#x',href.replace(host,'%62'+host.slice(1))])assert.equal(exactHostedG13Entry(bad,host),false,bad);
 assert.equal(exactHostedG13Entry(href,''),false);
});
test('each raw route key unique, canonical; flag defaults off/rollback0; encoded and unknown modifiers fail',()=>{
 for(const field of query.split('&')){assert.equal(exactHostedG13Entry(href+'&'+field,host),false,field+' duplicate');assert.equal(exactHostedG13Entry('https://'+host+'/?'+query.split('&').filter(x=>x!==field).join('&'),host),false,field+' missing');const [k,v]=field.split('=');assert.equal(exactHostedG13Entry(href.replace(field,k+'=wrong'),host),false,k+' wrong');assert.equal(exactHostedG13Entry(href.replace(field,'%'+k.charCodeAt(0).toString(16)+k.slice(1)+'='+v),host),false,k+' encoded');}
 for(const bad of [href.replace('g13SpeedReview=1','g13SpeedReview=0'),href.replace('g13SpeedReview=1','g13SpeedReview=%31'),href+'&mode=pro',href+'&presentation=1',href+'&lgfLightTrace=1',href+'&lgfPoseTrace=1',href+'&cut=1',href+'&sun=12',href+'&camera=pose',href+'&unknown=1',href+'&',href.replace('walk=1','walk=0'),href.replace('unit=g13','unit=g12'),href.replace('tod=noon','tod=night')])assert.equal(exactHostedG13Entry(bad,host),false,bad);
});
test('capture before normalization + single lease: invalid initial, stale scope, no rearm',()=>{
 const invalid=createHostedG13EntryGate();invalid.capture(href+'&walk=1',host);invalid.capture(href,host);assert.equal(invalid.claim(href,true),null);
 const semantic=createHostedG13EntryGate();semantic.capture(href,host);assert.equal(semantic.claim(href,false),null);assert.equal(semantic.claim(href,true),null);
 const live=createHostedG13EntryGate();live.capture(href,host);const lease=live.claim(href,true)!;assert.ok(lease.check(href,true));assert.equal(live.claim(href,true),null);assert.equal(lease.check(href,false),false);assert.equal(lease.check(href,true),false);
 for(const bad of [href.replace('walk=1','walk=0'),href.replace('unit=g13','unit=g12'),href.replace('model=project','model=google'),href.replace('tod=noon','tod=night'),href.replace('g13SpeedReview=1','g13SpeedReview=0')]){const g=createHostedG13EntryGate();g.capture(href,host);const l=g.claim(href,true)!;assert.equal(l.check(bad,true),false);assert.equal(l.check(href,true),false);}
 const pop=createHostedG13EntryGate();pop.capture(href,host);const p=pop.claim(href,true)!;p.revoke();assert.equal(p.check(href,true),false);assert.equal(pop.claim(href,true),null);
});
import {readFileSync} from 'node:fs';
test('raw capture before App canonicalization and actual viewer lifecycle guards stay separate from native',()=>{
 const app=readFileSync(new URL('../App.tsx',import.meta.url),'utf8'),viewer=readFileSync(new URL('../components/ThreeLowerGfViewer.tsx',import.meta.url),'utf8'),vite=readFileSync(new URL('../../vite.config.ts',import.meta.url),'utf8');
 assert.ok(app.indexOf('captureHostedG13InitialEntry(window.location.href)')<app.indexOf('export default function App'));
 assert.ok(app.includes("hostedSpeedScopeActive={lgfUnit==='g13'&&lgfPreset==='g13_lounge'&&lgfWalkMode&&custom&&timeOfDay==='noon'&&!tourActive&&!professional"));
 assert.ok(vite.includes("command==='build'?hostedReviewBuildHost(process.env):''"));
 assert.ok(viewer.includes("window.addEventListener('popstate',hostedCancelRequest)"));assert.ok(viewer.includes("window.removeEventListener('popstate',hostedCancelRequest)"));
 assert.ok(viewer.includes('useLayoutEffect(()=>{if(!hostedScopeRef.current)hostedStopRef.current?.();}'));
 const arming=viewer.indexOf('} else if(hostedLease&&!isSoftwareGl'),guard=viewer.indexOf('if(hostedActive&&!hostedLease?.check(window.location.href'),draw=viewer.indexOf('renderer.render(scene, camera)',guard);
 assert.ok(arming>viewer.indexOf("Object.defineProperty(renderer.domElement, '__bhInitialLightReview'"));assert.ok(guard>arming&&draw>guard);
 assert.ok(viewer.includes('if (lightReview && lightReviewFlags.trace)'));assert.ok(viewer.replace(/\r\n/g,'\n').includes('stopHosted(true,false);\n        lightReview?.cancel();'));
 assert.ok(viewer.includes('status.assets===177&&status.allTerminal&&status.terminal===15'));assert.ok(viewer.includes('stopHosted(points!==20,false,points===20)'));
});
