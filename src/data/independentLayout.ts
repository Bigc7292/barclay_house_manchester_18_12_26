/** Standalone layout contract. No renderer imports and no installed unit assignment.
 * These are local metres, not geographic coordinates or surveyed dimensions. */
export type XZ=readonly [number,number];
export type Provenance={quality:'dimensioned'|'traced'|'estimated'|'unknown';sourceIds:readonly string[];note:string;uncertaintyM:number|null};
export type LayoutSource={id:string;kind:'marketing-plan'|'architect-plan'|'survey'|'reference'|'synthetic';sha256:string;widthPx:number|null;heightPx:number|null};
export type LayoutPolygon={id:string;polygonXZ:readonly XZ[];sourcePolygonPx:readonly XZ[]|null;provenance:Provenance};
export type LayoutWall={id:string;role:'perimeter'|'partition'|'unknown';referenceLine:'centerline'|'exterior-face'|'interior-face'|'unknown';startXZ:XZ;endXZ:XZ;sourceStartPx:XZ|null;sourceEndPx:XZ|null;thicknessM:number|null;baseY:number|null;topY:number|null;provenance:Provenance};
export type LayoutRoom=LayoutPolygon&{kind:'enclosed'|'functional-zone';floorY:number|null;ceilingY?:number|null};
export type LayoutOpening={id:string;wallId:string;kind:'door'|'window'|'opening'|'unknown';t0:number;t1:number;bottomY:number|null;topY:number|null;connects:readonly [string,string]|null;hinge:'start'|'end'|'unknown';swingRad:number|null;provenance:Provenance};
export type LayoutFixture={id:string;roomId:string;kind:'furniture'|'appliance'|'sanitary'|'decoration'|'light'|'unknown';assetId:string|null;positionXZ:XZ;footprintXZ?:readonly XZ[]|null;sourceFootprintPx?:readonly XZ[]|null;floorOffsetM:number|null;rotYRad:number|null;dimensionsM:readonly [number,number,number]|null;collidable:boolean|null;provenance:Provenance};
export type LayoutUncertainty={id:string;path:string;question:string;blockingStage:'2d'|'3d'|'qa'|'none'};
export interface IndependentLayoutV1 {
 schemaVersion:1;layoutId:string;revision:string;status:'draft'|'accepted2d';
 sources:readonly LayoutSource[];
 frame:{axis:'x-right-z-down-y-up';unit:'m';sourceId:string;originPixel:XZ;metersPerPixel:number;scaleUncertaintyMPerPixel:number|null};
 perimeter:LayoutPolygon;walls:readonly LayoutWall[];rooms:readonly LayoutRoom[];openings:readonly LayoutOpening[];fixtures:readonly LayoutFixture[];uncertainties:readonly LayoutUncertainty[];
}
type R=Record<string,unknown>;
class Invalid extends Error{constructor(readonly path:string,message:string){super(message)}}
const fail=(p:string,m:string):never=>{throw new Invalid(p,m)};
const rec=(v:unknown,p:string,keys:string[],optional:string[]=[]):R=>{
 if(!v||typeof v!=='object'||Array.isArray(v)||![Object.prototype,null].includes(Object.getPrototypeOf(v)))return fail(p,'expected JSON object');
 const r=v as R;
 for(const k of Object.keys(r))if(!keys.includes(k)&&!optional.includes(k))fail(p+'.'+k,'unknown field');
 for(const k of keys)if(!Object.hasOwn(r,k))fail(p+'.'+k,'required field');
 return r;
};
const arr=(v:unknown,p:string,max=512):unknown[]=>Array.isArray(v)&&v.length<=max?v:fail(p,'expected bounded JSON array');
const str=(v:unknown,p:string,max=1024):string=>typeof v==='string'&&v.trim().length>0&&v.length<=max?v:fail(p,'expected nonempty bounded string');
const id=(v:unknown,p:string):string=>{const s=str(v,p,80);return /^[a-z][a-z0-9_-]*$/.test(s)&&s!=='outside'?s:fail(p,'expected stable lower-case semantic ID (outside reserved)')};
const num=(v:unknown,p:string,min=-1000,max=1000):number=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max?v:fail(p,'expected finite bounded number');
const nullable=(v:unknown,p:string,min=-1000,max=1000)=>v===null?null:num(v,p,min,max);
const one=<T extends string>(v:unknown,p:string,a:readonly T[]):T=>typeof v==='string'&&a.includes(v as T)?v as T:fail(p,'expected one of '+a.join(','));
const pair=(v:unknown,p:string,min=-1000,max=1000):XZ=>{const a=arr(v,p,2);if(a.length!==2)fail(p,'expected pair');return [num(a[0],p+'.0',min,max),num(a[1],p+'.1',min,max)]};
const sha=(v:unknown,p:string)=>{const s=str(v,p,64);return /^[a-f0-9]{64}$/.test(s)?s:fail(p,'expected lower-case SHA-256')};
const EPS=1e-7,MAP_TOL=.002;
const same=(a:XZ,b:XZ)=>Math.hypot(a[0]-b[0],a[1]-b[1])<EPS;
const cross=(a:XZ,b:XZ,c:XZ)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function on(a:XZ,b:XZ,p:XZ){return Math.abs(cross(a,b,p))<=EPS&&p[0]>=Math.min(a[0],b[0])-EPS&&p[0]<=Math.max(a[0],b[0])+EPS&&p[1]>=Math.min(a[1],b[1])-EPS&&p[1]<=Math.max(a[1],b[1])+EPS;}
function proper(a:XZ,b:XZ,c:XZ,d:XZ){return cross(a,b,c)*cross(a,b,d)<-EPS*EPS&&cross(c,d,a)*cross(c,d,b)<-EPS*EPS;}
function intersects(a:XZ,b:XZ,c:XZ,d:XZ){return proper(a,b,c,d)||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b);}
const edges=(poly:readonly XZ[])=>poly.map((a,i)=>[a,poly[(i+1)%poly.length]] as const);
export const polygonAreaM2=(poly:readonly XZ[])=>Math.abs(edges(poly).reduce((s,[a,b])=>s+a[0]*b[1]-b[0]*a[1],0))/2;
function inside(p:XZ,poly:readonly XZ[],boundary=true){let state=false;for(const [a,b] of edges(poly)){if(on(a,b,p))return boundary;if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])state=!state;}return state;}
function containedEdge(a:XZ,b:XZ,poly:readonly XZ[]){return inside(a,poly)&&inside(b,poly)&&inside([(a[0]+b[0])/2,(a[1]+b[1])/2],poly)&&!edges(poly).some(([c,d])=>proper(a,b,c,d));}
function polygon(v:unknown,p:string):XZ[]{
 const q=arr(v,p,256).map((x,i)=>pair(x,p+'.'+i));if(q.length<3||polygonAreaM2(q)<.0001)fail(p,'polygon must enclose area');
 const e=edges(q);for(let i=0;i<e.length;i++){const [a,b]=e[i];if(same(a,b))fail(p,'duplicate adjacent point');for(let j=i+1;j<e.length;j++){if(j===i+1||(i===0&&j===e.length-1))continue;if(intersects(a,b,...e[j]))fail(p,'self-intersection or repeated point');}}
 return q;
}
function polygonsOverlap(a:readonly XZ[],b:readonly XZ[]){
 if(a.some(p=>inside(p,b,false))||b.some(p=>inside(p,a,false)))return true;
 if(edges(a).some(([p,q])=>edges(b).some(([r,s])=>proper(p,q,r,s))))return true;
 if(edges(a).some(([p,q])=>inside([(p[0]+q[0])/2,(p[1]+q[1])/2],b,false))||edges(b).some(([p,q])=>inside([(p[0]+q[0])/2,(p[1]+q[1])/2],a,false)))return true;
 return Math.abs(polygonAreaM2(a)-polygonAreaM2(b))<EPS&&a.every(p=>edges(b).some(([q,r])=>on(q,r,p)))&&b.every(p=>edges(a).some(([q,r])=>on(q,r,p)));
}
export type LayoutValidation={ok:true;value:IndependentLayoutV1;areaM2:number}|{ok:false;issues:readonly {path:string;message:string}[]};
/** Strict ingress. Never returns partially validated input or silently fixes geometry. */
export function validateIndependentLayout(input:unknown):LayoutValidation{
 try{
 const r=rec(input,'layout',['schemaVersion','layoutId','revision','status','sources','frame','perimeter','walls','rooms','openings','fixtures','uncertainties']);
 if(r.schemaVersion!==1)fail('layout.schemaVersion','unsupported contract version');
 const layoutId=id(r.layoutId,'layout.layoutId'),revision=id(r.revision,'layout.revision'),status=one(r.status,'layout.status',['draft','accepted2d'] as const);
 const seen=new Set<string>();const unique=(v:unknown,p:string)=>{const k=id(v,p);if(seen.has(k))fail(p,'duplicate ID');seen.add(k);return k};
 const sources=arr(r.sources,'sources',32).map((v,i)=>{const p='sources.'+i,o=rec(v,p,['id','kind','sha256','widthPx','heightPx']);const widthPx=nullable(o.widthPx,p+'.widthPx',1,100000),heightPx=nullable(o.heightPx,p+'.heightPx',1,100000);if((widthPx===null)!==(heightPx===null)||widthPx!==null&&(!Number.isInteger(widthPx)||!Number.isInteger(heightPx)))fail(p,'source pixel dimensions must both be integer or null');return{id:unique(o.id,p+'.id'),kind:one(o.kind,p+'.kind',['marketing-plan','architect-plan','survey','reference','synthetic'] as const),sha256:sha(o.sha256,p+'.sha256'),widthPx,heightPx};});
 const sourceIds=new Set(sources.map(s=>s.id));
 const fr=rec(r.frame,'frame',['axis','unit','sourceId','originPixel','metersPerPixel','scaleUncertaintyMPerPixel']);
 if(fr.axis!=='x-right-z-down-y-up'||fr.unit!=='m')fail('frame','unsupported coordinate frame');
 const sourceId=id(fr.sourceId,'frame.sourceId'),source=sources.find(s=>s.id===sourceId);if(!source||source.widthPx===null||source.heightPx===null)fail('frame.sourceId','calibration requires known source pixel dimensions');
 const originPixel=pair(fr.originPixel,'frame.originPixel',0,100000),metersPerPixel=num(fr.metersPerPixel,'frame.metersPerPixel',.000001,10),scaleUncertaintyMPerPixel=nullable(fr.scaleUncertaintyMPerPixel,'frame.scaleUncertaintyMPerPixel',0,10);
 const frame={axis:'x-right-z-down-y-up' as const,unit:'m' as const,sourceId,originPixel,metersPerPixel,scaleUncertaintyMPerPixel};
 const pixel=(v:unknown,p:string):XZ=>{const xy=pair(v,p,0,100000);if(xy[0]>source!.widthPx!||xy[1]>source!.heightPx!)fail(p,'outside source image extent');return xy};
 pixel(originPixel,'frame.originPixel');
 const mapCheck=(px:XZ,xz:XZ,p:string)=>{if(Math.hypot((px[0]-originPixel[0])*metersPerPixel-xz[0],(px[1]-originPixel[1])*metersPerPixel-xz[1])>MAP_TOL)fail(p,'metric coordinate differs from declared pixel transform by >2mm')};
 const prov=(v:unknown,p:string):Provenance=>{const o=rec(v,p,['quality','sourceIds','note','uncertaintyM']),quality=one(o.quality,p+'.quality',['dimensioned','traced','estimated','unknown'] as const),refs=arr(o.sourceIds,p+'.sourceIds',32).map((x,i)=>id(x,p+'.sourceIds.'+i));if(new Set(refs).size!==refs.length||refs.some(x=>!sourceIds.has(x))||(quality!=='unknown'&&!refs.length))fail(p+'.sourceIds','unknown/duplicate/missing source reference');return{quality,sourceIds:refs,note:str(o.note,p+'.note'),uncertaintyM:nullable(o.uncertaintyM,p+'.uncertaintyM',0,100)}};
 const poly=(o:R,p:string):LayoutPolygon=>{const polygonXZ=polygon(o.polygonXZ,p+'.polygonXZ'),sourcePolygonPx=o.sourcePolygonPx===null?null:arr(o.sourcePolygonPx,p+'.sourcePolygonPx',256).map((v,i)=>pixel(v,p+'.sourcePolygonPx.'+i));if(sourcePolygonPx){if(sourcePolygonPx.length!==polygonXZ.length)fail(p,'source polygon point count mismatch');sourcePolygonPx.forEach((v,i)=>mapCheck(v,polygonXZ[i],p+'.sourcePolygonPx.'+i))}return{id:unique(o.id,p+'.id'),polygonXZ,sourcePolygonPx,provenance:prov(o.provenance,p+'.provenance')}};
 const perimeter=poly(rec(r.perimeter,'perimeter',['id','polygonXZ','sourcePolygonPx','provenance']),'perimeter');if(!perimeter.sourcePolygonPx)fail('perimeter.sourcePolygonPx','perimeter requires trace reference');
 const bound=perimeter.polygonXZ;
 const rooms=arr(r.rooms,'rooms',128).map((v,i)=>{const p='rooms.'+i,o=rec(v,p,['id','polygonXZ','sourcePolygonPx','provenance','kind','floorY'],['ceilingY']),q=poly(o,p);if(edges(q.polygonXZ).some(([a,b])=>!containedEdge(a,b,bound)))fail(p,'room outside perimeter');const floorY=nullable(o.floorY,p+'.floorY',-20,20),ceilingY=o.ceilingY===undefined?null:nullable(o.ceilingY,p+'.ceilingY',-20,20);if(floorY!==null&&ceilingY!==null&&ceilingY<=floorY)fail(p,'ceiling must exceed floor');return{...q,kind:one(o.kind,p+'.kind',['enclosed','functional-zone'] as const),floorY,ceilingY}});
 if(!rooms.length)fail('rooms','at least one actual room or functional zone required');
 for(let i=0;i<rooms.length;i++)for(let j=i+1;j<rooms.length;j++)if(rooms[i].kind==='enclosed'&&rooms[j].kind==='enclosed'&&polygonsOverlap(rooms[i].polygonXZ,rooms[j].polygonXZ))fail('rooms.'+j,'enclosed room overlap');
 const roomIds=new Set(rooms.map(x=>x.id));
 const walls=arr(r.walls,'walls',256).map((v,i)=>{const p='walls.'+i,o=rec(v,p,['id','role','startXZ','endXZ','sourceStartPx','sourceEndPx','thicknessM','baseY','topY','provenance'],['referenceLine']),startXZ=pair(o.startXZ,p+'.startXZ'),endXZ=pair(o.endXZ,p+'.endXZ'),sourceStartPx=o.sourceStartPx===null?null:pixel(o.sourceStartPx,p+'.sourceStartPx'),sourceEndPx=o.sourceEndPx===null?null:pixel(o.sourceEndPx,p+'.sourceEndPx'),role=one(o.role,p+'.role',['perimeter','partition','unknown'] as const);if(same(startXZ,endXZ)||!containedEdge(startXZ,endXZ,bound))fail(p,'degenerate or outside perimeter');if(role==='perimeter'&&!edges(bound).some(([a,b])=>on(a,b,startXZ)&&on(a,b,endXZ)))fail(p,'perimeter wall must follow a traced perimeter edge');if((sourceStartPx===null)!==(sourceEndPx===null))fail(p,'both source endpoints required or both null');if(sourceStartPx&&sourceEndPx){mapCheck(sourceStartPx,startXZ,p+'.sourceStartPx');mapCheck(sourceEndPx,endXZ,p+'.sourceEndPx')}const baseY=nullable(o.baseY,p+'.baseY',-20,20),topY=nullable(o.topY,p+'.topY',-20,20);if(baseY!==null&&topY!==null&&topY<=baseY)fail(p,'wall top must exceed base');return{id:unique(o.id,p+'.id'),role,referenceLine:o.referenceLine===undefined?'unknown' as const:one(o.referenceLine,p+'.referenceLine',['centerline','exterior-face','interior-face','unknown'] as const),startXZ,endXZ,sourceStartPx,sourceEndPx,thicknessM:nullable(o.thicknessM,p+'.thicknessM',.001,2),baseY,topY,provenance:prov(o.provenance,p+'.provenance')}});
 const wallById=new Map(walls.map(x=>[x.id,x]));
 const openings=arr(r.openings,'openings',512).map((v,i)=>{const p='openings.'+i,o=rec(v,p,['id','wallId','kind','t0','t1','bottomY','topY','connects','hinge','swingRad','provenance']),wallId=id(o.wallId,p+'.wallId'),w=wallById.get(wallId);if(!w)fail(p+'.wallId','unknown wall');const t0=num(o.t0,p+'.t0',0,1),t1=num(o.t1,p+'.t1',0,1);if(t1<=t0)fail(p,'opening must have positive width');const bottomY=nullable(o.bottomY,p+'.bottomY',-20,20),topY=nullable(o.topY,p+'.topY',-20,20);if(bottomY!==null&&topY!==null&&bottomY>=topY||bottomY!==null&&w!.baseY!==null&&bottomY<w!.baseY||topY!==null&&w!.topY!==null&&topY>w!.topY)fail(p,'opening vertical span exceeds wall');let connects:readonly [string,string]|null=null;if(o.connects!==null){const a=arr(o.connects,p+'.connects',2);if(a.length!==2||typeof a[0]!=='string'||typeof a[1]!=='string'||!roomIds.has(a[0])||!(a[1]==='outside'||roomIds.has(a[1]))||a[0]===a[1])fail(p+'.connects','invalid room/outside linkage');if(a[1]==='outside'&&w!.role!=='perimeter')fail(p+'.connects','outside link requires perimeter wall');connects=[a[0] as string,a[1] as string]};const kind=one(o.kind,p+'.kind',['door','window','opening','unknown'] as const),hinge=one(o.hinge,p+'.hinge',['start','end','unknown'] as const),swingRad=nullable(o.swingRad,p+'.swingRad',-Math.PI,Math.PI);if(kind!=='door'&&(hinge!=='unknown'||swingRad!==null)||swingRad===0||swingRad!==null&&hinge==='unknown')fail(p,'invalid door swing semantics');return{id:unique(o.id,p+'.id'),wallId,kind,t0,t1,bottomY,topY,connects,hinge,swingRad,provenance:prov(o.provenance,p+'.provenance')}});
 for(let i=0;i<openings.length;i++)for(let j=i+1;j<openings.length;j++)if(openings[i].wallId===openings[j].wallId&&Math.min(openings[i].t1,openings[j].t1)-Math.max(openings[i].t0,openings[j].t0)>EPS)fail('openings.'+j,'overlapping openings on same wall');
 const fixtures=arr(r.fixtures,'fixtures',256).map((v,i)=>{const p='fixtures.'+i,o=rec(v,p,['id','roomId','kind','assetId','positionXZ','floorOffsetM','rotYRad','dimensionsM','collidable','provenance'],['footprintXZ','sourceFootprintPx']),roomId=id(o.roomId,p+'.roomId'),room=rooms.find(x=>x.id===roomId),positionXZ=pair(o.positionXZ,p+'.positionXZ');if(!room||!inside(positionXZ,room.polygonXZ))fail(p,'fixture center outside declared room');const footprintXZ=o.footprintXZ===undefined||o.footprintXZ===null?null:polygon(o.footprintXZ,p+'.footprintXZ'),sourceFootprintPx=o.sourceFootprintPx===undefined||o.sourceFootprintPx===null?null:arr(o.sourceFootprintPx,p+'.sourceFootprintPx',256).map((v,i)=>pixel(v,p+'.sourceFootprintPx.'+i));if(footprintXZ&&(edges(footprintXZ).some(([a,b])=>!containedEdge(a,b,bound))||!inside(positionXZ,footprintXZ)))fail(p,'fixture footprint outside shell or anchor');if(sourceFootprintPx){if(!footprintXZ||footprintXZ.length!==sourceFootprintPx.length)fail(p,'source footprint point count mismatch');sourceFootprintPx.forEach((v,i)=>mapCheck(v,footprintXZ![i],p+'.sourceFootprintPx.'+i))}let dimensionsM:readonly [number,number,number]|null=null;if(o.dimensionsM!==null){const a=arr(o.dimensionsM,p+'.dimensionsM',3);if(a.length!==3)fail(p+'.dimensionsM','expected width/height/depth');dimensionsM=[num(a[0],p+'.dimensionsM.0',.001,20),num(a[1],p+'.dimensionsM.1',.001,20),num(a[2],p+'.dimensionsM.2',.001,20)]}if(o.collidable!==null&&typeof o.collidable!=='boolean')fail(p+'.collidable','expected boolean or null');return{id:unique(o.id,p+'.id'),roomId,kind:one(o.kind,p+'.kind',['furniture','appliance','sanitary','decoration','light','unknown'] as const),assetId:o.assetId===null?null:id(o.assetId,p+'.assetId'),positionXZ,footprintXZ,sourceFootprintPx,floorOffsetM:nullable(o.floorOffsetM,p+'.floorOffsetM',-2,20),rotYRad:nullable(o.rotYRad,p+'.rotYRad',-Math.PI*2,Math.PI*2),dimensionsM,collidable:o.collidable as boolean|null,provenance:prov(o.provenance,p+'.provenance')}});
 const uncertainties=arr(r.uncertainties,'uncertainties',256).map((v,i)=>{const p='uncertainties.'+i,o=rec(v,p,['id','path','question','blockingStage']);return{id:unique(o.id,p+'.id'),path:str(o.path,p+'.path',256),question:str(o.question,p+'.question'),blockingStage:one(o.blockingStage,p+'.blockingStage',['2d','3d','qa','none'] as const)}});
 if(status==='accepted2d'&&uncertainties.some(x=>x.blockingStage==='2d'))fail('uncertainties','2D blocker unresolved');
 return{ok:true,value:{schemaVersion:1,layoutId,revision,status,sources,frame,perimeter,walls,rooms,openings,fixtures,uncertainties},areaM2:polygonAreaM2(bound)};
 }catch(e){return{ok:false,issues:[{path:e instanceof Invalid?e.path:'layout',message:e instanceof Invalid?e.message:'invalid JSON input'}]}}
}
export function parseIndependentLayout(json:string):LayoutValidation{if(typeof json!=='string'||json.length>1_000_000)return{ok:false,issues:[{path:'layout',message:'bounded JSON input required'}]};try{return validateIndependentLayout(JSON.parse(json))}catch{return{ok:false,issues:[{path:'layout',message:'invalid JSON'}]}}}
