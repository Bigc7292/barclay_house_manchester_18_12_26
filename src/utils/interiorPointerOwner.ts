/** Default since 2026-12-24; explicit 0, duplicate or malformed values retain the exact legacy binder as rollback. */
export function interiorPointerOwnerRequested(search:string):boolean {
  const flags=new URLSearchParams(search).getAll('walkPointerOwner');
  return flags.length===0||(flags.length===1&&flags[0]==='1');
}

/** First contact owns the joystick until explicit release or loss of capture. */
export function createInteriorPointerOwner() {
  let active:number|null=null;
  return {
    claim(id:number){if(active!==null)return false;active=id;return true;},
    owns(id:number){return active===id;},
    motion(id:number,captured:boolean):'ignore'|'move'|'reset' {
      return active!==id?'ignore':captured?'move':'reset';
    },
    reset(){const old=active;active=null;return old;},
  };
}

export function bindInteriorPointerOwner(ring:HTMLElement,update:(e:PointerEvent)=>void,center:()=>void,view:Window=window,doc:Document=document){
  const owner=createInteriorPointerOwner();
  const hasCapture=(id:number)=>{try{return ring.hasPointerCapture(id);}catch{return false;}};
  const reset=()=>{
    const id=owner.reset();
    center();
    // Clear ownership before release can dispatch a lostpointercapture event.
    if(id!==null&&hasCapture(id))try{ring.releasePointerCapture(id);}catch{/* capture already gone */}
  };
  const down=(e:PointerEvent)=>{
    e.preventDefault();e.stopPropagation();
    if(e.button!==0||!owner.claim(e.pointerId))return;
    try{ring.setPointerCapture(e.pointerId);}catch{reset();return;}
    if(!hasCapture(e.pointerId)){reset();return;}
    update(e);
  };
  const move=(e:PointerEvent)=>{
    const result=owner.motion(e.pointerId,hasCapture(e.pointerId));
    if(result==='reset')reset();
    else if(result==='move')update(e);
  };
  const outsideMove=(e:PointerEvent)=>{
    if(owner.motion(e.pointerId,hasCapture(e.pointerId))==='reset')reset();
  };
  const up=(e:PointerEvent)=>{if(owner.owns(e.pointerId))reset();};
  const hidden=()=>{if(doc.hidden)reset();};
  ring.addEventListener('pointerdown',down);
  ring.addEventListener('pointermove',move);
  ring.addEventListener('pointerup',up);
  ring.addEventListener('pointercancel',up);
  ring.addEventListener('lostpointercapture',up);
  view.addEventListener('pointermove',outsideMove,true);
  view.addEventListener('pointerup',up,true);
  view.addEventListener('pointercancel',up,true);
  view.addEventListener('blur',reset);
  doc.addEventListener('visibilitychange',hidden);
  return ()=>{
    ring.removeEventListener('pointerdown',down);
    ring.removeEventListener('pointermove',move);
    ring.removeEventListener('pointerup',up);
    ring.removeEventListener('pointercancel',up);
    ring.removeEventListener('lostpointercapture',up);
    view.removeEventListener('pointermove',outsideMove,true);
    view.removeEventListener('pointerup',up,true);
    view.removeEventListener('pointercancel',up,true);
    view.removeEventListener('blur',reset);
    doc.removeEventListener('visibilitychange',hidden);
    reset();
  };
}
