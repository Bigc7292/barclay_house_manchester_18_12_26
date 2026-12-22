/** A per-tab hint; it never claims a GPU cache hit or changes the rendered scene. */
const key='bh.exterior.shader-warmup.v3';
let completedInMemory=false;
function browserStorage(){try{return typeof window==='undefined'?undefined:window.sessionStorage;}catch{return undefined;}}
export function shouldPrewarmExteriorShaders(storage=browserStorage()){
  if(completedInMemory)return false;
  try{return storage?.getItem(key)!=='1';}catch{return true;}
}
export function recordExteriorDraw(storage=browserStorage()){
  completedInMemory=true;
  try{storage?.setItem(key,'1');}catch{/* optional hint, not required to draw */}
}
