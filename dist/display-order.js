export const CAR_NAMES={
 'car-24':'2024 auto sim',
 'season-old':'2026 auto',
 'season-new':'2026-2027 progressie auto',
 'season-planned':'2027 geplande auto'
};
const kinds=['car-24','season-old','season-new','season-planned'];
const aliases={
 'car-24':['24 car'],
 'season-old':['FS 2025/2026 · pre','FS 2025/2026 · volledige auto'],
 'season-new':['FS 2026/2027 · updated auto'],
 'season-planned':['FS 2026/2027 · Planned']
};
const collator=new Intl.Collator('nl-BE',{numeric:true,sensitivity:'base'});
export function renameDefaultCar(car){
 const kind=car.configuration?.kind;
 if(aliases[kind]?.includes(car.name))car.name=CAR_NAMES[kind];
 return car;
}
export function sortCars(cars){
 const rank=car=>{const i=kinds.indexOf(car.configuration?.kind);return i<0?Infinity:i;};
 return [...cars].sort((a,b)=>(rank(a)-rank(b))||collator.compare(a.name,b.name));
}
export function compareTracks(a,b){
 const rank=t=>t.event==='acceleration'?0:t.event==='skidpad'?1:t.driverless===true?3:t.event==='endurance'?2:4;
 return rank(a)-rank(b)||collator.compare(a.name,b.name);
}
