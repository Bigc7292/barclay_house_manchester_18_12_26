import { useInteriorPlanDialog } from '../utils/interiorPlanDialog';
import { X } from 'lucide-react';
import type { InteriorPresetKey } from '../data/barclayGeo';
import { TWO_BED_ROOMS } from '../data/twoBedPlan';
import {MusePresentationSheet} from './MusePresentationSheet';
import {museModelSheet} from '../data/musePresentationPlans';

interface TwoBedPlanModalProps {
  activePreset: InteriorPresetKey;
  onSelectRoom: (preset: InteriorPresetKey) => void;
  onClose: () => void;
}

export function TwoBedPlanModal({
  activePreset,
  onSelectRoom,
  onClose,
}: TwoBedPlanModalProps) {
  const dialogRef = useInteriorPlanDialog(onClose);

  return (
    <dialog
      ref={dialogRef}
      data-interior-plan-dialog
      className="fixed inset-0 m-0 flex h-full max-h-none w-full max-w-none items-center justify-center border-0 bg-transparent p-2 text-zinc-100 backdrop:bg-black/80 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Two Bed Apartment Interactive Floor Plan"
    >
      <div className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden border border-zinc-800 bg-zinc-950 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 px-3 py-2.5 sm:px-4">
          <div className="min-w-0">
            <h2 className="truncate text-xs font-semibold text-white sm:text-sm">
              Barclay House — Two Bed Apartment (Apt 02 / 03)
            </h2>
            <p className="font-mono text-[10px] text-zinc-400 tabular-nums sm:text-[11px]">
              2B3P · Model area ≈ 63.0 m² · Model floor-to-floor 3.663 m
            </p>
            <p className="text-[11px] text-zinc-300">
              Illustrative model · measurements not independently verified.
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close floor plan"
              data-plan-dialog-close
              className="flex h-11 w-11 shrink-0 items-center justify-center border border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
            <div className="grid gap-4 lg:grid-cols-[1fr_290px]">
              <MusePresentationSheet sheet={museModelSheet('apt_02')} label="Two Bed Apartment (Apt 02 / 03)"/>
              <div className="space-y-3 text-xs">
                <div className="border border-zinc-800 bg-zinc-900/70 p-3">
                  <div className="font-semibold text-white">Modeled room areas (approximate)</div>
                  <div className="mt-2 divide-y divide-zinc-800/80 font-mono text-[11px] tabular-nums">
                    {TWO_BED_ROOMS.map((room) => {
                      const active = activePreset === room.presetKey;
                      return (
                        <button
                          key={room.id}
                          type="button"
                          onClick={() => {
                            onSelectRoom(room.presetKey);
                            onClose();
                          }}
                          className={`flex min-h-[44px] w-full items-center justify-between gap-2 py-1.5 text-left transition hover:text-amber-200 ${
                            active ? 'text-amber-300' : 'text-zinc-200'
                          }`}
                        >
                          <span>{room.name}</span>
                          <span className="text-amber-300">{room.areaSqm.toFixed(1)} m²</span>
                        </button>
                      );
                    })}
                    <div className="flex items-center justify-between pt-2 font-semibold text-white">
                      <span>Model total (approx.)</span>
                      <span>63.0 m²</span>
                    </div>
                  </div>
                </div>

                <div className="border border-zinc-800 bg-zinc-900/70 p-3 text-[11px] leading-relaxed text-zinc-400">
                  Model ceiling clear height 2.75 m · Dual-aspect north/east glazing · Hinged interior
                  doors interactive in Walk and Dollhouse modes.
                </div>
              </div>
            </div>
        </div>
      </div>
    </dialog>
  );
}
