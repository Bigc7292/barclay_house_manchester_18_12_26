import type { PerspectiveCamera, Vector3 } from 'three';
import { initialLightReviewFlags } from './lowerGfInitialLightReview';

export function poseReviewRequested(dev:boolean,host:string,search:string) {
  const q=new URLSearchParams(search);
  return initialLightReviewFlags(dev,host,search).trace&&q.getAll('lgfPoseTrace').length===1&&q.get('lgfPoseTrace')==='1';
}
export function createLowerGfPoseReview() {
  const capacity=128;
  type Pose={seq:number;t:number;matrix:number[];projection:number[];position:number[];quaternion:number[];target:number[];radius:number;fp:boolean;flying:boolean;preset:string};
  const ring:Pose[]= []; let seq=0;
  return {
    record(camera:PerspectiveCamera,target:Vector3,fp:boolean,flying:boolean,preset:string,t:number){
      // Called only after a real renderer return. Read existing matrices; never update camera or render.
      const row={seq:++seq,t,matrix:camera.matrixWorld.elements.slice(),projection:camera.projectionMatrix.elements.slice(),position:camera.position.toArray(),quaternion:camera.quaternion.toArray(),target:target.toArray(),radius:camera.position.distanceTo(target),fp,flying,preset};
      if(ring.length===capacity)ring.shift(); ring.push(row);
    },
    latest(){return ring.at(-1)??null;},
    snapshot(){return {seq,rows:ring.slice()};}
  };
}
