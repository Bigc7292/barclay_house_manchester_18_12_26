import {useCanonicalExterior} from './canonicalRoute';
import { BARCLAY_FOOTPRINT_XZ, BARCLAY_ORIGIN, localXZToLatLng } from '../data/barclayGeo';


// Legacy Building fallback/fixtures only. Native Maps uses a renderer-compatible material-only derivative.
export const nativeProjectAsset = '/hybrid/project-side-rear-geometry-v4.glb';
// Versioned prior parity bake of Building 71484c1; explicit nativeCombinedReview=0
// or malformed/conflicting overrides restore it. ?canonicalOriginal retains legacy.
export const canonicalNativeProjectAsset = '/hybrid/canonical-review/native-scene-v3-packed-71484c1.glb';
export const geometryReviewAsset = {path:'/hybrid/canonical-review/native-scene-v3-geometry-noon-review-2d845743de30.glb',bytes:34282648,rangeBytes:425984 as const} as const;
export const geometryReviewIntegrity={sha256:'2d845743de3059a1a1f54c48351f9d4452b5010b278ab434a8b4e7de88db01f1',rangeSha256:'6eb6fca02acbaab8aba73a35543ac82ac4555540d005e2c9c4d29f2c72b10c9b',bytes:34282648} as const;
export const frontProtectedAsset={path:'/hybrid/canonical-review/native-scene-v3-geometry-front-protected-2e782e6ce0cb.glb',bytes:34282640,rangeBytes:425984 as const} as const;
export const frontProtectedIntegrity={sha256:'2e782e6ce0cbeb795c7e7230d287488ccf4aefa8aa2ca2027087b7a5bc6b52b6',rangeSha256:'601f6f56a54d29df70adda469c1bb08b76047316cbd04f58df9f22da3386fedb',bytes:34282640} as const;
export const sideRearNativeAsset={path:'/hybrid/canonical-review/native-scene-v3-approved-side-rear-de38ef62b3d2.glb',bytes:34290216,rangeBytes:425984 as const} as const;
// Separate plain GLB URL, generated from exactly the same SHA-locked bytes. The
// review cache header applies only to this alias, never to ordinary =3.
export const sideRearNativeCacheAsset={...sideRearNativeAsset,path:'/hybrid/canonical-review/native-scene-v3-approved-side-rear-cache-review-de38ef62b3d2.glb'} as const;
export function isSideRearNativeAssetPath(path:string){return path===sideRearNativeAsset.path||path===sideRearNativeCacheAsset.path;}
export const sideRearNativeIntegrity={sha256:'de38ef62b3d23a52389722be90d3f02f4a9fd341e74a8d01a5f3fd56906c4f26',rangeSha256:'c667d62930f2dfbf01fecc3288845a816b9f5edf18eb2143714587f272c677e7',bytes:34290216} as const;
export function canonicalNativeAssetForSearch(search:string){
  const q=new URLSearchParams(search),flags=q.getAll('nativeCombinedReview'),cache=q.getAll('nativeCacheReview');
  const selectedApproved=cache.length===1&&cache[0]==='1'?sideRearNativeCacheAsset:sideRearNativeAsset;
  // Actual matched native desktop/mobile review passed for =3. Ordinary canonical
  // Maps now selects that immutable asset. All prior explicit reviews are retained.
  if(useCanonicalExterior(search)&&flags.length===0&&!q.has('nativeWestReview'))return selectedApproved;
  if(useCanonicalExterior(search)&&flags.length===1&&!q.has('nativeWestReview')){
    if(flags[0]==='1')return geometryReviewAsset;
    if(flags[0]==='2')return frontProtectedAsset;
    if(flags[0]==='3')return selectedApproved;
  }
  return useCanonicalExterior(search) ? {path:canonicalNativeProjectAsset,bytes:22517428,rangeBytes:196608 as const} : {path:nativeProjectAsset,bytes:20245304,rangeBytes:131072 as const};
}
export const nativeAsset = '/hybrid/heritage-depth.glb';
export const footprint = BARCLAY_FOOTPRINT_XZ.map(([x,z])=>{
  const {lat,lng}=localXZToLatLng(x,z);
  return {lat,lng};
});
export const anchor = {lat: BARCLAY_ORIGIN.lat, lng: BARCLAY_ORIGIN.lng};
// Convert the project axes (east, up, south) to the map axes (east, north, up).
// Google tilt is clockwise, so 270° is the +90° right-handed X rotation.
// Keep this on the map model only, not in the shared glTF.
export const mapModelOrientation = {heading: 0, tilt: 270, roll: 0} as const;
type NativeLibrary = Pick<google.maps.Maps3DLibrary,'FlattenerElement'|'Model3DElement'|'Polygon3DElement'>;

// Preview display mask relative to the existing west wall. These offsets
// are mask margins, not measurements of the hoist. Leave the main ring intact.
export function yardPath(trial:string|null){
  if(trial==='clean'||trial==='corner') return yardRing([
    [-21.7,-15.1],[-21.7,-16.48],[-23.88,-16.12],[-24.2,-15.24],
    [-29.25,-15.02],[-29.25,-3.1],[-27.3,-0.55],[-23,-0.55]
  ]);
  if(trial!=='middle') return [];
  const width=2.8;
  const [x,z]=BARCLAY_FOOTPRINT_XZ[12];
  const [endX,endZ]=BARCLAY_FOOTPRINT_XZ[0];
  return [[0.32,-0.18],[0.32,width],[6.6,width],[7,3.2],[15,3.2],[15,-0.18]].map(([along,out])=>{
    const {lat,lng}=localXZToLatLng(x+along*(endX-x)/(endZ-z)-out,z+along);
    return {lat,lng};
  });
}

function yardRing(points:[number,number][]){
  return points.map(([x,z])=>{
    const {lat,lng}=localXZToLatLng(x,z);
    return {lat,lng};
  });
}

/** Test a separate convex flattener without expanding the mapped building envelope. */
export function northInteriorPath(trial:string|null) {
  if(trial!=='inside') return [];
  // OSM 100646649: exact north segment; the trial inset runs south, not toward the towpath.
  const [westX,westZ]=BARCLAY_FOOTPRINT_XZ[10];
  const [eastX,eastZ]=BARCLAY_FOOTPRINT_XZ[9];
  const inset=2; // Diagnostic width only; does not describe a measured structure.
  return yardRing([[westX,westZ],[eastX,eastZ],[eastX,eastZ+inset],[westX,westZ+inset]]);
}
// Bounded rear seam clearance, separate from the footprint and yard. Tested
// against the native renderer (192, 180, 166 and 213 degree views). Widths
// are display offsets, not surveyed boundaries; the towpath is not flattened.
export function rearSeamPaths(){
  const paths: ReturnType<typeof yardRing>[]=[];
  for(const i of [9,10]){
    const [x,z]=BARCLAY_FOOTPRINT_XZ[i],[xx,zz]=BARCLAY_FOOTPRINT_XZ[i+1];
    const dx=xx-x,dz=zz-z,len=Math.hypot(dx,dz),tx=dx/len,tz=dz/len,nx=-tz,nz=tx;
    const p=(s:number,o:number):[number,number]=>[x+s*tx+o*nx,z+s*tz+o*nz];
    paths.push(yardRing([p(.38,-1.2),p(len-.38,-1.2),p(len-.38,.55),p(.38,.55)]));
  }
  for(const i of [9,11,10]){
    const [x,z]=BARCLAY_FOOTPRINT_XZ[i];
    paths.push(yardRing(Array.from({length:8},(_,j)=>[x+.48*Math.cos(j*Math.PI/4),z+.48*Math.sin(j*Math.PI/4)])));
  }
  // The last 2 m of the east flank meets the rear at vertex 9. Keep this
  // small terminal strip distinct from the service passage / access recess.
  const [x,z]=BARCLAY_FOOTPRINT_XZ[8],[xx,zz]=BARCLAY_FOOTPRINT_XZ[9];
  const dx=xx-x,dz=zz-z,len=Math.hypot(dx,dz),tx=dx/len,tz=dz/len,nx=-tz,nz=tx;
  const p=(s:number,o:number):[number,number]=>[x+s*tx+o*nx,z+s*tz+o*nz];
  paths.push(yardRing([p(len-2,-1),p(len,-1),p(len,.55),p(len-2,.55)]));
  return paths;
}

// Optional, incomplete western yard rear-wall diagnostic, not a released
// removal. OSM 100646688 and 449235693 bound this strip: retain a 0.40m
// margin south of the mapped towpath centreline and >1m from west end.
export function westRearWallTrialPaths(){
  const south=(x:number)=>-15.48+(x+23.24)*(-15.8+15.48)/(-36.7+23.24)+.45;
  const north=(x:number)=>-16.96+(x+22.88)*(-17.24+16.96)/(-35.43+22.88)+.40;
  return [[-24.2,-28.2],[-28,-31.9],[-31.7,-35.65]].map(([l,r])=>
    yardRing([[l,south(l)],[r,south(r)],[r,north(r)],[l,north(l)]]));
}

// Source-derived display margin for the short curved east/front return only.
// Existing east wall ring stops at z=9.46; the building footprint ends z=12.94.
// Do not extend south beyond the footprint into the street or toward the
// adjacent tower. This is a bounded trial, not a measurement of provider mesh.
export function eastFrontSeamPath(){
  return yardRing([[12.45,9.05],[14.26,9.05],[14.26,12.94],[12.45,12.94]]);
}
export function eastFrontSeamRequested(search:string){
  const q=new URLSearchParams(search),raw=search.replace(/^\?/,'').split('&'),k='eastFrontSeamReview';
  const flags=q.getAll(k),models=q.getAll('model');
  if(q.getAll('space').length!==1||q.get('space')!=='map3d'||models.length>1||(models.length===1&&models[0]!=='project')||!isSideRearNativeAssetPath(canonicalNativeAssetForSearch(search).path))return false;
  // Matched actual native gate passed. Normal approved project uses the seam;
  // explicit 0, malformed or duplicate flags retain the original 14 masks.
  return flags.length===0||(flags.length===1&&flags[0]==='1'&&raw.includes(k+'=1'));
}
// Keep clear of the apartment block, canal towpath and street gate.
export function yardEdges(){
  return yardRing([[-36.15,-14.8],[-32.15,-14.8],[-32.15,5.4],
    [-24.65,5.4],[-24.65,8.95],[-37.45,8.95],[-36.45,-8.9]]);
}

// Illustrative paving, clipped inside the service yard. No imagery sampled.
function paving(lib:NativeLibrary){
  if(!lib.Polygon3DElement) return [];
  const panels=[];
  const edges=[0,0.095,0.36,0.68,1];
  const shades=['#665f57ff','#8c8276fe','#a39788ee','#a79c8efe'];
  const point=(u:number,v:number):[number,number]=>{
    const right=-23.26-1.32*v;
    const left=-36.1-1.3*v;
    return [right+(left-right)*u,-15.17+0.34*u+(24.08-0.46*u)*v];
  };
  for(let i=0;i<4;i++){
    const a=edges[i], b=edges[i+1];
    panels.push(new lib.Polygon3DElement({
      altitudeMode:'CLAMP_TO_GROUND',fillColor:shades[i],strokeWidth:0,strokeColor:'#00000000',
      outerCoordinates:yardRing([point(a,0),point(b,0),point(b,1),point(a,1)]),
      drawsOccludedSegments:false
    }));
  }
  return panels;
}

// The original map stays in place until local asset validation succeeds.
// No provider data is read back, traced, exported or stored.
export function attachReplacement(map: HTMLElement, lib: NativeLibrary, url:string, failed:()=>void,trial:string|null=null,northTrial:string|null=null,east=false,rearSeam=false,westRear=false,eastFrontSeam=false) {
  if (!lib?.FlattenerElement || !lib.Model3DElement) throw Error('Native 3D unavailable');
  const model=new lib.Model3DElement({src:url,position:anchor,altitudeMode:'CLAMP_TO_GROUND',orientation:mapModelOrientation,scale:1});
  const zone=new lib.FlattenerElement({path:footprint});
  const path=yardPath(trial);
  const rings=path.length?[path]:[];
  if(trial==='clean') rings.push(yardEdges());
  // north=full tests both rear sections as separate convex rings.
  // Keep the shared edge at vertex 10 and all clearance on the building side.
  const north=northInteriorPath(northTrial==='full'?'inside':northTrial);
  if(north.length) rings.push(north);
  if(northTrial==='full'){
    const [x,z]=BARCLAY_FOOTPRINT_XZ[11];
    const [u,v]=BARCLAY_FOOTPRINT_XZ[10];
    rings.push(yardRing([[x,z],[u,v],[u,v+2],[x,z+2]]));
  }
  if(rearSeam && northTrial==='full'){
    rings.push(...rearSeamPaths());
    if(westRear && trial==='clean')rings.push(...westRearWallTrialPaths());
  }
  // Display clearance only. Follow the two east wall segments separately
  // so the recessed access between them stays outside the masks.
  if(east && trial==='clean'){
    for(const [i,start,end,width] of [[9,0.45,18.85,0.85],[6,0.12,8.15,2.15]]){
      const [x,z]=BARCLAY_FOOTPRINT_XZ[i];
      const [u,v]=BARCLAY_FOOTPRINT_XZ[i===9?8:5];
      const slope=(u-x)/(v-z);
      const point=(d:number,w:number):[number,number]=>[x+d*slope+w,z+d];
      rings.push(yardRing([point(start,-0.25),point(start,width),point(end,width),point(end,-0.25)]));
    }
  }
  // One narrowly bounded front-return seam, independent of existing east masks.
  if(east && trial==='clean' && eastFrontSeam) rings.push(eastFrontSeamPath());
  // Outside the access recess, follow the continuation of the long wall.
  const tip=yardRing([[12.42,-3.2],[14.62,-3.2],[18.64,4.6],[16.44,4.6]]);
  if(east && trial==='clean') rings.push(tip);
  const elements=[model,zone,...rings.map(path=>new lib.FlattenerElement({path})),
    ...(trial==='clean'?paving(lib):[])];
  if(east && trial==='clean' && lib.Polygon3DElement){
    // Cover residual ground imagery only along the short street return.
    // Ground only across the gap. Keep raised access features intact.
    const cover=yardRing([[12.42,-3.2],[14.62,-3.2],[18.64,4.6],[17.4,6.9],[13.25,6.9],[11,1.46],[13.6,-1.22]]);
    for(const outline of [cover,yardRing([[8.64,1.46],[10.8,1.46],[14.9,9.42],[12.75,9.42]])]) elements.push(new lib.Polygon3DElement({
      altitudeMode:'CLAMP_TO_GROUND',fillColor:'#736656f7',strokeWidth:0,strokeColor:'#00000000',
      outerCoordinates:outline,
      drawsOccludedSegments:false
    }));
  }
  let active=true;
  function detach(){
    if(!active) return;
    active=false;
    for(const el of elements){
      el.removeEventListener('gmp-error',rollback);
      el.removeEventListener('error',rollback);
      el.remove();
    }
  }
  function rollback(){ if(active){detach();failed();} }
  for(const el of elements){
    el.addEventListener('gmp-error',rollback);
    el.addEventListener('error',rollback);
  }
  try {map.append(...elements);} catch(err){detach();throw err;}
  return detach;
}

function assertNativeAssetMetadata(buffer:ArrayBuffer, totalLength:number){
  const view=new DataView(buffer);
  if(buffer.byteLength<20 || view.getUint32(0,true)!==0x46546c67 ||
    view.getUint32(4,true)!==2 || view.getUint32(8,true)!==totalLength ||
    view.getUint32(16,true)!==0x4e4f534a) throw Error('Invalid GLB');
  const jsonLength=view.getUint32(12,true);
  const binOffset=20+jsonLength;
  if(jsonLength%4 || binOffset+8>buffer.byteLength || view.getUint32(binOffset+4,true)!==0x004e4942 ||
    binOffset+8+view.getUint32(binOffset,true)!==totalLength) throw Error('Invalid GLB chunk layout');
  const spec=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,jsonLength)));
  if(spec.extensionsRequired?.length || spec.extensionsUsed?.length || !spec.meshes?.length ||
    [...(spec.buffers??[]),...(spec.images??[])].some(item=>item.uri)) throw Error('Expected local core glTF');
}


export function assertNativeAsset(buffer:ArrayBuffer){
  assertNativeAssetMetadata(buffer,buffer.byteLength);
}

// The native API loads the binary itself. Read only the GLB JSON and BIN header first
// on servers that support byte ranges, and use the old full check everywhere else.
type NativeIdentity={sha256:string;rangeSha256:string;bytes:number};
async function assertIdentity(bytes:ArrayBuffer,expected:string){
  const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  if(actual!==expected)throw Error('Native review digest mismatch');
}
export async function preflightNativeAsset(url:string, signal:AbortSignal,rangeBytes:131072|196608|425984=131072,identity?:NativeIdentity){
  const lastByte=rangeBytes-1;
  const response=await fetch(url,{signal,headers:{Range:'bytes=0-'+lastByte}});
  if(response.status===200){
    const bytes=await response.arrayBuffer();
    assertNativeAsset(bytes);
    if(identity){if(bytes.byteLength!==identity.bytes)throw Error('Native review length mismatch');await assertIdentity(bytes,identity.sha256);}
    return bytes.byteLength;
  }
  if(response.status===206){
    const range=/^bytes 0-(\d+)\/(\d+)$/.exec(response.headers.get('Content-Range')??'');
    if(range){
      const end=Number(range[1]), total=Number(range[2]);
      if(Number.isSafeInteger(total) && end===Math.min(lastByte,total-1)){
        const bytes=await response.arrayBuffer();
        signal.throwIfAborted();
        if(bytes.byteLength===end+1){
          try{
            assertNativeAssetMetadata(bytes,total);
            if(identity){if(total!==identity.bytes)throw Error('Native review length mismatch');await assertIdentity(bytes,identity.rangeSha256);}
            return total;
          }catch{
            // Incomplete JSON or invalid range response: use the full check below.
          }
        }
      }
    }
    if(!response.bodyUsed) await response.body?.cancel();
  }else if(response.status!==416){
    throw Error('Model unavailable');
  }

  signal.throwIfAborted();
  const full=await fetch(url,{signal,cache:'reload'});
  if(full.status!==200) throw Error('Model unavailable');
  const bytes=await full.arrayBuffer();
  assertNativeAsset(bytes);
  if(identity){if(bytes.byteLength!==identity.bytes)throw Error('Native review length mismatch');await assertIdentity(bytes,identity.sha256);}
  return bytes.byteLength;
}

// Only the immutable, visually accepted =3 asset is eligible for an early
// bounded probe. No full-body speculative request, no new SDK or city fetch.
// A rejected/aborted probe returns undefined and the existing normal preflight
// remains authoritative in NativeBuilding after actual map mount.
export async function probeSideRearNativeRangeOnly(url:string,signal:AbortSignal):Promise<number|undefined>{
  const {bytes,rangeSha256}=sideRearNativeIntegrity,range=sideRearNativeAsset.rangeBytes;
  try{
    signal.throwIfAborted();
    const response=await fetch(url,{signal,headers:{Range:'bytes=0-'+(range-1)}});
    if(response.status!==206||response.headers.get('Content-Range')!==`bytes 0-${range-1}/${bytes}`||!response.body){
      await response.body?.cancel();return;
    }
    // Bound actual decoded bytes even if an unexpected server sends a larger
    // body under an otherwise correct Content-Range header.
    const reader=response.body.getReader(),out=new Uint8Array(range);let count=0;
    try{
      for(;;){
        signal.throwIfAborted();const part=await reader.read();
        if(part.done)break;
        if(count+part.value.byteLength>range){await reader.cancel();return;}
        out.set(part.value,count);count+=part.value.byteLength;
      }
    }finally{reader.releaseLock();}
    signal.throwIfAborted();if(count!==range)return;
    assertNativeAssetMetadata(out.buffer,bytes);await assertIdentity(out.buffer,rangeSha256);
    signal.throwIfAborted();return bytes;
  }catch{return;}
}
