/** Separate QA-only fidelity study. No production import; original RGB capture policy unchanged. */
import assert from 'node:assert/strict';
import {rightsTransform,canFetch} from './g13-rights-policy.mjs';
const once=(src,marker,replacement)=>{
  assert.equal(src.split(marker).length,2,'Fidelity source changed: '+marker);
  return src.replace(marker,replacement);
};
// Same closed request gate as signed RGB study; caller must supply enumerated pinned module paths.
export function strictFidelityFetch(raw,method,port,allowedPaths,routeQuery) {
  if(method!=='GET'||!canFetch(raw,port))return false;
  const u=new URL(raw),pn=decodeURIComponent(u.pathname);
  if(!allowedPaths.has(pn))return false;
  return pn==='/'?u.search===routeQuery:!u.search||/^\?(?:v=[a-f0-9]+|t=\d+|import|direct)$/.test(u.search);
}
export function fitOriginalParts(THREE,slot,dims) {
  // Local geometry fit, retaining slot anchor/rotation exactly; exclude shadow plane from measurement.
  const body=new THREE.Group();
  for(const c of [...slot.children]) if(c.geometry?.type!=='PlaneGeometry') body.add(c);
  body.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(body),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
  if(!(size.x>0&&size.y>0&&size.z>0))throw Error('Empty procedural fidelity body');
  const k=Math.min(dims[0]/size.x,dims[1]/size.y,dims[2]/size.z);
  body.scale.setScalar(k);
  body.position.set(-center.x*k,-box.min.y*k,-center.z*k);
  slot.add(body);
}
const stamp=(slot,id,key)=>{
  slot.name='AssetSlot_'+id;
  Object.assign(slot.userData,{slotId:id,assetKey:key,captureSource:'existing project-authored detailed procedural fallback; fitted slot envelope'});
};
const appliance=String.raw`
  // Newly authored unbranded appliance geometry in the EXISTING G13 slot, no images.
  const detailedG13 = /^g13_(range_cooker|cooker_hood|fridge_freezer|washing_machine|dishwasher|microwave)$/.test(opts.slotId);
  if(detailedG13) {
    const keys:Record<string,string>={g13_range_cooker:'kitchen_range_cooker',g13_cooker_hood:'cooker_hood',g13_fridge_freezer:'fridge_freezer',g13_washing_machine:'kitchen_washing_machine',g13_dishwasher:'dishwasher_integrated',g13_microwave:'kitchen_microwave'};
    if(spec.anchorMode!=='bottom_center'||keys[opts.slotId]!==opts.assetKey)throw Error('Unexpected appliance slot or anchor');
    const black=0x242628, steel=0x979a99, dark=0x363a3a;
    const b=(name:string,x:number,y:number,z:number,ww:number,hh:number,dd:number,color:number,metal=.05)=>{
      if(Math.abs(x)+ww/2>w/2+1e-7||y-hh/2<0||y+hh/2>h+1e-7||Math.abs(z)+dd/2>d/2+1e-7)throw Error('Appliance bounds '+name);
      const m=new THREE.Mesh(new THREE.BoxGeometry(ww,hh,dd),new THREE.MeshStandardMaterial({color,roughness:metal>.4?.34:.65,metalness:metal}));
      m.name='RightsVariant_'+name;m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;
      m.userData.captureSource='new original procedural appliance, catalog envelope only';
      slotGroup.add(m);if(opts.collidable&&opts.collidableTargets)opts.collidableTargets.push(m);
      return m;
    };
    const panel=(name:string,y:number,hh:number,c:number,metal=.05)=>b(name,0,y,d*.448,w*.90,hh,d*.025,c,metal);
    const handle=(name:string,y:number)=>b(name,0,y,d*.480,w*.62,h*.025,d*.035,steel,.65);
    if(opts.assetKey==='cooker_hood') {
      b('Chimney',0,h*.60,-d*.16,w*.40,h*.76,d*.56,steel,.65);
      b('Canopy',0,h*.12,0,w*.96,h*.20,d*.96,steel,.65);
      b('UndersideFilter',0,h*.02,d*.09,w*.78,h*.025,d*.60,dark,.35);
    } else {
      b('RecessedChassis',0,h*.50,-d*.025,w*.96,h*.96,d*.88,opts.assetKey==='dishwasher_integrated'?dark:steel,.4);
      if(opts.assetKey==='fridge_freezer') {
        panel('UpperDoor',h*.66,h*.59,steel,.55);panel('LowerDoor',h*.178,h*.33,steel,.55);
        handle('FridgePull',h*.42);handle('FreezerPull',h*.30);
      } else if(opts.assetKey==='kitchen_range_cooker') {
        panel('ControlFascia',h*.84,h*.14,steel,.55);panel('OvenDoor',h*.47,h*.50,black);
        panel('DarkOvenGlass',h*.47,h*.31,dark);handle('OvenPull',h*.72);
        for(const x of [-.30,-.10,.10,.30]){
          const dial=new THREE.Mesh(new THREE.CylinderGeometry(w*.043,w*.043,d*.032,16),new THREE.MeshStandardMaterial({color:dark,roughness:.4,metalness:.25}));
          dial.name='RightsVariant_ControlDial';dial.rotation.x=Math.PI/2;dial.position.set(w*x,h*.84,d*.48);dial.castShadow=dial.receiveShadow=true;slotGroup.add(dial);
        }
        b('Cooktop',0,h*.981,0,w*.92,h*.034,d*.90,black,.35);
        for(const x of [-.23,.23])for(const z of [-.20,.20]){
          const r=Math.min(w,d)*.105;
          const ring=new THREE.Mesh(new THREE.RingGeometry(r*.72,r,32),new THREE.MeshStandardMaterial({color:steel,roughness:.45,metalness:.55,side:THREE.DoubleSide}));
          ring.name='RightsVariant_HobRing';ring.rotation.x=-Math.PI/2;ring.position.set(w*x,h*.999,d*z);slotGroup.add(ring);
        }
      } else if(opts.assetKey==='kitchen_washing_machine') {
        panel('FrontFascia',h*.51,h*.84,0xe2e0db);panel('ControlFascia',h*.88,h*.12,steel,.3);
        const ring=new THREE.Mesh(new THREE.CylinderGeometry(Math.min(w,h)*.31,Math.min(w,h)*.31,d*.035,32),new THREE.MeshStandardMaterial({color:dark,metalness:.4,roughness:.35}));
        ring.rotation.x=Math.PI/2;ring.position.set(0,h*.47,d*.467);ring.name='RightsVariant_WasherRim';ring.castShadow=ring.receiveShadow=true;slotGroup.add(ring);
        const window=new THREE.Mesh(new THREE.CylinderGeometry(Math.min(w,h)*.25,Math.min(w,h)*.25,d*.014,32),new THREE.MeshStandardMaterial({color:0x161a20,roughness:.23,metalness:.15}));
        window.rotation.x=Math.PI/2;window.position.set(0,h*.47,d*.49);window.name='RightsVariant_WasherWindow';window.castShadow=window.receiveShadow=true;slotGroup.add(window);
      } else if(opts.assetKey==='dishwasher_integrated'){
        panel('UnbrandedDoor',h*.49,h*.83,0x817d72);handle('RecessedPull',h*.88);
      } else if(opts.assetKey==='kitchen_microwave'){
        b('DarkDoor',-w*.105,h*.49,d*.45,w*.67,h*.77,d*.025,black);
        b('ControlPanel',w*.36,h*.50,d*.45,w*.19,h*.78,d*.025,dark);
        b('ControlDisplay',w*.36,h*.74,d*.48,w*.14,h*.10,d*.02,black);
      } else throw Error('Unexpected audited slot '+opts.assetKey);
    }
    slotGroup.userData.captureSource='new original detailed procedural appliance; exact existing catalog slot';
  } else {
`;
export function fidelityTransform(code,id) {
  const p=id.replaceAll('\\','/');
  let src=rightsTransform(code,id);
  if(src===null)return null;
  if(p.endsWith('/src/three/barclayAssetLoader.ts')){
    src=once(src,"  makeBox('Body',",appliance+"  makeBox('Body',");
    src=once(src,"  slotGroup.userData.captureSource='original procedural proxy';","  slotGroup.userData.captureSource='original procedural proxy';\n  }");
    return src;
  }
  if(!p.endsWith('/src/three/buildLowerGfScene.ts'))return src;
  // The source's original dining layout differs by 10mm from imported slot anchors.
  // Use the approved manifest coordinates only in this G13 study.
  src=once(src,"          cg.position.set(cx, 0, cz);",String.raw`
          cg.position.set(cx, 0, cz);
          if(f.id==='g13_dining') {
            const index=(cz>0?2:0)+(cx>0?1:0);
            const spec=LOWER_GF_CORE_REPLACEMENTS.dining_set.decorProps![index+1];
            cg.position.set(...spec.localOffset);
            (${stamp.toString()})(cg,'g13_dining_prop_'+(index+1),'dining_chair');
          }`);
  // Exact rotation from catalogue; fit source parts locally inside its declared envelope.
  src=once(src,"          g.add(cg);",String.raw`
          if(f.id==='g13_dining') {
            const index=(cz>0?2:0)+(cx>0?1:0);
            cg.rotation.set(0,LOWER_GF_CORE_REPLACEMENTS.dining_set.decorProps![index+1].localRotY!,0);
            (${fitOriginalParts.toString()})(THREE,cg,MASTER_ASSET_CATALOG.dining_chair.targetDimsM);
          }
          g.add(cg);`);
  src=once(src,"        addPart(createStadiumGeo(1.24, 0.042, 0.84, 0.012), stairOakMat, 0, 0.74, 0, f.collidable);",
    "        addPart(createStadiumGeo(f.id==='g13_dining'?1.34:1.24, 0.042, 0.84, 0.012), stairOakMat, 0, f.id==='g13_dining'?0.729:0.74, 0, f.collidable);");
  src=once(src,"          plate.position.set(cx, 0.761, Math.sign(cz) * 0.25);",String.raw`
          plate.position.set(cx, 0.761, Math.sign(cz) * 0.25);
          if(f.id==='g13_dining'){
            const index=(cz>0?2:0)+(cx>0?1:0);
            const spec=LOWER_GF_CORE_REPLACEMENTS.dining_set.decorProps![index+5];
            plate.position.set(...spec.localOffset);
            (${stamp.toString()})(plate,'g13_dining_prop_'+(index+5),'dining_plate');
          }`);
  src=once(src,"        addPart(vaseGeo, ceramicSageMat, 0, 0.767, 0);",String.raw`
        const captureVase=addPart(vaseGeo, ceramicSageMat, 0, f.id==='g13_dining'?0.75:0.767, 0);
        if(f.id==='g13_dining')(${stamp.toString()})(captureVase,'g13_dining_prop_0','dining_vase');`);
  // Prevent duplicate model/decor mounts ONLY for the two existing authored fallback groups.
  src=once(src,"    if (coreRule) {",String.raw`
    if (coreRule && (furn.id==='g13_sofa'||furn.id==='g13_dining')) {
      if(furn.id==='g13_sofa') {
        // Fit before restoring the unchanged slot anchor; geometry only, no room transform.
        (${fitOriginalParts.toString()})(THREE,furnGroup,MASTER_ASSET_CATALOG.sofa_main.targetDimsM);
      }
      (${stamp.toString()})(furnGroup,furn.id,coreRule.assetKey);
      // No callback that would mount duplicate decor. Existing authored dining decor is retained.
    } else if (coreRule) {`);
  return src;
}

