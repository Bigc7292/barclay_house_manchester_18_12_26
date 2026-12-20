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
type NativeLibrary = Pick<google.maps.Maps3DLibrary,'FlattenerElement'|'Model3DElement'>;

// The original map stays in place until local asset validation succeeds.
// No provider data is read back, traced, exported or stored.
export function attachReplacement(map: HTMLElement, lib: NativeLibrary, url:string, failed:()=>void) {
  if (!lib?.FlattenerElement || !lib.Model3DElement) throw Error('Native 3D unavailable');
  const model=new lib.Model3DElement({src:url,position:anchor,altitudeMode:'CLAMP_TO_GROUND',orientation:mapModelOrientation,scale:1});
  const zone=new lib.FlattenerElement({path:footprint});
  let active=true;
  function detach(){
    if(!active) return;
    active=false;
    for(const el of [model,zone]){
      el.removeEventListener('gmp-error',rollback);
      el.removeEventListener('error',rollback);
      el.remove();
    }
  }
  function rollback(){ if(active){detach();failed();} }
  for(const el of [model,zone]){
    el.addEventListener('gmp-error',rollback);
    el.addEventListener('error',rollback);
  }
  try {map.append(model,zone);} catch(err){detach();throw err;}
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
