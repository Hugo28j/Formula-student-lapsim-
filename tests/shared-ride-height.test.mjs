import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createSeasonCar,installSeasonCars} from '../dist/season-cars.js';
import {createCar24} from '../dist/car-24.js';
import {clone,sanitizeSetup} from '../dist/model.js';
import {simulate,makeAcceleration} from '../dist/sim.js';
const audit=JSON.parse(await readFile(new URL('../dist/data/team-data.json',import.meta.url)));

test('alle vier auto’s bewaren de opgegeven rijhoogte zonder een aero-effect af te leiden',()=>{
 const cars=['old','new','planned'].map(season=>createSeasonCar(audit,{season}));cars.push(createCar24());
 for(const car of cars){
  assert.equal(car.values.rideHeight,50.1);assert.equal(car.sources.rideHeight,'provided');
  assert.deepEqual(sanitizeSetup(JSON.parse(JSON.stringify(car))),sanitizeSetup(car));
  const without=clone(car);without.values.rideHeight=null;
  assert.deepEqual(simulate(car,makeAcceleration()),simulate(without,makeAcceleration()));
 }
});

test('v12 vult alleen rijhoogte en herkomst aan, met behoud van de 56-km/u-werksetup',()=>{
 const car=clone(createSeasonCar(audit,{season:'old'}));delete car.values.rideHeight;delete car.sources.rideHeight;delete car.sourceDetails.rideHeight;
 const draft=clone(car);draft.values.maxSpeed=56;draft.notes='Mijn werksetup';
 const state={carSeasonsVersion:11,saved:[car],draft,compareId:car.id};
 const next=installSeasonCars(state,audit,null);assert.equal(next.carSeasonsVersion,12);
 for(const [before,after]of [[car,next.saved[0]],[draft,next.draft]]){
  assert.equal(after.values.rideHeight,50.1);assert.equal(after.sources.rideHeight,'provided');
  const restored=clone(after);delete restored.values.rideHeight;delete restored.sources.rideHeight;delete restored.sourceDetails.rideHeight;
  assert.deepEqual(restored,before);
 }
 assert.deepEqual(installSeasonCars(next,audit,null),next);assert.equal(state.draft.values.rideHeight,undefined);
});
