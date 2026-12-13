import {readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';

// Reviewed pixel anchors on the supplied route, not on the venue fence or satellite road edges.
// No cone positions, slaloms, banking or height data are invented between the anchors.
const definitions=[{
 id:'fsg-endurance-germany',title:'FS Germany 2025 · Endurance',year:2025,
 mapFile:'fsg-2026-user-map.png',imageSize:[697,892],length:1220,lengthRevision:3,lengthSource:'provided',
 venue:'Hockenheimring',scaleBasis:'Rondelengte1.220 m opgegeven door de gebruiker. De middenlijn is uniform geschaald; lokale bochtstralen en kegelposities zijn niet ingemeten.',
 scaleSource:null,
 description:'Middenlijn nagetekend uit jouw FSG-kaart, jaar2025 volgens jouw nieuwste opgave. Sling Shot, The Jump, Horse Shoe, Broken Dreams, Wings, Halfway, Pendulum, Lost Chain en Nordkurve zijn gevolgd. Geen oude GitHub-layout meer. Rondelengte1.220 m volgens jouw opgave; lokale vorm blijft een kaartreconstructie.',
 anchors:[
 [500,855],[478,860],[454,858],[440,850],[427,832],[411,821],[385,805],[363,792],[345,777],[332,762],[327,750],[330,731],[333,714],[328,693],[310,671],[290,649],[271,626],[252,600],[234,574],[220,551],[215,538],[216,521],[220,502],[216,482],[202,451],[187,420],[176,394],[171,378],[174,358],[184,337],[195,319],[203,313],[210,322],[213,340],[218,365],[231,397],[245,432],[260,466],[273,494],[282,510],[297,518],[312,530],[322,546],[327,565],[338,580],[357,588],[365,601],[364,618],[368,630],[379,634],[397,626],[416,615],[437,601],[454,585],[466,567],[466,555],[452,546],[433,535],[414,519],[397,500],[380,474],[362,444],[345,416],[333,393],[327,373],[326,357],[333,341],[347,330],[368,325],[388,326],[407,335],[422,350],[429,366],[432,382],[428,408],[427,422],[432,437],[445,447],[465,450],[486,447],[505,441],[518,430],[524,415],[522,398],[512,376],[498,350],[485,327],[472,302],[461,278],[450,259],[435,249],[415,246],[390,248],[365,253],[344,262],[326,273],[314,276],[309,269],[312,257],[322,237],[334,215],[353,198],[374,183],[393,178],[410,180],[434,187],[451,190],[467,183],[475,173],[477,162],[470,146],[459,126],[446,116],[432,113],[410,116],[387,122],[364,130],[345,140],[326,156],[307,171],[290,178],[276,178],[261,170],[250,159],[244,144],[244,128],[250,114],[263,103],[280,95],[304,88],[336,80],[372,72],[410,64],[447,57],[480,51],[503,48],[518,53],[525,63],[522,79],[520,94],[525,113],[538,144],[550,174],[557,191],[552,208],[544,222],[547,232],[563,240],[578,249],[587,263],[594,280],[598,308],[603,341],[606,375],[607,402],[600,421],[583,434],[573,447],[559,470],[546,493],[534,516],[527,537],[530,551],[541,565],[550,583],[554,602],[550,620],[540,632],[525,638],[509,639],[493,633],[476,627],[462,627],[446,635],[428,649],[410,663],[398,675],[394,685],[400,697],[413,712],[429,730],[447,750],[466,771],[485,791],[503,811],[519,831],[524,843],[515,851]
 ]
},{
 id:'fss-endurance-spain',title:'FS Spain · Endurance',year:null,
 mapFile:'fss-user-map.png',imageSize:[622,380],length:1220,lengthRevision:2,lengthSource:'provided',
 venue:'Circuit de Barcelona-Catalunya · Montmeló',scaleBasis:'Rondelengte1.220 m opgegeven door de gebruiker. De route is uniform geschaald; lokale geometrie en jaargang zijn niet ingemeten.',scaleSource:null,widthMeters:[3,4],
 description:'De witte route uit jouw Spain-foto, op1.220 m geschaald volgens jouw nieuwste opgave. Montmeló, Circuit de Barcelona-Catalunya; opgegeven baanbreedte3–4 m. Jaargang, kegels, precieze bochtstralen, rijrichting en hoogteprofiel zijn niet gemeten.',
 anchors:[
 [86,360],[80,360],[77,355],[80,346],[94,335],[113,322],[130,310],[145,300],[160,291],[174,286],[185,279],[195,270],[210,268],[228,269],[247,274],[263,281],[270,289],[275,300],[289,308],[307,314],[326,316],[343,313],[358,307],[362,302],[363,294],[372,280],[386,260],[400,241],[413,220],[422,202],[426,188],[422,174],[415,161],[405,148],[394,141],[377,135],[362,128],[354,119],[347,114],[335,113],[324,114],[317,109],[317,103],[325,95],[343,84],[359,72],[376,57],[391,40],[401,29],[407,29],[414,35],[415,47],[413,67],[412,86],[415,99],[423,106],[432,107],[443,103],[453,96],[461,90],[467,92],[474,97],[481,95],[490,89],[500,87],[506,90],[505,98],[499,111],[491,117],[483,121],[474,132],[465,145],[454,160],[451,174],[440,189],[429,206],[421,223],[418,237],[408,251],[395,270],[383,289],[371,308],[359,329],[348,344],[340,349],[330,351],[314,347],[296,341],[282,333],[267,321],[250,306],[235,297],[220,292],[207,289],[195,290],[184,298],[175,301],[163,304],[151,313],[139,323],[126,335],[110,345],[96,354]
 ]
}];

function smooth(anchors){
 const points=[];
 for(let i=0;i<anchors.length;i++){
  const [a,b,c,d]=[-1,0,1,2].map(j=>anchors[(i+j+anchors.length)%anchors.length]);
  const n=Math.max(8,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/.7));
  for(let j=0;j<n;j++){const t=j/n;const xy=[0,1].map(k=>.5*((2*b[k])+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(-a[k]+3*b[k]-3*c[k]+d[k])*t*t*t));points.push({x:xy[0],y:xy[1]});}
 }
 return points;
}
const directory=new URL('../dist/data/tracks/',import.meta.url);
await mkdir(new URL('maps/',directory),{recursive:true});
const original=JSON.parse(await readFile(new URL('endurance-sources.json',directory),'utf8'));
const preserved=original.filter(t=>!definitions.some(d=>d.id===t.id));
const generated=[];
for(const d of definitions){
 const bytes=await readFile(new URL('maps/'+d.mapFile,directory));
 const smoothPixels=smooth(d.anchors);const pxLength=smoothPixels.reduce((sum,p,i)=>sum+Math.hypot(p.x-smoothPixels[(i+1)%smoothPixels.length].x,p.y-smoothPixels[(i+1)%smoothPixels.length].y),0);const scale=d.length/pxLength;
 const points=smoothPixels.map(p=>({x:(p.x-d.anchors[0][0])*scale,y:(d.anchors[0][1]-p.y)*scale}));
 await writeFile(new URL(d.id+'.csv',directory),'x,y\n'+points.map(p=>`${p.x.toFixed(7)},${p.y.toFixed(7)}`).join('\n')+'\n');
 const trace={version:1,imageFile:'maps/'+d.mapFile,imageSize:d.imageSize,imageSha256:createHash('sha256').update(bytes).digest('hex'),anchorsPixels:d.anchors,interpolation:'Gesloten Catmull-Rom door handmatig beoordeelde routepunten, maximaal0,7 pixel tussen monsters. Eén uniforme schaal; geen perspectiefcorrectie of geoptimaliseerde racelijn.',pixelsPerimeter:pxLength,metersPerPixel:scale,defaultLengthMeters:d.length,lengthRevision:d.lengthRevision??1,lengthSource:d.lengthSource??'approximate',scaleBasis:d.scaleBasis,scaleVerified:false,directionVerified:false,startFinishVerified:false,elevationModeled:false,bankingModeled:false,conePositionsKnown:false};
 await writeFile(new URL(d.id+'-trace.json',directory),JSON.stringify(trace,null,2)+'\n');
 generated.push({id:d.id,title:d.title,file:'data/tracks/'+d.id+'.csv',closed:true,source:'./data/tracks/maps/'+d.mapFile,traceFile:'data/tracks/'+d.id+'-trace.json',kind:'Door team aangeleverde kaart',event:'Formula Student '+(d.year?'Germany':'Spain'),year:d.year,yearBasis:d.year?'2025 volgens nieuwste gebruikersopgave; vervangt de eerdere aanduiding2026.':'Niet bevestigd.',driverless:false,venue:d.venue,description:d.description,quality:d.lengthSource==='provided'?'Kaartreconstructie · rondelengte volgens team':'Kaartreconstructie · schaal indicatief',lengthMetersDerived:d.length,sourceLengthMeters:d.lengthSource==='provided'?d.length:null,pointCount:points.length,imageTrace:true,defaultLengthMeters:d.length,lengthRevision:d.lengthRevision??1,lengthSource:d.lengthSource??'approximate',scaleVerified:false,scaleBasis:d.scaleBasis,scaleSource:d.scaleSource,widthMeters:d.widthMeters??null,directionVerified:false,startFinishVerified:false,conversion:trace.interpolation,limitations:[d.lengthSource==='provided'?'Totale rondelengte volgens gebruiker; nog geen ingemeten cone-middenlijn.':'Geen exacte eventlengte of ingemeten cone-middenlijn.','Rijrichting en start/finish ontbreken; marker is een vergelijkingsreferentie.','Bochtdetails/slaloms en lokale baanbreedte zijn niet ingemeten.','Plat2D-model zonder gemeten hoogte, helling of banking; satellietperspectief kan lokale vorm vervormen.']});
}
await writeFile(new URL('endurance-sources.json',directory),JSON.stringify([...generated,...preserved],null,2)+'\n');
await rm(new URL('fsg-endurance-germany-segments.json',directory),{force:true});
console.log(generated.map(g=>`${g.title}: ${g.pointCount} punten, ${g.defaultLengthMeters} m indicatief`).join('\n'));
