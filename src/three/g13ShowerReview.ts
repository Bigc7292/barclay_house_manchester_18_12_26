import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/** Proposed furnishing inside the existing model, not an as-built/surveyed shower. */
export const G13_SHOWER={center:[-4.99,0,4.19] as const,width:.9,depth:.9,glassHeight:2.0,trayHeight:.04,frameWidth:.02};
export const G13_BATH_TUB_FITTED={minX:-5.96,maxX:-4.52,minZ:4.0073,maxZ:4.6427};
export const G13_SHOWER_BOUNDS={minX:-5.44,maxX:-4.54,minZ:3.74,maxZ:4.64};
// Conservative actual settled fixture bounds (previous verified rendered donor geometry).
export const G13_BATH_BLOCKERS={vanity:{minX:-6.1676,maxX:-5.7104,minZ:2.5127,maxZ:3.1111},wc:{minX:-6.1653,maxX:-5.5527,minZ:3.0759,maxZ:3.6912},towelRail:{minX:-4.3911,maxX:-4.3189,minZ:3.9029,maxZ:4.3971}};
export function g13ShowerRequested(search:string,preset:string){
  const q=new URLSearchParams(search),v=q.getAll('g13ShowerReview');
  return /^g13_(overview|lounge|kitchen|bed1|bed2|bath)$/.test(preset)&&q.getAll('space').length===1&&q.get('space')==='lowergf'&&q.getAll('unit').length===1&&q.get('unit')==='g13'&&q.getAll('preset').length===1&&q.get('preset')===preset&&v.length===1&&v[0]==='1'&&search.replace(/^\?/,'').split('&').includes('g13ShowerReview=1');
}
export const useG13Shower=(id:string,enabled:boolean)=>enabled&&id==='g13_bath_tub';

/** Source-owned, reversible tray + two fixed screens; north entrance remains unobstructed. */
export function makeG13Shower(){
  const group=new THREE.Group();group.name='AssetSlot_g13_bath_shower';group.position.fromArray(G13_SHOWER.center);group.userData={slotId:'g13_bath_shower',provisionalG13Shower:true,roomLabel:'G.13 Bathroom'};
  const resources=new Set<THREE.Material|THREE.BufferGeometry>(),colliders:THREE.Mesh[]=[];
  const mat=(p:THREE.MeshStandardMaterialParameters)=>{const m=new THREE.MeshStandardMaterial(p);resources.add(m);return m;};
  const tray=mat({color:0xa9a6a2,roughness:.55,metalness:0});
  const trim=mat({color:0x202221,roughness:.38,metalness:.38});
  const drain=mat({color:0x343637,roughness:.48,metalness:.65});
  const glass=new THREE.MeshPhysicalMaterial({color:0xe9f5f6,metalness:0,roughness:.08,transparent:true,opacity:.17,depthWrite:false,side:THREE.DoubleSide});resources.add(glass);
  const add=(name:string,g:THREE.BufferGeometry,m:THREE.Material,x:number,y:number,z:number,collide=false)=>{resources.add(g);const mesh=new THREE.Mesh(g,m);mesh.name=name;mesh.position.set(x,y,z);mesh.castShadow=m!==glass;mesh.receiveShadow=m!==glass;group.add(mesh);if(collide)colliders.push(mesh);return mesh;};
  const box=(name:string,w:number,h:number,d:number,m:THREE.Material,x:number,y:number,z:number,bevel=0,collide=false)=>add(name,bevel?new RoundedBoxGeometry(w,h,d,2,bevel):new THREE.BoxGeometry(w,h,d),m,x,y,z,collide);
  // Low-profile tray and subtle raised perimeter; open entry has no tall threshold.
  box('Shower_Tray',.9,.032,.9,tray,0,.016,0,.006);
  for(const side of [-1,1])box('Shower_TraySideRim',.025,.008,.9,tray,side*.4375,.036,0,.003);
  box('Shower_TrayBackRim',.85,.008,.025,tray,0,.036,.4375,.003);
  box('Shower_Drain',.065,.003,.065,drain,0,.034,.29,.001);
  for(let i=-2;i<=2;i++)box('Shower_DrainSlot',.042,.001,.003,trim,0,.036,.29+i*.009);
  // Actual source donor uses approximately 2m glass height; black frame is reference styling.
  for(const side of [-1,1]){
    const x=side*.44;
    box('Shower_FixedGlassSide',.012,1.96,.86,glass,x,1.02,0,0,true);
    box('Shower_BlackBottomChannel',.02,.02,.88,trim,x,.05,0);
    box('Shower_BlackTopChannel',.02,.02,.88,trim,x,2.01,0);
    for(const s of [-1,1])box('Shower_BlackVerticalChannel',.02,1.96,.02,trim,x,1.03,s*.43);
  }
  // Source-sized rain head, wall riser and mixer on the existing southern side; no wall modifications.
  const pipe=(name:string,r:number,h:number,x:number,y:number,z:number)=>add(name,new THREE.CylinderGeometry(r,r,h,20),trim,x,y,z);
  pipe('Shower_Riser',.011,1.04,0,1.53,.42);
  const arm=pipe('Shower_OverheadArm',.011,.25,0,2.05,.30);arm.rotation.x=Math.PI/2;
  pipe('Shower_RainHead',.11,.018,0,2.029,.18);
  const mixer=pipe('Shower_Mixer',.038,.055,0,1.01,.42);mixer.rotation.x=Math.PI/2;
  for(const s of [-1,1]){const control=pipe('Shower_MixerControl',.019,.045,s*.09,1.01,.42);control.rotation.x=Math.PI/2;}
  const mixerBar=pipe('Shower_MixerBar',.017,.20,0,1.01,.41);mixerBar.rotation.z=Math.PI/2;
  group.updateMatrixWorld(true);
  return {group,resources,colliders};
}
