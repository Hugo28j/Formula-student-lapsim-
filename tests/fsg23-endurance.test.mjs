import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {clone,validateSetup,sanitizeSetup} from '../dist/model.js';
import {createSeasonCar} from '../dist/season-cars.js';
import {parseTrackCSV,prepareTrack,simulate,enduranceProjection} from '../dist/sim.js';
import {tyreGrip} from '../dist/tyre-warmup.js';
import {renderEndurance} from '../dist/endurance-panel.js';
const audit=JSON.parse(await readFile(new URL('../dist/data/team-data.json',import.meta.url)));
const catalog=JSON.parse(await readFile(new URL('../dist/data/tracks/endurance-sources.json',import.meta.url)));
const entry=catalog.find(t=>t.id==='fsg-2023-endurance');
const track={...prepareTrack(parseTrackCSV(await readFile(new URL('../dist/'+entry.file,import.meta.url),'utf8'))),event:'endurance',enduranceLaps:entry.enduranceLaps,reportedEventDistance:entry.reportedEventDistance};
const car=()=>({...createSeasonCar(audit,{season:'old'}),mode:'advanced'});

test('FSG 2023 gebruikt de gevraagde naam, 1220 m, startmarker en rijrichting uit de publicatie',()=>{
 assert.equal(entry.title,'fsg 2023 track');assert.equal(entry.driverless,false);assert.equal(entry.enduranceLaps,18);
 assert.ok(Math.abs(track.length-1220)<.001);assert.ok(Math.hypot(track.points[0].x,track.points[0].y)<.001);
 assert.ok(track.points[5].y>0);const area=track.points.reduce((sum,p,i)=>{const q=track.points[(i+1)%track.points.length];return sum+p.x*q.y-q.x*p.y;},0);assert.ok(area<0);
 assert.equal(entry.paperReconstruction,true);assert.equal(entry.reportedEventDistance,22155);
});

test('opwarming is optioneel, begrensd en verandert beide griphypothesen met dezelfde absolute Δμ',()=>{
 const s=car();Object.assign(s.values,{tyreGripGain:.1,tyreWarmupDistance:1220});
 assert.deepEqual(tyreGrip(s.values,'basic',1220),{mu:1.05,muLong:.95,gain:0,active:false});
 assert.equal(tyreGrip(s.values,'advanced',0).mu,1.05);
 assert.ok(Math.abs(tyreGrip(s.values,'advanced',610).mu-1.10)<1e-12);
 assert.equal(tyreGrip(s.values,'advanced',5000).muLong,1.05);
 assert.deepEqual(sanitizeSetup(JSON.parse(JSON.stringify(s))),sanitizeSetup(s));
 s.values.tyreWarmupDistance=null;assert.ok(validateSetup(s).some(e=>e.key==='tyreWarmupDistance'));
});

test('nulscenario behoudt bestaande resultaten; opwarming loopt door over de rondegrens zonder gripreset',()=>{
 const s=car(),cold=simulate(s,track);s.values.tyreGripGain=0;s.values.tyreWarmupDistance=1220;assert.deepEqual(simulate(s,track),cold);
 s.values.tyreGripGain=.1;const first=simulate(s,track),next=simulate(s,track,first.finalState);
 assert.ok(first.converged&&next.converged);assert.equal(first.samples.length,cold.samples.length);assert.ok(Math.abs(next.samples[0].mu-1.15)<1e-10);
 assert.ok(first.samples.at(-1).mu>1.149);assert.ok(next.samples.every(p=>Math.abs(p.mu-1.15)<1e-10));assert.ok(next.time<first.time);
 assert.ok(first.time<cold.time);assert.ok(Math.abs(first.finalState.distance-1220)<.001);assert.ok(Math.abs(next.finalState.distance-2440)<.001);
});

test('18-rondenprognose bewaart bronverschil en tekent alleen een ingevoerde pauze als extra tijd',()=>{
 const s=car();s.values.batteryKwh=8;const first=simulate(s,track);const baseline=enduranceProjection(s,track,first);
 assert.equal(baseline.completedLaps,18);assert.ok(Math.abs(baseline.distance-21960)<.01);assert.equal(baseline.reportedEventDistance,22155);assert.equal(baseline.includesDriverChange,false);
 const pcar=clone(s);pcar.values.driverChangeSeconds=120;const p=enduranceProjection(pcar,track,first);
 assert.equal(p.completedLaps,18);assert.equal(p.totalTime,baseline.totalTime);assert.equal(p.totalEnergy,baseline.totalEnergy);
 assert.ok(Math.abs(p.elapsedTime-p.totalTime-120)<1e-7);assert.equal(p.includesDriverChange,true);
 const i=p.timeline.findIndex(v=>v.phase==='rijderswissel');assert.equal(p.timeline[i].distance,p.timeline[i-1].distance);assert.ok(Math.abs(p.timeline[i].time-p.timeline[i-1].time-120)<1e-7);
 const html=renderEndurance(p,pcar);assert.ok(html.includes('22155')||html.includes('22.155'));assert.ok(html.includes('Afstand tegen verstreken tijd'));assert.ok(!html.includes('NaN'));
});
