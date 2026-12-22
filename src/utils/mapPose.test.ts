import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readPose, stepMapZoomRange, viewportMapPreset} from './mapPose';
import {INTERIOR_PRESETS, STUDENT_LANDMARKS} from '../data/barclayGeo';
import {LOWER_GF_PRESETS} from '../data/lowerGfPlan';
import {GUIDED_TOUR_STOPS} from '../data/guidedTour';

test('Manchester camera restores altitude, orientation and positive range',()=>{
  assert.equal(readPose('53.474,-2.244,44,142,46,45151'),undefined);
  assert.deepEqual(readPose('53.47413,-2.24421,44,315,62,125.4'),{
    center:{lat:53.47413,lng:-2.24421,altitude:44},heading:315,tilt:62,range:125.4,roll:0
  });
  for(const invalid of [null,'','53,-2,0','53.47,-2.24,44,1,80,0','53.47,-2.24,NaN,1,80,10','0,0,1,0,20,50','53.47,-2.24,0,,80,20']){
    assert.equal(readPose(invalid),undefined);
  }
});

test('campus descriptions cannot contradict live journeys',()=>{
  const campuses=STUDENT_LANDMARKS.filter(l=>l.category==='University');
  assert.ok(campuses.length>=2);
  for(const campus of campuses) assert.doesNotMatch(campus.studentTip,/\d+[- ]*min/i);
});

test('bedroom presets stay on the checked sides of the wardrobe and curtains',()=>{
  const g=LOWER_GF_PRESETS.g13_bed1;
  assert.ok(g.p[0]<-9.4 && g.p[0]>-9.95 && g.t[0]>g.p[0] && g.t[2]>g.p[2]);
  const a=INTERIOR_PRESETS.i_bed2;
  assert.ok(a.p[0]<2 && a.p[2]>-2 && a.t[2]<a.p[2]);
});

test('tour covers arrival, all lower homes, kitchen, bedroom and exterior close',()=>{
  const stops=GUIDED_TOUR_STOPS;
  assert.equal(stops[0].extPreset,'aerial');
  assert.equal(stops.at(-1)?.id,'closing');
  assert.ok(stops.some(s=>s.extPreset==='entrance'));
  for(const unit of ['g11','g12','g13']) assert.ok(stops.some(s=>s.lgfUnit===unit));
  for(const preset of ['i_kitchen','i_bed1']) assert.ok(stops.some(s=>s.intPreset===preset));
  assert.equal(new Set(stops.map(s=>s.id)).size,stops.length);
});

test('direct Maps zoom rejects transient native ranges and bounds the zoom step', () => {
  assert.equal(stepMapZoomRange(122, 110, .86), 104.92);
  assert.equal(stepMapZoomRange(0, 100, 1.16), 115.99999999999999);
  assert.equal(stepMapZoomRange(Infinity, 0, 1), 86);
  assert.equal(stepMapZoomRange(90000, 122, .5), 61);
  assert.equal(stepMapZoomRange(16, 122, .86), 15);
  assert.equal(stepMapZoomRange(1720, 122, 1.16), 1800);
});

test('Maps Street Front closes in on desktop and preserves the full frontage in portrait', () => {
  const desktop = viewportMapPreset('street', 1120, 745);
  const portrait = viewportMapPreset('street', 390, 844);
  assert.equal(desktop.range, 86);
  assert.equal(portrait.range, 132);
  assert.equal(viewportMapPreset('street', 200, 900).range, 148);
  assert.equal(viewportMapPreset('street', 0, 900).range, 86);
  assert.deepEqual(portrait.center, desktop.center);
  assert.equal(portrait.heading, desktop.heading);
  assert.equal(portrait.tilt, desktop.tilt);
  assert.deepEqual(viewportMapPreset('aerial', 390, 844), viewportMapPreset('aerial', 1120, 745));
  assert.equal(readPose('53.47415,-2.244205,44,10,62,122')?.range, 122);
});


test('street level preserves the shared pedestrian camera at all aspect ratios',()=>{
  const eye = viewportMapPreset('eye',1120,745);
  assert.equal(eye.label,'Street level');
  assert.equal(eye.tilt,90);
  assert.ok(Math.abs(eye.center.altitude-33.877)<0.01);
  assert.equal(eye.range,21);
  assert.deepEqual(eye,viewportMapPreset('eye',390,844));
  assert.equal(readPose([eye.center.lat,eye.center.lng,eye.center.altitude,eye.heading,eye.tilt,eye.range].join(','))?.tilt,90);
});
