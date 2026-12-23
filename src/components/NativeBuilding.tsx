import { projectSceneReady } from '../utils/nativeStartup';
import { useEffect } from 'react';
import { createNativeAttachTrace, traceNativeResource, type NativeAttachSink } from '../utils/nativeAttachTrace';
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
    const mark=createNativeAttachTrace(window as Window & {__bhNativeAttachTrace?: NativeAttachSink});
    mark?.('effect');
    let detach:(()=>void)|undefined;
    const selected=canonicalNativeAssetForSearch(location.search);
    const url=new URL(selected.path,location.origin).href;
    // Legacy rollback retains its established readiness semantics.
    const canonicalBytes=selected.rangeBytes===196608?selected.bytes:undefined;
    let installedAt=Infinity;
    let revealed=false;
    let frame=0;
    let nativeTransfer:PerformanceResourceTiming|undefined;
    const observe = typeof PerformanceObserver !== 'undefined' ? new PerformanceObserver(list=>{
      for(const entry of list.getEntries()){
        const timing=entry as PerformanceResourceTiming;
        traceNativeResource(mark,timing,url);
        if(projectSceneReady(timing,url,installedAt,Infinity,canonicalBytes))nativeTransfer=timing;
      }
    }) : undefined;
    observe?.observe({type:'resource'});
    const onSteady=(event:Event)=>{
      mark?.('steady-event',{steady:(event as google.maps.maps3d.SteadyChangeEvent).isSteady===true,eventAt:event.timeStamp});
      if(revealed || request.signal.aborted || !(event as google.maps.maps3d.SteadyChangeEvent).isSteady) return;
      const now=performance.now();
      const downloaded=(nativeTransfer && projectSceneReady(nativeTransfer,url,installedAt,now,canonicalBytes)) ||
        performance.getEntriesByName(url,'resource').some(entry=>
        projectSceneReady(entry as PerformanceResourceTiming,url,installedAt,now,canonicalBytes));
      if(!downloaded) return;
      revealed=true;
      mark?.('ready-frame-requested');
      frame=requestAnimationFrame(()=>{if(!request.signal.aborted){mark?.('ready-frame-callback');onReady();}});
    };
    map.addEventListener('gmp-steadychange',onSteady);
    async function place(host:HTMLElement){
      try{
        // The native renderer needs a plain .glb URL. Use a file revision, not a query parameter.
        mark?.('preflight-start');
        const bytes=await preflightNativeAsset(url, request.signal, selected.rangeBytes);
        mark?.('preflight-return',{bytes});
        if(canonicalBytes!==undefined&&bytes!==canonicalBytes)throw Error('Native candidate length mismatch');
        mark?.('sdk-import-start');
        const lib=await google.maps.importLibrary('maps3d') as google.maps.Maps3DLibrary;
        mark?.('sdk-import-return');
        if(!request.signal.aborted){
          installedAt=performance.now();
          mark?.('gate-install',{installedAt});
          detach=attachReplacement(host,lib,url,onFailure,yardTrial,requestedNorth,new URLSearchParams(location.search).get('east')!=='off',new URLSearchParams(location.search).get('rearSeam')!=='off',new URLSearchParams(location.search).get('yardRear')==='trial',mark);
          mark?.('attach-return');
        }
      }catch{mark?.('place-failure');if(!request.signal.aborted)onFailure();}
    }
    void place(map);
    return ()=>{mark?.('cleanup');request.abort();observe?.disconnect();cancelAnimationFrame(frame);map.removeEventListener('gmp-steadychange',onSteady);detach?.();};
  },[map,onFailure,onReady]);
  return null;
}

