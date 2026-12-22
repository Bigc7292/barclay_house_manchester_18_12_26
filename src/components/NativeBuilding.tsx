import { createNativeReadinessGate, type MapStartupStep } from '../utils/nativeStartup';
import {createNativeScheduleTrace,nativeTraceEnabled} from '../utils/nativeScheduleTrace';
import { useEffect } from 'react';
import { useMap3D } from '@vis.gl/react-google-maps/3d';
import { attachReplacement, canonicalNativeAssetForSearch, preflightNativeAsset } from '../utils/nativeReplacement';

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
    const selected=canonicalNativeAssetForSearch(location.search);
    const url=new URL(selected.path,location.origin).href;
    const trace=createNativeScheduleTrace(nativeTraceEnabled(location.search));
    trace.mark('map-effect-start');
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
      for(const entry of list.getEntries()){const timing=entry as PerformanceResourceTiming;trace.resource(timing,url);gate?.observeTransfer(timing);}
      reportTransfer();
      reveal();
    }) : undefined;
    observe?.observe({type:'resource'});
    const onSteady=(event:Event)=>{
      if(revealed||request.signal.aborted||!gate)return;
      const isSteady=(event as google.maps.maps3d.SteadyChangeEvent).isSteady;
      trace.mark('steady-change',{isSteady:Boolean(isSteady),gateInstalled:true});
      gate.observeSteady(Boolean(isSteady),performance.now());
      if(!isSteady)return;
      for(const entry of performance.getEntriesByName(url,'resource')){const timing=entry as PerformanceResourceTiming;trace.resource(timing,url);gate.observeTransfer(timing);}
      reportTransfer();
      reveal();
    };
    map.addEventListener('gmp-steadychange',onSteady);
    async function place(host:HTMLElement){
      try{
        // Native renderer requires a plain .glb URL. Preflight returns validated exact full size.
        trace.mark('preflight-start');
        const bytes=await preflightNativeAsset(url, request.signal, selected.rangeBytes);
        if(bytes!==selected.bytes)throw Error('Native candidate length mismatch');
        trace.mark('preflight-end');
        request.signal.throwIfAborted();
        trace.mark('sdk-import-start');
        const lib=await google.maps.importLibrary('maps3d') as google.maps.Maps3DLibrary;
        trace.mark('sdk-import-end');
        if(!request.signal.aborted){
          gate=createNativeReadinessGate(url,performance.now(),bytes);
          trace.mark('readiness-gate-installed');
          onStep('loading-scene');
          detach=attachReplacement(host,lib,url,onFailure,yardTrial,requestedNorth,new URLSearchParams(location.search).get('east')!=='off',new URLSearchParams(location.search).get('rearSeam')!=='off',new URLSearchParams(location.search).get('yardRear')==='trial',trace.mark);
        }
      }catch{trace.mark('prepare-failed',{aborted:request.signal.aborted});if(!request.signal.aborted)onFailure();}
    }
    void place(map);
    return ()=>{trace.mark('cleanup');request.abort();observe?.disconnect();cancelAnimationFrame(frame);map.removeEventListener('gmp-steadychange',onSteady);detach?.();};
  },[map,onFailure,onReady,onStep]);
  return null;
}
