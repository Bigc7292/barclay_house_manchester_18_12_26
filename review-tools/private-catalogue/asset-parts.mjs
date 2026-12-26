const SHA=/^[a-f0-9]{64}$/;
const require=(v,m)=>{if(!v)throw Error(m)};
export async function sha256(buffer){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),x=>x.toString(16).padStart(2,'0')).join('')}
export function validatePartManifest(m){
 require(m&&Number.isSafeInteger(m.bytes)&&m.bytes>0&&m.bytes<=64000000&&SHA.test(m.sha256),'Invalid whole asset identity');
 if(m.parts===undefined)return m;
 require(Array.isArray(m.parts)&&m.parts.length>=2&&m.parts.length<=8,'Invalid part count');
 let total=0;
 m.parts.forEach((p,i)=>{
  require(p&&Object.keys(p).length===3&&p.file===`scene.part${String(i+1).padStart(2,'0')}.bin`&&Number.isSafeInteger(p.bytes)&&p.bytes>0&&p.bytes<=8000000&&SHA.test(p.sha256),'Invalid exact part');
  total+=p.bytes;
 });
 require(total===m.bytes,'Part total mismatch');return m;
}
export async function fetchExactAsset(m,fetcher=fetch){
 validatePartManifest(m);
 let raw;
 if(m.parts){
  const joined=new Uint8Array(m.bytes);let offset=0;
  for(const p of m.parts){
   const response=await fetcher('./'+p.file,{cache:'no-store'});require(response.ok,'Asset part unavailable');
   const data=await response.arrayBuffer();require(data.byteLength===p.bytes&&await sha256(data)===p.sha256,'Asset part identity mismatch');
   joined.set(new Uint8Array(data),offset);offset+=data.byteLength;
  }
  require(offset===m.bytes,'Asset reconstruction mismatch');raw=joined.buffer;
 }else{
  const response=await fetcher('./scene.glb',{cache:'no-store'});require(response.ok,'Asset unavailable');raw=await response.arrayBuffer();
 }
 require(raw.byteLength===m.bytes&&await sha256(raw)===m.sha256,'Whole asset identity mismatch');return raw;
}
