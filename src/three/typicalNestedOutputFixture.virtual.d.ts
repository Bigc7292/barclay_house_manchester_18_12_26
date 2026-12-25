declare module 'virtual:bh-output-fixture-guard' {
 export function nestedTransmissionState(renderer:import('three').WebGLRenderer,target:import('three').WebGLRenderTarget|null):{depth:number;entryTone:number|null;exactTransmissionTarget:boolean;knownReflectorTarget:boolean};
 export function runUnifiedOutputScope<T>(renderer:import('three').WebGLRenderer,materials:readonly import('three').Material[],reflectors:readonly import('three').Object3D[],draw:()=>T,report:undefined,nestedEnabled:boolean):T;
}
