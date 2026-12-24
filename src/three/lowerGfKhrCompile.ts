/** Opt-in only; real renderer capability rather than browser UA guessing. */
export function lowerGfKhrCompileRequested(search:string,d:{supported:boolean;isSoftwareGl:boolean;isMobile:boolean;overview:boolean}){
 const values=new URLSearchParams(search).getAll('lgfKhrCompile');
 return values.length===1&&values[0]==='1'&&d.supported&&!d.isSoftwareGl&&!d.isMobile&&d.overview;
}
/** Distinguish synchronous JS/driver dispatch from subsequent promise polling. */
export function measureCompileDispatch<T>(compile:()=>Promise<T>,report:(name:string,start:number,end:number)=>void,now=()=>performance.now()):Promise<T>{
 const start=now();
 let pending:Promise<T>;
 try{pending=compile();}catch(err){report('lgf-khr-dispatch',start,now());throw err;}
 const dispatched=now();
 report('lgf-khr-dispatch',start,dispatched);
 return pending.then(value=>{report('lgf-khr-poll',dispatched,now());return value;},err=>{report('lgf-khr-poll-rejected',dispatched,now());throw err;});
}
