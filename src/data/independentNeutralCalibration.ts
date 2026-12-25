/** Display calibration only, not a photometric survey. Invert the installed
 * r187 neutral ACES RRT/ODT scalar and IEC sRGB transfer to estimate the
 * existing indirect-light scale needed by matched white surface patches. */
export type NeutralCalibrationInput={ceilingY:number;wallY:number;targetCeilingY:number;targetWallY:number;};
export type NeutralCalibration={hemisphere:number;exposure:number;ground:number;sky:number;ceilingPredictedY:number;wallPredictedY:number;targetRatioCeiling:number;targetRatioWall:number};
const lin=(x:number)=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
const srgb=(x:number)=>x<=.0031308?12.92*x:1.055*Math.pow(x,1/2.4)-.055;
const luminance=(hex:number)=>.2126*lin(((hex>>16)&255)/255)+.7152*lin(((hex>>8)&255)/255)+.0722*lin((hex&255)/255);
export function neutralDisplayY(x:number,exposure=.84){const z=x*exposure/.6,a=(z*(z+.0245786)-.000090537)/(z*(.983729*z+.432951)+.238081);return 255*srgb(Math.max(0,Math.min(1,a)))}
export function neutralSceneLinear(y:number,exposure=.84){if(!Number.isFinite(y)||y<=0||y>=255||exposure<=0)throw Error('Invalid neutral display sample');let lo=0,hi=100;for(let i=0;i<64;i++){const mid=(lo+hi)/2;if(neutralDisplayY(mid,exposure)<y)lo=mid;else hi=mid}return (lo+hi)/2}
export function deriveNeutralCalibration(q:NeutralCalibrationInput):NeutralCalibration{
 for(const v of [q.ceilingY,q.wallY,q.targetCeilingY,q.targetWallY])if(!Number.isFinite(v)||v<65||v>215)throw Error('Neutral calibration patch outside bounded range');
 if(q.targetCeilingY<=q.ceilingY||q.targetWallY<=q.wallY)throw Error('Expected measured under-lit calibration only');
 // Exact prior style branch ACES .84 and existing hemispherical light .94
 // with its neutral-ish source sky and ground colors. New colors remove
 // warm cast; no additional light and no direct/spot intensity adjustments.
 const priorExposure=.84,exposure=.86,priorHemi=.94,ground=0xe0e3e4,sky=0xf7faff;
 const oldGround=luminance(0xc9c6bb),oldSky=luminance(0xf7fbff),newGround=luminance(ground),newSky=luminance(sky),ceilingColorRatio=newGround/oldGround,wallColorRatio=(newGround+newSky)/(oldGround+oldSky);
 const baseC=neutralSceneLinear(q.ceilingY,priorExposure),baseW=neutralSceneLinear(q.wallY,priorExposure),targetC=neutralSceneLinear(q.targetCeilingY,exposure),targetW=neutralSceneLinear(q.targetWallY,exposure);
 const ratioC=targetC/baseC,ratioW=targetW/baseW,needC=priorHemi*ratioC/ceilingColorRatio,needW=priorHemi*ratioW/wallColorRatio;
 const hemisphere=Math.max(priorHemi,Math.min(1.9,needC*.55+needW*.45));
 return{hemisphere,exposure,ground,sky,ceilingPredictedY:neutralDisplayY(baseC*(hemisphere/priorHemi)*ceilingColorRatio,exposure),wallPredictedY:neutralDisplayY(baseW*(hemisphere/priorHemi)*wallColorRatio,exposure),targetRatioCeiling:ratioC,targetRatioWall:ratioW}
}
