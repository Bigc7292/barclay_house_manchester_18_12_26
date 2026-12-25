import * as THREE from 'three';

/** Same DOM canvas in the public viewer; OffscreenCanvas only in a worker. */
export function createLowerGfCanvas(): HTMLCanvasElement | OffscreenCanvas {
  if (typeof document !== 'undefined') return document.createElement('canvas');
  if (typeof OffscreenCanvas === 'undefined') throw Error('Worker canvas is unsupported');
  return new OffscreenCanvas(1,1);
}

export type LowerGfCanvasTexture = THREE.CanvasTexture<HTMLCanvasElement | OffscreenCanvas>;
interface TextureLoad {load(url:string,onLoad?:(data:THREE.Texture)=>void,onProgress?:(event:ProgressEvent)=>void,onError?:(err:unknown)=>void):THREE.Texture;}
/** Keep the public loader unchanged. In a worker decode actual bytes, with the
 * default TextureLoader flipY baked into ImageBitmap (WebGL ignores flipY on it).
 * No lowering resolution, altering maps, or using substitute geometry. */
export function createLowerGfTextureLoader(): TextureLoad {
  if (typeof document !== 'undefined') return new THREE.TextureLoader();
  const decoder = new THREE.ImageBitmapLoader().setOptions({imageOrientation:'flipY',premultiplyAlpha:'none'});
  return {load(url,onLoad,onProgress,onError){
    const texture=new THREE.Texture();
    decoder.load(url,bitmap=>{texture.image=bitmap;texture.needsUpdate=true;onLoad?.(texture);},onProgress,onError);
    return texture;
  }};
}
