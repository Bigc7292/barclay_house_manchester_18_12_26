import {useState} from 'react';
import {X} from 'lucide-react';
import {useInteriorPlanDialog} from '../utils/interiorPlanDialog';
import {MusePresentationSheet} from './MusePresentationSheet';
import {museModelSheet} from '../data/musePresentationPlans';
import {LOWER_GF_PRESETS, LOWER_GF_UNITS, type LowerGfPresetKey, type LowerGfUnitId} from '../data/lowerGfPlan';

interface LowerGfPlanModalProps {
  activePreset: LowerGfPresetKey;
  onSelectRoom: (preset: LowerGfPresetKey) => void;
  onClose: () => void;
}
export function LowerGfPlanModal({activePreset,onSelectRoom,onClose}:LowerGfPlanModalProps){
  const dialogRef=useInteriorPlanDialog(onClose);
  const [unit,setUnit]=useState<LowerGfUnitId>(()=>LOWER_GF_PRESETS[activePreset].unit);
  const units=LOWER_GF_UNITS.filter(u=>unit==='all'||u.id===unit);
  const pins=Object.values(LOWER_GF_PRESETS).filter(p=>p.planPinPct&&(unit==='all'||p.unit===unit));
  const selectRoom=(preset:LowerGfPresetKey)=>{onSelectRoom(preset);onClose()};
  return <dialog ref={dialogRef} data-interior-plan-dialog role="dialog" aria-modal="true"
    aria-label="Lower Ground Floor 2D Plan"
    className="fixed inset-0 m-0 flex h-full max-h-none w-full max-w-none items-center justify-center border-0 bg-transparent p-2 text-zinc-100 backdrop:bg-black/80 sm:p-5">
    <div className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden border border-zinc-800 bg-zinc-950 shadow-2xl">
      <div className="flex items-center justify-between gap-2 border-b border-zinc-800 px-3 py-2.5 sm:px-4">
        <div><h2 className="text-sm font-semibold text-white">Barclay House – Lower Ground Floor</h2>
          <p className="text-xs text-zinc-300">Furnished presentation plans and accessible room viewing points.</p></div>
        <button type="button" onClick={onClose} aria-label="Close floor plan" data-plan-dialog-close className="flex h-11 w-11 shrink-0 items-center justify-center border border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-white"><X className="h-4 w-4"/></button>
      </div>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3 sm:p-4">
        <div className="flex flex-wrap gap-2" aria-label="Choose apartment">
          {([{id:'all',label:'All apartments'},...LOWER_GF_UNITS] as const).map(u=><button type="button" key={u.id} aria-pressed={unit===u.id} onClick={()=>setUnit(u.id)} className={'min-h-[44px] rounded border px-3 text-xs font-medium '+(unit===u.id?'border-amber-400 bg-amber-500 text-zinc-950':'border-zinc-700 bg-zinc-900 text-zinc-100')}>{u.label}</button>)}
        </div>
        <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_260px]">
          <MusePresentationSheet key={unit} sheet={museModelSheet(unit)} label={unit==='all'?'Lower Ground Floor':units[0]?.label??'Apartment'}/>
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
