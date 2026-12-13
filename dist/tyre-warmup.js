// Distance-based sensitivity scenario; no inferred tyre temperature or universal compound data.
export function tyreGrip(values,mode,distance=0){
 const active=mode==='advanced'&&values.tyreGripGain>0&&values.tyreWarmupDistance>0;
 const gain=active?values.tyreGripGain*Math.min(1,Math.max(0,distance)/values.tyreWarmupDistance):0;
 return {mu:values.mu+gain,muLong:(values.muLong??values.mu)+gain,gain,active};
}
