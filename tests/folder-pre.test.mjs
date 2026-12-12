import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {folderPreManifest,createFolderPre} from '../dist/folder-pre.js';
import {installSeasonCars,OLD_CAR_ID,NEW_CAR_ID,createSeasonCar} from '../dist/season-cars.js';
import {clone,sanitizeSetup} from '../dist/model.js';
import {createTeamSetup} from '../dist/team-data.js';
const audit=JSON.parse(await readFile(new URL('../dist/data/team-data.json',import.meta.url)));
test('pre heeft controleerbare bronpaden binnen de aangewezen map; externe getallen lekken niet in',()=>{
 const polluted=clone(audit);polluted.inputs.push({key:'mu',value:1.9,source:'documented',file:'FSG26_TVSD_VUB_Car43_Form.xlsx'},{key:'driverMass',value:90,source:'measured',file:'Testing Data/test.csv'});
 const pre=createFolderPre(polluted),manifest=folderPreManifest(polluted);
 assert.equal(pre.name,'FS 2025/2026 · pre');assert.equal(pre.values.mu,null);assert.equal(pre.values.driverMass,null);
 assert.ok(manifest.inputs.every(i=>i.file.startsWith('2025-2026/')));assert.ok(manifest.context.every(i=>i.file.split('; ').every(f=>f.startsWith('2025-2026/'))));assert.equal(manifest.missingRequired.length,5);
 assert.equal(pre.values.mass,243);assert.equal(pre.values.gearRatio,4.8);assert.equal(pre.values.motorTorque,54);assert.equal(pre.values.batteryKwh,2.13);
 assert.deepEqual(sanitizeSetup(JSON.parse(JSON.stringify(pre))),pre);
});
test('bestaande automatische oude preset wordt vervangen terwijl nieuwe auto en eigen kopieën bewaard blijven',()=>{
 const old={...createTeamSetup(audit,{assumptions:true}),name:'FS 2025/2026 · volledige auto',id:OLD_CAR_ID,createdAt:'2026-12-12'};
 const updated={...createSeasonCar(audit),id:NEW_CAR_ID,createdAt:'2026-12-12'};
 const copy={...clone(old),id:'mijn-eigen-kopie',name:'Mijn eigen auto'};
 const state={carSeasonsVersion:1,saved:[old,updated,copy],draft:sanitizeSetup(old),compareId:OLD_CAR_ID};
 const next=installSeasonCars(state,audit,null);
 assert.equal(next.carSeasonsVersion,2);assert.equal(next.saved.find(s=>s.id===OLD_CAR_ID).values.driverMass,null);assert.equal(next.draft.name,'FS 2025/2026 · pre');assert.deepEqual(next.saved.find(s=>s.id===NEW_CAR_ID),updated);assert.deepEqual(next.saved.find(s=>s.id===copy.id),copy);assert.equal(state.carSeasonsVersion,1);assert.deepEqual(installSeasonCars(next,audit,null),next);
 const ownDraft=clone(old);ownDraft.name='Eigen bewerking';ownDraft.values.mass=250;ownDraft.sources.mass='manual';
 assert.deepEqual(installSeasonCars({...state,draft:ownDraft},audit,null).draft,ownDraft);
});
