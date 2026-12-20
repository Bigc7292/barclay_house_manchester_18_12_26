import { BARCLAY_FOOTPRINT_XZ, BARCLAY_ORIGIN, localXZToLatLng } from '../data/barclayGeo';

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

// Keep clear of the apartment block, canal towpath and street gate.
export function yardEdges(){
  return yardRing([[-37.3,-14.8],[-32.15,-14.8],[-32.15,5.4],
    [-24.65,5.4],[-24.65,8.95],[-38.65,8.95],[-37.55,-8.9]]);
}

// Illustrative paving, clipped inside the service yard. No imagery sampled.
function paving(lib:NativeLibrary){
  if(!lib.Polygon3DElement) return [];
  const panels=[];
  const edges=[0,0.095,0.36,0.68,1];
  const shades=['#665f57ff','#8c8276fe','#a39788ee','#a79c8efe'];
  const point=(u:number,v:number):[number,number]=>{
    const right=-23.26-1.32*v;
    const left=-37.22-1.36*v;
    return [right+(left-right)*u,-15.17+0.34*u+(24.08-0.46*u)*v];
  };
  for(let i=0;i<4;i++) for(let row=0;row<5;row++){
    const a=edges[i], b=edges[i+1], c=row/5, d=(row+1)/5;
    panels.push(new lib.Polygon3DElement({
      altitudeMode:'CLAMP_TO_GROUND',fillColor:shades[i],strokeWidth:1,strokeColor:'#453d352b',
      outerCoordinates:yardRing([point(a,c),point(b,c),point(b,d),point(a,d)]),
      drawsOccludedSegments:false
    }));
  }
  return panels;
}

// The original map stays in place until local asset validation succeeds.
// No provider data is read back, traced, exported or stored.
export function attachReplacement(map: HTMLElement, lib: NativeLibrary, url:string, failed:()=>void,trial:string|null=null) {
  if (!lib?.FlattenerElement || !lib.Model3DElement) throw Error('Native 3D unavailable');
  const model=new lib.Model3DElement({src:url,position:anchor,altitudeMode:'CLAMP_TO_GROUND',orientation:mapModelOrientation,scale:1});
  const zone=new lib.FlattenerElement({path:footprint});
  const path=yardPath(trial);
  const rings=path.length?[path]:[];
  if(trial==='clean') rings.push(yardEdges());
  const elements=[model,zone,...rings.map(path=>new lib.FlattenerElement({path})),
    ...(trial==='clean'?paving(lib):[])];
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

export function assertNativeAsset(buffer:ArrayBuffer){
  const view=new DataView(buffer);
  if(buffer.byteLength<20 || view.getUint32(0,true)!==0x46546c67 ||
    view.getUint32(4,true)!==2 || view.getUint32(8,true)!==buffer.byteLength ||
    view.getUint32(16,true)!==0x4e4f534a) throw Error('Invalid GLB');
  const spec=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,view.getUint32(12,true))));
  if(spec.extensionsRequired?.length || spec.extensionsUsed?.length || !spec.meshes?.length ||
    [...(spec.buffers??[]),...(spec.images??[])].some(item=>item.uri)) throw Error('Expected local core glTF');
}
