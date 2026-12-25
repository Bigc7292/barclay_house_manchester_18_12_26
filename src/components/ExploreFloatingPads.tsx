import {
  ChevronDown,
  ChevronUp,
  Compass,
  GripHorizontal,
  Move,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Map3DCameraStats, Map3DMotionVector, Map3DNavCommand } from './GoogleMap3DSurroundings';

interface Pos {
  x: number;
  y: number;
}

interface ExploreFloatingPadsProps {
  dockRef: React.RefObject<HTMLDivElement | null>;
  camStats: Map3DCameraStats;
  pedestrian?: boolean;
  onExitPedestrian?:()=>void;
  orbitActive: boolean;
  lookOpen: boolean;
  moveOpen: boolean;
  motionVectorRef: React.MutableRefObject<Map3DMotionVector>;
  onLookOpenChange: (open: boolean) => void;
  onMoveOpenChange: (open: boolean) => void;
  onToggleOrbit: () => void;
  onDispatchNav: (
    cmd:
      | { type: 'rotate'; delta: number }
      | { type: 'tilt'; delta: number }
      | { type: 'zoom'; factor: number }
      | { type: 'pan'; forward: number; right: number }
      | { type: 'birdseye' }
      | { type: 'orbit'; active: boolean }
      | { type: 'reset' }
  ) => void;
  onResetToBarclay: () => void;
  onMotionActiveChange: (active: boolean) => void;
}

function clampPos(pos: Pos, el: HTMLElement | null, container: HTMLElement | null): Pos {
  if (!el || !container) return pos;
  const cw = container.clientWidth;
  const ch = container.clientHeight;
  const ew = el.offsetWidth;
  const eh = el.offsetHeight;
  const maxX = Math.max(8, cw - ew - 8);
  const maxY = Math.max(8, ch - eh - 8);
  return {
    x: Math.round(Math.max(8, Math.min(maxX, pos.x))),
    y: Math.round(Math.max(8, Math.min(maxY, pos.y))),
  };
}

function useDraggablePad(
  elRef: React.RefObject<HTMLDivElement | null>,
  containerRef: React.RefObject<HTMLDivElement | null>,
  pos: Pos | null,
  setPos: React.Dispatch<React.SetStateAction<Pos | null>>,
  onTap?: () => void
) {
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);

  const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (dragRef.current || e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button[data-no-drag="true"]')) return;
    e.preventDefault();
    e.stopPropagation();
    const current = pos ?? {
      x: elRef.current?.offsetLeft ?? 12,
      y: elRef.current?.offsetTop ?? 12,
    };
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: current.x,
      origY: current.y,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (Math.hypot(dx, dy) > 5) d.moved = true;
    if (!d.moved) return;
    const next = clampPos(
      { x: d.origX + dx, y: d.origY + dy },
      elRef.current,
      containerRef.current
    );
    setPos(next);
  };

  const onPointerUpOrCancel = (e: React.PointerEvent<HTMLElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const wasTap = !d.moved;
    dragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (wasTap && e.type === 'pointerup') onTap?.();
  };

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp: onPointerUpOrCancel,
    onPointerCancel: onPointerUpOrCancel,
    onLostPointerCapture: onPointerUpOrCancel,
  };
}

export function ExploreFloatingPads({
  dockRef,
  camStats,
  pedestrian,onExitPedestrian,
  orbitActive,
  lookOpen,
  moveOpen,
  motionVectorRef,
  onLookOpenChange,
  onMoveOpenChange,
  onToggleOrbit,
  onDispatchNav,
  onResetToBarclay,
  onMotionActiveChange,
}: ExploreFloatingPadsProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const lookElRef = useRef<HTMLDivElement>(null);
  const moveElRef = useRef<HTMLDivElement>(null);

  const [dockInset, setDockInset] = useState(88);
  const [lookPos, setLookPos] = useState<Pos | null>(null);
  const [movePos, setMovePos] = useState<Pos | null>(null);

  // Touchpad / Joystick visual puck offsets (-1..1)
  const [lookPuck, setLookPuck] = useState<Pos>({ x: 0, y: 0 });
  const [movePuck, setMovePuck] = useState<Pos>({ x: 0, y: 0 });

  const lookPadRef = useRef<HTMLDivElement>(null);
  const movePadRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const dock = dockRef.current;
    const viewport = containerRef.current?.parentElement;
    if (!dock || !viewport) return;
    const update = () => {
      const area = viewport.getBoundingClientRect();
      const dockTop = dock.getBoundingClientRect().top;
      setDockInset(Math.max(8, Math.min(area.height - 42, Math.ceil(area.bottom - dockTop + 8))));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(dock);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [dockRef]);

  const previousSize=useRef({w:0,h:0});
  useLayoutEffect(() => {
    const syncLayout = () => {
      const c = containerRef.current;
      if (!c) return;
      const cw = c.clientWidth;
      const ch = c.clientHeight;
      const isCompact = cw < 768;
      const {w:oldW,h:oldH}=previousSize.current;
      previousSize.current={w:cw,h:ch};
      const scale=(prev:Pos|null)=>prev && oldW && oldH ? {x:prev.x*cw/oldW,y:prev.y*ch/oldH}:prev;
      if (lookElRef.current) {
        setLookPos((prev) => {
          const w = lookElRef.current!.offsetWidth;
          const seed = scale(prev) ?? { x: cw - w - 12, y: 12 };
          return clampPos(seed, lookElRef.current, c);
        });
      }
      if (moveElRef.current) {
        setMovePos((prev) => {
          const w = moveElRef.current!.offsetWidth;
          const h = moveElRef.current!.offsetHeight;
          const seed =
            scale(prev) ??
            (isCompact
              ? { x: 12, y: Math.max(12, ch - h - 12) }
              : { x: cw - w - 12, y: Math.max(12, ch - h - 12) });
          return clampPos(seed, moveElRef.current, c);
        });
      }
    };

    syncLayout();
    const observer=new ResizeObserver(syncLayout);
    if(containerRef.current)observer.observe(containerRef.current);
    return ()=>observer.disconnect();
  }, [lookOpen, moveOpen]);

  const lookHeaderDrag = useDraggablePad(lookElRef, containerRef, lookPos, setLookPos, () =>
    onLookOpenChange(!lookOpen)
  );
  const moveHeaderDrag = useDraggablePad(moveElRef, containerRef, movePos, setMovePos, () =>
    onMoveOpenChange(!moveOpen)
  );

  const lookStickIdRef = useRef<number | null>(null);
  const moveStickIdRef = useRef<number | null>(null);
  const zoomIdRef = useRef<number | null>(null);
  const zoomDirectionRef = useRef(0);
  const taps = useRef(Array.from({length:3},()=>({start:0,timer:0})));
  const stopChannel = useCallback((channel: number, updatePuck = true) => {
    window.clearTimeout(taps.current[channel].timer);
    const v = motionVectorRef.current;
    if (channel === 0) { zoomIdRef.current = null; v.zoomRate = 0; }
    if (channel === 1) {
      lookStickIdRef.current = null; v.dHeading = 0; v.dTilt = 0;
      if (updatePuck) setLookPuck({x:0,y:0});
    }
    if (channel === 2) {
      moveStickIdRef.current = null; v.panForward = 0; v.panRight = 0;
      if (updatePuck) setMovePuck({x:0,y:0});
    }
    if (!v.dHeading && !v.dTilt && !v.zoomRate && !v.panForward && !v.panRight) onMotionActiveChange(false);
  }, [motionVectorRef, onMotionActiveChange]);
  useLayoutEffect(() => {
    if (!lookOpen) { stopChannel(0); stopChannel(1); }
    if (!moveOpen) stopChannel(2);
  }, [lookOpen, moveOpen, stopChannel]);
  useEffect(() => {
    const stopAll = () => { for (const channel of [0,1,2]) stopChannel(channel); };
    const onVisibility = () => { if (document.hidden) stopAll(); };
    window.addEventListener('blur', stopAll);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('blur', stopAll);
      document.removeEventListener('visibilitychange', onVisibility);
      for (const channel of [0,1,2]) stopChannel(channel, false);
    };
  }, [stopChannel]);

  // 1-Finger Look / Tilt Touchpad handlers
  const updateLookStick = (clientX: number, clientY: number) => {
    const pad = lookPadRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const nx = Math.max(-1, Math.min(1, ((clientX - rect.left) / rect.width) * 2 - 1));
    const ny = Math.max(-1, Math.min(1, ((clientY - rect.top) / rect.height) * 2 - 1));
    setLookPuck({ x: nx, y: ny });
    motionVectorRef.current.dHeading = nx * 95;
    motionVectorRef.current.dTilt = -ny * 46;
    onMotionActiveChange(true);
  };

  // 1-Finger Move Joystick handlers
  const updateMoveStick = (clientX: number, clientY: number) => {
    const pad = movePadRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const rawX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const rawY = ((clientY - rect.top) / rect.height) * 2 - 1;
    const mag = Math.hypot(rawX, rawY);
    const nx = mag > 1 ? rawX / mag : rawX;
    const ny = mag > 1 ? rawY / mag : rawY;
    setMovePuck({ x: nx, y: ny });
    motionVectorRef.current.panRight = nx;
    motionVectorRef.current.panForward = -ny;
    onMotionActiveChange(true);
  };

  // A normal tap gets a short impulse; cancellations never extend travel.
  const begin = (index:number) => {
    const tap = taps.current[index];
    window.clearTimeout(tap.timer);
    tap.start = performance.now();
  };
  const release = (index:number) => {
    const tap = taps.current[index];
    const delay = 110 - (performance.now() - tap.start);
    if (delay > 0) tap.timer = window.setTimeout(() => stopChannel(index), delay);
    else stopChannel(index);
  };
  const startZoomHold = (rate: number) => (e: React.PointerEvent<HTMLButtonElement>) => {
    if (zoomIdRef.current !== null || e.button !== 0) return;
    e.preventDefault();
    zoomIdRef.current = e.pointerId;
    begin(0);
    e.currentTarget.setPointerCapture(e.pointerId);
    zoomDirectionRef.current = rate;
    taps.current[0].timer = window.setTimeout(() => {
      motionVectorRef.current.zoomRate = rate;
      onMotionActiveChange(true);
    }, 110);
  };
  const endZoomHold = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (zoomIdRef.current !== e.pointerId) return;
    const rate = zoomDirectionRef.current;
    const quickTap = e.type === 'pointerup' && motionVectorRef.current.zoomRate === 0;
    stopChannel(0);
    if (quickTap) onDispatchNav({type:'zoom',factor:rate < 0 ? .86 : 1.16});
  };

  // Unused Map3DNavCommand type reference guard is clean
  const _fireBirdseye = () => {
    const cmd: Extract<Map3DNavCommand, { type: 'birdseye' }> = { type: 'birdseye', nonce: 0 };
    onDispatchNav({ type: cmd.type });
  };

  return (
    <div ref={containerRef} style={{bottom:dockInset}} className="pointer-events-none absolute inset-x-0 top-0 z-20 overflow-hidden">
      {/* 1. Retractable & Movable LOOK Tab (main > div:nth-of-type(2) > div:nth-of-type(1)) */}
      <div
        ref={lookElRef}
        style={
          lookPos
            ? { left: lookPos.x, top: lookPos.y }
            : { right: 12, top: 12 }
        }
        className="gallery-native-map-pad pointer-events-auto absolute max-h-[calc(100%-16px)] overflow-y-auto overscroll-contain border border-zinc-800 bg-zinc-950/92 shadow-xl"
      >
        {!lookOpen ? (
          <div
            {...lookHeaderDrag}
            role="button"
            tabIndex={0}
            aria-label="Expand Look controls (drag to move)"
            title="Tap to expand Look pad or drag anywhere on screen"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') onLookOpenChange(true);
            }}
            className="flex cursor-grab touch-none items-center gap-1.5 px-2 py-1.5 text-[11px] font-medium text-zinc-200 select-none hover:bg-zinc-900 active:cursor-grabbing"
          >
            <GripHorizontal className="h-3 w-3 text-zinc-300" />
            <Compass className="h-3.5 w-3.5 text-amber-400" />
            <span>Look</span>
            <span className="font-mono text-[10px] text-zinc-400 tabular-nums">
              {camStats.heading}°
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
          </div>
        ) : (
          <div className="flex w-[156px] flex-col gap-1.5 p-2">
            {/* Draggable Header */}
            <div
              {...lookHeaderDrag}
              className="flex cursor-grab touch-none items-center justify-between gap-1 border-b border-zinc-800/80 pb-1 text-[10px] font-semibold tracking-wide text-zinc-200 uppercase select-none active:cursor-grabbing"
            >
              <span className="flex items-center gap-1">
                <GripHorizontal className="h-3 w-3 text-zinc-300" />
                <Compass className="h-3 w-3 text-amber-400" />
                Look
              </span>
              <div className="flex items-center gap-1">
                <span className="font-mono text-zinc-400 tabular-nums">{camStats.heading}°</span>
                <button
                  type="button"
                  data-no-drag="true"
                  onClick={() => onLookOpenChange(false)}
                  aria-label="Retract Look controls"
                  className="flex h-5 w-5 items-center justify-center border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white"
                >
                  <ChevronUp className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Hold-to-Zoom +/- */}
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onPointerDown={startZoomHold(-1.15)}
                onPointerUp={endZoomHold}
                onPointerCancel={endZoomHold}
                onLostPointerCapture={endZoomHold}
                onClick={(e) => { if (e.detail === 0) onDispatchNav({type:'zoom',factor:0.86}); }}
                title="Hold to zoom in"
                aria-label="Zoom in"
                className="flex h-8 touch-none items-center justify-center gap-1 border border-zinc-800 bg-zinc-900 text-[11px] font-medium text-zinc-200 select-none hover:border-amber-400/60 hover:text-white"
              >
                <ZoomIn className="h-3.5 w-3.5" />
                <span>In</span>
              </button>
              <button
                type="button"
                onPointerDown={startZoomHold(1.15)}
                onPointerUp={endZoomHold}
                onPointerCancel={endZoomHold}
                onLostPointerCapture={endZoomHold}
                onClick={(e) => { if (e.detail === 0) onDispatchNav({type:'zoom',factor:1.16}); }}
                title="Hold to zoom out"
                aria-label="Zoom out"
                className="flex h-8 touch-none items-center justify-center gap-1 border border-zinc-800 bg-zinc-900 text-[11px] font-medium text-zinc-200 select-none hover:border-amber-400/60 hover:text-white"
              >
                <ZoomOut className="h-3.5 w-3.5" />
                <span>Out</span>
              </button>
            </div>

            {/* 1-Finger Orbit & Tilt Touchpad */}
            <div
              ref={lookPadRef}
              aria-label="One-finger look and tilt pad"
              onPointerDown={(e) => {
                if (lookStickIdRef.current !== null || e.button !== 0) return;
                e.preventDefault();
                lookStickIdRef.current = e.pointerId;
                begin(1);
                e.currentTarget.setPointerCapture(e.pointerId);
                updateLookStick(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (lookStickIdRef.current === e.pointerId) updateLookStick(e.clientX, e.clientY);
              }}
              onPointerUp={(e) => {
                if (lookStickIdRef.current !== e.pointerId) return;
                lookStickIdRef.current = null;
                release(1);
              }}
              onPointerCancel={(e) => {
                if (lookStickIdRef.current === e.pointerId) stopChannel(1);
              }}
              onLostPointerCapture={(e) => {
                if (lookStickIdRef.current === e.pointerId) stopChannel(1);
              }}
              className="relative h-[86px] w-full touch-none overflow-hidden border border-zinc-700/80 bg-zinc-900/90 select-none"
            >
              {/* Crosshair */}
              <div className="pointer-events-none absolute top-1/2 right-0 left-0 h-px bg-zinc-800" />
              <div className="pointer-events-none absolute top-0 bottom-0 left-1/2 w-px bg-zinc-800" />
              <span className="pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 text-[9px] text-zinc-300">
                Tilt ↑
              </span>
              <span className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 text-[9px] text-zinc-300">
                Tilt ↓
              </span>
              <span className="pointer-events-none absolute top-1/2 left-1.5 -translate-y-1/2 text-[9px] text-zinc-300">
                ↺
              </span>
              <span className="pointer-events-none absolute top-1/2 right-1.5 -translate-y-1/2 text-[9px] text-zinc-300">
                ↻
              </span>

              {/* Thumb Puck */}
              <div
                style={{
                  transform: `translate(${lookPuck.x * 48}px, ${lookPuck.y * 26}px)`,
                }}
                className="pointer-events-none absolute top-1/2 left-1/2 -mt-3 -ml-3 flex h-6 w-6 items-center justify-center border border-amber-400 bg-amber-500/30 shadow"
              >
                <div className="h-1.5 w-1.5 bg-amber-300" />
              </div>
            </div>



            {/* Quick 360° Orbit & District Overview */}
            {pedestrian ? <button type="button" onClick={onExitPedestrian} className="border border-zinc-800 bg-zinc-900 py-1.5 text-[11px] text-zinc-200">Back to overview</button> : <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={onToggleOrbit}
                className={`border py-1.5 text-[10px] font-medium transition ${
                  orbitActive
                    ? 'border-amber-400 bg-amber-500 text-zinc-950'
                    : 'border-zinc-800 bg-zinc-900 text-zinc-200 hover:border-zinc-700 hover:text-white'
                }`}
              >
                {orbitActive ? 'Stop' : '360°'}
              </button>
              <button
                type="button"
                onClick={_fireBirdseye}
                className="border border-zinc-800 bg-zinc-900 py-1.5 text-[10px] font-medium text-zinc-200 transition hover:border-amber-400/60 hover:text-white"
              >
                Overview
              </button>
            </div>}
          </div>
        )}
      </div>

      {/* 2. Retractable & Movable MOVE Tab (main > div:nth-of-type(2) > div:nth-of-type(2)) */}
      <div
        ref={moveElRef}
        style={
          movePos
            ? { left: movePos.x, top: movePos.y }
            : { left: 12, bottom: 48 }
        }
        className="gallery-native-map-pad pointer-events-auto absolute max-h-[calc(100%-16px)] overflow-y-auto overscroll-contain border border-zinc-800 bg-zinc-950/92 shadow-xl"
      >
        {!moveOpen ? (
          <div
            {...moveHeaderDrag}
            role="button"
            tabIndex={0}
            aria-label="Expand Move joystick (drag to move)"
            title="Tap to expand Move joystick or drag anywhere on screen"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') onMoveOpenChange(true);
            }}
            className="flex cursor-grab touch-none items-center gap-1.5 px-2 py-1.5 text-[11px] font-medium text-zinc-200 select-none hover:bg-zinc-900 active:cursor-grabbing"
          >
            <GripHorizontal className="h-3 w-3 text-zinc-300" />
            <Move className="h-3.5 w-3.5 text-cyan-400" />
            <span>Move</span>
            <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
          </div>
        ) : (
          <div className="flex w-[142px] flex-col gap-1.5 p-2">
            {/* Draggable Header */}
            <div
              {...moveHeaderDrag}
              className="flex cursor-grab touch-none items-center justify-between gap-1 border-b border-zinc-800/80 pb-1 text-[10px] font-semibold tracking-wide text-zinc-200 uppercase select-none active:cursor-grabbing"
            >
              <span className="flex items-center gap-1">
                <GripHorizontal className="h-3 w-3 text-zinc-300" />
                <Move className="h-3 w-3 text-cyan-400" />
                Move
              </span>
              <button
                type="button"
                data-no-drag="true"
                onClick={() => onMoveOpenChange(false)}
                aria-label="Retract Move controls"
                className="flex h-5 w-5 items-center justify-center border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white"
              >
                <ChevronUp className="h-3.5 w-3.5" />
              </button>
            </div>

            {pedestrian && <div className="text-[10px] leading-tight text-zinc-200">Explore 3D imagery · WASD to walk, arrows to look. Approximate eye height.</div>}
            {/* 1-Finger Virtual Move Joystick */}
            <div className="flex justify-center py-0.5">
              <div
                ref={movePadRef}
                aria-label="One-finger map move joystick"
                onPointerDown={(e) => {
                if (moveStickIdRef.current !== null || e.button !== 0) return;
                e.preventDefault();
                moveStickIdRef.current = e.pointerId;
                begin(2);
                e.currentTarget.setPointerCapture(e.pointerId);
                updateMoveStick(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (moveStickIdRef.current === e.pointerId) updateMoveStick(e.clientX, e.clientY);
              }}
              onPointerUp={(e) => {
                if (moveStickIdRef.current !== e.pointerId) return;
                moveStickIdRef.current = null;
                release(2);
              }}
              onPointerCancel={(e) => {
                if (moveStickIdRef.current === e.pointerId) stopChannel(2);
              }}
              onLostPointerCapture={(e) => {
                if (moveStickIdRef.current === e.pointerId) stopChannel(2);
              }}
              className="relative h-[100px] w-[100px] touch-none rounded-full border border-zinc-700 bg-zinc-900/95 select-none"
              >
                <div className="pointer-events-none absolute top-1/2 right-2 left-2 h-px bg-zinc-800" />
                <div className="pointer-events-none absolute top-2 bottom-2 left-1/2 w-px bg-zinc-800" />
                <span className="pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 text-[9px] text-zinc-300">
                  ▲
                </span>
                <span className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 text-[9px] text-zinc-300">
                  ▼
                </span>
                <span className="pointer-events-none absolute top-1/2 left-1.5 -translate-y-1/2 text-[9px] text-zinc-300">
                  ◀
                </span>
                <span className="pointer-events-none absolute top-1/2 right-1.5 -translate-y-1/2 text-[9px] text-zinc-300">
                  ▶
                </span>

                {/* Joystick Puck */}
                <div
                  style={{
                    transform: `translate(${movePuck.x * 32}px, ${movePuck.y * 32}px)`,
                  }}
                  className="pointer-events-none absolute top-1/2 left-1/2 -mt-4 -ml-4 flex h-8 w-8 items-center justify-center rounded-full border border-cyan-400 bg-cyan-500/30 shadow"
                >
                  <div className="h-2 w-2 rounded-full bg-cyan-300" />
                </div>
              </div>
            </div>

            {/* Reset Home */}
            <button
              type="button"
              onClick={onResetToBarclay}
              className="flex items-center justify-center gap-1 border border-zinc-800 bg-zinc-900 py-1.5 text-[10px] font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Barclay Home</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
