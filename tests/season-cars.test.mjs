import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createSeasonCar,installSeasonCars,OLD_CAR_ID,NEW_CAR_ID} from '../dist/season-cars.js';
import {createTeamSetup} from '../dist/team-data.js';
import {applyCommonGrip} from '../dist/shared-grip.js';
import {sanitizeSetup,validateSetup,clone} from '../dist/model.js';
import {simulate,makeAcceleration,makeSkidpad,prepareTrack,parseTrackCSV} from '../dist/sim.js';
const audit=JSON.parse(await readFile(new URL('../dist/data/team-data.json',import.meta.url)));
const historical=JSON.parse(await readFile(new URL('../dist/data/elo-previous-season-telemetry.json',import.meta.url)));

test('gripmigratie bewaart overige25/26-invoer en past ook de opgeslagen kopie aan',()=>{
 const old={...createSeasonCar(audit,{season:'old',historical}),id:OLD_CAR_ID};old.values.mu=1.44;old.values.muLong=1.28;
 const updated={...createSeasonCar(audit,{historical}),id:NEW_CAR_ID},copy={...clone(old),id:'eigen-kopie'};
 const draft=clone(old);draft.values.mass=260;
 const state={carSeasonsVersion:8,saved:[old,updated,copy],draft,compareId:NEW_CAR_ID};
 const next=installSeasonCars(state,audit,historical);
 assert.deepEqual(next.saved[0].values,{...old.values,mu:1.05,muLong:.95});
 assert.deepEqual(next.draft.values,{...draft.values,mu:1.05,muLong:.95});
 assert.deepEqual(next.saved[1],updated);assert.deepEqual(next.saved[2],applyCommonGrip(clone(copy)));assert.equal(next.compareId,NEW_CAR_ID);
 assert.equal(next.saved[0].sources.mu,'assumption');assert.match(next.saved[0].sourceDetails.mu.file,/gebruikerskeuze/i);
 assert.deepEqual(installSeasonCars(next,audit,historical),next);assert.equal(state.carSeasonsVersion,8);
});
test('aangevulde oude pre behoudt de oude mapwaarden en is direct simuleerbaar',()=>{
 const s=createSeasonCar(audit,{season:'old',historical});assert.deepEqual(validateSetup(s),[]);
 assert.equal(s.values.mass,243);assert.equal(s.values.downforce60,386.4375);assert.equal(s.values.drag60,173.25);assert.equal(s.values.aeroRefSpeed,41.5);assert.equal(s.values.aeroBalance,42.7);
 assert.equal(s.values.cl,null);assert.equal(s.values.cd,null);assert.equal(s.values.driverMass,75);assert.equal(s.values.maxCurrent,130);assert.equal(s.values.busVoltage,275);assert.equal(s.values.maxAcCurrent,300);assert.ok(Math.abs(s.values.powerKw-30.3875)<1e-10);assert.equal(s.sources.mu,'assumption');assert.equal(s.sources.maxCurrent,'inherited');
 assert.deepEqual(s.periods,{mech:'2025/2026',elo:'2025/2026 + aanvullingen',aero:'2025/2026'});
 for(const key of ['mass','frontWeight','downforce60','drag60','aeroBalance','motorTorque','gearRatio','batteryKwh'])assert.ok(s.sourceDetails[key].file.startsWith('2025-2026/'),key);
});
test('updated auto gebruikt nieuwe CFD en testinstellingen en markeert oude basis expliciet',()=>{
 const old=createSeasonCar(audit,{season:'old',historical});
 for(const current of [40,130]){const s=createSeasonCar(audit,{historical,testCurrent:current});assert.deepEqual(validateSetup(s),[]);assert.equal(s.values.downforce60,335.7);assert.equal(s.values.drag60,131.8);assert.equal(s.values.aeroRefSpeed,41.5);assert.equal(s.values.clA,4.1154);assert.equal(s.values.cdA,1.6163);assert.equal(s.values.aeroBalance,52.96);assert.equal(s.values.aeroArea,null);assert.equal(s.values.cl,null);assert.equal(s.values.cd,null);assert.equal(s.sources.downforce60,'cfd');assert.equal(s.sourceDetails.downforce60.season,'2026/2027');assert.equal(s.values.maxCurrent,current);assert.equal(s.sourceDetails.maxCurrent.season,'2026/2027');assert.equal(s.sources.maxCurrent,'measured');for(const key of ['mass','frontWeight','gearRatio','motorTorque','batteryKwh']){assert.equal(s.values[key],old.values[key],key);assert.equal(s.sources[key],'inherited',key);assert.ok(s.sourceDetails[key].detail.includes('overgenomen')||s.sourceDetails[key].detail.includes('Overgenomen'),key);}assert.equal(s.values.busVoltage,293.02);assert.equal(s.values.maxAcCurrent,300);assert.equal(s.values.initialTemp,17.05);assert.ok(Math.abs(s.values.powerKw-current*293.02/1000*.85)<1e-10);assert.equal(s.configuration.testCurrent,current);}
});
test('seizoen, hardware-onzekerheid en veldherkomst blijven na export/import behouden',()=>{for(const season of ['old','new']){const s=createSeasonCar(audit,{season,historical}),restored=sanitizeSetup(JSON.parse(JSON.stringify(s)));assert.deepEqual(restored,s);assert.ok(restored.configuration.hardware.includes('DTI'));assert.equal(restored.values.wheelbase,null);assert.equal(restored.values.cgHeight,null);assert.equal(restored.values.packResistance,null);assert.equal(restored.values.heatCapacity,null);assert.ok(Object.values(restored.sources).every(source=>source!=='fictional'));}});
test('eenmalige migratie voegt twee duidelijke auto’s toe en bewaart eigen snapshots en bewerkte invoer',()=>{
 const custom={...createTeamSetup(audit,{assumptions:true}),id:'user-snapshot',name:'Mijn opgeslagen auto',createdAt:'2026-12-12'};
 const draft=clone(custom);draft.values.mass=250;draft.sources.mass='manual';
 const state={saved:[custom,{...custom,id:'team-test130'}],draft,customTracks:[{id:'mijn-circuit'}],trackId:'fsg-endurance-germany'};
 const migrated=installSeasonCars(state,audit,historical);assert.ok(migrated.saved.some(s=>s.id===OLD_CAR_ID));assert.ok(migrated.saved.some(s=>s.id===NEW_CAR_ID));assert.deepEqual(migrated.saved.find(s=>s.id==='user-snapshot').values,custom.values);assert.equal(migrated.saved.find(s=>s.id==='user-snapshot').name,custom.name);assert.ok(migrated.saved.some(s=>s.values.mass===250));assert.ok(!migrated.saved.some(s=>s.id==='team-test130'));assert.equal(migrated.compareId,OLD_CAR_ID);assert.equal(migrated.draft.configuration.kind,'season-new');assert.deepEqual(migrated.customTracks,state.customTracks);assert.equal(state.carSeasonsVersion,undefined);assert.deepEqual(installSeasonCars(migrated,audit,historical),migrated);
});
test('beide auto’s rekenen door met dezelfde rijdermassa zonder100s-kalibratie',async()=>{
 const track={...prepareTrack(parseTrackCSV(await readFile(new URL('../dist/data/tracks/fsg-endurance-germany.csv',import.meta.url),'utf8'))),event:'endurance'};
 for(const season of ['old','new'])for(const t of [track,makeAcceleration(),makeSkidpad()]){const setup=createSeasonCar(audit,{season,historical});assert.equal(setup.values.driverMass,75);const r=simulate(setup,t);assert.ok(r.converged);assert.ok(r.time>0&&Number.isFinite(r.energy));}assert.equal(audit.reference.calibrated,false);
});
