// Cold browser and second-device fixture: no real location or personal data.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/'),day='2026-12-20';
const dates=[day,'2026-12-21'];
const forecast={daily:{time:dates,weather_code:[3,0],temperature_2m_max:[9,11],temperature_2m_min:[4,3],precipitation_probability_max:[20,5]},hourly:{time:dates.flatMap(d=>[8,14,19].map(h=>d+'T'+String(h).padStart(2,'0')+':00')),temperature_2m:[4,8,5,3,11,5],weather_code:[3,3,1,0,0,1]}};
const met={properties:{timeseries:dates.flatMap((day,i)=>[8,14,19].map((h,j)=>({time:day+'T'+String(h).padStart(2,'0')+':00:00Z',data:{instant:{details:{air_temperature:i?[3,11,5][j]:[4,9,5][j]}},next_1_hours:{summary:{symbol_code:i?'clearsky_day':'cloudy'},details:{}}}})))}};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
async function open(width,height,seed){
 const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,timezoneId:'Europe/London',serviceWorkers:'block',reducedMotion:'reduce'});
 const outgoing=[],errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.clock.setFixedTime(new Date(day+'T09:00:00Z'));
 await page.addInitScript(seed=>{
  localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
  if(seed)localStorage.setItem('unbound-days-v1',JSON.stringify(seed));
  // A platform with no geolocation capability/permission.
  window.gpsRequests=0;Object.defineProperty(navigator.geolocation,'getCurrentPosition',{value:(_ok,fail)=>{window.gpsRequests++;fail({code:1,message:'permission denied'});}});
 },seed);
 await page.route('**/*',async r=>{
  const u=new URL(r.request().url());if(u.origin===url.origin&&u.pathname==='/api/weather'){outgoing.push(u);return r.fulfill({json:met});}
  if(u.origin===url.origin)return r.continue();
  return r.abort();
 });
 await page.goto(url.href);await page.locator('.cover-tab[data-section=calendar]').click();
 return {page,outgoing,errors,horizon:page.locator('.weather-popover')};
}
try{
 for(const [width,height] of [[390,844],[834,1194],[1194,834],[1440,900]]){
  if(process.env.UNBOUND_TEST_WIDTH&&Number(process.env.UNBOUND_TEST_WIDTH)!==width)continue;
  const fresh=await open(width,height,null),{page,horizon,outgoing,errors}=fresh;
  await page.locator('.day-weather').click();
  await horizon.getByRole('button',{name:'Choose city'}).click();
  await page.locator('[data-weather-city-input]').fill('London');
  await horizon.getByRole('button',{name:'Search',exact:true}).click();
  await horizon.getByText(/London/).waitFor();
  assert.match(await horizon.innerText(),/4°–9°C/);
  const seed=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  assert.deepEqual(seed.settings.weatherCity,{location:'London',lat:51.5,lon:-0.12});
  assert.equal(outgoing.length,1);assert.equal(outgoing[0].searchParams.get('lat'),'51.50');
  assert.deepEqual(errors,[]);await page.close();
  const second=await open(width,height,seed);
  await second.page.locator('.day-weather').getByText('9°C',{exact:true}).waitFor();
  await second.page.locator('.day-weather').click();
  await second.horizon.getByText(/London/).waitFor();
  assert.match(await second.horizon.innerText(),/4°–9°C/);
  assert.equal(await second.page.evaluate(()=>window.gpsRequests),0,'Saved city works without geolocation or local forecast cache');
  assert.equal(second.outgoing.length,1);
  assert.deepEqual(second.errors,[]);await second.page.close();
  console.log(width+'×'+height+': city chosen from the calendar forecast; new device auto-loads without location permission');
 }
}finally{await browser.close();}
