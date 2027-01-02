/** Owner-scoped visual review only. All existing stock cabinet palettes are
 * retained; the neutral scanned-veneer data maps are illustrative satin finish. */
export type LgfSatinCabinetScope='all'|'g11'|'g12'|'g13';
const OWNERS: Readonly<Record<Exclude<LgfSatinCabinetScope,'all'>,readonly string[]>>={
 g11:['g11_kitchen_south','g11_kitchen_east'],
 g12:['g12_kitchen_south','g12_kitchen_east'],
 g13:['g13_kitchen'],
};
export function lgfSatinCabinetQuery(search:string,preset:string):{scope:LgfSatinCabinetScope|null,blockLegacy:boolean}{
 const p=new URLSearchParams(search),raw=search.replace(/^\?/,'').split('&');
 const flag='lgfSatinCabinetReview',present=p.has(flag);
 const exact=(key:string,value:string)=>p.getAll(key).length===1&&p.get(key)===value&&raw.includes(key+'='+value);
 if(!present)return{scope:null,blockLegacy:false};
 const result={scope:null,blockLegacy:true};
 if(p.has('g11SatinCabinetReview')||!exact(flag,'1')||!exact('space','lowergf')||!exact('model','project')||!exact('preset',preset))return result;
 const unit=p.get('unit');
 if(unit==='all')return preset==='lgf_all'&&exact('unit','all')&&exact('walk','0')?{scope:'all',blockLegacy:true}:result;
 if(unit!=='g11'&&unit!=='g12'&&unit!=='g13')return result;
 if(!exact('unit',unit)||!([unit+'_lounge',unit+'_kitchen',unit+'_overview'].includes(preset))||
   !exact('walk',preset.endsWith('_overview')?'0':'1'))return result;
 return{scope:unit,blockLegacy:true};
}
export function useLgfSatinCabinet(scope:LgfSatinCabinetScope|null,id:string):boolean {
 if(scope==='all')return Object.values(OWNERS).some(ids=>ids.includes(id));
 return scope!==null&&Object.prototype.hasOwnProperty.call(OWNERS,scope)&&OWNERS[scope].includes(id);
}
