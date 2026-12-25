/** Opt-in-only bounded experiment. Byte requests move; render/parse gates do not. */
export function buildingEarlyReleaseRequested(search:string, device:{width:number;coarse:boolean;visible:boolean;saveData:boolean}) {
  const p=new URLSearchParams(search), flags=p.getAll('buildingEarlyRelease');
  return flags.length===1&&flags[0]==='1'&&!p.has('canonicalOriginal')&&
    device.width>=900&&!device.coarse&&device.visible&&!device.saveData;
}
export type ExteriorReleaseBytes=readonly [ArrayBuffer,ArrayBuffer,ArrayBuffer];
/** One fan-out per mount. Attach passive rejection immediately because a later
 * renderer setup step may fail before the regular consumer is attached. */
export function startExteriorReleaseBytes(loads:readonly [()=>Promise<ArrayBuffer>,()=>Promise<ArrayBuffer>,()=>Promise<ArrayBuffer>]):Promise<ExteriorReleaseBytes> {
  const invoke=(load:()=>Promise<ArrayBuffer>)=>{try{return load();}catch(error){return Promise.reject(error);}};
  const pending:Promise<ExteriorReleaseBytes>=Promise.all([invoke(loads[0]),invoke(loads[1]),invoke(loads[2])]);
  void pending.catch(()=>{});
  return pending;
}
