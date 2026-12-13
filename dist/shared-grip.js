export const COMMON_GRIP={mu:1.01,muLong:0.90};
export function commonGripInput(key){
 return {key,value:COMMON_GRIP[key],source:'assumption',season:'gemeenschappelijk',file:'Gemeenschappelijke grip · gebruikerskeuze',detail:key==='mu'?'Zijwaartse μ1,01 voor alle auto’s op verzoek van de gebruiker. Dezelfde gekozen vergelijkingsconditie, geen bandenmeting.':'Longitudinale μ0,90 voor remmen en accelereren voor alle auto’s, ook bij gecombineerd bochtenwerk. Gekozen vergelijkingsconditie, geen gemeten rem-/tractiegrip.'};
}
export function applyCommonGrip(setup){
 setup.sourceDetails??={};
 for(const key of Object.keys(COMMON_GRIP)){const e=commonGripInput(key);setup.values[key]=e.value;setup.sources[key]=e.source;setup.sourceDetails[key]={season:e.season,file:e.file,detail:e.detail};}
 return setup;
}
