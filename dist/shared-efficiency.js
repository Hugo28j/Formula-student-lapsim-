export const COMMON_EFFICIENCY=85;
export function commonEfficiencyInput(){
 return {key:'efficiency',value:COMMON_EFFICIENCY,source:'assumption',season:'gemeenschappelijk',file:'Gemeenschappelijk rendement · gebruikerskeuze',detail:'85% van elektrisch DC-ingangsvermogen naar de wielen voor alle auto’s op gebruikerskeuze. Geen rendementsmeting. Mechanisch transmissierendement voor koppelomrekening blijft een afzonderlijke invoer; pack-I²R-verlies wordt apart berekend als de nodige data bekend is.'};
}
export function applyCommonEfficiency(setup,{recalculatePower=false}={}){
 const e=commonEfficiencyInput(),v=setup.values,previousEfficiency=v.efficiency;
 setup.sourceDetails??={};v.efficiency=e.value;setup.sources.efficiency=e.source;setup.sourceDetails.efficiency={season:e.season,file:e.file,detail:e.detail};
 // Recalculate electrically derived scenario ceilings. Independently entered/measured
 // mechanical power, and the historical torque×rpm model, stay independent of this choice.
 const previous=setup.sourceDetails.powerKw;
 const linked=['season-old','season-new','season-planned'].includes(setup.configuration?.kind)||String(previous?.detail??'').includes('kW DC');
 if(recalculatePower&&previousEfficiency!==e.value&&linked&&setup.sources.powerKw==='assumption'&&Number.isFinite(v.busVoltage)&&Number.isFinite(v.maxCurrent)){
  const dc=Math.min(v.dcPowerKw??Infinity,v.busVoltage*v.maxCurrent/1000);
  v.powerKw=dc*e.value/100;
  setup.sourceDetails.powerKw={season:setup.configuration?.season??previous?.season??'modelaanname',file:'Afleiding uit gekozen configuratie',detail:`min(${v.dcPowerKw??'onbegrensd'} kW DC, ${v.maxCurrent} A × ${v.busVoltage} V) × gekozen ${e.value}% = ${v.powerKw} kW wielplafond. Geen gemeten wielvermogen.`};
 }
 return setup;
}
