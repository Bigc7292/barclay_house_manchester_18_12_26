import {useState} from 'react';
import {X} from 'lucide-react';
import {useInteriorPlanDialog} from '../utils/interiorPlanDialog';
import {LOWER_GF_PRESETS, LOWER_GF_ROOMS, LOWER_GF_UNITS, type LowerGfPresetKey, type LowerGfUnitId} from '../data/lowerGfPlan';

interface LowerGfPlanModalProps {
  activePreset: LowerGfPresetKey;
  onSelectRoom: (preset: LowerGfPresetKey) => void;
  onClose: () => void;
}
const pointsAttr=(points:ReadonlyArray<readonly [number,number]>)=>points.map(([x,z])=>x+','+z).join(' ');
const roomPreset=(id:string):LowerGfPresetKey|undefined=>{
  // Only real native viewing points; no fabricated view into entry/storage.
  const key=id.endsWith('_living')?id.replace('_living','_lounge'):id;
  const preset=LOWER_GF_PRESETS[key as LowerGfPresetKey];
  return preset?.planPinPct?preset.key:undefined;
};
export function LowerGfPlanModal({activePreset,onSelectRoom,onClose}:LowerGfPlanModalProps){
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
            <svg data-visitor-lgf-schematic viewBox={[left,top,right-left,bottom-top].join(' ')} className="mx-auto block max-h-[55vh] w-full" role="img" aria-label="Illustrative apartment layout, select room buttons below for accessible navigation">
              {rooms.map(r=>{const k=roomPreset(r.id),active=k===activePreset,cx=r.polygonXZ.reduce((s,p)=>s+p[0],0)/r.polygonXZ.length,cz=r.polygonXZ.reduce((s,p)=>s+p[1],0)/r.polygonXZ.length;
                const label=r.id.endsWith('_living')?['Living / dining',' / kitchen']:r.id.endsWith('_entry')?['Entry']:r.id.endsWith('_st')?['Storage']:[r.name];
                return <g key={r.id} className={k?'cursor-pointer':''} onClick={k?()=>selectRoom(k):undefined}>
                  <polygon points={pointsAttr(r.polygonXZ)} data-visitor-room={r.id} fill={active?'#e2c783':r.unit==='g13'?'#dce7d8':r.unit==='g12'?'#e5e6ce':'#dbe5e7'} stroke="#55695f" strokeWidth=".09" strokeLinejoin="round"/>
                  <text x={cx} y={cz-(label.length-1)*.16} fill="#344a3c" fontSize={unit==='all'?.29:.28} textAnchor="middle" fontWeight="600" pointerEvents="none">{label.map((l,i)=><tspan key={l} x={cx} dy={i===0?0:.32}>{l}</tspan>)}</text>
                </g>})}
            </svg>
            <p className="pt-1 text-center text-[11px] text-[#435448]">Model layout only. Choose a room to explore in 3D.</p>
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
