import {prepareTrack} from './sim.js';

export function resolveTrackCalibration(track,stored){
 const lengthRevision=track.lengthRevision??1;
 const revised=(stored?.lengthRevision??1)<lengthRevision;
 const valid=Number.isFinite(stored?.lengthMeters)&&stored.lengthMeters>=100&&stored.lengthMeters<=3000;
 return {lengthMeters:!revised&&valid?stored.lengthMeters:track.defaultLengthMeters,reverse:stored?.reverse===true,lengthRevision};
}

// Calibrate from the original point set every time; repeated edits never compound scale errors.
export function calibrateImageTrack(points,{lengthMeters,reverse=false}={}){
 if(!Number.isFinite(lengthMeters)||lengthMeters<100||lengthMeters>3000)throw new Error('Vul een rondelengte tussen100 en3000 m in.');
 const base=prepareTrack(points);const factor=lengthMeters/base.length;
 const scaled=points.map(p=>({x:p.x*factor,y:p.y*factor}));
 if(reverse)scaled.splice(1,scaled.length-1,...scaled.slice(1).reverse());
 return {...prepareTrack(scaled),event:'endurance'};
}
