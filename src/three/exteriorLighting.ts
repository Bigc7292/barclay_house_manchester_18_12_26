import type { TimeOfDayKey } from '../data/barclayGeo';

type Vec3 = readonly [number, number, number];
type ExteriorLight = {
  sun: Vec3;
  sunColor: number;
  direct: number;
  hemisphere: number;
  skyColor: number;
  groundColor: number;
  canalFill: number;
  environment: number;
  contactShadow: number;
  entrance: number;
};

// Fixed scene-space lighting, not camera-following. The directional fill
// represents light from the open canal-side sky, not a second sun.
// These are presentation settings, not surveyed solar conditions.
export const exteriorLights = {
  morning: {
    sun:[52,38,39], sunColor:0xffead6, direct:1.95,
    hemisphere:1.42, skyColor:0xdbeaff, groundColor:0xa99e92,
    canalFill:0.48, environment:0.39, contactShadow:0.29, entrance:0,
  },
  noon: {
    sun:[-46,57,49], sunColor:0xfff8ed, direct:2.25,
    hemisphere:1.23, skyColor:0xe6f1ff, groundColor:0xb7aa9a,
    canalFill:0.56, environment:0.36, contactShadow:0.34, entrance:0,
  },
  golden: {
    sun:[-52,17,43], sunColor:0xffce9d, direct:2.03,
    hemisphere:1.06, skyColor:0xc7d9f3, groundColor:0xbea187,
    canalFill:0.39, environment:0.33, contactShadow:0.32, entrance:3,
  },
  night: {
    sun:[-46,57,49], sunColor:0xa9c4ea, direct:0.45,
    hemisphere:0.30, skyColor:0x9bb8e9, groundColor:0x756b69,
    canalFill:0.12, environment:0.13, contactShadow:0.20, entrance:8.5,
  },
} as const satisfies Record<TimeOfDayKey,ExteriorLight>;
