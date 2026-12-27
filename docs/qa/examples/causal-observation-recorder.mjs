// Reusable QA observation recorder (not application runtime). No private source geometry.
export function makeCausalRecorder(trace, readState, clock){
 let latestInputSeq=0;
 return function record(group,value,extra={}){
  if(!Object.hasOwn(trace,group)||group==='order'||!Array.isArray(trace[group])||trace.order.length>=20000||trace[group].length>=20000)throw Error('QA trace capacity/group HOLD');
  const observedAt=clock(),seq=trace.order.length+1,state=readState();
  if(!Number.isFinite(observedAt)||!Number.isSafeInteger(seq))throw Error('QA clock HOLD');
  if(group==='inputs')latestInputSeq=seq;
  const index=trace[group].length;
  trace[group].push({...value,...extra,seq,observedAt,observedInputSeq:latestInputSeq,keyState:[...state.keys].sort(),focused:state.focused,visibility:state.visibility});
  trace.order.push({seq,group,index});
 };
}
