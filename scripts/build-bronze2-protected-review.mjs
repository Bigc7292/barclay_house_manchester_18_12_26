import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';
const [originalRoot,outRoot,hostArg]=process.argv.slice(2);
const sha=b=>createHash('sha256').update(b).digest('hex');
const read=(dir,n)=>fs.readFileSync(path.join(dir,n));const fail=(m)=>{throw Error(m)};
if(!originalRoot||!outRoot||!hostArg)fail('Use exact protected host or explicitly --local-dry; no wildcard host');
const local=hostArg==='--local-dry';
let origin;if(local){origin='http://127.0.0.1:5536'}else{let u;try{u=new URL(hostArg)}catch{fail('Expected exact HTTPS origin')}if(u.protocol!=='https:'||u.origin!==hostArg||u.hostname==='barclayhousemanchestergf.vercel.app'||u.hostname==='localhost'||/[^a-z0-9.-]/.test(u.hostname)||!u.hostname.endsWith('.vercel.app'))fail('Exact separately verified protected deployment origin required; public/main forbidden');origin=u.origin}
if(fs.existsSync(outRoot))fail('Output exists; no overwrite');
const orig=JSON.parse(read(originalRoot,'original-runtime-manifest.json'));
for(const [n,r] of Object.entries(orig)){const b=read(originalRoot,n);if(b.length!==r.bytes||sha(b)!==r.sha256)fail('Prior input byte mismatch: '+n)}
const sourceRel='dist/assets/index-DaYcC0tn.js',source=read(originalRoot,sourceRel).toString('utf8');
if(sha(Buffer.from(source))!=='922fb4a0b3b469cabe75e2284b2d4bd4b2ce7ac800dba4d8cfcf08b842e39775')fail('Exact compiled runtime mismatch');
const query='?apertureRepair=1&contactPreview=1&daylightPreview=1&sagePreview=1&bouncePreview=1&cushionPreview=1&neutralLightPreview=1&pastelSagePreview=1&seatPreview=1';
const scope='/review/bronze-studio-2/';
const gate='location.origin!=='+JSON.stringify(origin)+'||location.pathname!=='+JSON.stringify(scope+'viewer.html')+'||location.search!=='+JSON.stringify(query);
const changes=[
 ['location.hostname!==`127.0.0.1`&&location.hostname!==`localhost`?d7.render(o7.jsx(`div`,{children:`Private loopback preview only.`}))','('+gate+')?d7.render(o7.jsx(`div`,{children:`Private verified review origin and route only.`}))'],
 ['fetch(`/private-input`,{cache:`no-store`,credentials:`same-origin`})','fetch(new URL(`../private-input.json`,import.meta.url),{cache:`no-store`,credentials:`same-origin`})'],
 ['fetch(`/private-asset/`+e.id,{cache:`no-store`})','fetch(new URL(`../private-asset/`+e.id,import.meta.url),{cache:`no-store`})'],
 ['a.src=n??`/media/barclay-house-welcome.mp3`','a.src=n??new URL(`../media/barclay-house-welcome.mp3`,import.meta.url).href'],
];
let code=source;for(const [a,b] of changes){if(code.split(a).length!==2)fail('Anchor not unique');code=code.replace(a,b)}
let reverse=code;for(const [a,b] of changes.slice().reverse()){if(reverse.split(b).length!==2)fail('Reverse anchor not unique');reverse=reverse.replace(b,a)}if(reverse!==source)fail('Inverse byte equality failure');
const D=path.join(outRoot,'review/bronze-studio-2');fs.mkdirSync(D,{recursive:true});const write=(n,b)=>{const f=path.join(D,n);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,b)};
const manifestRaw=read(originalRoot,'manifest.json').toString(),seatRaw=read(originalRoot,'seat-receipt.json').toString(),m=JSON.parse(manifestRaw),receipt=JSON.parse(read(originalRoot,'shell-receipt.json').toString());
const input=JSON.stringify({neutralRaw:read(originalRoot,'neutral.json').toString(),supplementRaw:read(originalRoot,'shell.json').toString(),receipt,furnishing:{raw:manifestRaw,sha256:sha(Buffer.from(manifestRaw))},seatReceipt:{raw:seatRaw,sha256:sha(Buffer.from(seatRaw))}});
write('private-input.json',input);
for(const f of m.files){if(!/^[a-z0-9-]+$/.test(f.id))fail('Unsafe asset id');const b=read(originalRoot,'assets/'+f.id+(f.id.startsWith('map-')?'.png':'.glb'));if(b.length!==f.bytes||sha(b)!==f.sha256)fail('Asset digest');write('private-asset/'+f.id,b)}
write('media/barclay-house-welcome.mp3',read(originalRoot,'assets/barclay-house-welcome.mp3'));write('assets/index-DaYcC0tn.js',code);
let html=read(originalRoot,'dist/index.html').toString();const from='src="/assets/index-DaYcC0tn.js"',to='src="./assets/index-DaYcC0tn.js"';if(html.split(from).length!==2)fail('HTML anchor');html=html.replace(from,to);if(sha(Buffer.from(html.replace(to,from)))!==orig['dist/index.html'].sha256)fail('HTML inverse failed');write('viewer.html',html);
let home=read(originalRoot,'owner-review.html').toString();const a='href="/viewer"',b='href="./viewer.html'+query.replaceAll('&','&amp;')+'"';if(home.split(a).length!==2)fail('Landing path anchor');home=home.replace(a,b).replaceAll('href="/evidence/','href="./evidence/').replaceAll('src="/evidence/','src="./evidence/');
write('index.html',home);
for(const f of ['04-seat-result.png','06-welcome-tv-on.png','07-return-entry.png','Freezer_Door_Hinge-close.png','Freezer_Door_Hinge-open-interior.png','Fridge_Door_Hinge-close.png','Fridge_Door_Hinge-open-interior.png'])write('evidence/'+f,read(originalRoot,'evidence/'+f));
const qualification=local?'LOCAL only, no deployed protected host claim':'HOST-SPECIFIC PRIVATE CANDIDATE. Caller independently proves authentication before asset upload and anonymous deny; host string is not proof.';
const record={qualification,origin,scope,query,sourceOriginalSHA:sha(Buffer.from(source)),sourceCandidateSHA:sha(Buffer.from(code)),originalRestoredSHA:sha(Buffer.from(reverse)),changes:changes.map(([a,b])=>({original:a,replacement:b})),originalHtmlSHA:orig['dist/index.html'].sha256,viewerHtmlSHA:sha(Buffer.from(html)),unchangedAssets:m.files.length+1,qaHookLoopbackOnly:true,releaseAuthorized:false};
fs.writeFileSync(path.join(outRoot,'PRIVATE-BUILD-RECEIPT.json'),JSON.stringify(record,null,2));console.log(JSON.stringify({origin,scope,original:record.sourceOriginalSHA,candidate:record.sourceCandidateSHA,unchangedAssets:record.unchangedAssets,releaseAuthorized:false}));
