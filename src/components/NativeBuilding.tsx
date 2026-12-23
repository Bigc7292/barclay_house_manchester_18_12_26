import { projectSceneReady } from '../utils/nativeStartup';
import { useEffect } from 'react';
import { useMap3D } from '@vis.gl/react-google-maps/3d';
import { attachReplacement, canonicalNativeAssetForSearch, preflightNativeAsset } from '../utils/nativeReplacement';
import { nativeWestReviewAsset, nativeWestReviewSelection, preflightNativeWestReviewAsset } from '../utils/nativeWestReview';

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
    const review=nativeWestReviewSelection(location);
    if(review==='blocked'){map.dataset.nativeWestReview='blocked';onFailure();return;}
    const west=review==='review';
    const original=canonicalNativeAssetForSearch(location.search);
    const selected=west?nativeWestReviewAsset:original;
    if(west)map.dataset.nativeWestReview='preflight';
    const url=new URL(selected.path,location.origin).href;
    // Legacy rollback retains its established readiness semantics.
    const canonicalBytes=west?nativeWestReviewAsset.bytes:original.rangeBytes===196608?original.bytes:undefined;
    const fail=()=>{if(west)map.dataset.nativeWestReview='failed';onFailure();};
    let installedAt=Infinity;
    let revealed=false;
    let frame=0;
    let nativeTransfer:PerformanceResourceTiming|undefined;
    const observe = typeof PerformanceObserver !== 'undefined' ? new PerformanceObserver(list=>{
      for(const entry of list.getEntries()){
        const timing=entry as PerformanceResourceTiming;
        if(projectSceneReady(timing,url,installedAt,Infinity,canonicalBytes))nativeTransfer=timing;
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
      revealed=true;
      frame=requestAnimationFrame(()=>{if(!request.signal.aborted){if(west)map.dataset.nativeWestReview='ready';onReady();}});
    };
    map.addEventListener('gmp-steadychange',onSteady);
    async function place(host:HTMLElement){
      try{
        // The native renderer needs a plain .glb URL. Use a file revision, not a query parameter.
        const bytes=west?await preflightNativeWestReviewAsset(url,request.signal,location.origin):await preflightNativeAsset(url,request.signal,original.rangeBytes);
        if(canonicalBytes!==undefined&&bytes!==canonicalBytes)throw Error('Native candidate length mismatch');
        const lib=await google.maps.importLibrary('maps3d') as google.maps.Maps3DLibrary;
        if(!request.signal.aborted){
          installedAt=performance.now();
          if(west)host.dataset.nativeWestReview='installed-awaiting-steady';
          detach=attachReplacement(host,lib,url,fail,yardTrial,requestedNorth,new URLSearchParams(location.search).get('east')!=='off',new URLSearchParams(location.search).get('rearSeam')!=='off',new URLSearchParams(location.search).get('yardRear')==='trial');
        }
      }catch{if(!request.signal.aborted)fail();}
    }
    void place(map);
    return ()=>{request.abort();observe?.disconnect();cancelAnimationFrame(frame);map.removeEventListener('gmp-steadychange',onSteady);detach?.();};
  },[map,onFailure,onReady]);
  return null;
}
