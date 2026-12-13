import {CAR_NAMES,renameDefaultCar} from './display-order.js';
import {applyCommonRideHeight} from './shared-ride-height.js';
import {clone,sanitizeSetup} from './model.js';
import {createTeamSetup} from './team-data.js';
import {createFolderPre} from './folder-pre.js';
import {applyCommonDriver} from './shared-driver.js';
import {applyCommonGrip} from './shared-grip.js';
import {applyCommonEfficiency} from './shared-efficiency.js';
import {createCar24,CAR24_ID} from './car-24.js';

export const OLD_SEASON='2025/2026';
export const NEW_SEASON='2026/2027';
export const OLD_CAR_ID='car-fs-2025-2026-v1';
export const NEW_CAR_ID='car-fs-2026-2027-v1';
export const PLANNED_CAR_ID='car-fs-2026-2027-planned-v1';
const tvsd='FSG26_TVSD_VUB_Car43_Form.xlsx';

function assign(s,key,value,source,season,file,detail){
  s.values[key]=value;s.sources[key]=source;s.sourceDetails[key]={season,file,detail};
}
function wheelPower(s){
  const power=Math.min(s.values.dcPowerKw,s.values.maxCurrent*s.values.busVoltage/1000)*s.values.efficiency/100;
  assign(s,'powerKw',power,'assumption',s.configuration.season,'Afleiding uit gekozen configuratie',`min(${s.values.dcPowerKw} kW DC, ${s.values.maxCurrent} A × ${s.values.busVoltage} V) × aangenomen ${s.values.efficiency}% = ${power} kW wielplafond. Geen gemeten wielvermogen; constante klemreferentie.`);
}

export function createSeasonCar(audit,{season='new',testCurrent=130,historical=null}={}){
  if(season==='planned')return createPlannedCar(audit,historical);
  if(!['old','new'].includes(season))throw new Error('Onbekend autoseizoen.');
  if(season==='old')return createFolderPre(audit,{supplement:createSeasonCar(audit,{season:'new',testCurrent,historical})});
  // Use the race documents as the common vehicle, never the generic 367-kg template.
  const s=createTeamSetup(audit,{assumptions:true});
  s.name=`FS ${OLD_SEASON} · volledige auto`;
  s.configuration={kind:'season-old',season:OLD_SEASON,description:'Alle beschikbare race-documentdata en historische Elo-referenties van vorig seizoen. Ontbrekende kritieke parameters blijven expliciete modelaannames.',hardware:'EMRAX 208 MV en DTI HV-550 volgens raceformulier. BAMOCAR 700-100 hoort bij een afzonderlijke oudere koeltest; de werkelijk gebruikte race-inverter is nog te bevestigen.',testCurrent:null};
  s.periods={mech:OLD_SEASON,elo:OLD_SEASON,aero:OLD_SEASON};
  for(const d of Object.values(s.sourceDetails))d.season=OLD_SEASON;
  assign(s,'downforce60',386.4375,'provided',OLD_SEASON,tvsd,'386,4375 N bij 41,5 km/u, referentiesnelheid door gebruiker gecorrigeerd op 12 december 2026; eerdere 80/60-km/u-interpretatie vervalt. Geen nieuwe CFD.');
  assign(s,'drag60',173.25,'provided',OLD_SEASON,tvsd,'173,25 N bij 41,5 km/u, referentiesnelheid door gebruiker gecorrigeerd op 12 december 2026; eerdere 80/60-km/u-interpretatie vervalt.');
  assign(s,'aeroRefSpeed',41.5,'provided',OLD_SEASON,tvsd,'Gebruikerscorrectie 12 december 2026: bestaande krachten bij 41,5 km/u.');
  assign(s,'aeroBalance',42.7,'documented',OLD_SEASON,tvsd,'Vehicle Performance!B6: 42,7% voor, behorend bij de oude aerokaart.');
  for(const key of ['cl','cd']){s.values[key]=null;s.sources[key]='manual';delete s.sourceDetails[key];}
  assign(s,'maxCurrent',90,'assumption',OLD_SEASON,'TVSD_technical_knowledge.docx','Oud document noemt “fused on continuous 90A”. Hier alleen als expliciet conservatief simscenario gebruikt; een zekeringwaarde bewijst geen ingestelde inverterlimiet. ESF noemt andere stroomwaarden. Geen 40/130-A-data uit de nieuwe Testing Data-map gebruikt.');
  for(const entry of historical?.recommendedInputs??[]){
    if(!['busVoltage','initialTemp'].includes(entry.key)||!Number.isFinite(entry.value))continue;
    assign(s,entry.key,entry.value,'derived',OLD_SEASON,entry.sourceFile,entry.method+' '+entry.caveat+' Historische referentie, geen bewezen race-startconditie.');
  }
  wheelPower(s);
  s.notes=`Volledige beschikbare auto ${OLD_SEASON}, volgens de door de gebruiker bevestigde bronindeling. Alles in de map 2025-2026 en alle overige oude bronnen behoren tot vorig seizoen, ook wanneer een bestandsnaam of formulier 2026 vermeldt. Oude aero:386,4375/173,25 N bij41,5 km/u (gebruikerscorrectie). Geen nieuwe CFD of nieuwe CAN-instellingen. 243 kg zonder rijder; 43,21% voor. 90 A is een onzekere documentaanname, geen bevestigde race-instelling. Rijder75 kg, grip en rendement blijven aannames. De circa100 s in Duitsland is niet als kalibratie gebruikt.`;

  s.name=CAR_NAMES['season-new'];
  s.configuration={kind:'season-new',season:NEW_SEASON,description:`Nieuwe aero-screenshots en nieuwe Testing Data (${testCurrent} A DC). Overige bruikbare voertuigdata is expliciet overgenomen uit ${OLD_SEASON}.`,hardware:'Nieuwe logs bevestigen DTI CAN-protocol en instellingen, geen exact inverter-/motortype of hardwarerevisie. Oude EMRAX-/aandrijflijngegevens zijn overgenomen; nieuw componentrendement, koppelcurve en thermiek ontbreken.',testCurrent};
  s.periods={mech:`${OLD_SEASON} overgenomen`,elo:NEW_SEASON,aero:NEW_SEASON};
  for(const [key,value] of Object.entries(s.values)){
    if(value==null)continue;
    if(!['assumption','legacy'].includes(s.sources[key]))s.sources[key]='inherited';
    if(s.sourceDetails[key])s.sourceDetails[key].detail=`Overgenomen uit de auto ${OLD_SEASON}; nog niet opnieuw gemeten voor ${NEW_SEASON}. `+s.sourceDetails[key].detail;
  }
  const source='CFD sharp · 9 december 2026 (aangeleverde screenshots)';
  assign(s,'downforce60',335.7,'cfd',NEW_SEASON,source,'ALL: totale downforce 335,7 N.');
  assign(s,'drag60',131.8,'cfd',NEW_SEASON,source,'ALL: totale drag 131,8 N.');
  assign(s,'aeroRefSpeed',41.5,'derived',NEW_SEASON,source,'Afgeleid uit krachten en ClA/CdA bij aangenomen ρ=1,225; afgerond op 41,5 km/u, niet bevestigd in CFD-instellingen.');
  assign(s,'clA',4.1154,'cfd',NEW_SEASON,source,'ClA als positieve downforcegrootte: 4,1154 m².');
  assign(s,'cdA',1.6163,'cfd',NEW_SEASON,source,'CdA: 1,6163 m².');
  assign(s,'aeroBalance',52.96,'cfd',NEW_SEASON,source,'Front DF%: 52,96%.');
  for(const key of ['cl','cd','aeroArea']){s.values[key]=null;s.sources[key]='manual';delete s.sourceDetails[key];}
  const profile=audit.testProfiles.find(p=>p.current===testCurrent);
  if(!profile)throw new Error('Onbekende nieuwe testinstelling.');
  assign(s,'maxCurrent',profile.current,'measured',NEW_SEASON,profile.file,profile.detail+' Nieuwe Testing Data volgens gebruiker; geen universele endurance-instelling.');
  assign(s,'maxAcCurrent',300,'measured',NEW_SEASON,'Testing Data · CAN 0x4A4','Geloggde inverter_max_ac_current = 300 A; door gebruiker bevestigd voor beide auto’s. Geen gemeten motorkoppel of DC-stroom.');
  wheelPower(s);
  s.notes=`Updated auto ${NEW_SEASON}. Nieuwe invoer:CFD sharp 9 december 2026: 335,7 N downforce / 131,8 N drag bij afgeleide 41,5 km/u; ClA 4,1154 m² / CdA 1,6163 m², balans 52,96% voor; referentieoppervlakte onbekend; DTI CAN-testinstelling${testCurrent} A DC. Rest van de voertuigdata is uit ${OLD_SEASON} overgenomen totdat actuele waarden beschikbaar zijn. Ook oude spanning/starttemperatuur zijn alleen overgenomen referenties. Nieuwe massa/aslasten, exact elektronica-type, rendement/koppel- en thermische curves ontbreken. De ${testCurrent} A hoort bij de gekozen test en is geen algemene hardwarelimiet. De circa100 s in Duitsland is niet als kalibratie gebruikt.`;
  return sanitizeSetup(applyCommonRideHeight(applyCommonEfficiency(applyCommonGrip(applyCommonDriver(s)))));
}

function installLegacySeasonCars(state,audit,historical){
  if(state.carSeasonsVersion===3)return state;
  if([1,2].includes(state.carSeasonsVersion)){
    const s=clone(state),previous=s.saved?.find(v=>v.id===OLD_CAR_ID);
    const replaceDraft=previous&&JSON.stringify(sanitizeSetup(s.draft))===JSON.stringify(sanitizeSetup(previous));
    const pre=createSeasonCar(audit,{season:'old',historical});
    s.saved=(s.saved??[]).map(v=>v.id===OLD_CAR_ID?{...pre,id:OLD_CAR_ID,createdAt:v.createdAt}:v);
    if(!previous&&s.saved.length<100)s.saved.push({...pre,id:OLD_CAR_ID,createdAt:new Date().toISOString()});
    if(replaceDraft)s.draft=clone(pre);
    for(const setup of s.saved)applyCommonDriver(setup);if(s.draft)applyCommonDriver(s.draft);
    s.carSeasonsVersion=3;return s;
  }
  const s=clone(state),obsolete=new Set(['baseline','elo2025-aero2026-v1','team-test130','team-test40','team-source','team-legacy']);
  s.saved=(s.saved??[]).filter(v=>!obsolete.has(v.id)&&![OLD_CAR_ID,NEW_CAR_ID].includes(v.id));
  const old=createSeasonCar(audit,{season:'old',historical}),updated=createSeasonCar(audit,{historical});
  const now=new Date().toISOString();
  // Preserve all user snapshots. Built-in cars remain available through their load buttons at the storage limit.
  for(const [id,p] of [[OLD_CAR_ID,old],[NEW_CAR_ID,updated]])if(s.saved.length<100)s.saved.push({...p,id,createdAt:now});
  if(s.draft&&Object.entries(s.draft.values??{}).some(([k,v])=>v!=null&&s.draft.sources?.[k]==='manual')&&s.saved.length<100)s.saved.push({...s.draft,name:'Archief vóór seizoensauto’s · '+s.draft.name,id:'pre-season-'+Date.now(),createdAt:now});
  s.draft=updated;s.compareId=s.saved.some(v=>v.id===OLD_CAR_ID)?OLD_CAR_ID:'';s.carSeasonsVersion=3;s.teamDataVersion=1;
  for(const setup of s.saved)applyCommonDriver(setup);applyCommonDriver(s.draft);
  return s;
}

// Refresh only the built-in new car's aero; leave the old car and personal snapshots intact.
function installAeroV4(state,audit,historical){
  if(state.carSeasonsVersion===4)return state;
  const s=clone(installLegacySeasonCars(state,audit,historical));
  const keys=['downforce60','drag60','aeroRefSpeed','clA','cdA','aeroArea','aeroBalance','cl','cd'];
  function refresh(car){
    const fresh=createSeasonCar(audit,{historical,testCurrent:car.configuration?.testCurrent??130});
    for(const key of keys){
      car.values[key]=fresh.values[key];car.sources[key]=fresh.sources[key];
      car.sourceDetails??={};
      if(fresh.sourceDetails[key])car.sourceDetails[key]=fresh.sourceDetails[key];else delete car.sourceDetails[key];
    }
    car.notes=String(car.notes??'').replace('CFD207 N downforce/89 N drag bij60 km/u, −Cl2,448/Cd1,054','CFD sharp: 335,7/131,8 N bij afgeleide 41,5 km/u, ClA 4,1154 / CdA 1,6163 m², balans 52,96% voor').replace('Nieuwe massa/aslasten, aero-balans, exact','Nieuwe massa/aslasten, exact');
    return car;
  }
  s.saved=(s.saved??[]).map(car=>car.id===NEW_CAR_ID?refresh(car):car);
  if(s.draft?.configuration?.kind==='season-new')refresh(s.draft);
  s.carSeasonsVersion=4;return s;
}

// Correct the reference speed of the built-in 2025/26 car; keep its numerical forces.
function installAeroV5(state,audit,historical){
  if(state.carSeasonsVersion===5)return state;
  const s=clone(installAeroV4(state,audit,historical));
  const fresh=createSeasonCar(audit,{season:'old',historical});
  function correct(car){
    for(const key of ['downforce60','drag60','aeroRefSpeed','aeroBalance']){
      if(key!=='aeroRefSpeed'&&car.values[key]!==fresh.values[key])continue;
      if(key==='aeroRefSpeed'&&car.values[key]!=null&&car.values[key]!==60&&car.values[key]!==41.5)continue;
      car.values[key]=fresh.values[key];car.sources[key]=fresh.sources[key];
      car.sourceDetails??={};car.sourceDetails[key]=fresh.sourceDetails[key];
    }
    return car;
  }
  s.saved=(s.saved??[]).map(car=>car.id===OLD_CAR_ID?correct(car):car);
  if(s.draft?.configuration?.kind==='season-old'&&s.draft.values.downforce60===386.4375&&s.draft.values.drag60===173.25)correct(s.draft);
  s.carSeasonsVersion=5;return s;
}

function installEloV6(state,audit,historical){
  if(state.carSeasonsVersion===6)return state;
  const s=clone(installAeroV5(state,audit,historical));
  function refreshElo(car,old){
    const fresh=createSeasonCar(audit,{season:old?'old':'new',historical,testCurrent:car.configuration?.testCurrent??130});
    car.sourceDetails??={};
    const copy=key=>{car.values[key]=fresh.values[key];car.sources[key]=fresh.sources[key];car.sourceDetails[key]=fresh.sourceDetails[key];};
    if(car.values.maxAcCurrent!==300)copy('maxAcCurrent');
    if(old&&car.values.busVoltage!==275){
      copy('busVoltage');
      const v=car.values;
      if(Number.isFinite(v.maxCurrent)&&Number.isFinite(v.efficiency)){
        const power=Math.min(v.dcPowerKw??Infinity,v.maxCurrent*275/1000)*v.efficiency/100;
        v.powerKw=car.sources.powerKw==='manual'&&Number.isFinite(v.powerKw)?Math.min(v.powerKw,power):power;
        car.sources.powerKw='assumption';
        car.sourceDetails.powerKw={season:OLD_SEASON,file:'Afleiding uit gebruikerscorrectie',detail:'Wielplafond met 275 V, gekozen DC-limiet en aangenomen rendement; geen gemeten wielvermogen.'};
      }
    }
    return car;
  }
  s.saved=(s.saved??[]).map(car=>car.id===OLD_CAR_ID?refreshElo(car,true):car.id===NEW_CAR_ID?refreshElo(car,false):car);
  if(['season-old','season-new'].includes(s.draft?.configuration?.kind))refreshElo(s.draft,s.draft.configuration.kind==='season-old');
  s.carSeasonsVersion=6;return s;
}

function createPlannedCar(audit,historical){
  const s=createSeasonCar(audit,{season:'new',historical,testCurrent:130});
  const file='Design Meeting 30 augustus 2026 · ontwerpbeslissingen';
  const set=(key,value,source,detail)=>assign(s,key,value,source,NEW_SEASON,file,detail);
  s.name=CAR_NAMES['season-planned'];
  s.configuration={kind:'season-planned',season:NEW_SEASON,description:'Ontwerpscenario: nieuwe CFD, 357 V / 3,62 kWh batterij, twee luchtgekoelde motoren, twee inverters en twee tandwielkasten. Geen gemeten complete wagen.',hardware:'Gepland: 2 × EMRAX 208 luchtgekoeld, 2 × DTI, 2 × gearbox, 5 × 17S1P accu, 24 V LV. RWD. Stroom, koppel, reductie en rendement moeten nog worden bevestigd.',testCurrent:130};
  s.periods={mech:NEW_SEASON+' gepland',elo:NEW_SEASON+' gepland',aero:NEW_SEASON};
  set('mass',251,'assumption','243 kg oude auto + 8 kg uit geplande powertrain (34 → 42 kg). Batterij-, koeling-, bekabeling- en overige massaverschillen nog onbekend.');
  set('busVoltage',357,'assumption','357 V is gekozen maximale packspanning, hier optimistisch als constante klemspanningsreferentie gebruikt. Onder belasting kan deze lager zijn.');
  set('batteryKwh',3.62,'assumption','3,62 kWh opgegeven ontwerp-capaciteit. Bruikbare fractie nog onbekend; voorlopig volledige waarde als simulatiescenario.');
  set('maxCurrent',130,'assumption','130 A totale DC-packstroom voor beide inverters samen, niet 130 A per inverter. Overgenomen scenario; nieuwe limiet niet bevestigd.');
  set('maxAcCurrent',300,'assumption','300 A per inverter voorlopig overgenomen, niet 600 A packstroom. Alleen documentatie, geen afzonderlijke AC-koppelbegrenzing.');
  set('motorTorque',108,'assumption','2 × 54 Nm als som over beide motoren; gelijktijdige beschikbaarheid nog niet bevestigd.');
  set('driveForce',s.values.motorTorque*s.values.gearRatio*(s.values.gearEfficiency/100)/s.values.wheelRadius,'assumption','Afgeleid uit som motorkoppel 108 Nm, overgenomen reductie 4,8, transmissierendement 95% en wielstraal 0,2032 m.');
  set('frontWeight',s.values.frontWeight,'assumption','Oude statische aslastverdeling voorlopig behouden; nieuwe weging nodig.');
  set('regenKw',0,'assumption','Regeneratie nog niet definitief ingepland; standaard uit. Optioneel 10 kW als apart scenario testen.');
  wheelPower(s);
  s.notes='Planned 2026/2027: ontwerpbeslissingen van 30 augustus 2026. 251 kg is deelraming, 75 kg rijder. 357 V is maximale spanning, 3,62 kWh nominale ontwerp-capaciteit. Twee EMRAX 208 / DTI / tandwielkasten als RWD; somkoppel 108 Nm en totale DC-limiet 130 A zijn aannames. Reductie, grip, aslast, rendement en toerental overgenomen. Regen standaard uit; 10 kW is optioneel. Zelfde nieuwe CFD als updated auto. Geen kalibratie op rondetijd.';
  return sanitizeSetup(applyCommonRideHeight(applyCommonEfficiency(applyCommonGrip(s))));
}
function installPlannedCarsV7(state,audit,historical){
  if(state.carSeasonsVersion===7&&state.saved?.some(v=>v.id===PLANNED_CAR_ID))return state;
  const s=clone(state.carSeasonsVersion>=6?state:installEloV6(state,audit,historical));
  s.saved??=[];
  if(!s.saved.some(v=>v.id===PLANNED_CAR_ID)&&s.saved.length<100){
    s.saved.push({...createSeasonCar(audit,{season:'planned',historical}),id:PLANNED_CAR_ID,createdAt:new Date().toISOString()});
  }
  s.carSeasonsVersion=7;
  return s;
}

function installCarsV8(state,audit,historical){
 if(state.carSeasonsVersion===8)return state;
 const s=clone(installPlannedCarsV7(state,audit,historical));s.saved??=[];
 const hardware=createSeasonCar(audit,{season:'old',historical}).configuration.hardware;
 for(const c of s.saved)if(c.id===OLD_CAR_ID)c.configuration={...c.configuration,hardware};
 if(s.draft?.configuration?.kind==='season-old')s.draft.configuration.hardware=hardware;
 if(!s.saved.some(c=>c.id===CAR24_ID)&&s.saved.length<100)s.saved.push({...createCar24(),id:CAR24_ID,createdAt:new Date().toISOString()});
 s.carSeasonsVersion=8;return s;
}

function installCarsV9(state,audit,historical){
 if(state.carSeasonsVersion===9)return state;
 const s=clone(installCarsV8(state,audit,historical));
 const fresh=createSeasonCar(audit,{season:'old',historical});
 function updateGrip(car){
  car.sourceDetails??={};
  for(const key of ['mu','muLong']){car.values[key]=fresh.values[key];car.sources[key]=fresh.sources[key];car.sourceDetails[key]=clone(fresh.sourceDetails[key]);}
  return car;
 }
 s.saved=s.saved.map(car=>car.id===OLD_CAR_ID?updateGrip(car):car);
 if(s.draft?.configuration?.kind==='season-old')updateGrip(s.draft);
 s.carSeasonsVersion=9;return s;
}

function installCarsV10(state,audit,historical){
 if(state.carSeasonsVersion===10)return state;
 const s=clone(installCarsV9(state,audit,historical));
 for(const car of s.saved??[])applyCommonGrip(car);
 if(s.draft)applyCommonGrip(s.draft);
 s.carSeasonsVersion=10;return s;
}

function installCarsV11(state,audit,historical){
 if(state.carSeasonsVersion===11)return state;
 const s=clone(installCarsV10(state,audit,historical));
 for(const car of s.saved??[])applyCommonEfficiency(car,{recalculatePower:true});
 if(s.draft)applyCommonEfficiency(s.draft,{recalculatePower:true});
 s.carSeasonsVersion=11;return s;
}

function installCarsV12(state,audit,historical){
 if(state.carSeasonsVersion===12)return state;
 const s=clone(installCarsV11(state,audit,historical));
 for(const car of s.saved??[])applyCommonRideHeight(car);
 if(s.draft)applyCommonRideHeight(s.draft);
 s.carSeasonsVersion=12;return s;
}

function installCarsV13(state,audit,historical){
 if(state.carSeasonsVersion===13)return state;
 const s=clone(installCarsV12(state,audit,historical));
 for(const car of [...(s.saved??[]),...(s.draft?[s.draft]:[])])if(car.values.rideHeight===50.1)applyCommonRideHeight(car);
 s.carSeasonsVersion=13;return s;
}

function installCarsV14(state,audit,historical){
 if(state.carSeasonsVersion===14)return state;
 const s=clone(installCarsV13(state,audit,historical));
 for(const car of s.saved??[])applyCommonGrip(car);
 if(s.draft)applyCommonGrip(s.draft);
 s.carSeasonsVersion=14;return s;
}

export function installSeasonCars(state,audit,historical){
 if(state.carSeasonsVersion===15)return state;
 const s=clone(installCarsV14(state,audit,historical));
 for(const car of s.saved??[])renameDefaultCar(car);
 if(s.draft)renameDefaultCar(s.draft);
 s.carSeasonsVersion=15;return s;
}
