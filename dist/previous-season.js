import {clone,sanitizeSetup} from './model.js';

// These are reference observations, never certified hardware limits.
export function createHistoricalSetup(base,audit){
  const setup=sanitizeSetup(clone(base));
  setup.name='Elo 2025 + aero 2026';setup.mode='advanced';
  setup.periods={elo:'2025',aero:'2026'};
  const allowed=new Set(['busVoltage','initialTemp']);
  for(const input of audit.recommendedInputs??[]){
    if(!allowed.has(input.key)||typeof input.value!=='number'||!Number.isFinite(input.value))continue;
    setup.values[input.key]=input.value;setup.sources[input.key]='derived';
    setup.sourceDetails[input.key]={season:'2025',file:String(input.sourceFile??''),detail:String(input.method??'')+' '+String(input.caveat??'')};
  }
  setup.sourceDetails.downforce60={season:'2026',file:'aero-analysis.png',detail:'Aangeleverde CFD, 207 N bij 60 km/u. Huidig seizoen volgens gebruiker.'};
  setup.sourceDetails.drag60={season:'2026',file:'aero-analysis.png',detail:'Aangeleverde CFD, 89 N bij 60 km/u. Huidig seizoen volgens gebruiker.'};
  setup.notes+='\nElo-referentie uit testritdashboards van 24 oktober 2025; aero uit seizoen 2026. Deze combinatie is expliciet door de gebruiker gevraagd. De klemspanningsmediaan en begin-temperatuurreferentie vormen een vergelijkingsscenario, geen replay van één gemeten startmoment. Geen accucapaciteit, stroomlimiet, vermogen, rendement of packweerstand uit deze logs afgeleid. Overige verzonnen startwaarden blijven als zodanig gemarkeerd.';
  return setup;
}
