import {Matrix4, Quaternion, Ray, Vector3} from 'three';

// Experimental placement against verified source GLB faces, not surveyed dimensions.
export function seatEntranceLettering(doc, positions) {
  const get=(name)=> {
    const node=doc.nodes.find(n=>n.name===name);
    if(!node) throw Error('Missing entrance node: '+name);
    return node;
  };
  const text=get('HERO_entrance_lettering'), sign=get('HERO_entrance_sign');
  const frame=get('Door_entrance_frame'), glass=get('Window_01_glass');
  const leaf=get('Door_entrance_L_leaf');
  const accessor=(node)=>doc.meshes[node.mesh].primitives[0].attributes.POSITION;
  const bounds=(node)=>doc.accessors[accessor(node)];
  const owner=(node)=>doc.nodes.find(n=>n.children?.includes(doc.nodes.indexOf(node)));
  const matrix=(node)=>{
    const local=new Matrix4().compose(new Vector3(...(node.translation??[])),
      new Quaternion(...(node.rotation??[])), new Vector3(...(node.scale??[1,1,1])));
    const parent=owner(node);
    return parent?matrix(parent).multiply(local):local;
  };
  const floor=bounds(leaf).max[1];
  const frameBounds=bounds(frame);
  if (JSON.stringify(glass.rotation)!==JSON.stringify(sign.rotation) ||
      JSON.stringify(glass.translation)!==JSON.stringify(sign.translation) ||
      owner(glass)!==owner(sign)) throw Error('Unexpected merged entrance glass pose');
  const ceiling=Math.min(...positions(accessor(glass))
    .filter(([x,y,z])=>x>frameBounds.min[0]&&x<frameBounds.max[0]&&y>floor&&z>-.05)
    .map(([,y])=>y));
  const gap=ceiling-floor;
  if (gap<.25 || gap>.35 || owner(text)!==owner(sign)) throw Error('Entrance source no longer matches verified bay');
  const f=bounds(frame), a=bounds(text);
  const width=a.max[0]-a.min[0], height=a.max[2]-a.min[2];
  const scale=Math.min(gap*.39/height,(f.max[0]-f.min[0])*.60/width);
  const x=(f.min[0]+f.max[0])/2,y=floor+gap*.33;
  const halfWidth=width*scale/2, halfHeight=height*scale/2;
  const points=positions(accessor(frame)).map(p=>new Vector3(...p));
  const triangles=positions(doc.meshes[frame.mesh].primitives[0].indices);
  const depths=[];
  for(const dx of [-halfWidth,0,halfWidth]) for(const dy of [-halfHeight,0,halfHeight]) {
    const ray=new Ray(new Vector3(x+dx,y+dy,f.max[2]+1),new Vector3(0,0,-1));
    let depth=-Infinity;
    for(let i=0;i<triangles.length;i+=3) {
      const hit=ray.intersectTriangle(...Array.from(triangles.slice(i,i+3),j=>points[j]),false,new Vector3());
      if(hit) depth=Math.max(depth,hit.z);
    }
    depths.push(depth);
  }
  if(depths.some(z=>!Number.isFinite(z)) || Math.max(...depths)-Math.min(...depths)>.001) {
    throw Error('Existing entrance lintel has no sufficiently flat receiver');
  }
  // Place the glyph front less than one mesh-unit centimetre proud of the receiver,
  // with its back tucked into the stone. Keeps all geometry buffer bytes intact.
  const z=depths[0]+.004-scale*a.max[1];
  const frameToTextParent=matrix(owner(text)).invert().multiply(matrix(frame));
  const baseline=new Vector3(x-scale*(a.max[0]+a.min[0])/2,
    y+scale*(a.max[2]+a.min[2])/2,z).applyMatrix4(frameToTextParent);
  text.translation=baseline.toArray();
  text.rotation=new Quaternion().setFromRotationMatrix(frameToTextParent)
    .multiply(new Quaternion().setFromAxisAngle(new Vector3(1,0,0),Math.PI/2)).toArray();
  text.scale=[scale,scale,scale];
  // Keep the old mesh slot/order for the renderer's visibility sidecar. Park
  // the old decorative plaque at sub-pixel size inside the solid lintel.
  const plaque=bounds(sign), q=new Quaternion().setFromRotationMatrix(frameToTextParent);
  const plaqueScale=.001;
  const center=new Vector3().fromArray(plaque.min).lerp(new Vector3().fromArray(plaque.max),.5);
  const parked=new Vector3(x,y,depths[0]-.02).applyMatrix4(frameToTextParent);
  sign.translation=parked.sub(center.multiplyScalar(plaqueScale).applyQuaternion(q)).toArray();
  sign.scale=[plaqueScale,plaqueScale,plaqueScale];
  sign.rotation=q.toArray();
}
