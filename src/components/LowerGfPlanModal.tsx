import {useState,useRef,useLayoutEffect,type PointerEvent as ReactPointerEvent} from 'react';
import {X} from 'lucide-react';
import {useInteriorPlanDialog} from '../utils/interiorPlanDialog';
import {LOWER_GF_PRESETS, LOWER_GF_ROOMS, LOWER_GF_UNITS, type LowerGfPresetKey, type LowerGfUnitId} from '../data/lowerGfPlan';

interface LowerGfPlanModalProps {
  activePreset: LowerGfPresetKey;
  onSelectRoom: (preset: LowerGfPresetKey) => void;
  onClose: () => void;
  // Explicitly supplied only by a local review harness. Not connected to app URLs.
  localReviewImageUrl?: string;
}
const pointsAttr=(points:ReadonlyArray<readonly [number,number]>)=>points.map(([x,z])=>x+','+z).join(' ');
const roomPreset=(id:string):LowerGfPresetKey|undefined=>{
  // Only real native viewing points; no fabricated view into entry/storage.
  const key=id.endsWith('_living')?id.replace('_living','_lounge'):id;
  const preset=LOWER_GF_PRESETS[key as LowerGfPresetKey];
  return preset?.planPinPct?preset.key:undefined;
};
const furnishedViewBoxes: Record<LowerGfUnitId, readonly [number,number,number,number]> = {
  all:[0,0,1344,756],g13:[37,278,390,405],g12:[370,196,330,488],g11:[631,117,275,568],
};
function isLocalReviewBlob(value?: string): value is string {
  if (!value || typeof window==='undefined') return false;
  if (!['localhost','127.0.0.1','[::1]'].includes(window.location.hostname)) return false;
  try {
    const url=new URL(value);
    return url.protocol==='blob:'&&url.origin===window.location.origin;
  } catch {return false;}
}
type ReviewPoint={x:number;y:number};
type ReviewView={x:number;y:number;zoom:number};
type ReviewGesture={points:Map<number,ReviewPoint>;start:ReviewPoint|null;dragged:boolean;suppress:boolean};
const newReviewGesture=():ReviewGesture=>({points:new Map(),start:null,dragged:false,suppress:false});
function reviewMove(view:ReviewView,previous:ReviewPoint[],current:ReviewPoint[]):ReviewView {
  if (previous.length!==current.length||!current.length||current.length>2) return view;
  const center=(p:ReviewPoint[])=>({x:p.reduce((s,v)=>s+v.x,0)/p.length,y:p.reduce((s,v)=>s+v.y,0)/p.length});
  const before=center(previous),after=center(current);
  const distance=(p:ReviewPoint[])=>Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);
  const factor=current.length===2&&distance(previous)>1?distance(current)/distance(previous):1;
  const zoom=Math.max(1,Math.min(4,view.zoom*factor)),scale=zoom/view.zoom;
  return {zoom,x:(view.x+before.x)*scale-after.x,y:(view.y+before.y)*scale-after.y};
}
function reviewGestureDown(g:ReviewGesture,id:number,point:ReviewPoint) {
  if(g.points.has(id)||g.points.size>=2)return false;
  if(!g.points.size){g.suppress=false;g.dragged=false;g.start=point;}
  g.points.set(id,point);
  if(g.points.size===2){g.dragged=true;g.suppress=true;}
  return true;
}
function reviewGestureMove(g:ReviewGesture,id:number,p:ReviewPoint,view:ReviewView) {
  if(!g.points.has(id))return view;
  const before=[...g.points.values()];
  g.points.set(id,p);
  if(!g.dragged&&g.start){
    if(Math.hypot(p.x-g.start.x,p.y-g.start.y)<6)return view;
    g.dragged=true;g.suppress=true;
    return reviewMove(view,[g.start],[p]);
  }
  return reviewMove(view,before,[...g.points.values()]);
}
function reviewGestureEnd(g:ReviewGesture,id:number,cancel:boolean) {
  if(!g.points.has(id))return;
  if(cancel){g.points.clear();g.start=null;g.dragged=false;g.suppress=true;return;}
  g.points.delete(id);
  if(g.points.size===1){g.start=[...g.points.values()][0];g.dragged=true;g.suppress=true;}
  else {g.start=null;g.dragged=false;}
}
function FurnishedReviewPanel({url,unit,pins,activePreset,selectRoom}: {
  url:string; unit:LowerGfUnitId; pins:Array<(typeof LOWER_GF_PRESETS)[LowerGfPresetKey]>;
  activePreset:LowerGfPresetKey; selectRoom:(preset:LowerGfPresetKey)=>void;
}) {
  const box=furnishedViewBoxes[unit];
  const [zoom,setZoom]=useState(1);
  const [imageState,setImageState]=useState<'pending'|'ready'|'failed'>('pending');
  const [expanded,setExpanded]=useState(false);
  const viewport=useRef<HTMLDivElement>(null);
  const view=useRef<ReviewView>({zoom:1,x:0,y:0});
  const gesture=useRef<ReviewGesture>(newReviewGesture());
  const clampView=(v:ReviewView):ReviewView=>{
    const el=viewport.current;
    if(!el)return v;
    // The SVG has no padding or border and fills the viewport at 1x.
    const width=el.clientWidth;
    const height=width*box[3]/box[2]*v.zoom;
    return {...v,x:Math.max(0,Math.min(v.x,width*(v.zoom-1))),y:Math.max(0,Math.min(v.y,height-el.clientHeight))};
  };
  const readScroll=()=>{const el=viewport.current;if(el)view.current={...view.current,x:el.scrollLeft,y:el.scrollTop};};
  const applyScroll=()=>{const el=viewport.current;if(!el)return;const v=clampView(view.current);el.scrollLeft=v.x;el.scrollTop=v.y;readScroll();};
  const updateView=(v:ReviewView)=>{
    const changed=v.zoom!==view.current.zoom;
    view.current=clampView(v);
    if(changed)setZoom(v.zoom);else if(zoom===view.current.zoom)applyScroll();
  };
  useLayoutEffect(()=>{applyScroll();},[zoom,expanded]);
  const resetInteraction=()=>{gesture.current=newReviewGesture();};
  const controlZoom=(factor:number)=>{
    const el=viewport.current;if(!el)return;
    resetInteraction();readScroll();
    const v=view.current,z=Math.max(1,Math.min(4,v.zoom*factor)),scale=z/v.zoom;
    const x=el.clientWidth/2,y=el.clientHeight/2;
    updateView({zoom:z,x:(v.x+x)*scale-x,y:(v.y+y)*scale-y});
  };
  const fit=()=>{resetInteraction();updateView({zoom:1,x:0,y:0});};
  const localPoint=(e:ReactPointerEvent<HTMLDivElement>):ReviewPoint=>{
    const el=e.currentTarget,r=el.getBoundingClientRect();
    return {x:e.clientX-r.left-el.clientLeft,y:e.clientY-r.top-el.clientTop};
  };
  const pointerDown=(e:ReactPointerEvent<HTMLDivElement>)=>{
    if(imageState!=='ready'||e.button!==0)return;
    const g=gesture.current;if(!g.points.size&&zoom===view.current.zoom)readScroll();
    if(!reviewGestureDown(g,e.pointerId,localPoint(e)))return;
    // Keep capture on the originating element so an ordinary marker tap retains its click target.
    try {(e.target as Element).setPointerCapture(e.pointerId);} catch {reviewGestureEnd(g,e.pointerId,true);}
  };
  const pointerMove=(e:ReactPointerEvent<HTMLDivElement>)=>{
    const g=gesture.current;if(!g.points.has(e.pointerId))return;
    const old=view.current,next=reviewGestureMove(g,e.pointerId,localPoint(e),old);
    if(next!==old)updateView(next);
  };
  const pointerEnd=(e:ReactPointerEvent<HTMLDivElement>,cancel:boolean)=>reviewGestureEnd(gesture.current,e.pointerId,cancel);

  return <div data-local-furnished-review>
    <div className="flex flex-wrap items-center gap-2 pb-2" aria-label="Drawing zoom controls">
      <button type="button" className="min-h-[44px] min-w-[44px] rounded border border-zinc-400 text-zinc-900" onClick={()=>controlZoom(.5)} disabled={zoom===1} aria-label="Zoom out">−</button>
      <button type="button" className="min-h-[44px] min-w-[44px] rounded border border-zinc-400 text-zinc-900" onClick={fit} aria-label="Fit plan">Fit</button>
      <button type="button" className="min-h-[44px] min-w-[44px] rounded border border-zinc-400 text-zinc-900" onClick={()=>controlZoom(2)} disabled={zoom===4} aria-label="Zoom in">+</button>
      <button type="button" className="min-h-[44px] rounded border border-zinc-400 px-2 text-zinc-900" aria-expanded={expanded} onClick={()=>{resetInteraction();setExpanded(v=>!v)}}>{expanded?'Retract':'Expand'}</button>
      <span className="text-xs text-zinc-800">{Math.round(zoom*100)}%</span>
    </div>
    <div ref={viewport} role="region" tabIndex={0} aria-label="Scrollable furnished plan"
      className={(expanded?'max-h-[72dvh]':'max-h-[55vh]')+' overflow-auto select-none'}
      style={{touchAction:imageState==='ready'?'none':'auto'}}
      onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={e=>pointerEnd(e,false)}
      onPointerCancel={e=>pointerEnd(e,true)} onLostPointerCapture={e=>pointerEnd(e,true)}
      onClickCapture={e=>{if(e.detail!==0&&gesture.current.suppress){e.preventDefault();e.stopPropagation();}}}
      onScroll={()=>{if(!gesture.current.points.size&&zoom===view.current.zoom)readScroll();}}>
      <svg data-local-review-plan viewBox={box.join(' ')} style={{width:(100*zoom)+'%',aspectRatio:box[2]+'/'+box[3]}} className="block max-w-none" aria-label="Furnished plan, select a room marker or use the room list">
        {imageState!=='failed'&&<image href={url} x="0" y="0" width="1344" height="756" preserveAspectRatio="none" onLoad={()=>setImageState('ready')} onError={()=>{resetInteraction();setImageState('failed');updateView({zoom:1,x:0,y:0})}}/>}
        {imageState==='ready'&&pins.map(pin=>{
          const [px,py]=pin.planPinPct!;
          return <g key={pin.key} data-local-review-pin={pin.key} role="button" tabIndex={0} aria-label={'Walk inside '+pin.label}
            onClick={()=>selectRoom(pin.key)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectRoom(pin.key)}}}
            className="cursor-pointer">
            <title>{pin.label}</title>
            <circle cx={px*13.44} cy={py*7.56} r="16" stroke="#18181b" strokeWidth="3" fill={activePreset===pin.key?'#fbbf24':'#fff'}/>
            <circle cx={px*13.44} cy={py*7.56} r="4" fill="#18181b" pointerEvents="none"/>
          </g>;
        })}
      </svg>
    </div>
    {imageState!=='ready'&&<p role="status" className="text-xs text-zinc-900">{imageState==='failed'?'Review image unavailable. Choose a room from the list.':'Loading local review image…'}</p>}
    <p className="pt-1 text-center text-[11px] text-[#435448]">Local review only. Pinch or drag the drawing, scroll outside it, or use the zoom buttons and room list.</p>
  </div>;
}
export function LowerGfPlanModal({activePreset,onSelectRoom,onClose,localReviewImageUrl}:LowerGfPlanModalProps){
  const dialogRef=useInteriorPlanDialog(onClose);
  const [unit,setUnit]=useState<LowerGfUnitId>(()=>LOWER_GF_PRESETS[activePreset].unit);
  const rooms=LOWER_GF_ROOMS.filter(r=>unit==='all'||r.unit===unit);
  const units=LOWER_GF_UNITS.filter(u=>unit==='all'||u.id===unit);
  const pins=Object.values(LOWER_GF_PRESETS).filter(p=>p.planPinPct&&(unit==='all'||p.unit===unit));
  const pts=rooms.flatMap(r=>r.polygonXZ);
  const left=Math.min(...pts.map(p=>p[0]))-.35,top=Math.min(...pts.map(p=>p[1]))-.35;
  const right=Math.max(...pts.map(p=>p[0]))+.35,bottom=Math.max(...pts.map(p=>p[1]))+.35;
  const selectRoom=(preset:LowerGfPresetKey)=>{onSelectRoom(preset);onClose()};
  return <dialog ref={dialogRef} data-interior-plan-dialog role="dialog" aria-modal="true"
    aria-label="Lower Ground Floor 2D Plan"
    className="fixed inset-0 m-0 flex h-full max-h-none w-full max-w-none items-center justify-center border-0 bg-transparent p-2 text-zinc-100 backdrop:bg-black/80 sm:p-5">
    <div className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden border border-zinc-800 bg-zinc-950 shadow-2xl">
      <div className="flex items-center justify-between gap-2 border-b border-zinc-800 px-3 py-2.5 sm:px-4">
        <div><h2 className="text-sm font-semibold text-white">Barclay House – Lower Ground Floor</h2>
          <p className="text-xs text-zinc-300">Illustrative 2D model layout – not a measured survey.</p></div>
        <button type="button" onClick={onClose} aria-label="Close floor plan" data-plan-dialog-close className="flex h-11 w-11 shrink-0 items-center justify-center border border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-white"><X className="h-4 w-4"/></button>
      </div>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3 sm:p-4">
        <div className="flex flex-wrap gap-2" aria-label="Choose apartment">
          {([{id:'all',label:'All apartments'},...LOWER_GF_UNITS] as const).map(u=><button type="button" key={u.id} aria-pressed={unit===u.id} onClick={()=>setUnit(u.id)} className={'min-h-[44px] rounded border px-3 text-xs font-medium '+(unit===u.id?'border-amber-400 bg-amber-500 text-zinc-950':'border-zinc-700 bg-zinc-900 text-zinc-100')}>{u.label}</button>)}
        </div>
        <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_260px]">
          <div className="min-w-0 rounded border border-zinc-700 bg-[#f7f5ee] p-2 sm:p-3">
            {isLocalReviewBlob(localReviewImageUrl)
              ? <FurnishedReviewPanel key={unit+':'+localReviewImageUrl} url={localReviewImageUrl} unit={unit} pins={pins} activePreset={activePreset} selectRoom={selectRoom}/>
              : <>
            <svg data-visitor-lgf-schematic viewBox={[left,top,right-left,bottom-top].join(' ')} className="mx-auto block max-h-[55vh] w-full" role="img" aria-label="Illustrative apartment layout, select room buttons below for accessible navigation">
              {rooms.map(r=>{const k=roomPreset(r.id),active=k===activePreset,cx=r.polygonXZ.reduce((s,p)=>s+p[0],0)/r.polygonXZ.length,cz=r.polygonXZ.reduce((s,p)=>s+p[1],0)/r.polygonXZ.length;
                const label=r.id.endsWith('_living')?['Living / dining',' / kitchen']:r.id.endsWith('_entry')?['Entry']:r.id.endsWith('_st')?['Storage']:[r.name];
                return <g key={r.id} className={k?'cursor-pointer':''} onClick={k?()=>selectRoom(k):undefined}>
                  <polygon points={pointsAttr(r.polygonXZ)} data-visitor-room={r.id} fill={active?'#e2c783':r.unit==='g13'?'#dce7d8':r.unit==='g12'?'#e5e6ce':'#dbe5e7'} stroke="#55695f" strokeWidth=".09" strokeLinejoin="round"/>
                  <text x={cx} y={cz-(label.length-1)*.16} fill="#344a3c" fontSize={unit==='all'?.29:.28} textAnchor="middle" fontWeight="600" pointerEvents="none">{label.map((l,i)=><tspan key={l} x={cx} dy={i===0?0:.32}>{l}</tspan>)}</text>
                </g>})}
            </svg>
            <p className="pt-1 text-center text-[11px] text-[#435448]">Model layout only. Choose a room to explore in 3D.</p>
            </>}
          </div>
          <section aria-label="Choose a Lower Ground Floor room" data-lgf-plan-room-list className="space-y-3">
            {units.map(u=><div key={u.id}><h3 className="mb-1 text-xs font-semibold text-zinc-200">{u.label} · {u.areaSqm.toFixed(1)} m²</h3>
              <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-1">{pins.filter(p=>p.unit===u.id).map(pin=><button type="button" key={pin.key} data-lgf-plan-room={pin.key} title={'Walk inside '+pin.label} aria-label={'Walk inside '+pin.label} aria-current={activePreset===pin.key?'true':undefined} onClick={()=>selectRoom(pin.key)} className={'min-h-[44px] min-w-0 break-words rounded border px-2 py-2 text-left text-xs leading-snug '+(activePreset===pin.key?'border-amber-400 bg-amber-500 text-zinc-950':'border-zinc-700 bg-zinc-900 text-zinc-100')}>{pin.shortLabel}</button>)}</div>
            </div>)}
          </section>
        </div>
      </div>
    </div>
  </dialog>;
}
