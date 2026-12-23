import type { PointLight } from 'three';
import type { EarlyExteriorSlotExchange } from './lowerGfEarlyLightSlotExchange';
import { LOWER_GF_FURNITURE } from '../data/lowerGfPlan';
import { LOWER_GF_CORE_REPLACEMENTS, LOWER_GF_EXTRA_PLACEMENTS } from '../data/furnishingManifest';

export type FixtureTerminal = 'loaded' | 'failed' | 'skipped';
type Terminal = FixtureTerminal | 'skipped-parent';
type Fixture = {id:string;parent:string|null;asset:string};
export const EXACT_LGF_DYNAMIC_LIGHT_PLAN: readonly Fixture[] = [
  {id:'g13_tv_prop_0',parent:'g13_tv',asset:'tv_display'},
  {id:'g13_bed1_ns_w_prop_0',parent:'g13_bed1_ns_w',asset:'bedside_lamp'},
  {id:'g13_bed1_ns_e_prop_0',parent:'g13_bed1_ns_e',asset:'bedside_lamp'},
  {id:'g13_bed2_ns_prop_0',parent:'g13_bed2_ns',asset:'bedside_lamp'},
  {id:'g12_tv_prop_0',parent:'g12_tv',asset:'tv_display'},
  {id:'g12_bed2_ns_prop_0',parent:'g12_bed2_ns',asset:'bedside_lamp'},
  {id:'g12_bed1_ns_prop_0',parent:'g12_bed1_ns',asset:'bedside_lamp'},
  {id:'g11_tv_prop_0',parent:'g11_tv',asset:'tv_display'},
  {id:'g11_bed_ns_prop_0',parent:'g11_bed_ns',asset:'bedside_lamp'},
  {id:'g13_floor_lamp',parent:null,asset:'floor_lamp'},
  {id:'g13_dining_pendant',parent:null,asset:'dining_pendant'},
  {id:'g12_floor_lamp',parent:null,asset:'floor_lamp'},
  {id:'g12_dining_pendant',parent:null,asset:'dining_pendant'},
  {id:'g11_floor_lamp',parent:null,asset:'floor_lamp'},
  {id:'g11_dining_pendant',parent:null,asset:'dining_pendant'},
];
export function deriveLgfDynamicLightPlan(): Fixture[] {
  const nested = LOWER_GF_FURNITURE.flatMap(f => (LOWER_GF_CORE_REPLACEMENTS[f.kind]?.decorProps??[]).flatMap((p,i)=>
    p.assetKey==='tv_display'||p.assetKey==='bedside_lamp' ? [{id:f.id+'_prop_'+i,parent:f.id,asset:p.assetKey}] : []));
  const extras = LOWER_GF_EXTRA_PLACEMENTS.filter(p=>p.assetKey==='floor_lamp'||p.assetKey==='dining_pendant').map(p=>({id:p.id,parent:null,asset:p.assetKey}));
  return [...nested,...extras];
}
export function exactLgfDynamicLightPlan(plan: readonly Fixture[]): boolean {
  return plan.length===EXACT_LGF_DYNAMIC_LIGHT_PLAN.length && new Set(plan.map(p=>p.id)).size===plan.length &&
    EXACT_LGF_DYNAMIC_LIGHT_PLAN.every(x=>plan.some(p=>p.id===x.id&&p.parent===x.parent&&p.asset===x.asset));
}
export function initialLightReviewFlags(dev:boolean,hostname:string,search:string) {
  const q=new URLSearchParams(search);
  const exact=(k:string)=>q.getAll(k).length===1&&q.get(k)==='1';
  const trace=dev&&['localhost','127.0.0.1'].includes(hostname)&&exact('lgfLightTrace');
  return {trace,enabled:trace&&exact('lgfLightCoalesce')};
}
export function initialLightExchangeRequested(dev:boolean,hostname:string,search:string) {
  const q=new URLSearchParams(search);
  return initialLightReviewFlags(dev,hostname,search).enabled&&q.getAll('lgfLightExchange').length===1&&q.get('lgfLightExchange')==='1';
}
const EXCHANGE_TV_ID='g13_tv_prop_0';
type RecordState = {fixture:Fixture;started:boolean;terminal?:Terminal;light?:PointLight;held:boolean;releasedEarly:boolean};
type Event = {t:number;kind:string;id?:string;status?:Terminal;held:number};
type RenderRecord = {t:number;ms:number;points:number;programs:number;calls:number;triangles:number;textures:number;assets:number;textureCallbacks:number;terminal:number;held:number;released:boolean;exchangeBorrowed:boolean};

export function createInitialLightReview({enabled,plan=deriveLgfDynamicLightPlan(),onRelease,clock=()=>performance.now(),diagnostics=true,trackAssetCompletion=false}:
  {enabled:boolean;plan?:readonly Fixture[];onRelease:()=>void;clock?:()=>number;diagnostics?:boolean;trackAssetCompletion?:boolean}) {
  const valid=exactLgfDynamicLightPlan(plan);
  let active=enabled&&valid,finished=!valid,cancelled=false,allTerminal=false,released=!valid,failReason=valid?null:'plan-mismatch';
  let assets=0,textureCallbacks=0,renderTotal=0;
  let exchange:EarlyExteriorSlotExchange|null=null;
  const states=new Map(plan.map(f=>[f.id,{fixture:f,started:false,held:false,releasedEarly:false} as RecordState]));
  const parents=new Map<string,FixtureTerminal>();
  const events:Event[]=[],renders:RenderRecord[]=[];
  const heldCount=()=>[...states.values()].filter(x=>x.held).length;
  const terminalCount=()=>[...states.values()].filter(x=>x.terminal!==undefined).length;
  function event(kind:string,id?:string,status?:Terminal) {
    if(diagnostics&&events.length<256)events.push({t:clock(),kind,id,status,held:heldCount()});
  }
  function notifyRelease() {try{onRelease();}catch{/* diagnostic observer cannot break existing rendering */}}
  function releaseAll(reason:string,requestRender:boolean,endTracking:boolean) {
    let changed=exchange?.restore(reason)??false;
    for(const s of states.values()) if(s.held&&s.light){s.light.visible=true;s.held=false;changed=true;}
    active=false;released=true;if(endTracking)finished=true;event(reason);
    if(changed&&requestRender&&!cancelled)notifyRelease();
  }
  function fail(reason:string) {
    if(cancelled||finished)return;
    failReason=reason;releaseAll('fail-open',true,true);
  }
  function loadFailed(reason:string) {
    if(finished||cancelled)return;
    if(!failReason){failReason=reason;releaseAll('load-failure-fail-open',true,false);}
  }
  function checkAll() {
    if(finished||cancelled)return;
    // A successful child can resolve synchronously inside its parent's onLoaded.
    // Parent must itself reach a known terminal state before final release.
    if(terminalCount()===states.size&&[...states.values()].every(s=>!s.fixture.parent||parents.has(s.fixture.parent))){allTerminal=true;releaseAll('all-light-fixtures-terminal',true,true);}
  }
  function start(id:string) {
    if(cancelled||finished)return;
    const s=states.get(id);
    if(!s){fail('unexpected-light-slot');return;}
    if(s.terminal){fail('start-after-terminal');return;}
    if(!s.started){s.started=true;event('start',id);}
  }
  function eligible(light:PointLight) {
    return light.isPointLight===true&&!light.castShadow&&light.children.length===0&&Number.isFinite(light.intensity)&&light.intensity>=0;
  }
  function register(id:string,light:PointLight) {
    if(cancelled||finished)return;
    const s=states.get(id);
    if(!s||!s.started||s.terminal){fail('unexpected-light-registration');return;}
    if(s.light){if(s.light!==light)fail('duplicate-light-object');return;}
    if(!eligible(light)||!light.visible){fail('unsupported-light');return;}
    s.light=light;
    // Do not alter object identity, intensity, color, material, parent, handles, or
    // user state. Only this newly registered zero-radiance light is omitted.
    if(active&&light.intensity===0){light.visible=false;s.held=true;}
    event('register',id);
  }
  function sync(id:string,light:PointLight) {
    if(cancelled||finished)return;
    const s=states.get(id);
    if(!s||s.light!==light){fail('unregistered-intensity-change');return;}
    if(!eligible(light)){fail('unsupported-light-state');return;}
    if(id!==EXCHANGE_TV_ID&&light.intensity!==0)exchange?.restore('other-fixture-active');
    if(exchange?.isBorrowed(light)&&light.intensity===0){
      if(exchange.returnSlot(light)){s.held=true;event('exchange-return',id);return;}
      s.held=false; // fail-open restores both original visible point objects
    }
    if(s.held) {
      if(light.intensity!==0){
        const swapped=id===EXCHANGE_TV_ID&&(exchange?.borrow(light)??false);
        light.visible=true;s.held=false;s.releasedEarly=true;event(swapped?'exchange-borrow':'early-active',id);
      }
      else if(light.visible)fail('unexpected-held-visibility');
    }
    // Once emitted into the lighting list due to actual user/TOD activity,
    // never hide this fixture again, even when switched off before terminal.
  }
  function beforeRender() {
    if(cancelled||finished)return;
    for(const s of states.values()) {if(s.light)sync(s.fixture.id,s.light);if(finished)break;}
    exchange?.validate();
  }
  function terminal(id:string,status:FixtureTerminal) {
    if(cancelled||finished)return;
    const s=states.get(id);
    if(!s||!s.started){fail('unexpected-light-terminal');return;}
    if(s.terminal){if(s.terminal!==status)fail('conflicting-light-terminal');return;}
    if(status==='loaded'&&!s.light){fail('loaded-without-light');return;}
    s.terminal=status;event('terminal',id,status);if(status!=='loaded')loadFailed('fixture-'+status);checkAll();
  }
  function parentTerminal(id:string,status:FixtureTerminal) {
    if(cancelled||finished)return;
    const children=[...states.values()].filter(s=>s.fixture.parent===id);
    if(!children.length)return; // unrelated parent
    const prev=parents.get(id);
    if(prev){if(prev!==status)fail('conflicting-parent-terminal');return;}
    parents.set(id,status);event('parent-terminal',id,status);if(status!=='loaded')loadFailed('parent-'+status);
    for(const s of children) if(!s.started) {
      if(status==='loaded'){fail('loaded-parent-missing-child');return;}
      s.terminal='skipped-parent';event('terminal',s.fixture.id,'skipped-parent');
    }
    // A child already started (including one whose parent callback later threw)
    // must reach its own actual terminal state; never mark it skipped here.
    checkAll();
  }
  function cancel() {if(cancelled)return;cancelled=true;releaseAll('cancel',false,true);}
  return {start,register,sync,beforeRender,terminal,parentTerminal,cancel,fail,
    configureExchange(value:EarlyExteriorSlotExchange){if(active&&!finished&&!cancelled&&!exchange)exchange=value;else value.restore('review-inactive');},
    setExchangeTimeOfDay(key:string){exchange?.setTimeOfDay(key);},
    asset(){if(diagnostics||trackAssetCompletion)assets++;},texture(){if(diagnostics)textureCallbacks++;},
    recordRender(row:Omit<RenderRecord,'assets'|'textureCallbacks'|'terminal'|'held'|'released'|'exchangeBorrowed'>){
      if(!diagnostics)return;
      renderTotal++;
      if(renders.length===512)renders.shift();
      renders.push({...row,assets,textureCallbacks,terminal:terminalCount(),held:heldCount(),released,exchangeBorrowed:exchange?.snapshot().borrowed??false});
    },
    progress(){return {enabled,valid,active,finished,cancelled,allTerminal,released,failReason,assets,textureCallbacks,renderTotal,terminal:terminalCount(),held:heldCount(),registered:[...states.values()].filter(x=>x.light).length,exchange:exchange?.snapshot()??null};},
    latestRender(){const r=renders.at(-1);return r?{...r}:null;},
    snapshot(){return {enabled,valid,active,finished,cancelled,allTerminal,released,failReason,assets,textureCallbacks,renderTotal,
      events:events.slice(),renders:renders.slice(),exchange:exchange?.snapshot()??null,slots:[...states.values()].map(x=>({id:x.fixture.id,parent:x.fixture.parent,started:x.started,terminal:x.terminal??null,registered:!!x.light,held:x.held,releasedEarly:x.releasedEarly,intensity:x.light?.intensity??null,visible:x.light?.visible??null}))};}
  };
}
export type InitialLightReview = ReturnType<typeof createInitialLightReview>;
