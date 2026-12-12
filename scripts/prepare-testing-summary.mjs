import {readFile,writeFile} from 'node:fs/promises';
const source=process.argv[2];if(!source)throw new Error('Geef het beoordeelde current-testing-audit.json pad op.');
const d=JSON.parse(await readFile(source,'utf8'));
const names=['inverter_vdc_bus','inverter_dc_current','inverter_ac_current','inverter_speed_actual','inverter_t_motor','inverter_t_igbt','inverter_max_dc_current','inverter_available_max_dc_current','inverter_max_ac_current','inverter_min_dc_current','ts_current','ams_temperature'];
const select=o=>Object.fromEntries(names.filter(k=>Object.hasOwn(o??{},k)).map(k=>[k,o[k]]));
const result={schemaVersion:1,sourceYearLabel:d.sourceYearLabel,rtcCaveat:d.rtcCaveat,dbc:d.dbc,decoder:d.decoder,uniqueRawFrames:d.uniqueRawFrames,calculatedVehicleSpeed:d.calculatedVehicleSpeed,definitions:select(d.signalDefinitions),aggregateSignals:select(d.aggregateSignals),caveats:d.caveats,files:d.files.map(f=>({file:f.file,sha256:f.sha256,format:f.format,duplicateOf:f.duplicateOf,frames:f.frames,positiveElapsedSeconds:f.positiveElapsedSeconds,gapCount:f.gapCount,maxGapMs:f.maxGapMs,signals:select(f.signals),inverterDcPowerPaired:f.inverterDcPowerPaired,sampledTelemetry1s:(f.sampledTelemetry1s??[]).map(row=>({epoch:row.epoch,ms:row.ms,...select(row)}))}))};
await writeFile('dist/data/current-testing.json',JSON.stringify(result,null,2)+'\n');
console.log(`Geselecteerde testkanalen gebundeld; ${result.files.length} bestanden, geen ruwe CAN of toegangsgegevens.`);
