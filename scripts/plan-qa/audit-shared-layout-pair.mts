import fs from 'node:fs';import {createHash} from 'node:crypto';
import {validateIndependentLayout} from '../../src/data/independentLayout';
import {classifySharedPair} from '../../src/data/sharedLayoutTopology';
const [left,right,lc,rc,template]=process.argv.slice(2);if(!template)throw Error('usage: audit-shared-layout-pair LEFT_NEUTRAL RIGHT_NEUTRAL LEFT_CONFIG RIGHT_CONFIG PRIVATE_TOPOLOGY');
const read=(p:string)=>JSON.parse(fs.readFileSync(p,'utf8'));
const l=validateIndependentLayout(read(left)),r=validateIndependentLayout(read(right));
if(!l.ok||!r.ok){console.error(JSON.stringify({left:l.ok?'PASS':l.issues,right:r.ok?'PASS':r.issues},null,2));process.exit(1);}
const digest=createHash('sha256').update(fs.readFileSync(template)).digest('hex');
const result=classifySharedPair(l.value,r.value,read(lc),read(rc),digest,read(template));
console.log(JSON.stringify(result,null,2));if(!result.ok)process.exit(1);
