import {addDays,formatDate,monday} from './calendar.js?v=0.4.303';

// Natural Earth 1:50m populated places, v5.1.2 (public domain).
// Approximate display names only. GPS coordinates never go to a geocoder.
const cityIndexUrl=new URL('./data/weather-cities.json?v=1',import.meta.url);
let cities;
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
  cities??=fetch(cityIndexUrl).then(response=>{if(!response.ok)throw Error('Place names unavailable');return response.json();}).catch(()=>{cities=null;return [];});
  return nearbyWeatherName(lat,lon,await cities);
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
export const weatherForecastDay=(day,today)=>day>=today&&day<=addDays(today,15);
export function weatherHasDay(data,day){
 const i=data?.dates?.indexOf(day)??-1;
 return i>=0&&Number.isFinite(data?.min?.[i])&&Number.isFinite(data?.max?.[i]);
}
export function weatherNeedsUpdate(data,day,now=Date.now()){
 return !weatherHasDay(data,day)||!Number.isFinite(data?.savedAt)||now-data.savedAt>=45*60*1000||!data.location||['Current location','Local forecast','Selected location'].includes(data.location);
}


// Only explicitly chosen city centres travel with the notebook, not GPS fixes.
export function weatherCityPreference(value){
 if(!value||typeof value.location!=='string'||!value.location.trim()||value.location.length>160||!Number.isFinite(value.lat)||!Number.isFinite(value.lon)||Math.abs(value.lat)>90||Math.abs(value.lon)>180)return null;
 return {location:value.location.trim(),lat:Math.round(value.lat*100)/100,lon:Math.round(value.lon*100)/100};
}
export function weatherMatchesCity(data,city){
 return !!data&&!!city&&Number.isFinite(data.lat)&&Number.isFinite(data.lon)&&Math.abs(data.lat-city.lat)<.011&&Math.abs(data.lon-city.lon)<.011&&data.location===city.location;
}
