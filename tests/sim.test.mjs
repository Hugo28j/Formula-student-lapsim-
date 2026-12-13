import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {BASELINE,FIELDS,clone,validateSetup,sanitizeSetup} from '../dist/model.js';
import {G,parseTrackCSV,prepareTrack,simulate,resultCSV} from '../dist/sim.js';
const circle=(radius=30,n=1200)=>prepareTrack(Array.from({length:n},(_,i)=>({x:radius*Math.cos(2*Math.PI*i/n),y:radius*Math.sin(2*Math.PI*i/n)})),{spacing:.4});
const fileTrack=async id=>prepareTrack(parseTrackCSV(await readFile(new URL(`../dist/data/tracks/${id}.csv`,import.meta.url),'utf8')));

test('basisremmen respecteert afzonderlijke longitudinale grip, ook bij hogere bochtengrip',async()=>{
 const setup=clone(BASELINE);Object.assign(setup.values,{mu:1.05,muLong:.3,downforce60:0,drag60:0,rolling:0,powerKw:200,driveForce:10000,maxSpeed:150});
 const r=simulate(setup,await fileTrack('fsg23'));
 assert.ok(r.samples.some(p=>p.ax<-.1));assert.ok(r.samples.every(p=>p.ax>=-.301));
});

test('cirkel zonder weerstand volgt v = sqrt(mu*g*R) en 2πR/v',()=>{
  const setup=clone(BASELINE);Object.assign(setup.values,{downforce60:0,drag60:0,rolling:0,maxSpeed:200});
  const r=simulate(setup,circle());const expected=Math.sqrt(setup.values.mu*G*30);
  assert.ok(Math.abs(r.maxSpeed/3.6-expected)/expected<.002);
  assert.ok(Math.abs(r.time-2*Math.PI*30/expected)/(2*Math.PI*30/expected)<.002);
  assert.ok(r.converged);
  // Polygon interpolation slightly varies curvature and therefore speed.
  // Verify energy conservation separately on the exact constant-curvature model.
  const exact=circle();exact.points.forEach(p=>p.k=1/30);
  assert.ok(Math.abs(simulate(setup,exact).energy)<1e-6);
});
test('alle optionele velden mogen leeg zijn',async()=>{
  const setup=clone(BASELINE);for(const f of FIELDS)if(!f.required)setup.values[f.key]=null;
  assert.deepEqual(validateSetup(setup),[]);const r=simulate(setup,await fileTrack('fsg23'));
  assert.ok(Number.isFinite(r.time)&&r.time>0);assert.ok(r.energy>0);assert.equal(r.batteryPercent,null);
});
test('elk verplicht veld blokkeert leeg en ongeldige invoer',()=>{
  for(const f of FIELDS.filter(f=>f.required)){const setup=clone(BASELINE);setup.values[f.key]=null;assert.ok(validateSetup(setup).some(e=>e.key===f.key));setup.values[f.key]=-1;assert.ok(validateSetup(setup).some(e=>e.key===f.key));}
  const s=clone(BASELINE);s.values.downforce60=-20;assert.ok(validateSetup(s).length);s.values.downforce60=207;s.values.powerKw=NaN;assert.ok(validateSetup(s).length);
});
test('de drie gebundelde driverless-banen geven eindige, cyclisch continue resultaten',async()=>{
  for(const id of ['fsg19','fsg23','fsds_default']){
    const track=await fileTrack(id),r=simulate(BASELINE,track);
    assert.ok(r.converged,id+' moet convergeren');assert.ok(r.time>0&&r.energy>=0,id);
    assert.ok(r.maxSpeed<=BASELINE.values.maxSpeed+.001,id);assert.ok(r.samples.every(p=>Number.isFinite(p.speed)&&Number.isFinite(p.power)),id);
    const last=r.samples.at(-1),first=r.samples[0];assert.ok(Math.abs(last.speed-first.speed)<25,id+' start/finish-sprong');
  }
});
test('minder wielvermogen maakt dezelfde baan niet sneller',async()=>{
  const t=await fileTrack('fsg23');const low=clone(BASELINE);low.values.powerKw=15;
  assert.ok(simulate(low,t).time>=simulate(BASELINE,t).time);
});
test('meer downforce verhoogt de gripgrens op een cirkel',()=>{
  const plain=clone(BASELINE);Object.assign(plain.values,{downforce60:0,drag60:0,rolling:0});
  const wing=clone(plain);wing.values.downforce60=400;
  assert.ok(simulate(wing,circle()).time<simulate(plain,circle()).time);
});
test('rendement beïnvloedt energie, niet het opgegeven wielvermogen',async()=>{
  const t=await fileTrack('fsg23'),a=clone(BASELINE),b=clone(BASELINE);a.values.efficiency=100;b.values.efficiency=50;
  const ra=simulate(a,t),rb=simulate(b,t);assert.equal(ra.time,rb.time);assert.ok(Math.abs(rb.energy-2*ra.energy)<1e-8);
});
test('regeneratie is begrensd door remwerk en verlaagt netto energie',async()=>{
  const t=await fileTrack('fsg23'),s=clone(BASELINE);s.values.regenKw=30;
  const a=simulate(BASELINE,t),b=simulate(s,t);assert.equal(a.time,b.time);assert.ok(b.regen>0);assert.ok(b.energy<a.energy);assert.ok(b.energy>=0);
});
test('CSV export sluit aan bij de berekende kanalen',async()=>{
  const r=simulate(BASELINE,await fileTrack('fsg19'));const csv=resultCSV(r).trim().split('\n');
  assert.equal(csv.length,r.samples.length+1);assert.equal(csv[0].split(',').length,18);assert.ok(!csv.join('').includes('NaN'));assert.ok(csv[0].includes('pack_temp_c'));
});
test('circuitimport weigert lege getallen, verkeerde headers, sprongen en te kleine banen',()=>{
  assert.throws(()=>parseTrackCSV('lat,lon\n'+Array(9).fill('1,2').join('\n')));
  assert.throws(()=>parseTrackCSV('x,y\n'+Array(9).fill(',2').join('\n')));
  assert.throws(()=>prepareTrack(Array.from({length:10},(_,i)=>({x:i*100,y:0}))));
  assert.throws(()=>prepareTrack(Array.from({length:10},(_,i)=>({x:i/100,y:0}))));
  const points=parseTrackCSV('\uFEFFx_m;y_m\n'+Array.from({length:12},(_,i)=>`${i};${i%2}`).join('\n'));assert.equal(points.length,12);
});
test('setups overleven een JSON-roundtrip met provenance en optionele nulls',()=>{
  const s=sanitizeSetup(JSON.parse(JSON.stringify(BASELINE)));assert.deepEqual(s.values,BASELINE.values);for(const [key,value] of Object.entries(BASELINE.sources))assert.equal(s.sources[key],value);assert.deepEqual(sanitizeSetup(s),s);assert.deepEqual(validateSetup(s),[]);
  const evil=sanitizeSetup({...BASELINE,sources:{mass:'<script>'}});assert.equal(evil.sources.mass,'manual');
});
