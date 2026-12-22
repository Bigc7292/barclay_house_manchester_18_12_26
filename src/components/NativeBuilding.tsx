import { projectSceneReady } from '../utils/nativeStartup';
import { createNativeScheduleTrace, nativeTraceEnabled } from '../utils/nativeScheduleTrace';
import { useEffect } from 'react';
import { useMap3D } from '@vis.gl/react-google-maps/3d';
import { attachReplacement, nativeProjectAssetForSearch, preflightNativeAsset } from '../utils/nativeReplacement';

// Keep the yard treatment independently switchable on the current project model.
const requestedYard=new URLSearchParams(location.search).get('yard');
const requestedNorth=new URLSearchParams(location.search).get('north')??'full';
const yardTrial=requestedYard==='off'?null:
  requestedYard==='middle'||requestedYard==='corner'?requestedYard:'clean';

export function NativeBuilding({onFailure,onReady}:{onFailure:()=>void;onReady:()=>void}){
  const map=useMap3D();
  useEffect(()=>{
    if(!map)return;
    const request=new AbortController();
    let detach:(()=>void)|undefined;
    const url=new URL(nativeProjectAssetForSearch(location.search),location.origin).href;
    const trace=createNativeScheduleTrace(nativeTraceEnabled(location.search));
    trace.mark('map-effect-start');
    let installedAt=Infinity;
    let revealed=false;
    let frame=0;
    let nativeTransfer:PerformanceResourceTiming|undefined;
    const observe = typeof PerformanceObserver !== 'undefined' ? new PerformanceObserver(list=>{
      for(const entry of list.getEntries()){
        const timing=entry as PerformanceResourceTiming;
        trace.resource(timing,url);
        if(projectSceneReady(timing,url,installedAt,Infinity)){
          if(!nativeTransfer)trace.mark('full-transfer-accepted');
          nativeTransfer=timing;
        }
      }
    }) : undefined;
    observe?.observe({type:'resource'});
    const onSteady=(event:Event)=>{
      const isSteady=(event as google.maps.maps3d.SteadyChangeEvent).isSteady;
      trace.mark('steady-change',{isSteady:Boolean(isSteady),gateInstalled:Number.isFinite(installedAt)});
      if(revealed || request.signal.aborted || !isSteady) return;
      const now=performance.now();
      if(trace.enabled)for(const entry of performance.getEntriesByName(url,'resource'))trace.resource(entry as PerformanceResourceTiming,url);
      const downloaded=(nativeTransfer && projectSceneReady(nativeTransfer,url,installedAt,now)) ||
        performance.getEntriesByName(url,'resource').some(entry=>
        projectSceneReady(entry as PerformanceResourceTiming,url,installedAt,now));
      if(!downloaded) return;
      if(!nativeTransfer)trace.mark('full-transfer-accepted');
      revealed=true;
      trace.mark('reveal-queued');
      frame=requestAnimationFrame(()=>{if(!request.signal.aborted){trace.mark('on-ready');onReady();}});
    };
    map.addEventListener('gmp-steadychange',onSteady);
    const cameraEvents=['gmp-centerchange','gmp-rangechange','gmp-tiltchange','gmp-headingchange','gmp-animationend','gmp-fovchange'] as const;
    let cameraEventCount=0;
    const onCameraActivity=(event:Event)=>{if(cameraEventCount++<24)trace.mark('camera-activity',{event:event.type});};
    if(trace.enabled)for(const name of cameraEvents)map.addEventListener(name,onCameraActivity);
    async function place(host:HTMLElement){
      try{
        // The native renderer needs a plain .glb URL. Use a file revision, not a query parameter.
        trace.mark('preflight-start');
        await preflightNativeAsset(url, request.signal);
        trace.mark('preflight-end');
        trace.mark('sdk-import-start');
        const lib=await google.maps.importLibrary('maps3d') as google.maps.Maps3DLibrary;
        trace.mark('sdk-import-end');
        if(!request.signal.aborted){
          installedAt=performance.now();
          trace.mark('readiness-gate-installed');
          detach=attachReplacement(host,lib,url,onFailure,yardTrial,requestedNorth,new URLSearchParams(location.search).get('east')!=='off',new URLSearchParams(location.search).get('rearSeam')!=='off',new URLSearchParams(location.search).get('yardRear')==='trial',trace.mark);
        }
      }catch{trace.mark('prepare-failed',{aborted:request.signal.aborted});if(!request.signal.aborted)onFailure();}
    }
    void place(map);
    return ()=>{trace.mark('cleanup');request.abort();observe?.disconnect();cancelAnimationFrame(frame);map.removeEventListener('gmp-steadychange',onSteady);if(trace.enabled)for(const name of cameraEvents)map.removeEventListener(name,onCameraActivity);detach?.();};
  },[map,onFailure,onReady]);
  return null;
}
