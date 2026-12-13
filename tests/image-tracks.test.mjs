import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {parseTrackCSV,prepareTrack,simulate} from '../dist/sim.js';
import {calibrateImageTrack,resolveTrackCalibration} from '../dist/track-calibration.js';
import {createSeasonCar} from '../dist/season-cars.js';
import {createCar24} from '../dist/car-24.js';
const root=new URL('../dist/',import.meta.url);
const catalog=JSON.parse(await readFile(new URL('data/tracks/endurance-sources.json',root)));
const audit=JSON.parse(await readFile(new URL('data/team-data.json',root)));

test('Germany is vervangen door de teamkaart; Spain bewaart bron en onzekere schaal',async()=>{
 const imageTracks=catalog.filter(t=>t.imageTrace);assert.equal(imageTracks.length,2);
 assert.equal(catalog.filter(t=>t.id==='fsg-endurance-germany').length,1);assert.equal(catalog.find(t=>t.id==='fsg-endurance-germany').year,2025);
 for(const t of imageTracks){
  assert.equal(t.driverless,false);assert.equal(t.scaleVerified,false);assert.equal(t.directionVerified,false);assert.equal(t.startFinishVerified,false);
  const trace=JSON.parse(await readFile(new URL(t.traceFile,root)));const image=await readFile(new URL(t.source.replace('./',''),root));
  assert.equal(createHash('sha256').update(image).digest('hex'),trace.imageSha256);
  const points=parseTrackCSV(await readFile(new URL(t.file,root),'utf8'));const prepared=prepareTrack(points);
  assert.ok(Math.abs(prepared.length-t.defaultLengthMeters)<.02);assert.ok(Math.hypot(points[0].x-points.at(-1).x,points[0].y-points.at(-1).y)<1);
  assert.ok(trace.anchorsPixels.length>70);assert.ok(!trace.elevationModeled&&!trace.bankingModeled&&!trace.conePositionsKnown);
 }
 assert.equal(catalog.find(t=>t.id==='fss-endurance-spain').defaultLengthMeters,1220);
 const germany=catalog.find(t=>t.id==='fsg-endurance-germany');assert.equal(germany.defaultLengthMeters,1220);assert.equal(germany.sourceLengthMeters,1220);assert.equal(germany.lengthSource,'provided');
});

test('nieuwe Germany-lengte vervangt de oude schaalaanname eenmaal en bewaart latere eigen invoer',()=>{
 const germany=catalog.find(t=>t.id==='fsg-endurance-germany'),spain=catalog.find(t=>t.id==='fss-endurance-spain');
 assert.deepEqual(resolveTrackCalibration(germany,{lengthMeters:1000,reverse:true}),{lengthMeters:1220,reverse:true,lengthRevision:3});
 assert.deepEqual(resolveTrackCalibration(germany,undefined),{lengthMeters:1220,reverse:false,lengthRevision:3});
 assert.equal(resolveTrackCalibration(germany,{lengthMeters:1200,lengthRevision:3}).lengthMeters,1200);
 assert.equal(resolveTrackCalibration(germany,{lengthMeters:NaN,lengthRevision:2}).lengthMeters,1220);
 assert.equal(resolveTrackCalibration(spain,{lengthMeters:1070,reverse:true}).lengthMeters,1220);
 assert.equal(resolveTrackCalibration(spain,{lengthMeters:1070,reverse:true,lengthRevision:2}).lengthMeters,1070);
 assert.equal(resolveTrackCalibration(germany,{lengthMeters:1100,lengthRevision:2}).lengthMeters,1220);
 assert.equal(resolveTrackCalibration(spain,{lengthMeters:1053,lengthRevision:1}).lengthMeters,1220);
});
test('alle drie auto’s simuleren beide kaartroutes in beide niveaus en rijrichtingen',async()=>{
 for(const t of catalog.filter(t=>t.imageTrace)){
  const points=parseTrackCSV(await readFile(new URL(t.file,root),'utf8'));
  for(const reverse of [false,true])for(const mode of ['basic','advanced'])for(const setup of [createCar24(),createSeasonCar(audit,{season:'old'}),createSeasonCar(audit)]){
   setup.mode=mode;const r=simulate(setup,calibrateImageTrack(points,{lengthMeters:t.defaultLengthMeters,reverse}));assert.ok(r.converged);assert.ok(r.time>0&&Number.isFinite(r.energy));assert.equal(r.event,'endurance');
  }
 }
});
test('schaling en omkeren behouden startreferentie en schalen niet cumulatief',async()=>{
 const t=catalog.find(t=>t.id==='fsg-endurance-germany'),points=parseTrackCSV(await readFile(new URL(t.file,root),'utf8'));const copy=structuredClone(points);
 const a=calibrateImageTrack(points,{lengthMeters:1200}),b=calibrateImageTrack(points,{lengthMeters:1000,reverse:true}),c=calibrateImageTrack(points,{lengthMeters:1000});
 assert.ok(Math.abs(a.length-1200)<1e-8);assert.ok(Math.abs(b.length-1000)<1e-8);assert.equal(b.points[0].x,c.points[0].x);assert.equal(b.points[0].y,c.points[0].y);assert.deepEqual(points,copy);assert.ok(Math.abs(a.points[0].k)<1);assert.throws(()=>calibrateImageTrack(points,{lengthMeters:NaN}));assert.throws(()=>calibrateImageTrack(points,{lengthMeters:0}));
});
