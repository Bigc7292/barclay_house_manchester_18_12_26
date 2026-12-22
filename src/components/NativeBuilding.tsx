import { useEffect } from 'react';
import { useMap3D } from '@vis.gl/react-google-maps/3d';
import { attachReplacement, nativeProjectAsset, preflightNativeAsset } from '../utils/nativeReplacement';

// Keep the yard treatment independently switchable on the current project model.
const requestedYard=new URLSearchParams(location.search).get('yard');
const requestedNorth=new URLSearchParams(location.search).get('north')??'full';
const yardTrial=requestedYard==='off'?null:
  requestedYard==='middle'||requestedYard==='corner'?requestedYard:'clean';

export function NativeBuilding({onFailure}:{onFailure:()=>void}){
  const map=useMap3D();
  useEffect(()=>{
    if(!map)return;
    const request=new AbortController();
    let detach:(()=>void)|undefined;
    async function place(host:HTMLElement){
      try{
        // The native renderer needs a plain .glb URL. Use a file revision, not a query parameter.
        const url=new URL(nativeProjectAsset,location.origin).href;
        await preflightNativeAsset(url, request.signal);
        const lib=await google.maps.importLibrary('maps3d') as google.maps.Maps3DLibrary;
        if(!request.signal.aborted)detach=attachReplacement(host,lib,url,onFailure,yardTrial,requestedNorth,new URLSearchParams(location.search).get('east')!=='off');
      }catch{if(!request.signal.aborted)onFailure();}
    }
    void place(map);
    return ()=>{request.abort();detach?.();};
  },[map,onFailure]);
  return null;
}
