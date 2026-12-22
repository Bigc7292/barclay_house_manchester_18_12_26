import { createNativeReadinessGate, type MapStartupStep } from '../utils/nativeStartup';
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
    let gate:ReturnType<typeof createNativeReadinessGate>|undefined;
    let revealed=false;
    let frame=0;
    let transferReported=false;
    onStep('checking');
    function reportTransfer(){
      if(!request.signal.aborted&&!transferReported&&gate?.hasTransfer()){transferReported=true;onStep('waiting-city');}
    }
    const reveal=()=>{
      if(revealed||frame||request.signal.aborted||!gate?.ready())return;
      frame=requestAnimationFrame(()=>{
        frame=0;
        if(!request.signal.aborted&&gate?.ready()){revealed=true;onReady();}
      });
    };
    const observe = typeof PerformanceObserver !== 'undefined' ? new PerformanceObserver(list=>{
      for(const entry of list.getEntries())gate?.observeTransfer(entry as PerformanceResourceTiming);
      reportTransfer();
      reveal();
    }) : undefined;
    observe?.observe({type:'resource'});
    const onSteady=(event:Event)=>{
      if(revealed||request.signal.aborted||!gate)return;
      const isSteady=(event as google.maps.maps3d.SteadyChangeEvent).isSteady;
      gate.observeSteady(Boolean(isSteady),performance.now());
      if(!isSteady)return;
      for(const entry of performance.getEntriesByName(url,'resource'))gate.observeTransfer(entry as PerformanceResourceTiming);
      reportTransfer();
      reveal();
    };
    map.addEventListener('gmp-steadychange',onSteady);
    async function place(host:HTMLElement){
      try{
        // Native renderer requires a plain .glb URL. Preflight returns validated exact full size.
        const bytes=await preflightNativeAsset(url, request.signal);
        request.signal.throwIfAborted();
        const lib=await google.maps.importLibrary('maps3d') as google.maps.Maps3DLibrary;
        if(!request.signal.aborted){
          gate=createNativeReadinessGate(url,performance.now(),bytes);
          onStep('loading-scene');
          detach=attachReplacement(host,lib,url,onFailure,yardTrial,requestedNorth,new URLSearchParams(location.search).get('east')!=='off',new URLSearchParams(location.search).get('rearSeam')!=='off',new URLSearchParams(location.search).get('yardRear')==='trial');
        }
      }catch{if(!request.signal.aborted)onFailure();}
    }
    void place(map);
    return ()=>{request.abort();observe?.disconnect();cancelAnimationFrame(frame);map.removeEventListener('gmp-steadychange',onSteady);detach?.();};
  },[map,onFailure,onReady,onStep]);
  return null;
}
