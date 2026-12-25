/** Public standalone defaults, each independently reversible; a global
 * interiorRelease=0 always wins, including explicit review=1. Malformed,
 * encoded or duplicate feature overrides fail closed. */
export function standaloneReleasedFeature(search:string,key:string){
 const q=new URLSearchParams(search);
 if(q.getAll('interiorRelease').includes('0'))return false;
 const v=q.getAll(key);
 return v.length===0||(v.length===1&&v[0]==='1'&&search.replace(/^\?/,'').split('&').includes(key+'=1'));
}
