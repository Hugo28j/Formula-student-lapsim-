import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createSeasonCar,installSeasonCars} from '../dist/season-cars.js';
import {createCar24} from '../dist/car-24.js';
import {createTeamSetup,createLegacyModel} from '../dist/team-data.js';
import {sanitizeSetup,clone} from '../dist/model.js';
const audit=JSON.parse(await readFile(new URL('../dist/data/team-data.json',import.meta.url)));

test('v14 actualiseert koude grip zonder opwarming, limiter of andere opgeslagen data te wijzigen',()=>{
 const draft=clone(createSeasonCar(audit,{season:'old'}));Object.assign(draft.values,{mu:1.01,muLong:.9,maxSpeed:56,tyreGripGain:.1,tyreWarmupDistance:1220});
 const state={carSeasonsVersion:13,draft,saved:[clone(draft)],compareId:'eigen'};
 const next=installSeasonCars(state,audit,null);assert.equal(next.carSeasonsVersion,14);
 for(const car of [...next.saved,next.draft]){
  assert.equal(car.values.mu,1.05);assert.equal(car.values.muLong,.95);
  for(const key of Object.keys(car.values))if(!['mu','muLong'].includes(key))assert.deepEqual(car.values[key],draft.values[key],key);
  assert.deepEqual(car.curves,draft.curves);assert.deepEqual(car.configuration,draft.configuration);
 }
 assert.deepEqual(installSeasonCars(next,audit,null),next);assert.equal(state.draft.values.mu,1.01);
});

test('alle standaardauto’s en simuleerbare diagnostische scenario’s hebben dezelfde gekozen grip',()=>{
 const cars=['old','new','planned'].map(season=>createSeasonCar(audit,{season}));cars.push(createCar24(),createLegacyModel(audit),createTeamSetup(audit,{assumptions:true}));
 for(const car of cars){assert.equal(car.values.mu,1.05,car.name);assert.equal(car.values.muLong,.95,car.name);assert.equal(car.sources.mu,'assumption');assert.equal(car.sourceDetails.mu.season,'gemeenschappelijk');assert.deepEqual(sanitizeSetup(JSON.parse(JSON.stringify(car))),sanitizeSetup(car));}
 assert.equal(createTeamSetup(audit).values.mu,null);
});

test('v10 past alleen grip en gripherkomst aan in alle bestaande opgeslagen auto’s en werksetup',()=>{
 const original=['old','new','planned'].map((season,i)=>({...createSeasonCar(audit,{season}),id:'auto-'+i}));original.push({...createCar24(),id:'eigen-kopie'});
 for(const car of original){car.values.mu=1.44;car.values.muLong=1.28;car.sources.mu='manual';car.notes='Mijn notities';}
 const draft=clone(original[3]);draft.values.mass=300;
 const state={carSeasonsVersion:9,saved:original,draft,compareId:'eigen-kopie',customTracks:[{id:'mijn-baan'}]};const next=installSeasonCars(state,audit,null);
 assert.equal(next.carSeasonsVersion,14);
 for(const [i,car] of next.saved.entries()){
  assert.equal(car.values.mu,1.05);assert.equal(car.values.muLong,.95);
  for(const key of Object.keys(car.values))if(!['mu','muLong'].includes(key))assert.deepEqual(car.values[key],original[i].values[key],key);
  assert.equal(car.id,original[i].id);assert.equal(car.name,original[i].name);assert.equal(car.notes,'Mijn notities');assert.deepEqual(car.curves,original[i].curves);assert.deepEqual(car.configuration,original[i].configuration);
 }
 assert.equal(next.draft.values.mu,1.05);assert.equal(next.draft.values.muLong,.95);assert.equal(next.draft.values.mass,300);
 assert.equal(next.compareId,state.compareId);assert.deepEqual(next.customTracks,state.customTracks);assert.equal(state.saved[0].values.mu,1.44);assert.deepEqual(installSeasonCars(next,audit,null),next);
});
