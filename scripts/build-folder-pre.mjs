import {readFile,writeFile} from 'node:fs/promises';
import {folderPreManifest} from '../dist/folder-pre.js';
const audit=JSON.parse(await readFile('dist/data/team-data.json','utf8'));
await writeFile('dist/data/car-2025-2026-pre.json',JSON.stringify(folderPreManifest(audit),null,2)+'\n');
console.log('Mapgebonden pre-manifest geschreven.');
