import { projectSceneReady } from '../utils/nativeStartup';
import { useEffect } from 'react';
import type {EarlyNativeProbe,NativeStartupTrace} from '../utils/nativeEarlyProbe';
import { useMap3D } from '@vis.gl/react-google-maps/3d';
import { eastFrontSeamRequested, attachReplacement, canonicalNativeAssetForSearch, preflightNativeAsset, nativeProjectAsset, geometryReviewAsset, geometryReviewIntegrity, frontProtectedAsset, frontProtectedIntegrity, isSideRearNativeAssetPath, sideRearNativeIntegrity } from '../utils/nativeReplacement';

// Keep the yard treatment independently switchable on the current project model.
const requestedYard=new URLSearchParams(location.search).get('yard');
const requestedNorth=new URLSearchParams(location.search).get('north')??'full';
const yardTrial=requestedYard==='off'?null:
  requestedYard==='middle'||requestedYard==='corner'?requestedYard:'clean';

export function NativeBuilding({onFailure,onReady,nativeProbe,nativeTrace}:{onFailure:()=>void;onReady:()=>void;nativeProbe?:EarlyNativeProbe;nativeTrace?:NativeStartupTrace}){
  const map=useMap3D();
  useEffect(()=>{
    if(!map)return;
    const request=new AbortController();
    nativeTrace?.('map-effect-start');
    let detach:(()=>void)|undefined;
    const selected=canonicalNativeAssetForSearch(location.search);
    const url=new URL(selected.path,location.origin).href;
    // Legacy rollback retains its established readiness semantics.
    const canonicalBytes=selected.path!==nativeProjectAsset?selected.bytes:undefined;
    let installedAt=Infinity;
    let revealed=false;
    let frame=0;
    let nativeTransfer:PerformanceResourceTiming|undefined;
    const observe = typeof PerformanceObserver !== 'undefined' ? new PerformanceObserver(list=>{
      for(const entry of list.getEntries()){
        const timing=entry as PerformanceResourceTiming;
        if(projectSceneReady(timing,url,installedAt,Infinity,canonicalBytes)){
          if(!nativeTransfer)nativeTrace?.('native-full-transfer',{start:timing.startTime,end:timing.responseEnd,bytes:timing.decodedBodySize,transfer:timing.transferSize});
          nativeTransfer=timing;
        }
      }
    }) : undefined;
    observe?.observe({type:'resource'});
    const onSteady=(event:Event)=>{
      if(revealed || request.signal.aborted || !(event as google.maps.maps3d.SteadyChangeEvent).isSteady) return;
      const now=performance.now();
      const downloaded=(nativeTransfer && projectSceneReady(nativeTransfer,url,installedAt,now,canonicalBytes)) ||
        performance.getEntriesByName(url,'resource').some(entry=>
        projectSceneReady(entry as PerformanceResourceTiming,url,installedAt,now,canonicalBytes));
      if(!downloaded) return;
      nativeTrace?.('steady-after-transfer',{steadyAt:now});
      revealed=true;
      frame=requestAnimationFrame(()=>{if(!request.signal.aborted){nativeTrace?.('ready');onReady();}});
    };
    map.addEventListener('gmp-steadychange',onSteady);
    async function place(host:HTMLElement){
      try{
        // The native renderer needs a plain .glb URL. Use a file revision, not a query parameter.
        const early=isSideRearNativeAssetPath(selected.path)&&nativeProbe?await nativeProbe.start():undefined;
        if(request.signal.aborted)return;
        if(early!==undefined)nativeTrace?.('early-range-consumed');
        else nativeTrace?.('normal-preflight-start');
        const bytes=early??await preflightNativeAsset(url, request.signal, selected.rangeBytes,selected.path===geometryReviewAsset.path?geometryReviewIntegrity:selected.path===frontProtectedAsset.path?frontProtectedIntegrity:isSideRearNativeAssetPath(selected.path)?sideRearNativeIntegrity:undefined);
        nativeTrace?.('preflight-complete',{bytes});
        if(canonicalBytes!==undefined&&bytes!==canonicalBytes)throw Error('Native candidate length mismatch');
        nativeTrace?.('sdk-import-start');
        const lib=await google.maps.importLibrary('maps3d') as google.maps.Maps3DLibrary;
        nativeTrace?.('sdk-import-end');
        if(!request.signal.aborted){
          installedAt=performance.now();
          nativeTrace?.('attach-start',{installedAt});
          detach=attachReplacement(host,lib,url,onFailure,yardTrial,requestedNorth,new URLSearchParams(location.search).get('east')!=='off',new URLSearchParams(location.search).get('rearSeam')!=='off',new URLSearchParams(location.search).get('yardRear')==='trial',eastFrontSeamRequested(location.search));
          nativeTrace?.('attach-end');
        }
      }catch{if(!request.signal.aborted)onFailure();}
    }
    void place(map);
    return ()=>{request.abort();observe?.disconnect();cancelAnimationFrame(frame);map.removeEventListener('gmp-steadychange',onSteady);detach?.();nativeTrace?.('map-effect-cleanup');};
  },[map,onFailure,onReady,nativeProbe,nativeTrace]);
  return null;
}
