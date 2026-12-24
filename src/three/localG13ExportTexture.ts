import * as THREE from 'three';

/** LOCAL ONLY: exact byte expansion, no image scaling or color conversion. */
export function expandRawByteTexture(texture: THREE.Texture) {
  const image=texture.image as {data?:unknown;width?:number;height?:number};
  const data=image?.data;
  const width=image?.width??0,height=image?.height??0;
  if(!(texture as THREE.DataTexture).isDataTexture || texture.type!==THREE.UnsignedByteType ||
      !(data instanceof Uint8Array||data instanceof Uint8ClampedArray)) throw new Error('Unsupported raw texture image/component type');
  if(texture.format!==THREE.RGBAFormat&&texture.format!==THREE.RGBFormat)throw new Error('Unsupported raw texture format '+texture.format);
  if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<=0||height<=0||texture.mipmaps.length)throw new Error('Invalid raw texture dimensions or explicit mipmaps');
  const channels=texture.format===THREE.RGBAFormat?4:3;
  if(data.length!==width*height*channels)throw new Error('Raw texture byte count mismatch');
  const rgba=new Uint8ClampedArray(width*height*4);
  if(channels===4)rgba.set(data);else for(let i=0,j=0;i<data.length;i+=3,j+=4){rgba[j]=data[i];rgba[j+1]=data[i+1];rgba[j+2]=data[i+2];rgba[j+3]=255;}
  return {data,width,height,channels,rgba};
}
function equals(a: ArrayLike<number>,b: ArrayLike<number>){if(a.length!==b.length)return false;for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;return true;}
export function textureSamplingProof(t:THREE.Texture){return {channel:t.channel,colorSpace:t.colorSpace,offset:t.offset.toArray(),repeat:t.repeat.toArray(),center:t.center.toArray(),rotation:t.rotation,wrapS:t.wrapS,wrapT:t.wrapT,flipY:t.flipY,minFilter:t.minFilter,magFilter:t.magFilter,matrixAutoUpdate:t.matrixAutoUpdate,matrix:t.matrix.toArray()};}
/** Reject a metallic/roughness pair that the exporter would resample or collapse
 * into one incompatible UV transform. Same combined image and single map are OK. */
export function validateMetalRoughMerge(material:THREE.Material) {
  const m=material as THREE.MeshStandardMaterial;const a=m.metalnessMap,b=m.roughnessMap;
  if(m.normalMap && (m.normalMapType!==THREE.TangentSpaceNormalMap || Math.abs(Math.abs(m.normalScale.x)-Math.abs(m.normalScale.y))>1e-7))throw new Error('Unsupported non-tangent or non-uniform normal-map scale');
  if(a&&a.colorSpace!==THREE.NoColorSpace || b&&b.colorSpace!==THREE.NoColorSpace)throw new Error('Non-linear metal/roughness map cannot be merged losslessly');
  if(!a||!b||a===b)return;
  const x=a.image as {width:number;height:number}|null,y=b.image as {width:number;height:number}|null;
  if(!x||!y||x.width!==y.width||x.height!==y.height||JSON.stringify(textureSamplingProof(a))!==JSON.stringify(textureSamplingProof(b)))throw new Error('Incompatible metal/roughness dimensions or UV/sampling transforms');
}
export interface RawConversionProof {sourceUuid:string;originalFormat:number;type:number;width:number;height:number;channels:number;sourceSha256?:string;canvasRgbaSha256?:string;sampling:ReturnType<typeof textureSamplingProof>}
async function digest(data:ArrayLike<number>){const copy=Uint8Array.from(data);const h=await crypto.subtle.digest('SHA-256',copy);return [...new Uint8Array(h)].map(x=>x.toString(16).padStart(2,'0')).join('');}
/** Construct an exporter-only Texture with a new Source. Live texture, data,
 * matrix, material and all UV/sampler settings remain untouched. */
export function exportTextureClone(source:THREE.Texture,canvas:HTMLCanvasElement){
  const copy=new THREE.Texture().copy(source);copy.source=new THREE.TextureSource(canvas);copy.format=THREE.RGBAFormat;copy.needsUpdate=true;return copy;
}
/** Browser byte round trip is verified twice, including exact drawImage path
 * used by the exporter. Incompatible color/alpha conversion fails closed. */
export function convertRawTextureForExport(source:THREE.Texture){
  const bytes=expandRawByteTexture(source);const {width,height,rgba,data,channels}=bytes;
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const context=canvas.getContext('2d',{willReadFrequently:true});if(!context)throw new Error('Canvas2D unavailable');
  context.putImageData(new ImageData(rgba,width,height),0,0);
  const check=document.createElement('canvas');check.width=width;check.height=height;
  const ctx=check.getContext('2d',{willReadFrequently:true});if(!ctx)throw new Error('Canvas2D round-trip unavailable');
  ctx.drawImage(canvas,0,0,width,height);
  if(!equals(rgba,context.getImageData(0,0,width,height).data)||!equals(rgba,ctx.getImageData(0,0,width,height).data))throw new Error('Canvas conversion changed raw texture bytes');
  const texture=exportTextureClone(source,canvas);
  const proof:RawConversionProof={sourceUuid:source.uuid,originalFormat:source.format,type:source.type,width,height,channels,sampling:textureSamplingProof(source)};
  const ready=Promise.all([digest(data),digest(rgba)]).then(([a,b])=>{proof.sourceSha256=a;proof.canvasRgbaSha256=b;});
  return {texture,proof,ready};
}
