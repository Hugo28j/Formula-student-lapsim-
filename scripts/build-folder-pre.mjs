import {readFile,writeFile} from 'node:fs/promises';
import {folderPreManifest} from '../dist/folder-pre.js';
import {createSeasonCar} from '../dist/season-cars.js';
const audit=JSON.parse(await readFile('dist/data/team-data.json','utf8'));
const historical=JSON.parse(await readFile('dist/data/elo-previous-season-telemetry.json','utf8'));
await writeFile('dist/data/car-2025-2026-pre.json',JSON.stringify(folderPreManifest(audit,{supplement:createSeasonCar(audit,{historical})}),null,2)+'\n');
console.log('Mapgebonden pre-manifest geschreven.');
