// Conservative broad-phase certificate for a rigid, nonrotating translation.
// AABB overlap is not a triangle/volume collision; it is an explicit HOLD for
// narrow-phase inspection. Geometric mounts/contacts require separately recorded exemptions.
const validate=(b,label)=>{
 if(!Array.isArray(b)||b.length!==2||!b.every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite))||b[0].some((x,i)=>x>b[1][i]))throw Error('Invalid '+label);
};
export function linearTranslationSweep(staticBox,movingBox,delta,padding=0){
 validate(staticBox,'static bounds');validate(movingBox,'moving bounds');
 if(!Array.isArray(delta)||delta.length!==3||!delta.every(Number.isFinite)||!Number.isFinite(padding)||padding<0)throw Error('Invalid finite translation/padding');
 let enter=0,exit=1;const intervals=[];
 for(let axis=0;axis<3;axis++){
  const [a,b]=[staticBox[0][axis]-movingBox[1][axis]-padding,staticBox[1][axis]-movingBox[0][axis]+padding],v=delta[axis];
  if(v===0){
   if(a>0||b<0)return {status:'CLEAR_AABB_SWEEP',reason:'separation axis constant',axis,intervals};
   intervals.push({axis,enter:null,exit:null});
  }else{
   const x=a/v,y=b/v,lo=Math.min(x,y),hi=Math.max(x,y);
   intervals.push({axis,enter:lo,exit:hi});
   enter=Math.max(enter,lo);exit=Math.min(exit,hi);
   if(enter>exit)return {status:'CLEAR_AABB_SWEEP',reason:'no simultaneous overlap interval',intervals};
  }
 }
 return {status:'HOLD_NARROW_PHASE',reason:'possible overlap; exact emitted meshes must be checked, not assumed collision',interval:[enter,exit],intervals};
}
export function checkSameOwnerTranslation({moving,stationary,delta,padding=0,approvedMounts=[]}){
 if(!Array.isArray(moving)||!Array.isArray(stationary)||!Array.isArray(approvedMounts))throw Error('Bad component lists');
 const ids=new Set;
 for(const x of [...moving,...stationary]){if(typeof x.id!=='string'||!x.id||ids.has(x.id)||typeof x.owner!=='string'||!x.owner)throw Error('Invalid component identity');ids.add(x.id);validate(x.box,x.id)}
 const exemptions=new Map;
 for(const x of approvedMounts){
  if(typeof x.movingId!=='string'||typeof x.staticId!=='string'||typeof x.reason!=='string'||!x.reason.trim()||typeof x.sourceReceipt!=='string'||!x.sourceReceipt.trim())throw Error('Mount exemption requires explicit evidence');
  if(!moving.some(m=>m.id===x.movingId)||!stationary.some(s=>s.id===x.staticId))throw Error('Unknown mount pair');
  const k=x.movingId+'\0'+x.staticId;if(exemptions.has(k))throw Error('Duplicate mount exemption');exemptions.set(k,x);
 }
 const pairs=[];
 for(const m of moving)for(const s of stationary){if(m.owner!==s.owner)continue;const proof=linearTranslationSweep(s.box,m.box,delta,padding),approved=exemptions.get(m.id+'\0'+s.id);pairs.push({movingId:m.id,staticId:s.id,owner:m.owner,proof,approvedMount:approved??null,status:proof.status==='CLEAR_AABB_SWEEP'?'CLEAR':approved?'DECLARED_MOUNT_REQUIRES_REVIEW':'HOLD'})}
 return {scope:'Same-owner translation only; no exemption for generic owner identity. Declared mounts are not certified automatically. Rotation needs separate continuous sweep.',pairs,passed:pairs.length>0&&pairs.every(x=>x.status==='CLEAR')};
}
