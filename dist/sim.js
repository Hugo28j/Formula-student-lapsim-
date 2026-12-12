import {effectiveValues,validateSetup} from './model.js';
export const G=9.80665;
const REF_SPEED=60/3.6;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

export function parseTrackCSV(text){
  if(typeof text!=='string'||text.length>2_000_000)throw new Error('Gebruik een CSV-bestand van maximaal 2 MB.');
  const lines=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/).filter(l=>l.trim()&&!l.trim().startsWith('#'));
  if(lines.length<9||lines.length>20001)throw new Error('Een circuit heeft 8 tot 20.000 punten nodig.');
  const separator=lines[0].includes(';')?';':',';
  const headers=lines.shift().split(separator).map(s=>s.trim().toLowerCase());
  const xi=headers.findIndex(x=>['x','x_m'].includes(x));const yi=headers.findIndex(x=>['y','y_m'].includes(x));
  if(xi<0||yi<0)throw new Error('CSV heeft kolommen x,y nodig, met coördinaten in meters.');
  const points=lines.map((l,i)=>{const a=l.split(separator);const rawX=a[xi]?.trim(),rawY=a[yi]?.trim();const x=Number(rawX),y=Number(rawY);if(!rawX||!rawY||!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)>1e7||Math.abs(y)>1e7)throw new Error(`Ongeldige coördinaten op rij ${i+2}.`);return {x,y};});
  return points;
}

// Linear resampling preserves source geometry. Curvature uses a fixed ~4 m
// stencil to reduce sensitivity to uneven source sampling; no racing-line optimization.
export function prepareTrack(raw,{closed=true,spacing=1.5}={}){
  if(!Array.isArray(raw)||raw.length<8)throw new Error('Te weinig circuitpunten.');
  const clean=[];for(const p of raw){if(!Number.isFinite(p.x)||!Number.isFinite(p.y))throw new Error('Ongeldige circuitpunten.');if(!clean.length||dist(p,clean.at(-1))>0.02)clean.push({...p});}
  if(closed&&dist(clean[0],clean.at(-1))<0.05)clean.pop();
  if(clean.length<8)throw new Error('Te weinig unieke circuitpunten.');
  const edges=closed?clean.length:clean.length-1;
  const lengths=Array.from({length:edges},(_,i)=>dist(clean[i],clean[(i+1)%clean.length]));
  const length=lengths.reduce((a,b)=>a+b,0);
  if(length<20||length>15000)throw new Error('Circuitlengte moet tussen 20 m en 15 km liggen.');
  if(lengths.some(l=>l>80))throw new Error('Circuit bevat een sprong groter dan 80 m. Controleer volgorde, schaal en sluiting.');
  const n=Math.max(16,Math.ceil(length/spacing));const step=length/(closed?n:n-1);const points=[];let edge=0,start=0;
  for(let i=0;i<n;i++){const s=i*step;while(edge<edges-1&&s>start+lengths[edge]){start+=lengths[edge];edge++;}const a=clean[edge],b=clean[(edge+1)%clean.length];const t=Math.min(1,(s-start)/lengths[edge]);points.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,s});}
  const stencil=Math.max(1,Math.round(4/step));
  for(let i=0;i<n;i++){let ai=closed?(i-stencil+n)%n:Math.max(0,i-stencil);let ci=closed?(i+stencil)%n:Math.min(n-1,i+stencil);const a=points[ai],b=points[i],c=points[ci];const ab=dist(a,b),bc=dist(b,c),ac=dist(a,c);const cross=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);points[i].k=ab*bc*ac>1e-8?2*cross/(ab*bc*ac):0;}
  if(!closed){points[0].k=points[1].k;points[n-1].k=points[n-2].k;}
  return {points,length,step,closed,sourcePoints:clean.length};
}

export function simulate(setup,track){
  const errors=validateSetup(setup);if(errors.length)throw new Error(errors.map(e=>e.message).join(' '));
  const {values:v,fallbacks}=effectiveValues(setup);const mass=v.mass+v.driverMass;const fw=v.frontWeight/100;const ab=v.aeroBalance/100;const maxV=v.maxSpeed/3.6;const n=track.points.length;const ds=track.step;
  function forces(speed){const q=(speed/REF_SPEED)**2*v.density/1.225;const down=v.downforce60*q;const drag=v.drag60*q;const nf=mass*G*fw+down*ab;const nr=mass*G*(1-fw)+down*(1-ab);const lat=Math.min(v.mu*nf/fw,v.mu*nr/(1-fw));const driven=v.drive==='awd'?nf+nr:v.drive==='fwd'?nf:nr;return {down,drag,normal:nf+nr,lat,drive:v.mu*driven,rolling:v.rolling*(nf+nr)};}
  function lateralLimit(k){if(Math.abs(k)<1e-8)return maxV;let lo=0,hi=maxV;for(let j=0;j<35;j++){const m=(lo+hi)/2;if(mass*m*m*Math.abs(k)<=forces(m).lat)lo=m;else hi=m;}return lo;}
  const caps=track.points.map(p=>lateralLimit(p.k));const speeds=[...caps];if(!track.closed)speeds[0]=0;
  function acceleration(speed,k,braking){const f=forces(speed);const lateral=mass*speed*speed*Math.abs(k);const combined=Math.sqrt(Math.max(0,1-(lateral/Math.max(1,f.lat))**2));if(braking){const brake=Math.min(v.mu*f.normal*combined,v.brakeG===null?Infinity:mass*v.brakeG*G);return (brake+f.drag+f.rolling)/mass;}const drive=Math.min(v.driveForce,v.powerKw*1000/Math.max(speed,0.5),f.drive*combined);return (drive-f.drag-f.rolling)/mass;}
  let iterations=0,converged=false;
  for(;iterations<250;iterations++){let change=0;
    for(let i=0;i<(track.closed?n:n-1);i++){const j=(i+1)%n;const a=acceleration(speeds[i],track.points[i].k,false);const allowed=Math.sqrt(Math.max(0,speeds[i]**2+2*a*ds));const next=Math.min(speeds[j],allowed,caps[j]);change=Math.max(change,speeds[j]-next);speeds[j]=next;}
    for(let count=0;count<(track.closed?n:n-1);count++){const i=track.closed?(n-1-count):(n-2-count);const j=(i+1)%n;const b=acceleration(speeds[j],track.points[j].k,true);const allowed=Math.sqrt(Math.max(0,speeds[j]**2+2*b*ds));const next=Math.min(speeds[i],allowed,caps[i]);change=Math.max(change,speeds[i]-next);speeds[i]=next;}
    if(change<1e-6){converged=true;break;}
  }
  const samples=[];let time=0,energy=0,gross=0,regen=0;const segments=track.closed?n:n-1;
  for(let i=0;i<segments;i++){const j=(i+1)%n;const vm=(speeds[i]+speeds[j])/2;if(vm<0.02)throw new Error('Deze setup kan het circuit niet afleggen. Controleer grip, vermogen en weerstand.');const dt=ds/vm;const ax=(speeds[j]**2-speeds[i]**2)/(2*ds);const k=(track.points[i].k+track.points[j].k)/2;const f=forces(vm);const wheelForce=mass*ax+f.drag+f.rolling;const wheelPower=wheelForce*vm;const inputPower=Math.max(0,wheelPower)/(v.efficiency/100)+v.auxKw*1000;const recovery=Math.min(v.regenKw*1000,Math.max(0,-wheelPower)*(v.efficiency/100));const net=inputPower-recovery;
    samples.push({...track.points[i],speed:speeds[i]*3.6,time,energy:energy/3.6e6,ax:ax/G,ay:vm*vm*k/G,power:net/1000,downforce:f.down,drag:f.drag,dt});time+=dt;energy+=net*dt;gross+=inputPower*dt;regen+=recovery*dt;
  }
  if(!track.closed)samples.push({...track.points.at(-1),speed:speeds.at(-1)*3.6,time,energy:energy/3.6e6,ax:0,ay:0,power:0,downforce:forces(speeds.at(-1)).down,drag:forces(speeds.at(-1)).drag,dt:0});
  if(!Number.isFinite(time)||!Number.isFinite(energy))throw new Error('Geen eindig simulatieresultaat.');
  return {samples,time,energy:energy/3.6e6,gross: gross/3.6e6,regen:regen/3.6e6,maxSpeed:Math.max(...speeds)*3.6,minSpeed:Math.min(...speeds)*3.6,average:track.length/time*3.6,length:track.length,mass,iterations:iterations+1,converged,fallbacks,batteryPercent:v.batteryKwh?100*energy/3.6e6/v.batteryKwh:null};
}

export function resultCSV(result){const columns=['distance_m','speed_kmh','time_s','energy_kwh','accel_g','lateral_g','battery_power_kw','downforce_n','drag_n','x_m','y_m'];return columns.join(',')+'\n'+result.samples.map(p=>[p.s,p.speed,p.time,p.energy,p.ax,p.ay,p.power,p.downforce,p.drag,p.x,p.y].map(v=>v.toFixed(6)).join(',')).join('\n')+'\n';}
