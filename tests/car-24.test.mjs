import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createCar24,car24Manifest,CAR24_ID} from '../dist/car-24.js';
import {createSeasonCar,installSeasonCars,OLD_CAR_ID,NEW_CAR_ID} from '../dist/season-cars.js';
import {folderPreManifest} from '../dist/folder-pre.js';
import {sanitizeSetup,validateSetup,clone,CURVES,parseCurve} from '../dist/model.js';
import {simulate,makeAcceleration,makeSkidpad,parseTrackCSV,prepareTrack} from '../dist/sim.js';
const audit=JSON.parse(await readFile(new URL('../dist/data/team-data.json',import.meta.url)));

test('24 car bewaart eigen modelmassa, aero, koppelcurve en broncellen zonder actuele invoer',()=>{
 const c=createCar24();assert.deepEqual(validateSetup(c),[]);assert.equal(c.name,'2024 auto sim');assert.equal(c.values.mass+c.values.driverMass,367);assert.equal(c.values.driverMass,75);assert.equal(c.values.frontWeight,60);assert.equal(c.values.gearRatio,3.5);assert.equal(c.values.motorTorque,30);assert.equal(c.values.aeroBalance,60);
 assert.equal(c.values.downforce60,.5*1.225*(60/3.6)**2*1.13*1.77);assert.equal(c.values.drag60,.5*1.225*(60/3.6)**2*1.13*.85);assert.equal(c.values.gearEfficiency,100*.95**3);assert.equal(c.values.loadSensitivity,null);
 for(const key of ['maxCurrent','busVoltage','packVoltage','batteryKwh','packResistance','heatCapacity','cgHeight'])assert.equal(c.values[key],null,key);
 assert.ok(Object.values(c.sources).every(s=>!['cfd','measured','inherited','fictional'].includes(s)));assert.equal(parseCurve(c.curves.torqueCurve,CURVES.find(c=>c.key==='torqueCurve')).length,8);assert.deepEqual(sanitizeSetup(JSON.parse(JSON.stringify(c))),c);assert.equal(car24Manifest().sha256.length,64);
});
test('24 car rekent zonder verzonnen packmodel op endurance, accel en skidpad',async()=>{
 const track={...prepareTrack(parseTrackCSV(await readFile(new URL('../dist/data/tracks/fsg-endurance-germany.csv',import.meta.url),'utf8'))),event:'endurance'};
 for(const t of [track,makeAcceleration(),makeSkidpad()])for(const mode of ['basic','advanced']){const c=createCar24();c.mode=mode;const r=simulate(c,t);assert.ok(r.converged);assert.ok(r.time>0&&Number.isFinite(r.energy));assert.ok(r.samples.every(p=>p.current==null));}
});
test('Inverter-map hoort bij25/26 zonder benchwaarden als pack- of vermogenslimiet te gebruiken',()=>{
 const old=createSeasonCar(audit,{season:'old'}),updated=createSeasonCar(audit);
 assert.match(old.configuration.hardware,/BAMOCAR 700-100/);assert.match(updated.configuration.hardware,/DTI CAN/);assert.ok(!updated.configuration.hardware.includes('BAMOCAR'));
 assert.equal(old.values.maxCurrent,updated.values.maxCurrent);assert.ok(Math.abs(old.values.powerKw-130*275/1000*.85)<1e-10);assert.notEqual(old.values.busVoltage,93);assert.equal(folderPreManifest(audit).inverterReference.season,'2025/2026');
});
test('v3-migratie voegt24 toe en wijzigt alleen hardwaremetadata van oude preset; eigen invoer blijft',()=>{
 const old={...createSeasonCar(audit,{season:'old'}),id:OLD_CAR_ID,createdAt:'2026-12-12'},updated={...createSeasonCar(audit),id:NEW_CAR_ID,createdAt:'2026-12-12'};old.values.mass=250;old.sources.mass='manual';old.configuration.hardware='Oude invertervermelding';
 const custom={...clone(old),id:'eigen',name:'Eigen auto'};const draft=sanitizeSetup(old);draft.values.mu=1.5;
 const state={carSeasonsVersion:3,saved:[old,updated,custom],draft,compareId:'eigen'};const next=installSeasonCars(state,audit,null);
 assert.deepEqual(next.draft.values,{...draft.values,mu:1.05,muLong:.95});assert.deepEqual(next.saved.find(c=>c.id===OLD_CAR_ID).values,old.values);assert.deepEqual(next.saved.find(c=>c.id==='eigen'),custom);assert.deepEqual(next.saved.find(c=>c.id===NEW_CAR_ID),updated);assert.equal(next.compareId,'eigen');assert.match(next.draft.configuration.hardware,/BAMOCAR/);assert.equal(next.saved.find(c=>c.id===CAR24_ID).name,'2024 auto sim');assert.deepEqual(installSeasonCars(next,audit,null),next);assert.equal(state.carSeasonsVersion,3);
});
