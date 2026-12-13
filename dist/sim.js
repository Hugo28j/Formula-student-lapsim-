import {effectiveValues,validateSetup,CURVES,parseCurve} from './model.js';
import {tyreGrip} from './tyre-warmup.js';
export const G=9.80665;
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

export function simulate(setup,track,initialState={}){
  // Unroll a warming lap so its warm finish is not forced back to its cold start grip.
  if(track.closed&&tyreGrip(setup.values,setup.mode,initialState.distance??0).active){
    const open={...track,closed:false,rollingStart:true,points:[...track.points,{...track.points[0],s:track.length}]};
    const r=simulate(setup,open,initialState);r.samples.pop();r.closed=true;return r;
  }
  const errors=validateSetup(setup);if(errors.length)throw new Error(errors.map(e=>e.message).join(' '));
  const {values:v,fallbacks}=effectiveValues(setup);const advanced=setup.mode==='advanced';const mass=v.mass+v.driverMass;const inertia=mass+(v.rotatingMass??0);const fw=v.frontWeight/100;const ab=v.aeroBalance/100;const curves=Object.fromEntries(CURVES.map(c=>[c.key,advanced?parseCurve(setup.curves?.[c.key],c):null]));
  const geared=advanced&&v.wheelRadius!=null&&v.gearRatio!=null;const rpmSpeed=geared&&v.maxRpm?v.maxRpm*2*Math.PI/60*v.wheelRadius/v.gearRatio:Infinity;
  const maxV=Math.min(v.maxSpeed/3.6,rpmSpeed);const n=track.points.length;const ds=track.step;const warnings=[];const features=[];
  const longitudinal=advanced&&v.wheelbase!=null&&v.cgHeight!=null;
  const lateralTransfer=advanced&&v.cgHeight!=null&&v.frontTrack!=null&&v.rearTrack!=null&&v.rollFront!=null;
  const openCircuit=advanced&&v.packVoltage!=null;
  const electrical=advanced&&(v.packVoltage!=null||v.busVoltage!=null);const thermalModel=electrical&&v.packResistance!=null&&v.heatCapacity!=null;
  const socModel=advanced&&v.batteryKwh!=null;const initialSoc=initialState.soc??(v.initialSoc??100)/100;const initialTemp=initialState.temp??v.initialTemp??v.ambientTemp??25;
  if(v.maxAcCurrent!=null)warnings.push('AC-stroomlimiet '+v.maxAcCurrent+' A is documentatie; zonder stroom-koppelkaart is geen afzonderlijke AC-koppelbegrenzing gemodelleerd.');
  if(advanced){
    features.push('Frictie-ellips per as');if(longitudinal)features.push('Longitudinale lastoverdracht');else warnings.push('Lastoverdracht langsrichting uit: wielbasis en CG-hoogte nodig.');
    if(lateralTransfer)features.push('Laterale lastoverdracht');else warnings.push('Laterale lastoverdracht uit: CG, beide spoorbreedtes en rolstijfheidsaandeel nodig.');
    if(v.loadSensitivity!=null)features.push('Bandenlastgevoeligheid');
    if(geared)features.push('Koppel-/toerentalbegrenzing');else if(v.motorTorque||v.maxRpm||curves.torqueCurve)warnings.push('Motorkoppel/toerental genegeerd: wielstraal en reductie ontbreken.');
    if(electrical)features.push(openCircuit?'Packstroom en I²R-spanningsval':'Constante klemspanningsbenadering');else warnings.push('Elektrisch packmodel uit: packspanning ontbreekt.');
    if(electrical&&!openCircuit)warnings.push('Referentiespanning is geen openklemspanning: geen OCV/SOC-spanningsafname of berekende belastingsafhankelijke spanningsval.');
    if(socModel)features.push('SOC-terugkoppeling');else warnings.push('SOC niet berekend: bruikbare accucapaciteit ontbreekt.');
    if(thermalModel)features.push('Geconcentreerd thermisch packmodel');else warnings.push('Thermiek uit: packspanning, elektrische weerstand en warmtecapaciteit nodig.');
    if(thermalModel&&v.cooling!=null&&v.ambientTemp==null)warnings.push('Koeling uit: omgevingstemperatuur ontbreekt.');
    if(v.initialSoc==null&&socModel)warnings.push('Start-SOC niet ingevuld: 100% aangenomen.');
    if(v.initialTemp==null&&thermalModel)warnings.push(v.ambientTemp==null?'Starttemperatuur niet ingevuld: 25 °C aangenomen.':'Starttemperatuur gelijk aan omgeving aangenomen.');
    if(geared&&v.gearEfficiency==null)warnings.push('Transmissierendement niet ingevuld: 100% aangenomen.');
    if(curves.aeroMap)features.push('Aero-snelheidskaart');if(curves.powerCurve)features.push('Wielvermogenscurve');if(curves.torqueCurve&&geared)features.push('Motorkoppelcurve');
  }
  const lookup=(curve,x,col=1,aero=false)=>{if(x<=curve[0][0])return curve[0][col]*(aero?(x/Math.max(.001,curve[0][0]))**2:1);for(let i=1;i<curve.length;i++)if(x<=curve[i][0]){const a=curve[i-1],b=curve[i];return a[col]+(b[col]-a[col])*(x-a[0])/(b[0]-a[0]);}const a=curve.at(-1);return a[col]*(aero?(x/Math.max(.001,a[0]))**2:1);};
  const gripAt=index=>tyreGrip(v,setup.mode,(initialState.distance??0)+(track.points[index]?.s??track.length));
  if(gripAt(0).active){features.push('Bandenopwarming · afstandscenario');warnings.push('Gripopwarming is een aanname: lineaire Δμ over afstand, zonder bandentemperatuur, slijtage of afkoeling tijdens de rijderswissel.');}
  function forces(speed,k=0,ax=0,index=0){
    const grip=gripAt(index);
    const air=Math.max(0,speed+(v.windMs??0));const q=(air/(v.aeroRefSpeed/3.6))**2*v.density/1.225;const dynamic=.5*v.density*air**2;
    const down=curves.aeroMap?lookup(curves.aeroMap,air*3.6,1,true)*v.density/1.225:v.clA!=null?dynamic*v.clA:v.downforce60*q;
    const drag=curves.aeroMap?lookup(curves.aeroMap,air*3.6,2,true)*v.density/1.225:v.cdA!=null?dynamic*v.cdA:v.drag60*q;
    const transfer=longitudinal?mass*ax*v.cgHeight/v.wheelbase:0;const normal=mass*G+down;
    const nf=Math.max(.01,Math.min(normal-.01,mass*G*fw+down*ab-transfer));const nr=normal-nf;
    const ref=v.tyreReferenceLoad??mass*G/4,exp=v.loadSensitivity??0;
    const tyre=(load,mu)=>load<.001?0:mu*load*(Math.max(1,load)/ref)**(-exp);
    const ay=speed*speed*Math.abs(k);
    const axle=(load,share,width,mu)=>{const shift=lateralTransfer?Math.min(load/2,mass*ay*v.cgHeight*share/width):0;return tyre(load/2-shift,mu)+tyre(load/2+shift,mu);};
    const frontLat=axle(nf,(v.rollFront??50)/100,v.frontTrack,grip.mu),rearLat=axle(nr,1-(v.rollFront??50)/100,v.rearTrack,grip.mu);
    const frontLong=axle(nf,(v.rollFront??50)/100,v.frontTrack,grip.muLong),rearLong=axle(nr,1-(v.rollFront??50)/100,v.rearTrack,grip.muLong);
    const lat=Math.min(frontLat/fw,rearLat/(1-fw));const driven=v.drive==='awd'?frontLong+rearLong:v.drive==='fwd'?frontLong:rearLong;
    return {down,drag,normal,lat,drive:driven,frontLong,rearLong,frontLat,rearLat,rolling:v.rolling*normal};
  }
  function lateralLimit(k,index){if(Math.abs(k)<1e-8)return maxV;let lo=0,hi=maxV;for(let j=0;j<35;j++){const m=(lo+hi)/2;if(mass*m*m*Math.abs(k)<=forces(m,k,0,index).lat)lo=m;else hi=m;}return lo;}
  const wheelPower=Math.min(v.powerKw,Math.max(0,(v.dcPowerKw??Infinity)-v.auxKw)*v.efficiency/100)*1000;
  const caps=track.points.map((p,i)=>lateralLimit(p.k,i));let speeds=[...caps];const available=Array(n).fill(wheelPower);
  function voltage(soc){return electrical?(openCircuit?(v.emptyVoltage!=null&&socModel?v.emptyVoltage+(v.packVoltage-v.emptyVoltage)*Math.max(0,soc)/((v.initialSoc??100)/100):v.packVoltage):v.busVoltage):null;}
  function batteryLimit(soc,temp){if(socModel&&soc<=0)return 0;let power=wheelPower;if(electrical){const volts=voltage(soc),res=openCircuit?(v.packResistance??0):0;const current=Math.min(v.maxCurrent??Infinity,res>0?volts/(2*res):Infinity);if(Number.isFinite(current))power=Math.min(power,Math.max(0,current*(volts-current*res)-v.auxKw*1000)*v.efficiency/100);}if(advanced&&v.derateStart!=null&&v.derateEnd!=null&&(thermalModel||v.initialTemp!=null)){power*=Math.min(1,Math.max(0,(v.derateEnd-temp)/(v.derateEnd-v.derateStart)));}return power;}
  function acceleration(speed,k,braking,index){let estimate=0;for(let it=0;it<(longitudinal?8:1);it++){
    const f=forces(speed,k,estimate,index);const lateral=mass*speed*speed*Math.abs(k);const combined=Math.sqrt(Math.max(0,1-(lateral/Math.max(1,f.lat))**2));
    let accel;
    if(braking){let grip;if(advanced){const front=Math.sqrt(Math.max(0,1-(lateral*fw/Math.max(1,f.frontLat))**2))*f.frontLong;const rear=Math.sqrt(Math.max(0,1-(lateral*(1-fw)/Math.max(1,f.rearLat))**2))*f.rearLong;grip=v.brakeFront!=null?Math.min(front/(v.brakeFront/100),rear/(1-v.brakeFront/100)):front+rear;}else grip=(v.muLong??v.mu)*f.normal*combined;const brake=Math.min(grip,v.brakeG===null?Infinity:mass*v.brakeG*G);accel=-(brake+f.drag+f.rolling)/inertia;
    }else{
      const curvePower=curves.powerCurve?lookup(curves.powerCurve,speed*3.6)*1000:Infinity;let torqueForce=Infinity;
      if(geared){const rpm=speed/v.wheelRadius*v.gearRatio*60/(2*Math.PI);const torque=curves.torqueCurve?lookup(curves.torqueCurve,rpm):v.motorTorque; if(torque!=null)torqueForce=torque*v.gearRatio*(v.gearEfficiency??100)/100/v.wheelRadius;}
      let grip=f.drive*combined;
      if(advanced){const front=f.frontLong*Math.sqrt(Math.max(0,1-(lateral*fw/Math.max(1,f.frontLat))**2));const rear=f.rearLong*Math.sqrt(Math.max(0,1-(lateral*(1-fw)/Math.max(1,f.rearLat))**2));grip=v.drive==='awd'?front+rear:v.drive==='fwd'?front:rear;}
      const drive=Math.min(v.driveForce,torqueForce,Math.min(available[index],curvePower)/Math.max(speed,.5),grip);accel=(drive-f.drag-f.rolling)/inertia;
    }
    estimate=longitudinal?.45*estimate+.55*accel:accel;
  }return braking?-estimate:estimate;}
  let iterations=0,converged=false,feedbackConverged=true;
  let final;
  for(let feedback=0;feedback<(advanced?10:1);feedback++){
    speeds=[...caps];if(track.startFromRest||(!track.closed&&(!track.rollingStart||Number.isFinite(initialState.startSpeed))))speeds[0]=initialState.startSpeed??0;
    let innerConverged=false;
    for(let iteration=0;iteration<250;iteration++){iterations++;let change=0;
      for(let i=0;i<(track.closed?n:n-1);i++){const j=(i+1)%n;let allowed;
        {let low=0,high=caps[j];const k=(track.points[i].k+track.points[j].k)/2;for(let solve=0;solve<28;solve++){const candidate=(low+high)/2;const mid=(speeds[i]+candidate)/2;const required=(candidate*candidate-speeds[i]*speeds[i])/(2*ds);if(required<=acceleration(mid,k,false,i))low=candidate;else high=candidate;}allowed=low;}
        const next=Math.min(speeds[j],allowed,caps[j]);change=Math.max(change,speeds[j]-next);speeds[j]=next;}
      for(let count=0;count<(track.closed?n:n-1);count++){const i=track.closed?(n-1-count):(n-2-count);const j=(i+1)%n;const b=acceleration(speeds[j],track.points[j].k,true,j);const allowed=Math.sqrt(Math.max(0,speeds[j]**2+2*b*ds));const next=Math.min(speeds[i],allowed,caps[i]);change=Math.max(change,speeds[i]-next);speeds[i]=next;}
      if(change<1e-6){innerConverged=true;break;}
    }
  const samples=[];let time=0,energy=0,gross=0,regen=0,heat=0,temp=initialTemp,soc=initialSoc;const segments=track.closed?n:n-1;let availableChange=0;
  for(let i=0;i<segments;i++){const j=(i+1)%n;const vm=(speeds[i]+speeds[j])/2;if(vm<0.02)throw new Error('Deze setup kan het circuit niet afleggen. Controleer grip, vermogen en weerstand.');const dt=ds/vm;const ax=(speeds[j]**2-speeds[i]**2)/(2*ds);const k=(track.points[i].k+track.points[j].k)/2;const f=forces(vm,0,0,i);const wheelForce=inertia*ax+f.drag+f.rolling;const wheelPower=wheelForce*vm;const inputPower=Math.max(0,wheelPower)/(v.efficiency/100)+v.auxKw*1000;const recovery=Math.min(v.regenKw*1000,Math.max(0,-wheelPower)*(v.efficiency/100));
    let limitedRecovery=recovery;const volts=voltage(soc);if(electrical&&v.chargeCurrent!=null)limitedRecovery=Math.min(limitedRecovery,volts*v.chargeCurrent);
    if(socModel&&soc>=1)limitedRecovery=0;const terminal=inputPower-limitedRecovery;
    const res=electrical?(v.packResistance??0):0;const current=electrical?(openCircuit&&res>0?(volts-Math.sqrt(Math.max(0,volts*volts-4*res*terminal)))/(2*res):terminal/volts):null;
    const heatPower=electrical?current*current*res:0;const chemical=terminal+heatPower;
    const limit=batteryLimit(soc,temp);availableChange=Math.max(availableChange,Math.abs(available[i]-limit));available[i]=limit;
    samples.push({...track.points[i],mu:gripAt(i).mu,muLong:gripAt(i).muLong,speed:speeds[i]*3.6,time,energy:energy/3.6e6,ax:ax/G,ay:vm*vm*k/G,power:terminal/1000,downforce:f.down,drag:f.drag,dt,soc:socModel?soc*100:null,packTemp:thermalModel?temp:null,voltage:electrical?(openCircuit?volts-current*res:volts):null,current,lossKw:heatPower/1000,availablePower:limit/1000});
    time+=dt;energy+=chemical*dt;gross+=(inputPower+heatPower)*dt;regen+=limitedRecovery*dt;heat+=heatPower*dt;
    if(socModel){soc-=chemical*dt/(v.batteryKwh*3.6e6);if(soc<-.00001)throw new Error('Bruikbare accu-energie op vóór de finish. Pas capaciteit/start-SOC aan of kies een kortere test.');soc=Math.min(1,Math.max(0,soc));}
    if(thermalModel){const capacity=v.heatCapacity*1000,coefficient=v.ambientTemp!=null?(v.cooling??0):0;if(coefficient>0){const decay=Math.exp(-coefficient*dt/capacity);temp=v.ambientTemp+(temp-v.ambientTemp)*decay+heatPower/coefficient*(1-decay);}else temp+=heatPower*dt/capacity;}
  }
  if(!track.closed)samples.push({...track.points.at(-1),mu:gripAt(n-1).mu,muLong:gripAt(n-1).muLong,speed:speeds.at(-1)*3.6,time,energy:energy/3.6e6,ax:0,ay:0,power:0,downforce:forces(speeds.at(-1)).down,drag:forces(speeds.at(-1)).drag,dt:0,soc:socModel?soc*100:null,packTemp:thermalModel?temp:null,voltage:voltage(soc),current:electrical?0:null,lossKw:0,availablePower:batteryLimit(soc,temp)/1000});
  if(!Number.isFinite(time)||!Number.isFinite(energy))throw new Error('Geen eindig simulatieresultaat.');
  const timeAt=s=>{if(s>=track.length)return time;const i=Math.min(samples.length-2,Math.floor(s/ds)),a=samples[i],b=samples[i+1];return a.time+(b.time-a.time)*(s-a.s)/(b.s-a.s);};
  const timedLaps=track.event==='skidpad'?[timeAt(track.circleLength*2)-timeAt(track.circleLength),timeAt(track.circleLength*4)-timeAt(track.circleLength*3)]:null;
  final={samples,time,scoreTime:timedLaps?(timedLaps[0]+timedLaps[1])/2:track.timingStart?time-timeAt(track.timingStart):time,timedLaps,energy:energy/3.6e6,gross:gross/3.6e6,regen:regen/3.6e6,heat:heat/3.6e6,maxSpeed:Math.max(...speeds)*3.6,minSpeed:Math.min(...speeds)*3.6,average:track.length/time*3.6,length:track.length,mass,iterations,converged:innerConverged,fallbacks,batteryPercent:v.batteryKwh?100*energy/3.6e6/v.batteryKwh:null,mode:advanced?'advanced':'basic',features,warnings,finalState:{soc,temp,startSpeed:speeds.at(-1),distance:(initialState.distance??0)+track.length},finalSoc:socModel?soc*100:null,finalTemp:thermalModel?temp:null,maxTemp:thermalModel?Math.max(initialTemp,temp,...samples.map(p=>p.packTemp)):null,event:track.event??'lap',closed:track.closed};
  converged=innerConverged;
  if(!advanced||availableChange<Math.max(1,v.powerKw*1000*.0005)){feedbackConverged=true;break;}feedbackConverged=false;
  }
  final.converged=converged&&feedbackConverged;if(!feedbackConverged)warnings.push('Elektrische/thermische terugkoppeling bereikte de iteratielimiet; resultaat is een benadering.');
  return final;
}

export function resultCSV(result){const columns=['distance_m','speed_kmh','time_s','energy_kwh','accel_g','lateral_g','battery_power_kw','downforce_n','drag_n','x_m','y_m','soc_percent','pack_temp_c','voltage_v','current_a','pack_loss_kw','mu_lateral','mu_longitudinal'];return columns.join(',')+'\n'+result.samples.map(p=>[p.s,p.speed,p.time,p.energy,p.ax,p.ay,p.power,p.downforce,p.drag,p.x,p.y,p.soc,p.packTemp,p.voltage,p.current,p.lossKw,p.mu,p.muLong].map(v=>v==null?'':v.toFixed(6)).join(',')).join('\n')+'\n';}

export function makeAcceleration(){const length=75.3,n=754,step=length/(n-1);return {points:Array.from({length:n},(_,i)=>({x:i*step,y:0,s:i*step,k:0})),length,step,closed:false,startFromRest:true,event:'acceleration',timingStart:.3,sourcePoints:n};}
export function makeSkidpad(){const radius=9.125,circleLength=2*Math.PI*radius,perLap=240,n=perLap*4+1,step=circleLength/perLap;const points=Array.from({length:n},(_,i)=>{const lap=Math.min(3,Math.floor(i/perLap)),right=lap<2,t=(i-lap*perLap)/perLap,angle=right?Math.PI-2*Math.PI*t:2*Math.PI*t;return {x:(right?radius:-radius)+radius*Math.cos(angle),y:radius*Math.sin(angle),s:i*step,k:(right?-1:1)/radius};});return {points,length:circleLength*4,step,closed:false,startFromRest:true,event:'skidpad',circleLength,sourcePoints:n};}

export function enduranceProjection(setup,track,first){
 const advanced=setup.mode==='advanced';
 const laps=advanced?(setup.values.enduranceLaps??track.enduranceLaps??Math.max(1,Math.round(22000/track.length))):(track.enduranceLaps??Math.max(1,Math.round(22000/track.length)));
 const pause=advanced?(setup.values.driverChangeSeconds??0):0;
 const rows=[],timeline=[{time:0,distance:0,phase:'start'}];let totalTime=0,totalEnergy=0,state={},failure=null,elapsedTime=0,pauseApplied=0;
 for(let lap=1;lap<=laps;lap++){
  try{
   const r=lap===1?first:advanced?simulate(setup,track,state):first;
   if(!r.converged){failure='Ronde '+lap+': de solver convergeerde niet.';break;}
   for(const p of r.samples)timeline.push({time:elapsedTime+p.time,distance:(lap-1)*track.length+p.s,phase:'rijden'});
   totalTime+=r.time;elapsedTime+=r.time;totalEnergy+=r.energy;
   const distance=lap*track.length;
   timeline.push({time:elapsedTime,distance,phase:'finish-ronde',lap});
   rows.push({lap,time:r.time,energy:r.energy,soc:r.finalSoc,temp:r.finalTemp,muStart:r.samples[0]?.mu??setup.values.mu,muEnd:tyreGrip(setup.values,setup.mode,distance).mu,muLongEnd:tyreGrip(setup.values,setup.mode,distance).muLong,elapsedTime,totalEnergy,distance});
   state=r.finalState;
   if(lap===Math.floor(laps/2)&&lap<laps&&pause>0){elapsedTime+=pause;pauseApplied=pause;timeline.push({time:elapsedTime,distance,phase:'rijderswissel',lap});}
   if(!advanced&&setup.values.batteryKwh&&totalEnergy>setup.values.batteryKwh){failure='Geprojecteerd verbruik overschrijdt de bruikbare capaciteit.';break;}
  }catch(e){failure='Ronde '+lap+': '+e.message;break;}
 }
 return {requestedLaps:laps,completedLaps:rows.length,distance:rows.length*track.length,totalTime,elapsedTime,driverChangeSeconds:pauseApplied,totalEnergy,rows,timeline,failure,includesDriverChange:pauseApplied>0,warmupActive:tyreGrip(setup.values,setup.mode,0).active,reportedEventDistance:track.reportedEventDistance??null};
}
