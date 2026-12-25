import type {LocalAudioState} from './localTvAudio';
export const WELCOME_TRACK_URL='/media/barclay-house-welcome.mp3';
export const welcomeTvRequested=(search:string)=>{const v=new URLSearchParams(search).getAll('welcomeTvReview');return v.length===1&&v[0]==='1'};
/** Released candidate defaults on only when no query is present; explicit zero or malformed values retain legacy. */
export const welcomeTvReleased=(search:string)=>{const v=new URLSearchParams(search).getAll('welcomeTvReview');return v.length===0||(v.length===1&&v[0]==='1')};
export function welcomeTvAvailability(enabled:boolean,ownerReady:boolean,hasOwner=true){
 return enabled&&(!hasOwner||!ownerReady)?{disabled:true,label:hasOwner?'Loading':'Select room'}:{disabled:false,label:undefined};
}
export type WelcomeTvState={powered:boolean;audio:LocalAudioState;selected:boolean};
type Player=Pick<HTMLAudioElement,'src'|'preload'|'loop'|'currentTime'|'play'|'pause'|'load'|'onended'|'onerror'|'removeAttribute'>;
type Dependencies={createPlayer:()=>Player;createUrl:(file:File)=>string;revokeUrl:(url:string)=>void;onState:(state:WelcomeTvState)=>void};
export function insideWelcomeRoom(x:number,z:number,poly:ReadonlyArray<readonly [number,number]>){
 if(!Number.isFinite(x+z)||poly.length<3)return false;let inside=false;
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j],dx=b[0]-a[0],dz=b[1]-a[1],len=dx*dx+dz*dz;
 const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(len||1)));if(Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)<.005)return true;
 if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside}
 return inside;
}
/** No Audio element or network request until an explicit visitor TV-on gesture.
 * Original supplied track loops; a visitor-selected authorized local file overrides it.
 * Power remains truthful if browser playback rejects. Late promises cannot restart old audio. */
export function createWelcomeTv(deps:Dependencies){
 let player:Player|null=null,selectedUrl:string|null=null,token=0,disposed=false;
 let state:WelcomeTvState={powered:false,audio:'empty',selected:false};
 const publish=(powered:boolean,audio:LocalAudioState)=>{state={powered,audio,selected:!!selectedUrl};if(!disposed)deps.onState({...state})};
 const detach=()=>{token++;const p=player;player=null;if(p){p.onended=null;p.onerror=null;try{p.pause();p.currentTime=0}catch{}try{p.removeAttribute('src');p.load()}catch{}}};
 const stop=()=>{detach();publish(false,selectedUrl?'ready':'empty')};
 const clearSelection=()=>{detach();if(selectedUrl)deps.revokeUrl(selectedUrl);selectedUrl=null;publish(false,'empty')};
 const select=(file:File)=>{if(disposed)return false;
 if(!file.size||!(file.type.startsWith('audio/')||(!file.type&&/\.(mp3|wav|ogg|m4a|aac|flac|opus)$/i.test(file.name)))){if(!state.powered)publish(false,'error');return false}
 let url:string;try{url=deps.createUrl(file)}catch{if(!state.powered)publish(false,'error');return false}
 detach();if(selectedUrl)deps.revokeUrl(selectedUrl);selectedUrl=url;publish(false,'ready');return true;
 };
 const turnOn=async()=>{if(disposed||state.powered)return;
 const n=++token;let p:Player|null=null;publish(true,'starting');
 try{p=deps.createPlayer();player=p;p.preload='none';p.loop=!selectedUrl;
 const owner=p;owner.onended=()=>{if(owner===player&&n===token)stop()};owner.onerror=()=>{if(owner===player&&n===token){detach();publish(true,'error')}};
 owner.src=selectedUrl??WELCOME_TRACK_URL;
 // No await before invoking play: call within the explicit click or key gesture.
 await owner.play();
 if(player===owner&&n===token&&!disposed)publish(true,'playing');
 else try{owner.pause()}catch{}
 }catch{if(n===token&&!disposed){detach();publish(true,'error')}else if(p)try{p.pause()}catch{}}
 };
 const toggle=()=>state.powered?Promise.resolve(stop()):turnOn();
 const dispose=()=>{if(disposed)return;disposed=true;detach();if(selectedUrl)deps.revokeUrl(selectedUrl);selectedUrl=null;state={powered:false,audio:'empty',selected:false}};
 return {getState:()=>({...state}),isPowered:()=>state.powered,toggle,stop,select,clearSelection,dispose};
}
