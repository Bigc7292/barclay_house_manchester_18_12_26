import { createNativeReadinessGate, type MapStartupStep } from '../utils/nativeStartup';
import { createNativeScheduleTrace, nativeScheduleOptions, prepareNativeModel } from '../utils/nativeScheduleTrace';
import { useEffect } from 'react';
import { useMap3D } from '@vis.gl/react-google-maps/3d';
import { attachReplacement, nativeProjectAsset, preflightNativeAsset } from '../utils/nativeReplacement';

// Keep the yard treatment independently switchable on the current project model.
const requestedYard=new URLSearchParams(location.search).get('yard');
const requestedNorth=new URLSearchParams(location.search).get('north')??'full';
const yardTrial=requestedYard==='off'?null:
  requestedYard==='middle'||requestedYard==='corner'?requestedYard:'clean';

export function NativeBuilding({onFailure,onReady,onStep}:{onFailure:()=>void;onReady:()=>void;onStep:(step:MapStartupStep)=>void}){
  const map=useMap3D();
  useEffect(()=>{
    if(!map)return;
    const request=new AbortController();
    let detach:(()=>void)|undefined;
    const url=new URL(nativeProjectAsset,location.origin).href;
    const options=nativeScheduleOptions(location.search), trace=createNativeScheduleTrace(options.trace);
    trace.mark('map-effect-start',{parallel:options.parallel});
    let gate:ReturnType<typeof createNativeReadinessGate>|undefined;
    let revealed=false;
    let frame=0;
    let transferReported=false;
    onStep('checking');
    function reportTransfer(){
      if(!request.signal.aborted&&!transferReported&&gate?.hasTransfer()){transferReported=true;trace.mark('full-transfer-accepted');onStep('waiting-city');}
    }
    const reveal=()=>{
      if(revealed||frame||request.signal.aborted||!gate?.ready())return;
      trace.mark('reveal-queued');
      frame=requestAnimationFrame(()=>{
        frame=0;
        if(!request.signal.aborted&&gate?.ready()){revealed=true;trace.mark('on-ready');onReady();}
      });
    };
    const observe = typeof PerformanceObserver !== 'undefined' ? new PerformanceObserver(list=>{
      for(const entry of list.getEntries()){
        trace.resource(entry as PerformanceResourceTiming,url);
        gate?.observeTransfer(entry as PerformanceResourceTiming);
      }
      reportTransfer();
      reveal();
    }) : undefined;
    observe?.observe({type:'resource'});
    const onSteady=(event:Event)=>{
      const isSteady=(event as google.maps.maps3d.SteadyChangeEvent).isSteady;
      trace.mark('steady-change',{isSteady:Boolean(isSteady),gateInstalled:Boolean(gate)});
      if(revealed||request.signal.aborted||!gate)return;
      gate.observeSteady(Boolean(isSteady),performance.now());
      if(!isSteady)return;
      for(const entry of performance.getEntriesByName(url,'resource')){
        trace.resource(entry as PerformanceResourceTiming,url);
        gate.observeTransfer(entry as PerformanceResourceTiming);
      }
      reportTransfer();
      reveal();
    };
    map.addEventListener('gmp-steadychange',onSteady);
    // Bounded event names only, no geographic coordinates. Do not alter the camera.
    const cameraEvents=['gmp-centerchange','gmp-rangechange','gmp-tiltchange','gmp-headingchange','gmp-animationend','gmp-fovchange'] as const;
    let cameraEventCount=0;
    const onCameraActivity=(event:Event)=>{
      if(cameraEventCount++<24)trace.mark('camera-activity',{event:event.type});
    };
    if(options.trace)for(const name of cameraEvents)map.addEventListener(name,onCameraActivity);

    async function place(host:HTMLElement){
      try{
        // Native renderer requires a plain .glb URL. Preflight returns validated exact full size.
        const {bytes,lib}=await prepareNativeModel(options.parallel,request.signal,
          ()=>preflightNativeAsset(url,request.signal),
          ()=>google.maps.importLibrary('maps3d') as Promise<google.maps.Maps3DLibrary>,trace.mark);
        if(!request.signal.aborted){
          gate=createNativeReadinessGate(url,performance.now(),bytes);
          trace.mark('readiness-gate-installed',{expectedBytes:bytes});
          onStep('loading-scene');
          detach=attachReplacement(host,lib,url,onFailure,yardTrial,requestedNorth,new URLSearchParams(location.search).get('east')!=='off',new URLSearchParams(location.search).get('rearSeam')!=='off',new URLSearchParams(location.search).get('yardRear')==='trial',trace.mark);
        }
      }catch{trace.mark('prepare-failed',{aborted:request.signal.aborted});if(!request.signal.aborted)onFailure();}
    }
    void place(map);
    return ()=>{trace.mark('cleanup');request.abort();observe?.disconnect();cancelAnimationFrame(frame);map.removeEventListener('gmp-steadychange',onSteady);if(options.trace)for(const name of cameraEvents)map.removeEventListener(name,onCameraActivity);detach?.();};
  },[map,onFailure,onReady,onStep]);
  return null;
}
