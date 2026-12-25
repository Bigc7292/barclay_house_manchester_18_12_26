import type { ReactNode } from 'react';
import { Blinds, ChevronDown, ChevronUp, Lightbulb, Power, Tv } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';
import { interiorRoomClearance } from '../utils/interiorRoomClearance';
import {
  TV_CHANNEL_SHORT_LABELS,
  type TvChannelId,
} from '../three/interactiveProps';

interface RoomInteractiveControlsProps {
  hudCollapsible?: boolean;
  tvChannel: TvChannelId;
  extraControl?: ReactNode;
  tvLocalAudioLabel?: string;
  tvWelcomeMode?: boolean;
  tvDisabled?: boolean;
  tvUnavailableLabel?: string;
  lampsOn: boolean;
  mainLightsOn: boolean;
  curtainsOpen: boolean;
  onCycleTv: () => void;
  onToggleLamps: () => void;
  onToggleMainLights: () => void;
  onToggleCurtains: () => void;
}

export function RoomInteractiveControls({
  hudCollapsible = false,
  tvChannel,
  extraControl,
  tvLocalAudioLabel,
  tvWelcomeMode=false,
  tvDisabled=false,
  tvUnavailableLabel,
  lampsOn,
  mainLightsOn,
  curtainsOpen,
  onCycleTv,
  onToggleLamps,
  onToggleMainLights,
  onToggleCurtains,
}: RoomInteractiveControlsProps) {
  const [collapsed, setCollapsed] = useState(false);
  const roomPanelRef = useRef<HTMLDivElement>(null);
  // Only clean-HUD review routes: after wrap, expand/collapse and viewport resize,
  // keep the mini-map (& room hint) below the rendered Room controls.
  useLayoutEffect(()=>{
    const panel=roomPanelRef.current,viewer=panel?.closest<HTMLElement>('[data-scene-ready]');
    if(!hudCollapsible||!panel||!viewer)return;
    const reset=()=>{
      viewer.style.removeProperty('--interior-room-clearance');
      delete viewer.dataset.interiorRoomMeasured;
    };
    const update=()=>{
      const b=panel.getBoundingClientRect();
      const clearance=interiorRoomClearance(viewer.getBoundingClientRect().top,b.bottom,b.height);
      if(clearance===null){reset();return;}
      viewer.style.setProperty('--interior-room-clearance',clearance+'px');
      viewer.dataset.interiorRoomMeasured='true';
    };
    const observer=new ResizeObserver(update);
    observer.observe(panel);observer.observe(viewer);window.addEventListener('resize',update);update();
    return ()=>{observer.disconnect();window.removeEventListener('resize',update);reset();};
  },[hudCollapsible]);
  const tvActive = tvChannel !== 'off';
  const tvShort = tvUnavailableLabel ?? tvLocalAudioLabel ?? TV_CHANNEL_SHORT_LABELS[tvChannel];

  return (
    <div ref={roomPanelRef} className="pointer-events-none absolute top-3 left-3 z-20 max-w-[calc(100vw-1.5rem)] sm:top-4 sm:left-5">
      <div className="gallery-native-room-controls pointer-events-auto flex flex-wrap items-center gap-1 border border-zinc-800 bg-zinc-950/92 p-1 shadow-xl">
        {hudCollapsible && <button
          type="button"
          aria-expanded={!collapsed}
          aria-label={collapsed?'Show room controls':'Hide room controls'}
          title={collapsed?'Show room controls':'Hide room controls'}
          onClick={()=>setCollapsed(v=>!v)}
          className="flex h-7 items-center gap-1 border border-zinc-700 bg-zinc-950/90 px-1.5 text-[10px] font-medium text-zinc-200 hover:border-amber-400"
        >{collapsed ? <><ChevronDown className="h-3 w-3" /><span>Room controls</span></> : <ChevronUp className="h-3 w-3" />}</button>}
        {(!hudCollapsible||!collapsed) && <>
        <button
          type="button"
          onClick={onCycleTv}
          disabled={tvDisabled}
          aria-busy={tvUnavailableLabel==='Loading'||undefined}
          title={tvDisabled ? (tvUnavailableLabel==="Loading"?"TV is loading; turn it on when available":"Select an apartment with a TV") : tvWelcomeMode ? "Turn the Welcome TV on or off (original track or chosen local audio)" : tvLocalAudioLabel ? "Start or stop selected local TV audio" : "Turn TV on or switch channels (or click any TV in 3D)"}
          className={`flex items-center justify-center gap-1 border px-1.5 py-1 text-[10px] font-medium transition sm:px-2 sm:text-[11px] disabled:opacity-50 disabled:cursor-not-allowed ${
            tvActive
              ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-200'
              : 'border-zinc-700 bg-zinc-950/90 text-zinc-300 hover:border-cyan-400/60 hover:text-white'
          }`}
        >
          <Tv className="h-3 w-3 shrink-0" />
          <span className="whitespace-nowrap">TV · {tvShort}</span>
        </button>

        <button
          type="button"
          onClick={onToggleLamps}
          title="Turn room lamps on or off (or click any lamp in 3D)"
          className={`flex items-center justify-center gap-1 border px-1.5 py-1 text-[10px] font-medium transition sm:px-2 sm:text-[11px] ${
            lampsOn
              ? 'border-amber-400/80 bg-amber-500/25 text-amber-200'
              : 'border-zinc-700 bg-zinc-950/90 text-zinc-300 hover:border-amber-400/60 hover:text-white'
          }`}
        >
          <Lightbulb className="h-3 w-3 shrink-0" />
          <span className="whitespace-nowrap">Lamp · {lampsOn ? 'On' : 'Off'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleMainLights}
          title="Turn main ceiling light switch on or off"
          className={`flex items-center justify-center gap-1 border px-1.5 py-1 text-[10px] font-medium transition sm:px-2 sm:text-[11px] ${
            mainLightsOn
              ? 'border-amber-400/80 bg-amber-500/25 text-amber-200'
              : 'border-zinc-700 bg-zinc-950/90 text-zinc-300 hover:border-amber-400/60 hover:text-white'
          }`}
        >
          <Power className="h-3 w-3 shrink-0" />
          <span className="whitespace-nowrap">
            <span className="hidden sm:inline">Main </span>Light · {mainLightsOn ? 'On' : 'Off'}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleCurtains}
          title="Open or completely close curtains/blinds (or click any curtain in 3D)"
          className={`flex items-center justify-center gap-1 border px-1.5 py-1 text-[10px] font-medium transition sm:px-2 sm:text-[11px] ${
            !curtainsOpen
              ? 'border-amber-400/80 bg-amber-500/25 text-amber-200'
              : 'border-zinc-700 bg-zinc-950/90 text-zinc-300 hover:border-amber-400/60 hover:text-white'
          }`}
        >
          <Blinds className="h-3 w-3 shrink-0" />
          <span className="whitespace-nowrap">
            Curtains · {curtainsOpen ? 'Open' : 'Closed'}
          </span>
        </button>
        {extraControl}
        </>}
      </div>
    </div>
  );
}
