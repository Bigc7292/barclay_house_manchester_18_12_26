declare module 'virtual:bh-output-fixture-guard' {
 export const unifiedOutputBuildAvailable:boolean;
 export function runUnifiedOutputScope<T>(renderer:import('three').WebGLRenderer,materials:readonly import('three').Material[],reflectors:readonly import('three').Object3D[],draw:()=>T,report?:(n:{status:'active'|'stock';materials:number;reflectors:number;skipped:number;reason?:string})=>void):T;
 export function registerUnifiedOutputFixture(renderer:import('three').WebGLRenderer,materials:readonly import('three').Material[],reflectors:readonly import('three').Object3D[]):()=>void;
}
