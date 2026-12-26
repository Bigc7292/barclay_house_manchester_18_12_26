const STATES=Object.freeze({'native-evidenced':'Prior native evidence — limited','adapter-cpu-only':'Adapter CPU only','static-draft':'Static draft — review only','shell-only':'Shell only'});
export const labels=STATES;
const ID=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SHA=/^[0-9a-f]{64}$/;
const exactKeys=(obj,keys)=>obj&&typeof obj==='object'&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));
function validRelativeRoute(route,id,kind){
 if(typeof route!=='string'||!ID.test(id))return false;
 const prefix=kind==='model'?'review/'+id+'/':'plans/'+id+'/';
 if(!route.startsWith(prefix)||route.includes('..')||route.includes('//')||route.includes('%')||route.includes('\\')||route.includes('#')||route.includes(':'))return false;
 return kind==='model'?new RegExp('^'+prefix+'[a-z0-9_-]+\\.html(?:\\?variant=[a-z0-9_-]+)?$').test(route):new RegExp('^'+prefix+'[a-z0-9_-]+\\.(?:png|webp|jpg|pdf)$').test(route);
}
export function validateCatalogue(data){
 if(!exactKeys(data,['schema','asOf','qualification','productionReleaseAuthorized','entries'])||data.schema!=='barclay-private-review-catalogue-v1'||data.productionReleaseAuthorized!==false||!Array.isArray(data.entries)||data.entries.length!==27)throw Error('Catalogue invalid');
 const ids=new Set(),priority=new Set();
 for(const e of data.entries){
  if(!exactKeys(e,['id','category','sourceLabel','title','evidence','notes','priority','release','preview','plan'])||!ID.test(e.id)||ids.has(e.id)||!Object.hasOwn(STATES,e.evidence)||e.release!=='hold'||typeof e.title!=='string'||typeof e.notes!=='string'||typeof e.category!=='string'||typeof e.sourceLabel!=='string')throw Error('Invalid entry');
  ids.add(e.id);
  if(e.priority!==null&&(!Number.isInteger(e.priority)||e.priority<1||e.priority>27||priority.has(e.priority)))throw Error('Invalid priority');
  if(e.priority!==null)priority.add(e.priority);
  if(e.preview!==null){
   const p=e.preview;
   if(!exactKeys(p,['kind','route','artifactSha256','verification','scope'])||!['native-limited','static-orbit','shell-orbit'].includes(p.kind)||!validRelativeRoute(p.route,e.id,'model')||!SHA.test(p.artifactSha256)||p.verification!=='protected-browser-checked'||typeof p.scope!=='string'||!p.scope.trim())throw Error('Unverified preview');
   if(p.kind==='native-limited'&&e.evidence!=='native-evidenced')throw Error('Native claim exceeds evidence');
   if(e.evidence==='shell-only'&&p.kind!=='shell-orbit')throw Error('Shell claim exceeds evidence');
  }
  if(e.plan!==null){
   const p=e.plan;
   if(!exactKeys(p,['route','sha256','approvedColour','sourceLabel','verified'])||p.approvedColour!==true||p.verified!==true||p.sourceLabel!==e.sourceLabel||!SHA.test(p.sha256)||!validRelativeRoute(p.route,e.id,'plan'))throw Error('Unverified coloured plan');
  }
 }
 return data;
}
export const available=e=>e.preview!==null;
export function filterEntries(data,{search='',state='all'}={}){
 const term=search.trim().toLowerCase();
 return data.entries.filter(e=>(state==='all'||state==='available'&&available(e)||state===e.evidence)&&(!term||[e.title,e.notes].some(x=>x.toLowerCase().includes(term))))
  .sort((a,b)=>(a.priority??99)-(b.priority??99));
}
