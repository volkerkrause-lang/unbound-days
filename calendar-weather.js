import {addDays,formatDate,monday} from './calendar.js?v=0.4.490';

// Natural Earth 1:50m populated places, v5.1.2 (public domain).
// Approximate display names only. GPS coordinates never go to a geocoder.
const cityIndexUrl=new URL('./data/weather-cities.json?v=1',import.meta.url);
let cities;
const loadCities=()=>cities??=fetch(cityIndexUrl).then(r=>{if(!r.ok)throw Error('Place names unavailable');return r.json();}).catch(()=>{cities=null;return [];});
export function nearbyWeatherName(lat,lon,places){
 if(!Number.isFinite(lat)||!Number.isFinite(lon))return 'Local forecast';
 let nearest=null;
 const longitudeScale=Math.cos(lat*Math.PI/180);
 for(const [name,y,x,population] of places){
  const dx=((lon-x+540)%360-180)*longitudeScale;
  const distance=Math.hypot(lat-y,dx)*111.2;
  // Limit the label to nearby places even where the city index is sparse.
  if(distance<=32&&(!nearest||distance<nearest.distance))nearest={name,distance,population};
 }
 if(!nearest)return 'Local forecast';
 const cityRadius=nearest.population>=5000000?24:nearest.population>=800000?12:7;
 return nearest.distance<=cityRadius?nearest.name:'Near '+nearest.name;
}
export async function weatherLocationName(lat,lon,label=''){
 if(label&&!['Current location','Local forecast','Selected location'].includes(label))return label;
 try{
  return nearbyWeatherName(lat,lon,await loadCities());
 }catch{return 'Local forecast';}
}
export const weatherWeekDays=date=>Array.from({length:7},(_,i)=>addDays(monday(date),i));
export function weatherPeriodHeading(date,mode){
 if(mode!=='week')return formatDate(date,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 const [start,,,,,,end]=weatherWeekDays(date);
 const sameYear=start.slice(0,4)===end.slice(0,4),sameMonth=start.slice(0,7)===end.slice(0,7);
 const first=formatDate(start,{day:'numeric',...(sameMonth?{}:{month:'short'}),...(sameYear?{}:{year:'numeric'})});
 return first+'–'+formatDate(end,{day:'numeric',month:'short',year:'numeric'});
}


// Forecasts look ahead only; stale cache stays visible while a refresh runs.
export const weatherForecastDay=(day,today)=>day>=today&&day<=addDays(today,8);
export function weatherHasDay(data,day){
 const i=data?.dates?.indexOf(day)??-1;
 return i>=0&&Number.isFinite(data?.min?.[i])&&Number.isFinite(data?.max?.[i]);
}
export function weatherNeedsUpdate(data,day,now=Date.now()){
 return !data||!Number.isFinite(data.refreshAfter)||now>=data.refreshAfter;
}


// Only explicitly chosen city centres travel with the notebook, not GPS fixes.
export function weatherCityPreference(value){
 if(!value||typeof value.location!=='string'||!value.location.trim()||value.location.length>160||!Number.isFinite(value.lat)||!Number.isFinite(value.lon)||Math.abs(value.lat)>90||Math.abs(value.lon)>180)return null;
 return {location:value.location.trim(),lat:Math.round(value.lat*100)/100,lon:Math.round(value.lon*100)/100};
}
export function weatherMatchesCity(data,city){
 return !!data&&!!city&&Number.isFinite(data.lat)&&Number.isFinite(data.lon)&&Math.abs(data.lat-city.lat)<.011&&Math.abs(data.lon-city.lon)<.011&&data.location===city.location;
}

// Search the existing public-domain city index locally, without a paid
// geocoder or sharing search strings. Refuse ambiguous exact matches.
export function findWeatherCity(query,places){
 const normalise=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
 const name=normalise(query.split(',')[0]);
 if(!name)return null;
 const matches=places.filter(p=>normalise(p[0])===name);
 if(matches.length!==1)return null;
 const [location,lat,lon]=matches[0];
 return weatherCityPreference({location,lat,lon});
}
export async function searchWeatherCity(query){return findWeatherCity(query,await loadCities());}
// Translate MET's textual symbols into Ringbound's existing display categories.
export function metSymbolCode(symbol){
 if(typeof symbol!=='string')return null;
 const s=symbol.toLowerCase();
 if(s.includes('thunder'))return 95;
 if(s.includes('snow')||s.includes('sleet'))return 73;
 if(s.includes('shower'))return 80;
 if(s.includes('rain'))return 63;
 if(s.includes('fog'))return 45;
 if(s.startsWith('cloudy'))return 3;
 if(s.startsWith('partlycloudy')||s.startsWith('fair'))return 2;
 if(s.startsWith('clearsky'))return 0;
 return null;
}
const localDay=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const codeFor=d=>metSymbolCode(d.next_1_hours?.summary?.symbol_code||d.next_6_hours?.summary?.symbol_code||d.next_12_hours?.summary?.symbol_code);
export function metCalendarForecast(data,{now=new Date(),refreshAfter=Date.now()+3*3600000,fetchedAt=Date.now(),stale=false}={}){
 const today=localDay(now),last=addDays(today,8),groups=new Map();
 for(const sample of data?.properties?.timeseries||[]){
  const date=new Date(sample.time),d=sample.data||{},temperature=d.instant?.details?.air_temperature;
  if(!Number.isFinite(date.getTime())||!Number.isFinite(temperature))continue;
  const day=localDay(date);if(day<today||day>last)continue;
  const hour=date.getHours()+date.getMinutes()/60;
  const probability=d.next_1_hours?.details?.probability_of_precipitation??d.next_6_hours?.details?.probability_of_precipitation??d.next_12_hours?.details?.probability_of_precipitation;
  if(!groups.has(day))groups.set(day,[]);
  groups.get(day).push({hour,temp:temperature,code:codeFor(d),prob:Number.isFinite(probability)&&probability>=0&&probability<=100?probability:null});
 }
 const dates=[...groups.keys()].sort(),rows=dates.map(day=>{
  const samples=groups.get(day),temps=samples.map(s=>s.temp),probs=samples.map(s=>s.prob).filter(Number.isFinite);
  const nearest=(hour,requireCode=false)=>samples.filter(s=>!requireCode||s.code!==null).sort((a,b)=>Math.abs(a.hour-hour)-Math.abs(b.hour-hour))[0];
  return {min:Math.round(Math.min(...temps)),max:Math.round(Math.max(...temps)),rain:probs.length?Math.round(Math.max(...probs)):null,code:nearest(14,true)?.code??null,parts:[8,14,19].map(hour=>{const s=nearest(hour);return s&&Math.abs(s.hour-hour)<=3?{temp:Math.round(s.temp),code:s.code}:{temp:null,code:null};})};
 });
 return {dates,min:rows.map(r=>r.min),max:rows.map(r=>r.max),rain:rows.map(r=>r.rain),codes:rows.map(r=>r.code),parts:rows.map(r=>r.parts),refreshAfter,fetchedAt,savedAt:Date.now(),stale,provider:'met-no'};
}
