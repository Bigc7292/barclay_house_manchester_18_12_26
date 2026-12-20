import {Quaternion,Vector3} from 'three';

// Recover the existing modeled inscription, exported at the building origin
// lying horizontally. Register it on the original entrance panel instead.
// Reference sheet shows dark carved-looking letters on pale stone, not gilt
// against a black plaque. Existing glyph shapes and panel dimensions retained.
export function finishEntrance(doc) {
  const text=doc.nodes.find(n=>n.name==='HERO_entrance_lettering');
  const panel=doc.nodes.find(n=>n.name==='HERO_entrance_sign');
  if(!text||!panel)throw Error('Existing entrance inscription or panel missing');
  const primitive=n=>doc.meshes[n.mesh].primitives[0];
  const a=doc.accessors[primitive(text).attributes.POSITION];
  const p=doc.accessors[primitive(panel).attributes.POSITION];
  const yaw=new Quaternion(...panel.rotation);
  const pitch=new Quaternion().setFromAxisAngle(new Vector3(1,0,0),Math.PI/2);
  const s=1.13;
  const centerX=(p.min[0]+p.max[0])/2-s*(a.min[0]+a.max[0])/2;
  const centerY=(p.min[1]+p.max[1])/2+s*(a.min[2]+a.max[2])/2;
  // Front surface just proud of the panel, back of glyph intersects it.
  text.translation=new Vector3(centerX,centerY,p.max[2]+.002).applyQuaternion(yaw).add(new Vector3(...panel.translation)).toArray();
  text.rotation=yaw.clone().multiply(pitch).toArray();text.scale=[s,s,s];
  const material=doc.materials[primitive(text).material];
  material.pbrMetallicRoughness={baseColorFactor:[.17,.135,.096,1],metallicFactor:0,roughnessFactor:.84};
  const backing=doc.materials[primitive(panel).material];
  backing.pbrMetallicRoughness={baseColorFactor:[.61,.55,.45,1],metallicFactor:0,roughnessFactor:.83};
}
