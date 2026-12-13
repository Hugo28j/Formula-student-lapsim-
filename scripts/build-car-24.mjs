import {writeFile} from 'node:fs/promises';
import {car24Manifest} from '../dist/car-24.js';
await writeFile('dist/data/car-24.json',JSON.stringify(car24Manifest(),null,2)+'\n');
console.log('24 car bronmanifest geschreven.');
