/** Release gate for the verified physical desktop Lower GF entry only.
 * Initial raw URL is captured before App serializes URLSearchParams, so
 * encoded/duplicate malformed flags cannot silently normalize into opt-in.
 * Source-tested Iris Xe ANGLE D3D11 only; unknown hardware remains stock. */
export type LowerGfRendererCapabilities={
 isMobile:boolean;isSoftwareGl:boolean;uniformVectors:number;overview:boolean;
 buildAvailable:boolean;gpuName:string|null;parallelShaderCompile:boolean;revision:string;
};
type Flag='absent'|'on'|'off'|'invalid';
function rawFlag(search:string,key:string):Flag{
 const values=new URLSearchParams(search).getAll(key);
 if(!values.length)return 'absent';
 if(values.length!==1||!['0','1'].includes(values[0])||!search.replace(/^\?/,'').split('&').includes(key+'='+values[0]))return 'invalid';
 return values[0]==='1'?'on':'off';
}
export function isVerifiedLowerGfReleaseGpu(name:string|null){
 return !!name&&!/SwiftShader|llvmpipe|softpipe|software|basic render/i.test(name)&&/\bANGLE\b/i.test(name)&&/\bIntel\b/i.test(name)&&/\bIris(?:\(R\))?\s+Xe\b/i.test(name)&&/(?:Direct3D11|D3D11)/i.test(name);
}
export function resolveLowerGfRendererRelease(search:string,cap:LowerGfRendererCapabilities){
 const off=(reason:string)=>({runtimePoints:false,unifiedOutput:false,reason});
 const points=rawFlag(search,'lgfRuntimePoints'),output=rawFlag(search,'lgfUnifiedOutput'),global=rawFlag(search,'interiorRelease');
 if(points==='invalid'||output==='invalid'||global==='invalid')return off('malformed renderer flag');
 if(global==='off'||points==='off')return off('explicit stock rollback');
 // Either =0 alone restores production stock. A deliberately explicit point
 // diagnostic may keep points on while selecting stock output.
 if(output==='off'&&points!=='on')return off('explicit stock output rollback');
 if(!cap.buildAvailable||cap.revision!=='187'||cap.isMobile||cap.isSoftwareGl||!cap.overview||!cap.parallelShaderCompile||!Number.isFinite(cap.uniformVectors)||cap.uniformVectors<1024||!isVerifiedLowerGfReleaseGpu(cap.gpuName))return off('unverified renderer or initial view');
 return {runtimePoints:true,unifiedOutput:output!=='off',reason:output==='off'?'explicit runtime-point-only diagnostic':'verified desktop Lower GF release'};
}
