import {CAR_NAMES} from './display-order.js';
import {applyCommonRideHeight} from './shared-ride-height.js';
import {sanitizeSetup} from './model.js';
import {applyCommonGrip} from './shared-grip.js';
import {applyCommonEfficiency} from './shared-efficiency.js';
import {applyCommonDriver,COMMON_DRIVER_MASS} from './shared-driver.js';

export const CAR24_ID='car-24-v1';
const FILE='Lap time simulations/Openlap/a__Cars/Car.xlsx';
const HASH='c436e06631b666eabf91381301012ce724e58147fedf7217c72fefba01ae2e9c';
const PERIOD='24 · oud lapsimmodel';
export function createCar24(){
 const s=sanitizeSetup({name:CAR_NAMES['car-24'],mode:'advanced',values:{drive:'rwd'},periods:{mech:PERIOD,aero:PERIOD,elo:PERIOD},configuration:{kind:'car-24',season:PERIOD,description:'Historisch voertuigmodel uit de map Lap time simulations. Naam 2024 auto sim op verzoek; de map bewijst geen werkelijk racejaar of gemeten auto. Eigen oude aero en aandrijving, zonder nieuwe CFD of Testing Data.',hardware:'Geen bevestigd fysiek motor-/invertertype in dit model. Koppelcurve 30 Nm tot4300 rpm; geen BAMOCAR- of DTI-hardwarelimieten afgeleid.'}});
 const put=(key,value,cells,detail,source='legacy')=>{s.values[key]=value;s.sources[key]=source;s.sourceDetails[key]={season:PERIOD,file:FILE,detail:cells+' · '+detail};};
 put('mass',367-COMMON_DRIVER_MASS,'Info!C4','Modeltotaal367 kg behouden door de gemeenschappelijke rijder75 kg apart te zetten:292+75=367 kg. Deze splitsing is een modelkeuze, geen gemeten chassisgewicht.','assumption');
 put('frontWeight',60,'Info!C5','60% statisch voor uit het oude model.');
 put('wheelbase',1.55,'Info!C6','1550 mm /1000.');
 put('cl',1.77,'Info!C8','Bron −1,77: neerwaartse lift hier als positieve downforcecoëfficiënt.');
 put('cd',.85,'Info!C9','Bron −0,85 volgens de oude tekenconventie; positieve luchtweerstand in deze simulator.');
 put('aeroRefSpeed',60,'Modelreferentie','Krachten hierboven zijn berekend bij60 km/u.');
 put('aeroBalance',60,'Info!C12','60% voor uit het oude aeromodel.');
 put('density',1.225,'Info!C14','Luchtdichtheid uit het oude model.');
 const q=.5*1.225*(60/3.6)**2*1.13;
 put('downforce60',q*1.77,'Info!C8,C10,C13,C14','½ρv²ACl, v=60 km/u, A=1,13 m², schaalfactor1. Geen huidige CFD.');
 put('drag60',q*.85,'Info!C9,C11,C13,C14','½ρv²ACd bij60 km/u, schaalfactor1.');
 put('wheelRadius',.265,'Info!C23','265 mm /1000; oude modelstraal, geen actuele dynamische meting.');
 put('rolling',.001,'Info!C24','Bron −0,001 als positieve rolweerstand ingevoerd.');
 put('mu',1.8*.8,'Info!C22,C28','Laterale modelgrip1,8 × gripfactor0,8. Geen bandenmeting.');
 put('muLong',1.6*.8,'Info!C22,C25','Longitudinale modelgrip1,6 × gripfactor0,8.');
 put('tyreReferenceLoad',85*9.80665,'Info!C26,C29','Referentiemassa85 kg per band omgerekend naar N. Lineaire oude lastgevoeligheid is geen exponent en blijft ongemapt.');
 const eta=.95**3,ratio=3.5,torque=30,rpm=4300;
 put('gearRatio',ratio,'Info!C41:C44','1 ×3,5 ×1 =3,5. Geen schakeltijden toegevoegd.');
 put('gearEfficiency',100*eta,'Info!C38:C40','Drie rendementen0,95 vermenigvuldigd.');
 put('efficiency',100*.94*eta,'Info!C34,C38:C40','Oude thermische modelparameter0,94 × transmissierendement als equivalente energierendementsaanname. Geen gemeten elektrische efficiëntie.','assumption');
 put('motorTorque',torque,'Torque Curve!A2:B9','30 Nm op alle8 opgegeven curvepunten.');
 put('maxRpm',rpm,'Torque Curve!A9','Eindpunt van de modelcurve, geen bewezen hardwarelimiet.');
 put('maxSpeed',rpm/ratio*2*Math.PI*.265/60*3.6,'Info!C23,C41:C44; Torque Curve!A9','Geometrische bovengrens uit modeltoerental, reductie en wielstraal.');
 put('driveForce',torque*ratio*eta/.265,'Torque Curve!B2:B9; Info!C23,C38:C44','Koppel × reductie × transmissierendement / wielstraal.');
 put('powerKw',torque*rpm*2*Math.PI/60*eta/1000,'Torque Curve!A9:B9; Info!C38:C40','Mechanisch wielvermogen bij het laatste curvepunt.');
 put('regenKw',0,'Modelkeuze','Geen elektrische regeneratie gereconstrueerd uit het oude model.','assumption');
 s.sources.drive='legacy';s.sourceDetails.drive={season:PERIOD,file:FILE,detail:'Info!C36 · RWD.'};
 s.curves.torqueCurve='rpm,torque_nm\n'+[1,1000,2000,2500,2600,3000,4000,4300].map(r=>r+',30').join('\n');
 s.notes='24 car is het historische rekenmodel uit Lap time simulations, geen bevestigde reconstructie van een2024 raceauto. Totaalmassa367 kg, opgesplitst in292 kg auto + dezelfde75 kg rijder. Aero en aandrijfwaarden komen uit Car.xlsx; de grip is op gebruikerskeuze gelijkgezet aan alle andere auto’s. Geen nieuwe CFD, teststroom of inverterdata gebruikt. Brandstof-LHV is geen accucapaciteit. Accucapaciteit, packspanning/-weerstand, thermiek en echte wielvermogensmeting ontbreken. Onbekende aanvullende modellen blijven uit; rendement en geen regeneratie zijn expliciete modelaannames.';
 return sanitizeSetup(applyCommonRideHeight(applyCommonEfficiency(applyCommonGrip(applyCommonDriver(s)))));
}
export function car24Manifest(){
 const setup=createCar24();
 return {version:1,name:setup.name,sourceFile:FILE,sha256:HASH,yearCaveat:setup.configuration.description,setup,unmappedContext:[
  'Oude modelrendement0,94×0,95³ blijft broncontext. De sim gebruikt op gebruikerskeuze85% DC-naar-wielrendement; het koppelafgeleide mechanische wielvermogen verandert daardoor niet.',
  'Oude modelgripμy1,44/μx1,28 blijft broncontext. De simulatie gebruikt de gemeenschappelijke koude gebruikerskeuze1,05/0,95.',
  'Info!C7: stuurverhouding4,9; geen stuurmodel in deze QSS-sim.',
  'Info!C15:C21: remschijf250 mm, blokhoogte25 mm, blokμ0,4,4 zuigers14 mm, hoofdcilinder14 mm, pedaalratio4; zonder pedaalkracht geen remvertraging afgeleid.',
  'Info!C27,C30: lineaire bandlastgevoeligheid0,0001 /N; niet gelijk aan de exponent in deze sim.',
  'Info!C31:C32: bochtstijfheid800 N/deg; geen dynamisch zijslipmodel.',
  'Info!C35: brandstof-LHV1300000 J/kg; geen bruikbare batterijcapaciteit.',
  'Hulpverbruik en niet-onderbouwde thermische/lastoverdrachtmodellen blijven op zichtbare standaardterugval of uit.'
 ]};
}
