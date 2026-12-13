import {applyCommonRideHeight} from './shared-ride-height.js';
import {FIELDS,clone,sanitizeSetup} from './model.js';
import {applyCommonGrip} from './shared-grip.js';
import {applyCommonEfficiency} from './shared-efficiency.js';

// Every populated value comes from a reviewed input or a separately listed assumption.
export function createTeamSetup(audit,{assumptions=false,mode='advanced',testCurrent=130}={}){
  const setup=sanitizeSetup({name:assumptions?'Teamdata · indicatieve simulatie':'Teamdata · alleen bronwaarden',mode,values:{drive:'rwd'},sources:{drive:'documented'},periods:{aero:'2026/2027',mech:'2025/2026',elo:'2025/2026 + nieuwe tests'}});
  setup.curves={};
  for(const entry of audit.inputs){
    if(!FIELDS.some(f=>f.key===entry.key)&&entry.key!=='drive')continue;
    setup.values[entry.key]=entry.value;
    setup.sources[entry.key]=entry.source;
    setup.sourceDetails[entry.key]={season:entry.season,file:entry.file,detail:entry.locator+' · '+entry.detail};
  }
  if(assumptions)for(const entry of audit.assumptions){
    // Necessary estimates cannot silently overwrite a documented value.
    if(setup.values[entry.key]!=null)continue;
    setup.values[entry.key]=entry.value;setup.sources[entry.key]='assumption';
    setup.sourceDetails[entry.key]={season:entry.season??'modelaanname',file:entry.file,detail:entry.detail};
  }
  if(assumptions){
    applyCommonEfficiency(setup);
    const profile=audit.testProfiles.find(p=>p.current===testCurrent);
    if(!profile)throw new Error('Onbekende testinstelling.');
    setup.name=`Teamdata · testinstelling ${profile.current} A`;
    setup.values.maxCurrent=profile.current;setup.sources.maxCurrent='measured';
    setup.sourceDetails.maxCurrent={season:'recente tests volgens gebruiker',file:profile.file,detail:profile.detail};
    setup.values.powerKw=Math.min(setup.values.dcPowerKw,profile.current*setup.values.busVoltage/1000)*setup.values.efficiency/100;
    setup.sourceDetails.powerKw.detail=`min(${setup.values.dcPowerKw} kW DC, ${profile.current} A × ${setup.values.busVoltage} V) × aangenomen ${setup.values.efficiency}% = ${setup.values.powerKw} kW. Testscenario, geen gemeten wielvermogen.`;
  }
  setup.notes=audit.summary+'\n'+(assumptions?`Samengesteld scenario met gelogde ${testCurrent} A DC-instelling, documentvoertuig en huidige aero. Geen replay van één gemeten rit. Noodzakelijke aannames staan bij de velden en het resultaat.`:'Geen ontbrekende voertuigwaarden geschat. Vul de resterende verplichte velden in, of laad het expliciete aannamescenario.')+'\n100 s per ronde in Duitsland is uitsluitend een door de gebruiker opgegeven richtlijn. Circuitjaar, baan en omstandigheden zijn niet gekoppeld; er is niet op gekalibreerd.';
  return assumptions?applyCommonRideHeight(applyCommonGrip(setup)):setup;
}

export function createLegacyModel(audit){
  const s=createTeamSetup(audit);s.name='Oud lapsimmodel 2025 · huidige aero';
  // This is a historical model, not measured 2025 vehicle performance.
  for(const f of FIELDS)if(f.group!=='aero'){s.values[f.key]=null;delete s.sourceDetails[f.key];s.sources[f.key]='legacy';}
  for(const [key,value] of Object.entries(audit.legacy.values)){s.values[key]=value;s.sources[key]='legacy';s.sourceDetails[key]={season:'2025 model',file:audit.legacy.file,detail:audit.legacy.detail};}
  s.periods={mech:'2025 model',elo:'2025 model',aero:'2026'};
  s.notes=audit.legacy.detail+'\nDit is het oude rekenmodel met de huidige CFD-krachten; geen reconstructie van de circa 100 s gemeten ronde.';
  return applyCommonRideHeight(applyCommonEfficiency(applyCommonGrip(s)));
}

export function setupAssumptions(setup){
  return FIELDS.filter(f=>setup.values[f.key]!=null&&['assumption','fictional','legacy','inherited'].includes(setup.sources[f.key])).map(f=>({key:f.key,label:f.label,value:setup.values[f.key],unit:f.unit,source:setup.sources[f.key],detail:setup.sourceDetails?.[f.key]?.detail??''}));
}
