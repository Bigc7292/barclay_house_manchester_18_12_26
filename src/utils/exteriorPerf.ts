export type ExteriorPerf = (phase:string,detail?:Record<string,string|number|boolean>)=>void;
export function exteriorPerfRequested(search:string){
  const flags=new URLSearchParams(search).getAll('exteriorPerf');
  return flags.length===1&&flags[0]==='1';
}
export function createExteriorPerf(search:string,component:string):ExteriorPerf{
  if(!exteriorPerfRequested(search)||typeof performance==='undefined')return ()=>{};
  let count=0;
  return (phase,detail)=>{
    if(++count>60)return;
    const name='bh-exterior:'+component+':'+phase;
    performance.mark(name,{detail});
    // Keep enough history for consecutive mode switches, without unbounded marks.
    const previous=performance.getEntriesByName(name,'mark');
    if(previous.length>12){
      performance.clearMarks(name);
      for(const x of previous.slice(-12))performance.mark(name,{startTime:x.startTime,detail:(x as PerformanceMark).detail});
    }
  };
}
