import fs from 'node:fs';
import path from 'node:path';

// Architectural reference bytes stay in source/Git; only generated deploy files
// are omitted. The second PNG is a screenshot of that same technical sheet.
export const PRIVATE_TECHNICAL_PLAN_PATHS = [
  'assets/aistudio/12_982-4001-A-PROPOSED_LOWER_GF_PLAN-A1_2bcc0e7b.pdf',
  'assets/aistudio/image_8341bce2.png',
  'assets/aistudio/image_a35bbe9c.png',
  'apt02_fp.png',
];
export function omitTechnicalPlanOutput(root, publicDir, outDir) {
  const projectRoot=path.resolve(root);
  const source=path.resolve(projectRoot, publicDir);
  const output=path.resolve(projectRoot, outDir);
  if (output===source||output===projectRoot||source.startsWith(output+path.sep)||output.startsWith(source+path.sep))
    throw Error('Unsafe technical plan output directory');
  if(!fs.existsSync(output))return [];
  const realOutput=fs.realpathSync(output), realSource=fs.existsSync(source)?fs.realpathSync(source):source;
  if(realOutput===realSource||realSource.startsWith(realOutput+path.sep)||realOutput.startsWith(realSource+path.sep))
    throw Error('Unsafe technical plan output alias');
  const omitted=[];
  // These original furnished sheets may be placed in local dev for private
  // review, but public reuse rights are not yet documented. Exclude only the
  // generated output directory, preserving exact source bytes.
  const candidateDir=path.resolve(realOutput,'muse-presentation-plans');
  if(fs.existsSync(candidateDir)){
    if(!fs.lstatSync(candidateDir).isDirectory()||!fs.realpathSync(candidateDir).startsWith(realOutput+path.sep))throw Error('Unsafe private sheet directory');
    fs.rmSync(candidateDir,{recursive:true});
  }
  for(const rel of PRIVATE_TECHNICAL_PLAN_PATHS){
    const target=path.resolve(realOutput,rel);
    if(!target.startsWith(realOutput+path.sep))throw Error('Unexpected technical plan output path');
    if(!fs.existsSync(target))continue;
    if(!fs.realpathSync(target).startsWith(realOutput+path.sep)||!fs.lstatSync(target).isFile())
      throw Error('Unsafe technical plan output file');
    fs.unlinkSync(target); // generated copy only; source remains intact
    omitted.push(rel);
  }
  return omitted;
}
export function omitTechnicalPlanPlugin(){
  let config;
  return {
    name:'omit-technical-plan-output',apply:'build',enforce:'post',
    configResolved(resolved){config=resolved},
    closeBundle(error){
      if(error||!config)return;
      omitTechnicalPlanOutput(config.root,config.publicDir,config.build.outDir);
    }
  };
}
