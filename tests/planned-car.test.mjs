import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createSeasonCar,installSeasonCars,OLD_CAR_ID,NEW_CAR_ID,PLANNED_CAR_ID} from '../dist/season-cars.js';
import {clone,sanitizeSetup,validateSetup} from '../dist/model.js';
import {simulate,prepareTrack,parseTrackCSV,makeAcceleration,makeSkidpad} from '../dist/sim.js';
const audit=JSON.parse(await readFile(new URL('../dist/data/team-data.json',import.meta.url)));
test('planned is a separate valid design scenario with total torque and pack current',async()=>{
 const p=createSeasonCar(audit,{season:'planned'}),n=createSeasonCar(audit);
 assert.deepEqual(validateSetup(p),[]);assert.equal(p.configuration.kind,'season-planned');
 assert.equal(p.values.mass,251);assert.equal(p.values.driverMass,75);assert.equal(p.values.busVoltage,357);assert.equal(p.values.batteryKwh,3.62);
 assert.equal(p.values.motorTorque,108);assert.equal(p.values.maxCurrent,130);assert.equal(p.values.maxAcCurrent,300);assert.equal(p.values.regenKw,0);
 assert.ok(Math.abs(p.values.powerKw-39.4485)<1e-8);assert.ok(Math.abs(p.values.driveForce-2*n.values.driveForce)<1e-8);
 assert.equal(p.values.clA,n.values.clA);assert.deepEqual(sanitizeSetup(JSON.parse(JSON.stringify(p))),p);
 const track={...prepareTrack(parseTrackCSV(await readFile(new URL('../dist/data/tracks/fsg-endurance-germany-2026-v1.csv',import.meta.url),'utf8'))),event:'endurance'};
 for(const t of [track,makeAcceleration(),makeSkidpad()])assert.ok(simulate(p,t).converged);
});
test('v7 appends only the planned car and preserves existing presets, drafts and snapshots',()=>{
 const old={...createSeasonCar(audit,{season:'old'}),id:OLD_CAR_ID},n={...createSeasonCar(audit),id:NEW_CAR_ID};
 const s={carSeasonsVersion:6,saved:[old,n,{...clone(n),id:'my-copy'}],draft:clone(n),compareId:OLD_CAR_ID,customTracks:[{id:'my-track'}]};
 s.draft.values.mass=260;
 const r=installSeasonCars(s,audit,null);assert.equal(r.carSeasonsVersion,14);assert.equal(r.saved.length,5);assert.deepEqual(r.saved.slice(0,3),s.saved);assert.deepEqual(r.draft,s.draft);assert.deepEqual(r.customTracks,s.customTracks);assert.equal(r.compareId,s.compareId);assert.equal(r.saved[3].id,PLANNED_CAR_ID);assert.deepEqual(installSeasonCars(r,audit,null),r);
});
