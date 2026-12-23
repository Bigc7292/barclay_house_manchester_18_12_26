import { createNativeStartupGate, nativeSteadyTime } from '../utils/nativeStartup';
import { useEffect } from 'react';
import { useMap3D } from '@vis.gl/react-google-maps/3d';
import { attachReplacement, canonicalNativeAssetForSearch, preflightNativeAsset } from '../utils/nativeReplacement';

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
    const selected=canonicalNativeAssetForSearch(location.search);
    const url=new URL(selected.path,location.origin).href;
    // Legacy rollback retains its established readiness semantics.
    const canonicalBytes=selected.rangeBytes===196608?selected.bytes:undefined;
    const gate=createNativeStartupGate({
      modelUrl:url,expectedCanonicalBytes:canonicalBytes,
      requestFrame: callback=>requestAnimationFrame(callback),
      cancelFrame: handle=>cancelAnimationFrame(handle),
      onReady:()=>{if(!request.signal.aborted)onReady();},
    });
    const failCurrent=()=>{gate.cancel();if(!request.signal.aborted)onFailure();};
    const observe = typeof PerformanceObserver !== 'undefined' ? new PerformanceObserver(list=>{
      for(const entry of list.getEntries())gate.resource(entry as PerformanceResourceTiming);
    }) : undefined;
    observe?.observe({type:'resource'});
    const onSteady=(event:Event)=>{
      if(request.signal.aborted)return;
      const isSteady=(event as google.maps.maps3d.SteadyChangeEvent).isSteady===true;
      const now=performance.now();
      // Native events and ResourceTiming share this document's monotonic time
      // origin. Use the event time when available instead of delayed delivery.
      const at=nativeSteadyTime(event.timeStamp,now,performance.timeOrigin);
      gate.steady(isSteady,at,isSteady ?
        performance.getEntriesByName(url,'resource') as PerformanceResourceTiming[] : []);
    };
    map.addEventListener('gmp-steadychange',onSteady);
    async function place(host:HTMLElement){
      try{
        // The native renderer needs a plain .glb URL. Use a file revision, not a query parameter.
        const bytes=await preflightNativeAsset(url, request.signal, selected.rangeBytes);
        if(canonicalBytes!==undefined&&bytes!==canonicalBytes)throw Error('Native candidate length mismatch');
        const lib=await google.maps.importLibrary('maps3d') as google.maps.Maps3DLibrary;
        if(!request.signal.aborted){
          gate.install(performance.now());
          detach=attachReplacement(host,lib,url,failCurrent,yardTrial,requestedNorth,new URLSearchParams(location.search).get('east')!=='off',new URLSearchParams(location.search).get('rearSeam')!=='off',new URLSearchParams(location.search).get('yardRear')==='trial');
        }
      }catch{failCurrent();}
    }
    void place(map);
    return ()=>{request.abort();gate.cancel();observe?.disconnect();map.removeEventListener('gmp-steadychange',onSteady);detach?.();};
  },[map,onFailure,onReady]);
  return null;
}
