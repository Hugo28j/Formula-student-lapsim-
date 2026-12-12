import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createSeasonCar,installSeasonCars,OLD_CAR_ID,NEW_CAR_ID} from '../dist/season-cars.js';
import {createTeamSetup} from '../dist/team-data.js';
import {sanitizeSetup,validateSetup,clone} from '../dist/model.js';
import {simulate,makeAcceleration,makeSkidpad,prepareTrack,parseTrackCSV} from '../dist/sim.js';
const audit=JSON.parse(await readFile(new URL('../dist/data/team-data.json',import.meta.url)));
const historical=JSON.parse(await readFile(new URL('../dist/data/elo-previous-season-telemetry.json',import.meta.url)));
test('oude pre bevat uitsluitend mapdata en laat ontbrekende verplichte invoer leeg',()=>{
 const s=createSeasonCar(audit,{season:'old',historical});assert.deepEqual(validateSetup(s).map(e=>e.key).sort(),['driverMass','driveForce','maxSpeed','mu','powerKw'].sort());
 assert.equal(s.values.mass,243);assert.equal(s.values.downforce60,687*(60/80)**2);assert.equal(s.values.drag60,308*(60/80)**2);assert.equal(s.values.aeroBalance,42.7);
 for(const key of ['cl','cd','maxCurrent','busVoltage','initialTemp','driverMass','mu','muLong','efficiency','gearEfficiency','wheelRadius','rolling','driveForce','powerKw','maxSpeed'])assert.equal(s.values[key],null,key);
 assert.deepEqual(s.periods,{mech:'2025/2026',elo:'2025/2026',aero:'2025/2026'});
 assert.ok(Object.values(s.sourceDetails).every(d=>d.file.startsWith('2025-2026/')));
 for(const [key,value] of Object.entries(s.values))if(value!=null)assert.ok(['documented','derived'].includes(s.sources[key]),key);
});
test('updated auto gebruikt nieuwe CFD en testinstellingen en markeert oude basis expliciet',()=>{
 const old=createSeasonCar(audit,{season:'old',historical});
 for(const current of [40,130]){const s=createSeasonCar(audit,{historical,testCurrent:current});assert.deepEqual(validateSetup(s),[]);assert.equal(s.values.downforce60,207);assert.equal(s.values.drag60,89);assert.equal(s.values.cl,2.448);assert.equal(s.values.cd,1.054);assert.equal(s.sources.downforce60,'cfd');assert.equal(s.sourceDetails.downforce60.season,'2026/2027');assert.equal(s.values.maxCurrent,current);assert.equal(s.sourceDetails.maxCurrent.season,'2026/2027');assert.equal(s.sources.maxCurrent,'measured');for(const key of ['mass','frontWeight','gearRatio','motorTorque','batteryKwh','aeroBalance']){assert.equal(s.values[key],old.values[key],key);assert.equal(s.sources[key],'inherited',key);assert.ok(s.sourceDetails[key].detail.includes('overgenomen')||s.sourceDetails[key].detail.includes('Overgenomen'),key);}assert.equal(s.values.busVoltage,293.02);assert.equal(s.values.initialTemp,17.05);assert.ok(Math.abs(s.values.powerKw-current*293.02/1000*.9)<1e-10);assert.equal(s.configuration.testCurrent,current);}
});
test('seizoen, hardware-onzekerheid en veldherkomst blijven na export/import behouden',()=>{for(const season of ['old','new']){const s=createSeasonCar(audit,{season,historical}),restored=sanitizeSetup(JSON.parse(JSON.stringify(s)));assert.deepEqual(restored,s);assert.ok(restored.configuration.hardware.includes('DTI'));assert.equal(restored.values.wheelbase,null);assert.equal(restored.values.cgHeight,null);assert.equal(restored.values.packResistance,null);assert.equal(restored.values.heatCapacity,null);assert.ok(Object.values(restored.sources).every(source=>source!=='fictional'));}});
test('eenmalige migratie voegt twee duidelijke auto’s toe en bewaart eigen snapshots en bewerkte invoer',()=>{
 const custom={...createTeamSetup(audit,{assumptions:true}),id:'user-snapshot',name:'Mijn opgeslagen auto',createdAt:'2026-12-12'};
 const draft=clone(custom);draft.values.mass=250;draft.sources.mass='manual';
 const state={saved:[custom,{...custom,id:'team-test130'}],draft,customTracks:[{id:'mijn-circuit'}],trackId:'fsg-endurance-germany'};
 const migrated=installSeasonCars(state,audit,historical);assert.ok(migrated.saved.some(s=>s.id===OLD_CAR_ID));assert.ok(migrated.saved.some(s=>s.id===NEW_CAR_ID));assert.deepEqual(migrated.saved.find(s=>s.id==='user-snapshot'),custom);assert.ok(migrated.saved.some(s=>s.values.mass===250));assert.ok(!migrated.saved.some(s=>s.id==='team-test130'));assert.equal(migrated.compareId,OLD_CAR_ID);assert.equal(migrated.draft.configuration.kind,'season-new');assert.deepEqual(migrated.customTracks,state.customTracks);assert.equal(state.carSeasonsVersion,undefined);assert.deepEqual(installSeasonCars(migrated,audit,historical),migrated);
});
test('de pre rekent niet met ontbrekende kritieke data; updated auto blijft simuleerbaar',async()=>{
 const track={...prepareTrack(parseTrackCSV(await readFile(new URL('../dist/data/tracks/fsg-endurance-germany.csv',import.meta.url),'utf8'))),event:'endurance'};
 for(const t of [track,makeAcceleration(),makeSkidpad()]){assert.throws(()=>simulate(createSeasonCar(audit,{season:'old',historical}),t),/verplicht/);const r=simulate(createSeasonCar(audit,{historical}),t);assert.ok(r.converged);assert.ok(r.time>0&&Number.isFinite(r.energy));}assert.equal(audit.reference.calibrated,false);
});
