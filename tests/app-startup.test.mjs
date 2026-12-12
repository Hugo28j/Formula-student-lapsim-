import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {FIELDS,CURVES,SOURCE_LABELS,sanitizeSetup} from '../dist/model.js';

test('vehicle fields initialize and register the curve editors without calling forEach on a DOM element',async()=>{
 const app=await readFile(new URL('../dist/app.js',import.meta.url),'utf8');
 const start=app.indexOf('function groupFields(){'),end=app.indexOf('function syncMode()',start);
 assert.ok(start>=0&&end>start);
 const elements=new Map(), listeners=[];
 function element(selector){if(!elements.has(selector))elements.set(selector,{value:'',innerHTML:'',addEventListener:(type,fn)=>listeners.push([selector,type,fn]),closest:()=>({insertAdjacentHTML(){}})});return elements.get(selector);}
 const $=element,$$=selector=>selector==='[data-curve]'?CURVES.map(c=>element('curve-'+c.key)):[];
 const state={draft:sanitizeSetup({name:'Smoke test',mode:'advanced',values:{drive:'rwd'}})};
 const run=new Function('$','$$','FIELDS','CURVES','SOURCE_LABELS','state','esc','sourceOptions','renderActiveSetup','syncMode','syncAeroCoefficients','updateContext',app.slice(start,end)+'\ngroupFields();');
 run($,$$,FIELDS,CURVES,SOURCE_LABELS,state,String,()=>'',()=>{},()=>{},()=>{},()=>{});
 for(const c of CURVES)assert.ok(listeners.some(([selector,type])=>selector==='curve-'+c.key&&type==='input'),c.key);
 for(const group of ['aero','mech','elo'])assert.ok(element('#fields-'+group).innerHTML.includes('fields-grid'));
});
