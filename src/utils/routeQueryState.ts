export type RouteSpace = 'building'|'map3d'|'interior'|'lowergf';
export function scopeRouteQuery(search:string,space:RouteSpace) {
  const q=new URLSearchParams(search);
  if(space!=='building')q.delete('water');
  if(space!=='map3d')for(const k of ['destination','travel','camera','labels','pin'])q.delete(k);
  if(space!=='lowergf')for(const k of ['unit','walls'])q.delete(k);
  if(space!=='lowergf'&&space!=='interior')for(const k of ['walk','cut','sun'])q.delete(k);
  return q;
}
export interface RouteQueryState {
  space:RouteSpace;custom:boolean;professional:boolean;touring:boolean;tod:string;preset:string;
  unit:string;walk:boolean;walls:boolean;cut:number|null;sun:number|null;
  destination:string|null;travel:'walk'|'drive';camera:string|null;labels:boolean;pin:boolean;
}
/** One serializer for history and share links. Unknown review/rollback flags stay intact. */
export function routeViewUrl(href:string,s:RouteQueryState) {
  const url=new URL(href),q=scopeRouteQuery(url.search,s.space);
  q.set('space',s.space);q.set('model',s.custom?'project':'google');q.set('tod',s.tod);q.set('preset',s.preset);
  if(s.professional&&!s.touring)q.set('mode','pro');else q.delete('mode');
  if(s.space==='map3d'){
    q.delete('destination');q.delete('travel');q.delete('camera');
    if(s.destination){q.set('destination',s.destination);q.set('travel',s.travel);}
    if(s.camera)q.set('camera',s.camera);
    q.set('labels',s.labels?'1':'0');q.set('pin',s.pin?'1':'0');
  }
  if(s.space==='interior'||s.space==='lowergf'){
    q.set('walk',s.walk?'1':'0');
    if(s.space==='lowergf'){q.set('unit',s.unit);if(s.walls&&!s.touring)q.set('walls','1');else q.delete('walls');}
    if(s.cut!==null&&!s.touring)q.set('cut',s.cut.toFixed(2));else q.delete('cut');
    if(s.sun!==null&&!s.touring)q.set('sun',s.sun.toFixed(2));else q.delete('sun');
  }
  url.search=q.toString();return url.toString();
}
const semanticKeys=['space','model','mode','tod','preset','unit','walk','destination','travel','labels','pin'];
export function routeSemanticKey(href:string){const q=new URL(href).searchParams;return JSON.stringify(semanticKeys.map(k=>q.get(k)));}
/** Initialization/popstate normalize in place; continuous pose/tool values cannot flood history. */
export function routeHistoryAction(before:string,after:string,initial:boolean,restoring:boolean,touring:boolean,wasTouring:boolean):'push'|'replace' {
  return initial||restoring||(touring&&wasTouring)||routeSemanticKey(before)===routeSemanticKey(after)?'replace':'push';
}
