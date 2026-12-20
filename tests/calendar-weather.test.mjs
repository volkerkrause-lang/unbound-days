import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {nearbyWeatherName,weatherPeriodHeading,weatherWeekDays,weatherForecastDay,weatherHasDay,weatherNeedsUpdate,weatherCityPreference,weatherMatchesCity} from '../calendar-weather.js';

test('London is named from a coarse city index without sending coordinates away',async()=>{
 const cities=JSON.parse(await readFile(new URL('../data/weather-cities.json',import.meta.url),'utf8'));
 assert.equal(nearbyWeatherName(51.50,0.08,cities),'London');
 assert.equal(nearbyWeatherName(48.21,16.37,cities),'Vienna');
 assert.equal(nearbyWeatherName(-45,-140,cities),'Local forecast');
 assert.equal(nearbyWeatherName(0.22,0,[['Example',0,0,9000]]),'Near Example');
 assert.equal(nearbyWeatherName(NaN,0,cities),'Local forecast');
});

test('calendar weather headings and weeks include the selected date, across months and years',()=>{
 assert.equal(weatherPeriodHeading('2026-12-05','day'),'Saturday, 5 December 2026');
 assert.equal(weatherPeriodHeading('2026-12-05','week'),'30 Nov–6 Dec 2026');
 assert.equal(weatherPeriodHeading('2026-12-31','week'),'28 Dec 2026–3 Jan 2027');
 assert.deepEqual(weatherWeekDays('2026-12-09'),['2026-12-07','2026-12-08','2026-12-09','2026-12-10','2026-12-11','2026-12-12','2026-12-13']);
});

test('auto weather refresh is date-specific, bounded and honours a fresh cached forecast',()=>{
 const today='2026-12-20',now=Date.parse(today+'T10:00:00Z');
 const cache={dates:[today],min:[3],max:[8],savedAt:now,location:'London'};
 assert.equal(weatherHasDay(cache,today),true);
 assert.equal(weatherNeedsUpdate(cache,today,now),false);
 assert.equal(weatherNeedsUpdate(cache,today,now+45*60*1000),true);
 assert.equal(weatherNeedsUpdate({...cache,location:'Current location'},today,now),true);
 assert.equal(weatherNeedsUpdate(cache,'2026-12-21',now),true);
 assert.equal(weatherForecastDay('2027-01-04',today),true);
 assert.equal(weatherForecastDay('2027-01-05',today),false);
 assert.equal(weatherForecastDay('2026-12-19',today),false);
});

test('only a chosen coarse city is valid as a portable fallback; a different cached place is not reused',()=>{
 const city=weatherCityPreference({location:'London, UK',lat:51.5074,lon:-0.1278});
 assert.deepEqual(city,{location:'London, UK',lat:51.51,lon:-0.13});
 assert.equal(weatherMatchesCity(city,city),true);
 assert.equal(weatherMatchesCity({location:'Paris',lat:48.86,lon:2.35},city),false);
 assert.equal(weatherCityPreference({location:'',lat:51.5,lon:0}),null);
 assert.equal(weatherCityPreference({location:'invalid',lat:100,lon:0}),null);
});
