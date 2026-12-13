import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {folderPreManifest,createFolderPre} from '../dist/folder-pre.js';
import {installSeasonCars,OLD_CAR_ID,NEW_CAR_ID,createSeasonCar} from '../dist/season-cars.js';
import {clone,sanitizeSetup,FIELDS,validateSetup} from '../dist/model.js';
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
 assert.equal(next.carSeasonsVersion,12);assert.equal(next.saved.find(s=>s.id===OLD_CAR_ID).values.driverMass,75);assert.equal(next.draft.name,'FS 2025/2026 · pre');assert.deepEqual(next.saved.find(s=>s.id===NEW_CAR_ID).values,updated.values);assert.deepEqual(next.saved.find(s=>s.id===copy.id).values,copy.values);assert.equal(state.carSeasonsVersion,1);assert.deepEqual(installSeasonCars(next,audit,null),next);
 const ownDraft=clone(old);ownDraft.name='Eigen bewerking';ownDraft.values.mass=250;ownDraft.sources.mass='manual';
 const kept=installSeasonCars({...state,draft:ownDraft},audit,null).draft;assert.deepEqual(kept.values,ownDraft.values);assert.equal(kept.name,ownDraft.name);assert.equal(kept.sources.mass,'manual');
});
test('aanvullen verandert alleen ontbrekende invoer en houdt de nieuwe CFD uit de oude aero',()=>{
 const base=createFolderPre(audit),updated=createSeasonCar(audit),filled=createFolderPre(audit,{supplement:updated}),manifest=folderPreManifest(audit,{supplement:updated});
 assert.deepEqual(validateSetup(filled),[]);assert.equal(filled.values.driverMass,75);assert.equal(filled.values.cl,null);assert.equal(filled.values.cd,null);
 for(const f of FIELDS){if(base.values[f.key]!=null)assert.equal(filled.values[f.key],base.values[f.key],f.key);else if(!['busVoltage','powerKw','mu','muLong'].includes(f.key)&&f.group!=='aero'&&updated.values[f.key]!=null)assert.equal(filled.values[f.key],updated.values[f.key],f.key);}
 assert.deepEqual(manifest.missingRequired,[]);assert.equal(manifest.missingFromFolder.length,5);assert.ok(manifest.supplementInputs.every(i=>['assumption','inherited','provided'].includes(i.source)));assert.equal(filled.sources.maxCurrent,'inherited');assert.equal(filled.sources.efficiency,'assumption');
 assert.deepEqual(sanitizeSetup(JSON.parse(JSON.stringify(filled))),filled);
});
test('v2-migratie vult de bestaande pre en zet één rijdermassa op alle opgeslagen setups',()=>{
 const pre={...createFolderPre(audit),id:OLD_CAR_ID,createdAt:'2026-12-12'},other={...createSeasonCar(audit),id:'eigen',createdAt:'2026-12-12'};other.values.driverMass=90;
 const s={carSeasonsVersion:2,saved:[pre,other],draft:sanitizeSetup(pre),compareId:'eigen'};
 const next=installSeasonCars(s,audit,null);assert.equal(next.carSeasonsVersion,12);assert.deepEqual(validateSetup(next.draft),[]);assert.ok(next.saved.every(v=>v.values.driverMass===75));assert.equal(other.values.driverMass,90);assert.equal(next.saved.find(v=>v.id==='eigen').values.mass,other.values.mass);
});
