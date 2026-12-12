import {FIELDS,sanitizeSetup} from './model.js';

const ROOT='2025-2026/';
const TVSD='FSG26_TVSD_VUB_Car43_Form.xlsx';
const KNOWLEDGE='TVSD_technical_knowledge.docx';
const PATHS={
 [TVSD]:ROOT+'EDE/'+TVSD,
 [KNOWLEDGE]:ROOT+'EDE/'+KNOWLEDGE,
 'ESF_tijdelijk.xlsx':ROOT+'ESF/ESF_tijdelijk.xlsx'
};
// Field-specific reviewed sources. A matching year in a filename is insufficient.
const ALLOWED={mass:TVSD,frontWeight:TVSD,drive:TVSD,gearRatio:TVSD,batteryKwh:TVSD,regenKw:TVSD,dcPowerKw:TVSD,motorTorque:KNOWLEDGE,maxRpm:KNOWLEDGE};

export function folderPreManifest(audit){
 const inputs=[];
 for(const [key,file] of Object.entries(ALLOWED)){
  const entry=audit.inputs.find(i=>i.key===key&&i.file===file&&['documented','derived'].includes(i.source));
  if(entry)inputs.push({...entry,file:PATHS[file],season:'2025/2026'});
 }
 const file=PATHS[TVSD];
 inputs.push({key:'downforce60',value:687*(60/80)**2,source:'derived',season:'2025/2026',file,locator:'Vehicle Performance!B5',detail:'687 N bij80 km/u × (60/80)² =386,4375 N bij60 km/u. Alleen de oude aerokaart; v²-omrekening is een zichtbare modelrelatie.'});
 inputs.push({key:'drag60',value:308*(60/80)**2,source:'derived',season:'2025/2026',file,locator:'Vehicle Performance!B5',detail:'308 N bij80 km/u × (60/80)² =173,25 N bij60 km/u. Alleen de oude aerokaart.'});
 inputs.push({key:'aeroBalance',value:42.7,source:'documented',season:'2025/2026',file,locator:'Vehicle Performance!B6',detail:'42,7% voor, bij de oude80-km/u-aerokaart.'});
 const context=(audit.context??[]).flatMap(entry=>{
  const files=String(entry.file).split('; ').map(f=>PATHS[f]);
  return files.every(Boolean)?[{...entry,file:files.join('; '),season:'2025/2026'}]:[];
 });
 const populated=new Set(inputs.map(i=>i.key));
 const missingRequired=FIELDS.filter(f=>f.required&&!populated.has(f.key)).map(f=>({key:f.key,label:f.label,unit:f.unit}));
 return {version:1,name:'FS 2025/2026 · pre',sourceRoot:'2025-2026',policy:'Uitsluitend beoordeelde documenten uit de map2025-2026. Geen waarden uit LORA, losse invertertests, oude lapsimtemplates, nieuwe Testing Data of nieuwe CFD. Geen aanvullende getallen verzonnen.',inputs,context,missingRequired,notes:['Nominale packspanning266,4 V is documentcontext, geen gemeten klemspanning of OCV.','90 A zekeringopgave en ESF-stroomratings bewijzen geen ingestelde DC-stroomlimiet; maxCurrent blijft leeg.','Band16inch geeft een onbelaste nominale straal0,2032 m, geen gemeten dynamische rolstraal; wheelRadius blijft leeg.','Rendement, rijdermassa, grip, wielkracht/-vermogen en rolweerstand zijn niet uit andere bronnen aangevuld.']};
}

export function createFolderPre(audit){
 const manifest=folderPreManifest(audit);
 const s=sanitizeSetup({name:manifest.name,mode:'advanced',values:{drive:'rwd'},periods:{mech:'2025/2026',elo:'2025/2026',aero:'2025/2026'},configuration:{kind:'season-old',season:'2025/2026',description:'Pre met uitsluitend data uit de map2025-2026. Ontbrekende verplichte invoer blijft leeg; nog geen complete rondetijdberekening.',hardware:'EMRAX 208 MV en DTI HV-550 volgens het raceformulier in2025-2026/EDE. Geen losse BAMOCAR-benchtest of nieuw CAN-log gebruikt.',testCurrent:null}});
 for(const entry of manifest.inputs){s.values[entry.key]=entry.value;s.sources[entry.key]=entry.source;s.sourceDetails[entry.key]={season:entry.season,file:entry.file,detail:entry.locator+' · '+entry.detail};}
 s.notes=manifest.policy+'\nNog verplicht voor simulatie: '+manifest.missingRequired.map(f=>f.label).join(', ')+'.\n'+manifest.notes.join('\n');
 return s;
}
