export const SOURCE_LABELS = { provided:'Opgegeven', cfd:'CFD', assumption:'Aanname', fictional:'Verzonnen', manual:'Ingevoerd', measured:'Gemeten' };
export const FIELDS = [
  {key:'downforce60',group:'aero',label:'Downforce bij 60 km/u',unit:'N',min:0,max:20000,step:1,fallback:0,hint:'Totale neerwaartse kracht. Leeg = geen downforce.'},
  {key:'drag60',group:'aero',label:'Drag bij 60 km/u',unit:'N',min:0,max:10000,step:1,fallback:0,hint:'Totale luchtweerstand. Leeg = geen luchtweerstand.'},
  {key:'aeroBalance',group:'aero',label:'Aero-balans vooraan',unit:'%',min:1,max:99,step:0.1,fallback:51,hint:'Leeg = dezelfde verdeling als het statische gewicht.'},
  {key:'density',group:'aero',label:'Luchtdichtheid',unit:'kg/m³',min:0.5,max:2,step:0.001,fallback:1.225,hint:'Leeg = 1,225 kg/m³; referentiedichtheid voor de CFD-krachten.'},
  {key:'cl',group:'aero',label:'−Cl (downforce-coëfficiënt)',unit:'',min:0,max:20,step:0.001,hint:'Documentatie van CFD. Krachten hierboven sturen de simulatie.'},
  {key:'cd',group:'aero',label:'Cd (dragcoëfficiënt)',unit:'',min:0,max:10,step:0.001,hint:'Documentatie van CFD; wordt niet dubbel meegerekend.'},
  {key:'mass',group:'mech',label:'Autogewicht zonder rijder',unit:'kg',required:true,min:50,max:1000,step:0.1,hint:'270 kg is je opgegeven autogewicht; rijder wordt apart toegevoegd.'},
  {key:'driverMass',group:'mech',label:'Massa rijder',unit:'kg',required:true,min:0,max:200,step:0.1,hint:'Vul 0 in wanneer de rijder al in het autogewicht zit.'},
  {key:'frontWeight',group:'mech',label:'Gewichtsverdeling vooraan',unit:'%',required:true,min:10,max:90,step:0.1,hint:'Achteraan = 100% − vooraan. Je 51/49 is nog een aanname.'},
  {key:'mu',group:'mech',label:'Bandengrip μ',unit:'',required:true,min:0.2,max:3,step:0.01,hint:'Constante wrijvingscoëfficiënt voor het vereenvoudigde bandenmodel.'},
  {key:'maxSpeed',group:'mech',label:'Snelheidslimiet auto',unit:'km/u',required:true,min:10,max:250,step:1,hint:'Begrenzing door overbrenging, toerental of ingestelde limiter.'},
  {key:'rolling',group:'mech',label:'Rolweerstandscoëfficiënt',unit:'',min:0,max:0.1,step:0.001,fallback:0.015,hint:'Leeg = modelaanname 0,015.'},
  {key:'brakeG',group:'mech',label:'Maximale remvertraging',unit:'g',min:0.2,max:4,step:0.05,hint:'Optionele remsysteemlimiet. Leeg = uitsluitend bandengrip.'},
  {key:'powerKw',group:'elo',label:'Maximaal vermogen aan de wielen',unit:'kW',required:true,min:1,max:200,step:0.5,hint:'Mechanisch wielvermogen; geen elektrisch ingangsvermogen.'},
  {key:'driveForce',group:'elo',label:'Maximale aandrijfkracht',unit:'N',required:true,min:100,max:20000,step:10,hint:'Som aan de aangedreven wielen bij lage snelheid.'},
  {key:'efficiency',group:'elo',label:'Accu-naar-wiel rendement',unit:'%',min:30,max:100,step:0.1,fallback:90,hint:'Leeg = modelaanname 90%; gebruikt voor energie per ronde.'},
  {key:'regenKw',group:'elo',label:'Regeneratie naar de accu',unit:'kW',min:0,max:100,step:0.5,fallback:0,hint:'Leeg = geen regeneratie. Beperkt door het beschikbare remvermogen.'},
  {key:'batteryKwh',group:'elo',label:'Bruikbare accucapaciteit',unit:'kWh',min:0.1,max:30,step:0.1,hint:'Optioneel voor geschat verbruik in % per ronde.'},
  {key:'auxKw',group:'elo',label:'Hulpverbruik',unit:'kW',min:0,max:10,step:0.05,fallback:0,hint:'Pompen, ventilatoren en elektronica. Leeg = 0 kW.'}
];
export const BASELINE = {
  name:'Basis · FS 270',
  values:{mass:270,driverMass:75,frontWeight:51,mu:1.65,maxSpeed:120,powerKw:60,driveForce:3200,downforce60:207,drag60:89,aeroBalance:null,density:null,cl:2.448,cd:1.054,rolling:null,brakeG:null,efficiency:null,regenKw:null,batteryKwh:null,auxKw:null,drive:'rwd'},
  sources:{mass:'provided',driverMass:'fictional',frontWeight:'assumption',mu:'fictional',maxSpeed:'fictional',powerKw:'fictional',driveForce:'fictional',downforce60:'cfd',drag60:'cfd',cl:'cfd',cd:'cfd',drive:'assumption'},
  notes:'Autogewicht: 270 kg. Gewichtsverdeling 51% voor / 49% achter is onzeker. Aero uit de aangeleverde analyse bij 60 km/u (iteratie 26138). Overige verplichte startwaarden zijn verzonnen en moeten worden vervangen door teamdata.'
};
export function clone(v){return JSON.parse(JSON.stringify(v));}
export function validateSetup(setup){
  if(!setup || typeof setup!=='object' || !setup.values || typeof setup.values!=='object')return [{key:'setup',message:'Ongeldig setupbestand.'}];
  const errors=[];
  for(const f of FIELDS){const v=setup.values[f.key];const empty=v===null||v===undefined||v==='';if(empty){if(f.required)errors.push({key:f.key,message:`${f.label} is verplicht.`});continue;}if(typeof v!=='number'||!Number.isFinite(v)||v<f.min||v>f.max)errors.push({key:f.key,message:`${f.label}: vul een getal tussen ${f.min} en ${f.max} in.`});}
  if(!['rwd','fwd','awd'].includes(setup.values.drive))errors.push({key:'drive',message:'Kies een geldige aandrijving.'});
  if(typeof setup.name!=='string'||!setup.name.trim()||setup.name.length>100)errors.push({key:'name',message:'Geef de setup een naam van maximaal 100 tekens.'});
  return errors;
}
export function sanitizeSetup(input){
  const values={}; const sources={};
  for(const f of FIELDS){values[f.key]=input?.values?.[f.key]??null;sources[f.key]=Object.hasOwn(SOURCE_LABELS,input?.sources?.[f.key])?input.sources[f.key]:'manual';}
  values.drive=input?.values?.drive??'rwd';sources.drive=Object.hasOwn(SOURCE_LABELS,input?.sources?.drive)?input.sources.drive:'manual';
  return {name:String(input?.name??'Geïmporteerde setup').slice(0,100),values,sources,notes:String(input?.notes??'').slice(0,4000)};
}
export function effectiveValues(setup){
  const v={...setup.values};const fallbacks=[];
  for(const f of FIELDS){if(v[f.key]===null||v[f.key]===undefined||v[f.key]===''){v[f.key]=f.key==='aeroBalance'?v.frontWeight:f.fallback??null;if(v[f.key]!==null)fallbacks.push({key:f.key,label:f.label,value:v[f.key],unit:f.unit});}}
  return {values:v,fallbacks};
}
