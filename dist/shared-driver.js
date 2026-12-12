export const COMMON_DRIVER_MASS=75;
export function applyCommonDriver(setup){
  setup.values.driverMass=COMMON_DRIVER_MASS;setup.sources.driverMass='assumption';setup.sourceDetails??={};
  setup.sourceDetails.driverMass={season:'gemeenschappelijk',file:'Gemeenschappelijke siminvoer',detail:'75 kg als dezelfde rijdermassa voor alle setups, op verzoek van de gebruiker. Dit is een gekozen vergelijkingswaarde, geen rijderweging.'};
  return setup;
}
