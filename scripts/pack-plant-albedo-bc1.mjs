import fs from 'node:fs';
import assert from 'node:assert/strict';
import path from 'node:path';
import {createHash} from 'node:crypto';
import * as k from 'three/addons/libs/ktx-parse.module.js';
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js';
const dir=process.argv[2];
const c=k.createDefaultContainer();
c.vkFormat=k.VK_FORMAT_BC1_RGB_SRGB_BLOCK;
c.pixelWidth=c.pixelHeight=1024;
c.levelCount=11;
c.keyValue.KTXorientation='rd';
c.levels=Array.from({length:11},(_,i)=>{
 const levelData=fs.readFileSync(path.join(dir,String(i).padStart(2,'0')+'.bc1'));
 return {levelData,uncompressedByteLength:levelData.length};
});
Object.assign(c.dataFormatDescriptor[0],{
 colorModel:128, // Khronos DFD BC1A model; BC1_RGB vkFormat carries no alpha.
 colorPrimaries:k.KHR_DF_PRIMARIES_BT709,
 transferFunction:k.KHR_DF_TRANSFER_SRGB,
 flags:k.KHR_DF_FLAG_ALPHA_STRAIGHT,
 texelBlockDimension:[3,3,0,0],
 bytesPlane:[8,0,0,0,0,0,0,0],
 samples:[{bitOffset:0,bitLength:63,channelType:0,samplePosition:[0,0,0,0],sampleLower:0,sampleUpper:4294967295}],
});
for(const prop of ['colorModel','colorPrimaries','transferFunction','flags']) assert.equal(typeof c.dataFormatDescriptor[0][prop],'number',prop);
const data=k.write(c);
const parsed=k.read(data);
assert.equal(parsed.vkFormat,k.VK_FORMAT_BC1_RGB_SRGB_BLOCK);
assert.equal(parsed.dataFormatDescriptor[0].transferFunction,k.KHR_DF_TRANSFER_SRGB);
assert.equal(parsed.levels.length,11);
parsed.levels.forEach((x,i)=>assert.deepEqual(Array.from(x.levelData),Array.from(c.levels[i].levelData)));
const tex=await new KTX2Loader()._createTexture(Uint8Array.from(data).buffer);
assert.ok(tex.isCompressedTexture);
assert.equal(tex.colorSpace,'srgb');
assert.equal(tex.mipmaps.length,11);
assert.equal(tex.generateMipmaps,false);
tex.mipmaps.forEach((m,i)=>{assert.equal(m.width,1024>>i);assert.equal(m.height,1024>>i);assert.equal(m.data.byteLength,c.levels[i].levelData.length);});
const candidate=path.join(dir,'medium-pot-albedo-bc1-srgb-review.ktx2');
fs.writeFileSync(candidate,data,{flag:'wx'});
console.log(JSON.stringify({artifact:path.basename(candidate),bytes:data.length,sha256:createHash('sha256').update(data).digest('hex'),vkFormat:parsed.vkFormat,threeTextureFormat:tex.format,mips:tex.mipmaps.length,sRGB:tex.colorSpace,texturePayload:tex.mipmaps.reduce((n,m)=>n+m.data.byteLength,0)}));
