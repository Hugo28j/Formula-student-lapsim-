import test from 'node:test';
import assert from 'node:assert/strict';
import {BASELINE,clone,sanitizeSetup,effectiveValues,aeroCoefficients,referenceAero} from '../dist/model.js';
import {simulate,makeAcceleration} from '../dist/sim.js';
import {createSeasonCar,installSeasonCars,OLD_CAR_ID,NEW_CAR_ID} from '../dist/season-cars.js';
import {readFile} from 'node:fs/promises';
const audit=JSON.parse(await readFile(new URL('../dist/data/team-data.json',import.meta.url)));
test('referentiesnelheid verandert de schaal, oude setups blijven equivalent',()=>{
 const a=clone(BASELINE),b=clone(a);b.values.aeroRefSpeed=41.5;
 for(const k of ['downforce60','drag60'])b.values[k]*=(41.5/60)**2;
 assert.ok(Math.abs(simulate(a,makeAcceleration()).time-simulate(b,makeAcceleration()).time)<1e-8);
});
test('ClA/CdA hebben voorrang en berekenen met A de dimensieloze coëfficiënten',()=>{
 const a=clone(BASELINE);Object.assign(a.values,{aeroRefSpeed:41.5,clA:4.1154,cdA:1.6163,aeroArea:1.5});
 const b=clone(a),ref=referenceAero(a.values);
 Object.assign(b.values,{clA:null,cdA:null,downforce60:ref.down,drag60:ref.drag});
 assert.equal(aeroCoefficients(a.values).cl,4.1154/1.5);
 assert.equal(effectiveValues(a).values.cd,1.6163/1.5);
 assert.ok(Math.abs(simulate(a,makeAcceleration()).time-simulate(b,makeAcceleration()).time)<1e-8);
 assert.equal(aeroCoefficients({...a.values,aeroArea:null}).cl,null);
 assert.deepEqual(sanitizeSetup(JSON.parse(JSON.stringify(a))),sanitizeSetup(a));
});
test('v4 actualiseert nieuwe preset, niet oude auto of eigen snapshot',()=>{
 const fresh=createSeasonCar(audit),old={...createSeasonCar(audit,{season:'old'}),id:OLD_CAR_ID},previous={...clone(fresh),id:NEW_CAR_ID};
 Object.assign(previous.values,{downforce60:207,drag60:89,aeroRefSpeed:null,clA:null,cdA:null,aeroBalance:42.7});
 const custom={...clone(previous),id:'my-copy'};
 const state={carSeasonsVersion:3,saved:[old,previous,custom],draft:clone(previous)};
 const next=installSeasonCars(state,audit,null);
 assert.equal(next.carSeasonsVersion,15);assert.deepEqual(next.saved[0],old);assert.deepEqual(next.saved[2],custom);
 assert.equal(next.draft.values.clA,4.1154);assert.equal(next.saved[1].values.aeroBalance,52.96);
 assert.deepEqual(installSeasonCars(next,audit,null),next);
});

test('v5 corrigeert uitsluitend oude referentiesnelheid in standaardpreset',()=>{
 const old={...createSeasonCar(audit,{season:'old'}),id:OLD_CAR_ID},fresh={...createSeasonCar(audit),id:NEW_CAR_ID};
 old.values.aeroRefSpeed=null;const snapshot={...clone(old),id:'old-copy'};
 const state={carSeasonsVersion:4,saved:[old,fresh,snapshot],draft:clone(old)};
 const next=installSeasonCars(state,audit,null);
 assert.equal(next.saved[0].values.aeroRefSpeed,41.5);
 assert.equal(next.saved[0].values.downforce60,386.4375);
 assert.equal(next.saved[0].values.drag60,173.25);
 assert.equal(next.draft.values.aeroRefSpeed,41.5);
 assert.deepEqual(next.saved[1],fresh);assert.deepEqual(next.saved[2],snapshot);
});

test('v6 wijzigt oude spanningsreferentie en wielvermogen, behoudt nieuwe spanning en eigen snapshots',()=>{
 const old={...createSeasonCar(audit,{season:'old'}),id:OLD_CAR_ID},fresh={...createSeasonCar(audit),id:NEW_CAR_ID};
 old.values.busVoltage=293.02;old.values.powerKw=34.28334;old.values.maxAcCurrent=null;fresh.values.maxAcCurrent=null;
 const snapshot={...clone(old),id:'old-copy'};
 const state={carSeasonsVersion:5,saved:[old,fresh,snapshot],draft:clone(old)};
 const next=installSeasonCars(state,audit,null);
 assert.equal(next.carSeasonsVersion,15);assert.equal(next.saved[0].values.busVoltage,275);assert.equal(next.saved[0].values.maxAcCurrent,300);
 assert.ok(Math.abs(next.saved[0].values.powerKw-30.3875)<1e-10);
 assert.equal(next.saved[1].values.busVoltage,fresh.values.busVoltage);assert.equal(next.saved[1].values.powerKw,fresh.values.powerKw);
 assert.equal(next.saved[1].values.maxAcCurrent,300);assert.deepEqual(next.saved[2],snapshot);
 assert.equal(next.draft.values.busVoltage,275);assert.deepEqual(installSeasonCars(next,audit,null),next);
});
