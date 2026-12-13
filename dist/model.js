export const SOURCE_LABELS = { provided:'Opgegeven', cfd:'CFD', assumption:'Aanname', fictional:'Verzonnen', manual:'Ingevoerd', measured:'Gemeten', derived:'Afgeleid', documented:'Document', legacy:'Oud model', inherited:'Overgenomen' };
export const FIELDS = [
  {key:'rideHeight',group:'mech',label:'Rijhoogte chassis',unit:'mm',min:0,max:300,step:0.1,hint:'Opgegeven grondspeling, los van de zwaartepunthoogte. Meetpunt en belasting nog te specificeren. De bestaande downforce en drag horen volgens de gebruiker bij 50,1 mm en worden al zo gebruikt. Voor andere rijhoogtes is aanvullende aero-data nodig.'},
  {key:'downforce60',group:'aero',label:'Downforce bij referentiesnelheid',unit:'N',min:0,max:20000,step:'any',fallback:0,hint:'CFD-bronkracht bij de gekozen snelheid (referentiedichtheid 1,225). ClA heeft voorrang indien ingevuld.'},
  {key:'drag60',group:'aero',label:'Drag bij referentiesnelheid',unit:'N',min:0,max:10000,step:'any',fallback:0,hint:'CFD-bronkracht bij de gekozen snelheid (referentiedichtheid 1,225). CdA heeft voorrang indien ingevuld.'},
  {key:'aeroRefSpeed',group:'aero',label:'CFD-referentiesnelheid',unit:'km/u',min:1,max:400,step:'any',fallback:60,hint:'Snelheid van de opgegeven CFD-krachten; leeg = 60 km/u voor oudere setups. Geen snelheidslimiet.'},
  {key:'clA',group:'aero',label:'−ClA (downforce × oppervlakte)',unit:'m²',min:0,max:50,step:'any',hint:'Positieve grootte van ClA. Indien ingevuld, berekent de simulatie downforce rechtstreeks met ½ρv²ClA.'},
  {key:'cdA',group:'aero',label:'CdA (drag × oppervlakte)',unit:'m²',min:0,max:50,step:'any',hint:'Indien ingevuld, berekent de simulatie drag rechtstreeks met ½ρv²CdA.'},
  {key:'aeroArea',group:'aero',label:'CFD-referentieoppervlakte A',unit:'m²',min:0.0001,max:20,step:'any',hint:'Gebruik de echte CFD-referentieoppervlakte; nodig om de afzonderlijke −Cl en Cd te berekenen.'},
  {key:'aeroBalance',group:'aero',label:'Aero-balans vooraan',unit:'%',min:1,max:99,step:'any',fallback:51,hint:'Leeg = dezelfde verdeling als het statische gewicht.'},
  {key:'density',group:'aero',label:'Luchtdichtheid',unit:'kg/m³',min:0.5,max:2,step:0.001,fallback:1.225,hint:'Luchtdichtheid tijdens simulatie; leeg = 1,225 kg/m³. Oude bronkrachten zijn genormaliseerd op 1,225.'},
  {key:'cl',group:'aero',label:'−Cl (downforce-coëfficiënt)',unit:'',min:0,max:20,step:'any',hint:'Automatisch −ClA / A als beide ingevuld zijn; anders optionele documentatie. Niet dubbel meegerekend.'},
  {key:'cd',group:'aero',label:'Cd (dragcoëfficiënt)',unit:'',min:0,max:10,step:'any',hint:'Automatisch CdA / A als beide ingevuld zijn; anders optionele documentatie. Niet dubbel meegerekend.'},
  {key:'mass',group:'mech',label:'Autogewicht zonder rijder',unit:'kg',required:true,min:50,max:1000,step:0.1,hint:'Document: 243 kg zonder rijder. Actuele weegcontrole nodig; rijder apart toevoegen.'},
  {key:'driverMass',group:'mech',label:'Massa rijder',unit:'kg',required:true,min:0,max:200,step:0.1,hint:'Vul 0 in wanneer de rijder al in het autogewicht zit.'},
  {key:'frontWeight',group:'mech',label:'Gewichtsverdeling vooraan',unit:'%',required:true,min:10,max:90,step:0.1,hint:'Document zonder rijder: (54+51)/243 = 43,21% voor. Zelfde aandeel met rijder is nog een aanname.'},
  {key:'mu',group:'mech',label:'Bandengrip μ',unit:'',required:true,min:0.2,max:3,step:0.01,hint:'Constante wrijvingscoëfficiënt voor het vereenvoudigde bandenmodel.'},
  {key:'muLong',group:'mech',label:'Longitudinale bandengrip μx',unit:'',min:.2,max:3,step:.01,hint:'Voor accelereren en remmen, in Basis én Geavanceerd. Leeg = dezelfde μ als laterale grip.'},
  {key:'maxSpeed',group:'mech',label:'Snelheidslimiet auto',unit:'km/u',required:true,min:10,max:250,step:1,hint:'Begrenzing door overbrenging, toerental of ingestelde limiter.'},
  {key:'rolling',group:'mech',label:'Rolweerstandscoëfficiënt',unit:'',min:0,max:0.1,step:0.001,fallback:0.015,hint:'Leeg = modelaanname 0,015.'},
  {key:'brakeG',group:'mech',label:'Maximale remvertraging',unit:'g',min:0.2,max:4,step:0.05,hint:'Optionele remsysteemlimiet. Leeg = uitsluitend bandengrip.'},
  {key:'powerKw',group:'elo',label:'Maximaal vermogen aan de wielen',unit:'kW',required:true,min:1,max:200,step:0.5,hint:'Mechanisch wielvermogen; geen elektrisch ingangsvermogen.'},
  {key:'maxAcCurrent',group:'elo',label:'Maximale AC-stroom (motor/inverter)',unit:'A',min:0,max:2000,step:'any',hint:'AC-limiet uit inverterinstelling. Alleen documentatie: zonder koppel-/stroomkaart en definitie van fasestroom kan deze niet betrouwbaar naar wielkracht worden omgerekend. Niet hetzelfde als DC-packstroom.'},
  {key:'dcPowerKw',group:'elo',label:'Elektrische DC-vermogenslimiet',unit:'kW',min:0.1,max:200,step:0.1,hint:'Optionele limiet vóór accu-naar-wiel rendement. Werkt ook in Basis. Een opgegeven elektrisch vermogen wordt zo geen wielvermogen.'},
  {key:'driveForce',group:'elo',label:'Maximale aandrijfkracht',unit:'N',required:true,min:100,max:20000,step:10,hint:'Som aan de aangedreven wielen bij lage snelheid.'},
  {key:'efficiency',group:'elo',label:'Accu-naar-wiel rendement',unit:'%',min:30,max:100,step:0.1,fallback:85,hint:'Leeg = gekozen modelaanname 85%; gebruikt voor energie per ronde.'},
  {key:'regenKw',group:'elo',label:'Regeneratie naar de accu',unit:'kW',min:0,max:100,step:0.5,fallback:0,hint:'Leeg = geen regeneratie. Beperkt door het beschikbare remvermogen.'},
  {key:'batteryKwh',group:'elo',label:'Bruikbare accucapaciteit',unit:'kWh',min:0.1,max:30,step:0.1,hint:'Optioneel voor geschat verbruik in % per ronde.'},
  {key:'auxKw',group:'elo',label:'Hulpverbruik',unit:'kW',min:0,max:10,step:0.05,fallback:0,hint:'Pompen, ventilatoren en elektronica. Leeg = 0 kW.'},
  ...[
    ['windMs','aero','Constante tegenwind','m/s',-15,20,.1,'Langs de rijrichting, overal gelijk. Negatief = meewind. Leeg = windstil.'],
    ['wheelbase','mech','Wielbasis','m',.8,3,.001,'Samen met zwaartepunthoogte voor longitudinale lastoverdracht.'],
    ['cgHeight','mech','Zwaartepunthoogte','m',0,1.2,.001,'Lastoverdracht wordt alleen actief met bekende wielbasis.'],
    ['frontTrack','mech','Spoorbreedte voor','m',.6,2.5,.001,'Samen met achterspoor, CG en rolstijfheidsverdeling voor laterale lastoverdracht.'],
    ['rearTrack','mech','Spoorbreedte achter','m',.6,2.5,.001,'Laterale lastoverdracht; geen geometrisch ophangingsmodel.'],
    ['rollFront','mech','Rolstijfheidsaandeel voor','%',1,99,.1,'Verdeling van het laterale rolmoment. Nodig voor laterale lastoverdracht.'],
    ['loadSensitivity','mech','Bandenlastgevoeligheid exponent','',0,.5,.01,'μ(Fz) = μref × (Fz/Fzref)^−exponent. Leeg = geen lastgevoeligheid.'],
    ['tyreReferenceLoad','mech','Referentiebelasting per band','N',100,5000,10,'Bijbehorende belasting van μ. Leeg = rijklaar gewicht × g / 4.'],
    ['tyreGripGain','mech','Gripstijging warme banden Δμ','',0,.5,.01,'Optioneel opwarmscenario, geen meting. Bestaande μy en μx zijn de koude startwaarden; dezelfde absolute Δμ komt bij beide. Leeg/0 = constant.'],
    ['tyreWarmupDistance','mech','Afstand tot warme grip','m',1,22000,1,'Lineaire opbouw over gereden afstand, ook over rondegrenzen. Vereist Δμ. Geen temperatuur-, slijtage- of afkoelmodel.'],
    ['driverChangeSeconds','elo','Rijderswissel op de tijdgrafiek','s',0,1800,1,'Optionele pauze halverwege, uitsluitend in verstreken tijd. Leeg = 0 s. Geen schatting van pitenergie, bandenafkoeling of herstart.'],
    ['rotatingMass','mech','Equivalente roterende massa','kg',0,100,.1,'Σ I/r² van wielen/aandrijving; verhoogt de longitudinale inertie. Leeg = 0.'],
    ['brakeFront','mech','Remkrachtverdeling voor','%',1,99,.1,'Vaste rembalans beperkt de remkracht op beide assen. Leeg = ideale verdeling.'],
    ['wheelRadius','mech','Dynamische wielstraal','m',.1,.5,.001,'Nodig met overbrenging voor motorkoppel- en toerentallimieten.'],
    ['gearRatio','elo','Totale reductie','',1,30,.01,'Motortoerental / wieltoerental. Samen met wielstraal.'],
    ['motorTorque','elo','Som maximaal motorkoppel','Nm',1,2000,1,'Som over alle motoren vóór reductie. Leeg = alleen de wielkrachtlimiet.'],
    ['maxRpm','elo','Maximaal motortoerental','rpm',100,40000,100,'Samen met reductie en wielstraal begrenst dit de topsnelheid.'],
    ['gearEfficiency','elo','Mechanisch transmissierendement','%',40,100,.1,'Voor omrekening motorkoppel naar wielkracht. Leeg = 100% (expliciete aanname).'],
    ['packVoltage','elo','Pack-openklemspanning bij start','V',20,1000,1,'Voor stroom-/vermogenslimiet en I²R-verlies. Geen Arduino-sensorspanning.'],
    ['busVoltage','elo','Klemspanning als constante referentie','V',20,1000,.01,'Als openklemspanning ontbreekt: constante klemspanningsbenadering. Geen nominale waarde of veiligheidsgrens. OCV-invoer heeft voorrang.'],
    ['emptyVoltage','elo','Openklemspanning bij 0% SOC','V',10,1000,1,'Met startspanning en accucapaciteit: lineaire OCV-benadering. Leeg = constante spanning.'],
    ['packResistance','elo','Elektrische packweerstand','Ω',0,2,.001,'Elektrochemische packweerstand, NIET resistance_ohm uit de NTC-logs.'],
    ['maxCurrent','elo','Maximale ontlaadstroom','A',1,1000,1,'BMS-/packlimiet; samen met packspanning voor beschikbaar wielvermogen.'],
    ['chargeCurrent','elo','Maximale regeneratiestroom','A',0,500,1,'Samen met packspanning begrenst dit regeneratie naar de accu.'],
    ['initialSoc','elo','SOC bij de start','%',1,100,.1,'Alleen actief met bruikbare accucapaciteit. Leeg = 100%.'],
    ['ambientTemp','elo','Omgevingstemperatuur','°C',-20,60,.1,'Alleen voor het optionele geconcentreerde thermische packmodel.'],
    ['initialTemp','elo','Packtemperatuur bij start','°C',-20,100,.1,'Geen automatische koppeling met losse celtests. Leeg = omgeving, anders 25 °C.'],
    ['heatCapacity','elo','Thermische packcapaciteit','kJ/K',.1,1000,.1,'Gemeten/gekalibreerde warmtecapaciteit. Activeert thermiek met packspanning en weerstand.'],
    ['cooling','elo','Koelingscoëfficiënt','W/K',0,5000,1,'Qkoeling = h × (Tpack − Tambient). Leeg = adiabatisch, geen koeling.'],
    ['derateStart','elo','Begin thermisch vermogensverlies','°C',0,120,.1,'BMS-/testwaarde; niet afleiden uit de hoogste waargenomen NTC-temperatuur.'],
    ['derateEnd','elo','Temperatuur vermogensuitschakeling','°C',1,150,.1,'Lineaire vermogensafname tussen beide ingevulde drempels.'],
    ['enduranceLaps','elo','Endurance-ronden voor energieprognose','ronden',1,40,1,'Optionele herhaalde-rondeprognose. Leeg = het rondengetal van de track, anders ongeveer 22 km. Rijderswissel is apart optioneel.']
  ].map(([key,group,label,unit,min,max,step,hint])=>({key,group,label,unit,min,max,step,hint,advanced:true}))
];
export const CURVES=[
  {key:'aeroMap',group:'aero',label:'Aero-snelheidskaart',headers:['speed_kmh','downforce_n','drag_n'],hint:'CSV in oplopende km/u. Krachten op referentiedichtheid 1,225 kg/m³; heeft voorrang op referentiekrachten en ClA/CdA. Buiten bereik schaalt de dichtstbijzijnde rij met v².'},
  {key:'powerCurve',group:'elo',label:'Wielvermogenscurve',headers:['speed_kmh','power_kw'],hint:'CSV, som van mechanisch vermogen aan de wielen. Wordt bovendien begrensd door het maximale wielvermogen en het pack.'},
  {key:'torqueCurve',group:'elo',label:'Motorkoppelcurve',headers:['rpm','torque_nm'],hint:'CSV, som motorkoppel vóór reductie. Vereist wielstraal en reductie; transmissierendement wordt toegepast.'}
];
export function parseCurve(text,definition){
  if(!text?.trim())return null;
  if(text.length>20000)throw new Error('Gebruik maximaal 20 kB curve-data.');
  const rows=text.trim().split(/\r?\n/).filter(s=>s.trim());const delim=rows[0].includes(';')?';':',';
  const header=rows.shift().split(delim).map(s=>s.trim().toLowerCase());
  if(header.join(',')!==definition.headers.join(','))throw new Error('Verwachte kolommen: '+definition.headers.join(','));
  if(rows.length<2||rows.length>200)throw new Error('Gebruik 2 tot 200 curvepunten.');
  let prev=-Infinity;
  return rows.map(line=>{const parts=line.split(delim).map(s=>s.trim());const nums=parts.map(Number);if(parts.length!==header.length||parts.some(s=>!s)||nums.some(n=>!Number.isFinite(n)||n<0)||nums[0]<=prev)throw new Error('Curvepunten moeten eindig, positief en strikt oplopend in de eerste kolom zijn.');prev=nums[0];return nums;});
}
export const BASELINE = {
  name:'Basis · FS 270',mode:'basic',curves:{},sourceDetails:{},periods:{},
  values:{mass:270,driverMass:75,frontWeight:51,mu:1.65,maxSpeed:120,powerKw:60,driveForce:3200,downforce60:207,drag60:89,aeroBalance:null,density:null,cl:2.448,cd:1.054,rolling:null,brakeG:null,efficiency:null,regenKw:null,batteryKwh:null,auxKw:null,drive:'rwd'},
  sources:{mass:'provided',driverMass:'fictional',frontWeight:'assumption',mu:'fictional',maxSpeed:'fictional',powerKw:'fictional',driveForce:'fictional',downforce60:'cfd',drag60:'cfd',cl:'cfd',cd:'cfd',drive:'assumption'},
  notes:'Autogewicht: 270 kg. Gewichtsverdeling 51% voor / 49% achter is onzeker. Aero uit de aangeleverde analyse bij 60 km/u (iteratie 26138). Overige verplichte startwaarden zijn verzonnen en moeten worden vervangen door teamdata.'
};
for(const f of FIELDS)if(!Object.hasOwn(BASELINE.values,f.key))BASELINE.values[f.key]=null;
export function clone(v){return JSON.parse(JSON.stringify(v));}
export function validateSetup(setup){
  if(!setup || typeof setup!=='object' || !setup.values || typeof setup.values!=='object')return [{key:'setup',message:'Ongeldig setupbestand.'}];
  const errors=[];
  for(const f of FIELDS){if(f.advanced&&setup.mode!=='advanced')continue;const v=setup.values[f.key];const empty=v===null||v===undefined||v==='';if(empty){if(f.required)errors.push({key:f.key,message:`${f.label} is verplicht.`});continue;}if(typeof v!=='number'||!Number.isFinite(v)||v<f.min||v>f.max||(f.key==='enduranceLaps'&&!Number.isInteger(v)))errors.push({key:f.key,message:`${f.label}: vul een ${f.key==='enduranceLaps'?'geheel ':''}getal tussen ${f.min} en ${f.max} in.`});}
  if(setup.mode==='advanced'){
    for(const c of CURVES)try{parseCurve(setup.curves?.[c.key],c);}catch(e){errors.push({key:c.key,message:c.label+': '+e.message});}
    const v=setup.values;
    if(v.tyreGripGain>0&&!(v.tyreWarmupDistance>0))errors.push({key:'tyreWarmupDistance',message:'Vul de opwarmafstand in bij een gripstijging.'});
    if(v.tyreWarmupDistance>0&&v.tyreGripGain==null)errors.push({key:'tyreGripGain',message:'Vul Δμ in of maak de opwarmafstand leeg.'});
    if(v.mu+(v.tyreGripGain??0)>3||(v.muLong??v.mu)+(v.tyreGripGain??0)>3)errors.push({key:'tyreGripGain',message:'Warme grip mag niet boven μ=3 komen.'});
    if(v.derateStart!=null&&v.derateEnd!=null&&v.derateEnd<=v.derateStart)errors.push({key:'derateEnd',message:'Uitschakeltemperatuur moet boven het begin van derating liggen.'});
    if(v.emptyVoltage!=null&&v.packVoltage!=null&&v.emptyVoltage>=v.packVoltage)errors.push({key:'emptyVoltage',message:'Spanning bij 0% SOC moet lager zijn dan de startspanning.'});
  }
  if(!['rwd','fwd','awd'].includes(setup.values.drive))errors.push({key:'drive',message:'Kies een geldige aandrijving.'});
  if(typeof setup.name!=='string'||!setup.name.trim()||setup.name.length>100)errors.push({key:'name',message:'Geef de setup een naam van maximaal 100 tekens.'});
  return errors;
}
export function sanitizeSetup(input){
  const values={}; const sources={};
  for(const f of FIELDS){values[f.key]=input?.values?.[f.key]??null;sources[f.key]=Object.hasOwn(SOURCE_LABELS,input?.sources?.[f.key])?input.sources[f.key]:'manual';}
  values.drive=input?.values?.drive??'rwd';sources.drive=Object.hasOwn(SOURCE_LABELS,input?.sources?.drive)?input.sources.drive:'manual';
  const curves={};for(const c of CURVES)curves[c.key]=String(input?.curves?.[c.key]??'').slice(0,20001);
  const sourceDetails={};for(const f of [...FIELDS,{key:'drive'}]){const d=input?.sourceDetails?.[f.key];if(d&&typeof d==='object')sourceDetails[f.key]={season:String(d.season??'').slice(0,40),file:String(d.file??'').slice(0,200),detail:String(d.detail??'').slice(0,1000)};}
  const periods={};for(const key of ['elo','aero','mech'])if(input?.periods?.[key])periods[key]=String(input.periods[key]).slice(0,40);
  const c=input?.configuration;const configuration=c&&typeof c==='object'?{kind:['season-old','season-new','season-planned','car-24'].includes(c.kind)?c.kind:'custom',season:String(c.season??'').slice(0,40),description:String(c.description??'').slice(0,1000),hardware:String(c.hardware??'').slice(0,1000),testCurrent:[40,130].includes(c.testCurrent)?c.testCurrent:null}:null;
  return {name:String(input?.name??'Geïmporteerde setup').slice(0,100),mode:input?.mode==='advanced'?'advanced':'basic',curves,sourceDetails,periods,values,sources,notes:String(input?.notes??'').slice(0,4000),...(configuration?{configuration}:{})};
}
export function aeroCoefficients(values){
  const area=values.aeroArea;
  const valid=Number.isFinite(area)&&area>0;
  return {cl:valid&&Number.isFinite(values.clA)?values.clA/area:null,cd:valid&&Number.isFinite(values.cdA)?values.cdA/area:null};
}
// Keep the legacy downforce60/drag60 storage keys for existing JSON exports.
export function referenceAero(values){
  const speed=values.aeroRefSpeed??60;
  const q=.5*1.225*(speed/3.6)**2;
  return {speed,down:Number.isFinite(values.clA)?q*values.clA:values.downforce60??0,drag:Number.isFinite(values.cdA)?q*values.cdA:values.drag60??0};
}
export function effectiveValues(setup){
  const v={...setup.values};const fallbacks=[];
  for(const f of FIELDS){if(f.advanced&&setup.mode!=='advanced'){v[f.key]=null;continue;}if(v[f.key]===null||v[f.key]===undefined||v[f.key]===''){v[f.key]=f.key==='aeroBalance'?v.frontWeight:f.fallback??null;if(v[f.key]!==null)fallbacks.push({key:f.key,label:f.label,value:v[f.key],unit:f.unit});}}
  const coefficients=aeroCoefficients(v);for(const key of ['cl','cd'])if(coefficients[key]!=null)v[key]=coefficients[key];
  return {values:v,fallbacks};
}
