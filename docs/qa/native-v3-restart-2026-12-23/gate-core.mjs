// Pure event collector. No external requests, browser or credentials.
export const safePath=(url,host)=>{try{const u=new URL(url);return u.hostname===host?u.pathname:u.hostname}catch{return 'other'}};
export class Gate {
  constructor(){this.events=[];this.serial=0;this.fatal=null;this.waiters=new Set();}
  add(event){const item={...event,n:++this.serial,observedMs:Date.now()};this.events.push(item);for(const r of this.waiters)r();return item;}
  fail(reason){if(!this.fatal){this.fatal=reason;this.add({kind:'fatal',reason})}}
  async wait(predicate,ms,label){const end=Date.now()+ms;for(;;){if(this.fatal)throw Error(this.fatal);const e=predicate(this.events);if(e)return e;const left=end-Date.now();if(left<=0)throw Error('GATE_TIMEOUT '+label);await new Promise(r=>{let id;const wake=()=>{clearTimeout(id);this.waiters.delete(wake);r()};this.waiters.add(wake);id=setTimeout(wake,Math.min(left,1000))});}}
}
export const find=(events,kind,after=0,filter=()=>true)=>events.find(e=>e.n>after&&e.kind===kind&&filter(e));
export function networkFailure(status,host,allowedHost){return [401,403,429].includes(status)&&(host===allowedHost||/(^|\.)googleapis\.com$/.test(host))?'AUTH_OR_QUOTA '+status+' '+host:null}
export function compileGate(events,after,mobile){const cap=find(events,'mark',after,e=>e.name.endsWith('compile-capability'));const done=find(events,'mark',after,e=>e.name.endsWith('compile-end'));const first=find(events,'mark',after,e=>e.name.endsWith('first-model-post-two-raf'));if(!cap||!first)return null;if(mobile)return cap.detail?.enabled===false?{cap,first,done}:false;return cap.detail?.enabled===true&&done?.detail?.outcome==='compiled'?{cap,first,done}:false}


