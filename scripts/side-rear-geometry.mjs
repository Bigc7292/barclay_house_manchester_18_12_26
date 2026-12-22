import fs from 'node:fs';
import {buildGroups,appendGroups,emptyGlb} from './side-rear-detail.mjs';
import {appendEscape} from './west-escape.mjs';
const canonical=fs.readFileSync('public/stage/plain.glb');
const result=buildGroups(canonical);
const overlay=appendEscape(appendGroups(emptyGlb(),result.groups));
const native=appendEscape(appendGroups(fs.readFileSync('public/hybrid/project-weathered-all-v3.glb'),result.groups));
fs.writeFileSync('public/hybrid/side-rear-geometry-overlay.glb',overlay);
fs.writeFileSync('public/hybrid/project-side-rear-geometry-v4.glb',native);
console.log('Geometry gate',result.selected.length,'industrial groups;',result.withheld.length,'stone return windows explicitly withheld; overlay',overlay.length,'native',native.length);

