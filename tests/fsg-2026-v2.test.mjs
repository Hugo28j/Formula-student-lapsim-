import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {prepareTrack,parseTrackCSV,simulate} from '../dist/sim.js';
import {createSeasonCar} from '../dist/season-cars.js';
const read=p=>readFile(new URL('../dist/data/'+p,import.meta.url),'utf8');
test('FSG 2026 V2 behoudt V1-schaal en heeft een nieuwe start zonder voertuigkalibratie',async()=>{
 const v1=JSON.parse(await read('tracks/fsg-endurance-germany-2026-v1-trace.json'));
 const v2=JSON.parse(await read('tracks/fsg-endurance-germany-2026-v2-trace.json'));
 assert.equal(v2.scaleMetersPerMapPixel,v1.scaleMetersPerMapPixel);
 assert.equal(v2.changes.length,4);
 const raw=parseTrackCSV(await read('tracks/fsg-endurance-germany-2026-v2.csv'));
 assert.equal(raw[0].x,0);assert.equal(raw[0].y,0);
 const t={...prepareTrack(raw),event:'endurance'};
 assert.ok(Math.abs(t.length-1227.31878)<.05);
 const audit=JSON.parse(await read('team-data.json')),historical=JSON.parse(await read('elo-previous-season-telemetry.json'));
 for(const season of ['old','new','planned']){const r=simulate(createSeasonCar(audit,{season,historical}),t);assert.ok(r.converged&&r.time>0&&Number.isFinite(r.energy));}
});
