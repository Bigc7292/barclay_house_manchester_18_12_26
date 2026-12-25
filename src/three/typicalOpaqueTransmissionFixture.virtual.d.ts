declare const __BH_TYPICAL_OPAQUE_OUTPUT_REVIEW__:boolean;
declare module 'virtual:bh-output-fixture-guard' {
 export function opaqueTransmissionState(renderer:import('three').WebGLRenderer,target:import('three').WebGLRenderTarget|null):{depth:number;entryTone:number|null;exactTransmissionTarget:boolean;knownReflectorTarget:boolean;exactNativeOpaque:boolean};
 export function runUnifiedOutputScope<T>(renderer:import('three').WebGLRenderer,materials:readonly import('three').Material[],reflectors:readonly import('three').Object3D[],draw:()=>T,report:((n:{status:'active'|'stock';materials:number;reflectors:number;skipped:number;reason?:string})=>void)|undefined,nestedEnabled:boolean,opaqueEnabled:boolean):T;
}
