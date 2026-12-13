import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createSeasonCar,installSeasonCars} from '../dist/season-cars.js';
import {createCar24} from '../dist/car-24.js';
import {createTeamSetup,createLegacyModel} from '../dist/team-data.js';
import {BASELINE,clone,effectiveValues} from '../dist/model.js';
const audit=JSON.parse(await readFile(new URL('../dist/data/team-data.json',import.meta.url)));
const historical=JSON.parse(await readFile(new URL('../dist/data/elo-previous-season-telemetry.json',import.meta.url)));

test('alle presets en de terugval gebruiken85%, met correct elektrisch afgeleid vermogen',()=>{
 const cars=['old','new','planned'].map(season=>createSeasonCar(audit,{season,historical}));
 for(const [i,power]of [30.3875,32.37871,39.4485].entries())assert.ok(Math.abs(cars[i].values.powerKw-power)<1e-8);
 cars.push(createCar24(),createLegacyModel(audit),createTeamSetup(audit,{assumptions:true}));
 for(const c of cars){assert.equal(c.values.efficiency,85);assert.equal(c.sources.efficiency,'assumption');assert.equal(c.sourceDetails.efficiency.season,'gemeenschappelijk');}
 assert.equal(effectiveValues(BASELINE).values.efficiency,85);
});

test('v11 herberekent DC-scenario’s, behoudt onafhankelijk wielvermogen en een56-km/u-werksetup',()=>{
 const old={...createSeasonCar(audit,{season:'old',historical}),id:'oud'};old.values.efficiency=90;old.values.powerKw=32.175;
 const measured=clone(old);measured.id='meting';measured.values.powerKw=18;measured.sources.powerKw='measured';
 const legacy={...createCar24(),id:'historisch'};legacy.values.efficiency=80.59325;
 const draft=clone(old);draft.values.maxSpeed=56;draft.sources.maxSpeed='manual';
 const state={carSeasonsVersion:10,saved:[old,measured,legacy],draft,compareId:'oud'};const next=installSeasonCars(state,audit,historical);
 assert.equal(next.carSeasonsVersion,14);assert.ok(Math.abs(next.saved[0].values.powerKw-30.3875)<1e-10);
 assert.equal(next.saved[1].values.powerKw,18);assert.equal(next.saved[1].sources.powerKw,'measured');
 assert.equal(next.saved[2].values.powerKw,legacy.values.powerKw);assert.equal(next.draft.values.maxSpeed,56);assert.equal(next.compareId,'oud');
 for(const c of [...next.saved,next.draft])assert.equal(c.values.efficiency,85);
 for(const [i,c]of next.saved.entries())for(const key of Object.keys(c.values))if(!['efficiency','powerKw'].includes(key))assert.deepEqual(c.values[key],state.saved[i].values[key],key);
 assert.equal(state.saved[0].values.efficiency,90);assert.deepEqual(installSeasonCars(next,audit,historical),next);
});
