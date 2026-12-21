import { useEffect } from 'react';
import { useMap3D } from '@vis.gl/react-google-maps/3d';
import { assertNativeAsset, attachReplacement, nativeAsset } from '../utils/nativeReplacement';

// Keep the old project view available with yard=off even after switching modes.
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
        const finish=yardTrial==='clean' && new URLSearchParams(location.search).get('finish')!=='legacy';
        const url=new URL(finish?'/hybrid/west-finish.glb':nativeAsset,location.origin).href;
        const response=await fetch(url,{signal:request.signal});
        if(!response.ok)throw Error('Model unavailable');
        assertNativeAsset(await response.arrayBuffer());
        const lib=await google.maps.importLibrary('maps3d') as google.maps.Maps3DLibrary;
        if(!request.signal.aborted)detach=attachReplacement(host,lib,url,onFailure,yardTrial,requestedNorth,new URLSearchParams(location.search).get('east')!=='off');
      }catch{if(!request.signal.aborted)onFailure();}
    }
    void place(map);
    return ()=>{request.abort();detach?.();};
  },[map,onFailure]);
  return null;
}
