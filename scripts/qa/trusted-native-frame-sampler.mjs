// Pure external test sampler; never writes browser state, time or pose.
export function createFrameSampler(initial,{goal,tolerance=.062,maxUniqueStalls=4,slowPastMs=12000}={}){
 let last=initial.time,previous=Math.hypot(initial.x-goal[0],initial.z-goal[2]),stalls=0,zeroFrames=0,duplicates=0,unique=0,lastWall=0;
 return {sample(p,wallElapsedMs){
  if(wallElapsedMs>slowPastMs)return 'HOLD_NO_PROGRESS_DEADLINE';
  if(p.time===last){duplicates++;return 'WAIT_DISTINCT_FRAME'}
  last=p.time;unique++;lastWall=wallElapsedMs;
  const d=Math.hypot(p.x-goal[0],p.z-goal[2]);
  if(d<=tolerance)return 'GOAL';
  if(d>previous+.018)return 'OVERSHOOT_REPLAN';
  // First RAF after idle may legitimately have dt=0, no horizontal move and no veto.
  // Do not classify it as collision. Four subsequent distinct stationary active frames
  // still stop the external tester rather than forcing a route.
  if((p.acceptedDistanceM??0)===0){zeroFrames++;if(unique===1)return 'WAIT_ZERO_DT';}
  if(d>=previous-.002)stalls++;else stalls=0;
  previous=d;
  return stalls>=maxUniqueStalls?'HOLD_DISTINCT_FRAME_STALL':'CONTINUE';
 },stats:()=>({last,previous,stalls,zeroFrames,duplicates,unique,lastWall})};
}
