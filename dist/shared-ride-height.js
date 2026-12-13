export const COMMON_RIDE_HEIGHT=50.1;
export function commonRideHeightInput(){
 return {key:'rideHeight',value:COMMON_RIDE_HEIGHT,source:'provided',season:'gemeenschappelijk',file:'Rijhoogte · gebruikersopgave',detail:'50,1 mm voor alle auto’s volgens de gebruiker. Meetpunt, voor-/achteras en belastingstoestand zijn niet gespecificeerd. Dit is chassisrijhoogte, geen zwaartepunthoogte. Zonder aero-rijhoogtekaart wordt hieruit geen verandering in krachten of rondetijd afgeleid.'};
}
export function applyCommonRideHeight(setup){
 const e=commonRideHeightInput();setup.sourceDetails??={};setup.values.rideHeight=e.value;setup.sources.rideHeight=e.source;setup.sourceDetails.rideHeight={season:e.season,file:e.file,detail:e.detail};return setup;
}
