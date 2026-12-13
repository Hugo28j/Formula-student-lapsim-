import {FIELDS,sanitizeSetup} from './model.js';
import {applyCommonDriver} from './shared-driver.js';

const ROOT='2025-2026/';
const TVSD='FSG26_TVSD_VUB_Car43_Form.xlsx';
const KNOWLEDGE='TVSD_technical_knowledge.docx';
export const OLD_INVERTER_HARDWARE='EMRAX 208 MV volgens oude documentatie; BAMOCAR 700-100 uit Inverter/Testen_ETEC_Koeling_inverter.xlsx aan2025/2026 toegewezen door gebruiker. Het oude raceformulier noemt DTI HV-550: deze bronafwijking blijft zichtbaar. Benchtests leveren geen omgerekende wielvermogens-, rendements- of DC-stroomlimiet.';
export const OLD_INVERTER_REFERENCE={file:'Inverter/Testen_ETEC_Koeling_inverter.xlsx',sheet:'Bamocar test 25-02',cell:'R1',device:'BAMOCAR 700-100',season:'2025/2026',assignment:'Seizoentoewijzing expliciet bevestigd door gebruiker.',audit:'elo-previous-season-inverter.json',limits:'93 V is benchvoeding,14,85–43,85 A rms is fasestroom. Ruw koppel en temperatuur missen een bevestigde schaal. Geen nieuwe race-limieten of rendement afgeleid.'};
const PATHS={
 [TVSD]:ROOT+'EDE/'+TVSD,
 [KNOWLEDGE]:ROOT+'EDE/'+KNOWLEDGE,
 'ESF_tijdelijk.xlsx':ROOT+'ESF/ESF_tijdelijk.xlsx'
};
// Field-specific reviewed sources. A matching year in a filename is insufficient.
const ALLOWED={mass:TVSD,frontWeight:TVSD,drive:TVSD,gearRatio:TVSD,batteryKwh:TVSD,regenKw:TVSD,dcPowerKw:TVSD,motorTorque:KNOWLEDGE,maxRpm:KNOWLEDGE};

export function folderPreManifest(audit,{supplement=null}={}){
 const inputs=[];
 for(const [key,file] of Object.entries(ALLOWED)){
  const entry=audit.inputs.find(i=>i.key===key&&i.file===file&&['documented','derived'].includes(i.source));
  if(entry)inputs.push({...entry,file:PATHS[file],season:'2025/2026'});
 }
 const file=PATHS[TVSD];
 inputs.push({key:'downforce60',value:386.4375,source:'provided',season:'2025/2026',file,locator:'Vehicle Performance!B5',detail:'386,4375 N bij 41,5 km/u, referentiesnelheid door gebruiker gecorrigeerd op 12 december 2026; eerdere 80/60-km/u-interpretatie vervalt. Geen nieuwe CFD.'});
 inputs.push({key:'drag60',value:173.25,source:'provided',season:'2025/2026',file,locator:'Vehicle Performance!B5',detail:'173,25 N bij 41,5 km/u, referentiesnelheid door gebruiker gecorrigeerd op 12 december 2026; eerdere 80/60-km/u-interpretatie vervalt.'});
 inputs.push({key:'aeroRefSpeed',value:41.5,source:'provided',season:'2025/2026',file,locator:'Gebruikerscorrectie 12 december 2026',detail:'Beide aeropakketten op 41,5 km/u; bestaande oude krachtwaarden blijven gelijk.'});
 inputs.push({key:'aeroBalance',value:42.7,source:'documented',season:'2025/2026',file,locator:'Vehicle Performance!B6',detail:'42,7% voor, oude aerokaart.'});
 const context=(audit.context??[]).flatMap(entry=>{
  const files=String(entry.file).split('; ').map(f=>PATHS[f]);
  return files.every(Boolean)?[{...entry,file:files.join('; '),season:'2025/2026'}]:[];
 });
 const populated=new Set(inputs.map(i=>i.key));
 const missingRequired=FIELDS.filter(f=>f.required&&!populated.has(f.key)).map(f=>({key:f.key,label:f.label,unit:f.unit}));
 const supplements=[];
 if(supplement)for(const f of FIELDS){
  // Keep the 2025/26 aeromap internally consistent; new CFD coefficients belong to a different package.
  if(populated.has(f.key)||f.group==='aero'||f.key==='driverMass'||supplement.values[f.key]==null)continue;
  if(['mu','muLong'].includes(f.key)){supplements.push({key:f.key,value:f.key==='mu'?1.01:0.90,source:'assumption',season:'2025/2026',file:'Gebruikerskeuze · gripscenario 13 december 2026',detail:f.key==='mu'?'Gekozen zijwaartse μ1,01 voor de25/26-auto. Voorlopig afstemmingsscenario na vergelijking met100 s Germany en5,7 s skidpad; geen bandenmeting.':'Gekozen longitudinale μ0,90 voor remmen en accelereren, ook bij gecombineerd bochtenwerk. Voorlopige modelkeuze, geen gemeten rem-/tractiegrip.'});continue;}
  if(f.key==='busVoltage'){supplements.push({key:f.key,value:275,source:'provided',season:'2025/2026',file:'Gebruikerscorrectie 12 december 2026',detail:'Opgegeven maximale spanning 275 V; gebruikt als constante klemspanningsreferentie voor de oude auto. Werkelijke spanning onder belasting kan lager zijn. Geen OCV-curve.'});continue;}
  if(f.key==='maxAcCurrent'){supplements.push({key:f.key,value:300,source:'provided',season:'2025/2026',file:'Gebruikerscorrectie 12 december 2026',detail:'Zelfde AC-stroomlimiet als nieuwe auto: 300 A. Documentatie, geen zelfstandig koppelmodel.'});continue;}
  if(f.key==='powerKw'){const limit=inputs.find(i=>i.key==='dcPowerKw')?.value??Infinity;const current=supplement.values.maxCurrent;const efficiency=supplement.values.efficiency;if(Number.isFinite(current)&&Number.isFinite(efficiency)){supplements.push({key:f.key,value:Math.min(limit,current*275/1000)*efficiency/100,source:'assumption',season:'2025/2026',file:'Afleiding uit gebruikerscorrectie',detail:`min(${limit} kW DC, ${current} A × 275 V) × aangenomen ${efficiency}% = wielplafond; geen gemeten wielvermogen.`});continue;}}
  const d=supplement.sourceDetails?.[f.key]??{};
  supplements.push({key:f.key,value:supplement.values[f.key],source:['assumption','fictional','legacy'].includes(supplement.sources[f.key])?'assumption':'inherited',season:d.season??'actuele configuratie',file:d.file??supplement.name,detail:'Ontbrekende pre-invoer op verzoek aangevuld uit '+supplement.name+'. Geen bewezen oude racewaarde. '+(d.detail??'')});
 }
 if(supplement)supplements.push({key:'driverMass',value:75,source:'assumption',season:'gemeenschappelijk',file:'Gemeenschappelijke siminvoer',detail:'75 kg rijdermassa op verzoek overal gelijk; geen gemeten rijdermassa.'});
 const completed=new Set([...populated,...supplements.map(i=>i.key)]);
 return {version:supplement?2:1,name:'FS 2025/2026 · pre',sourceRoot:'2025-2026',inverterReference:OLD_INVERTER_REFERENCE,policy:supplement?'Map2025-2026 vormt de oude voertuigbasis. Alleen ontbrekende invoer is op verzoek aangevuld uit de actuele configuratie; aanvullingen hebben een eigen bron en label. Rijdermassa overal75 kg.':'Uitsluitend beoordeelde documenten uit de map2025-2026. Geen externe waarden toegevoegd.',inputs,context,supplementInputs:supplements,missingFromFolder:missingRequired,missingRequired:missingRequired.filter(f=>!completed.has(f.key)),notes:supplement?['Oorspronkelijke voertuigwaarden en de oude aero blijven behouden.','Oude spanning 275 V en AC-limiet 300 A op gebruikersopgave; DC-stroom, rendement, grip en wielkracht/-vermogen blijven een vergelijkingsscenario.','Er is geen nieuwe geometrie, packweerstand, thermiek of motorcurve verzonnen.']:['Nominale packspanning266,4 V is documentcontext, geen gemeten klemspanning of OCV.','90 A zekeringopgave en ESF-stroomratings bewijzen geen ingestelde DC-stroomlimiet; maxCurrent blijft leeg.','Band16inch geeft een onbelaste nominale straal0,2032 m, geen gemeten dynamische rolstraal; wheelRadius blijft leeg.']};
}

export function createFolderPre(audit,{supplement=null}={}){
 const manifest=folderPreManifest(audit,{supplement});
 const s=sanitizeSetup({name:manifest.name,mode:'advanced',values:{drive:'rwd'},periods:{mech:'2025/2026',elo:'2025/2026',aero:'2025/2026'},configuration:{kind:'season-old',season:'2025/2026',description:'Pre met uitsluitend data uit de map2025-2026. Ontbrekende verplichte invoer blijft leeg; nog geen complete rondetijdberekening.',hardware:OLD_INVERTER_HARDWARE,testCurrent:null}});
 for(const entry of manifest.inputs){s.values[entry.key]=entry.value;s.sources[entry.key]=entry.source;s.sourceDetails[entry.key]={season:entry.season,file:entry.file,detail:entry.locator+' · '+entry.detail};}
 for(const entry of manifest.supplementInputs){s.values[entry.key]=entry.value;s.sources[entry.key]=entry.source;s.sourceDetails[entry.key]={season:entry.season,file:entry.file,detail:entry.detail};}
 if(supplement){applyCommonDriver(s);s.configuration.description='Oude voertuigbasis uit map2025-2026, alleen ontbrekende invoer aangevuld met beschikbare actuele waarden. Bron en aanname blijven per veld zichtbaar. Rijder overal75 kg.';s.configuration.hardware=OLD_INVERTER_HARDWARE+' Aangevulde elektrische instellingen zijn een vergelijkingsscenario, geen bevestigde oude race-instellingen.';s.periods.elo='2025/2026 + aanvullingen';}
 s.notes=manifest.policy+'\n'+(manifest.missingRequired.length?'Nog verplicht voor simulatie: '+manifest.missingRequired.map(f=>f.label).join(', ')+'.':'Alle verplichte invoer is ingevuld.')+'\n'+manifest.notes.join('\n');
 return sanitizeSetup(s);
}
