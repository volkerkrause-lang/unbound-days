import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/'),proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
const dates=Array.from({length:9},(_,i)=>new Date(Date.UTC(2026,11,5+i)).toISOString().slice(0,10));
const forecast={daily:{time:dates,weather_code:dates.map((_,i)=>i?3:0),temperature_2m_max:dates.map((_,i)=>11+i),temperature_2m_min:dates.map((_,i)=>2+i),precipitation_probability_max:dates.map((_,i)=>i*2)},hourly:{time:dates.flatMap(d=>[8,14,19].map(hour=>d+'T'+String(hour).padStart(2,'0')+':00')),temperature_2m:dates.flatMap((_,i)=>[3+i,10+i,7+i]),weather_code:dates.flatMap(()=>[3,0,3])}};
const met={properties:{timeseries:dates.flatMap((day,i)=>[0,8,14,19].map((h,j)=>({time:day+'T'+String(h).padStart(2,'0')+':00:00Z',data:{instant:{details:{air_temperature:[2+i,3+i,11+i,7+i][j]}},next_1_hours:{summary:{symbol_code:j===2?'clearsky_day':'cloudy'},details:{probability_of_precipitation:i*2}}}})))}};
try{
 for(const [width,height] of [[390,844],[820,1180],[1194,834],[1440,900]]){
  if(process.env.UNBOUND_TEST_WIDTH&&Number(process.env.UNBOUND_TEST_WIDTH)!==width)continue;
  const page=await browser.newPage({viewport:{width,height},geolocation:{latitude:51.50,longitude:0.08},permissions:['geolocation'],hasTouch:width<1000,serviceWorkers:'block',ignoreHTTPSErrors:!!proxy,timezoneId:'Europe/London',reducedMotion:'reduce'});
  await page.clock.setFixedTime(new Date('2026-12-05T12:00:00Z'));
  const outgoing=[];let delayForecast=false,releaseForecast;
  await page.route('**/*',async r=>{
   const u=new URL(r.request().url());
   if(u.origin===url.origin&&u.pathname==='/api/weather'){outgoing.push(u);if(delayForecast)await new Promise(resolve=>{releaseForecast=resolve;});return r.fulfill({json:met});}
   if(u.origin===url.origin)return r.continue();
   return r.abort();
  });
  await page.addInitScript(forecast=>{
   // A recent cache from the original UI must acquire a place name on opening.
   const key='unbound-days-v1-weather-cache-met-v1';
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({lat:51.5,lon:0.08,location:'London',dates:forecast.daily.time,codes:forecast.daily.weather_code,max:forecast.daily.temperature_2m_max,min:forecast.daily.temperature_2m_min,rain:forecast.daily.precipitation_probability_max,savedAt:Date.now(),refreshAfter:Date.now()+3*3600000,provider:'met-no'}));
  },forecast);
  await page.goto(url.href);
  await page.locator('.cover-tab[data-section=calendar]').click();
  const pop=page.getByRole('dialog',{name:'Weather forecast'}),badge=page.locator('.book .day-weather');
  // Priority controls have their own regression suite. The former fixed three-colour layout is obsolete.
  const heading=()=>pop.locator('.weather-period-heading').textContent();
  const mode=name=>pop.getByRole('button',{name,exact:true});
  const dismiss=()=>pop.getByRole('button',{name:'Close forecast'}).click();
  await page.getByRole('button',{name:/Open the day/}).click();
  assert.equal(await page.locator('[data-ritual-weather]').count(),0);
  assert.equal(outgoing.length,0,'fresh weather appears automatically from cache');
  await page.getByRole('button',{name:'Back to calendar'}).click();
  await badge.click();
  await pop.getByText('London',{exact:true}).waitFor();
  assert.equal(await heading(),'Saturday, 5 December 2026');
  assert.equal(await mode('Day').getAttribute('aria-pressed'),'true');
  assert.match(await pop.locator('.weather-range').innerText(),/2°–11°C/);
  assert.equal(outgoing.length,0);
  await mode('Week').click();
  assert.equal(await heading(),'30 Nov–6 Dec 2026');
  assert.equal(await pop.locator('[data-weather-day]').count(),7);
  await pop.locator('[data-weather-day="2026-12-06"]').click();
  assert.equal(await heading(),'Sunday, 6 December 2026');
  assert.match(await pop.locator('.weather-range').innerText(),/3°–12°C/);
  await dismiss();
  await page.getByRole('button',{name:'Next day',exact:true}).click();
  await badge.click();
  assert.equal(await heading(),'Sunday, 6 December 2026');
  await dismiss();
  await page.locator('[data-mobile-view=week]:visible,[data-view=week]:visible').first().click();
  await badge.click();
  assert.equal(await mode('Week').getAttribute('aria-pressed'),'true');
  assert.equal(await heading(),'30 Nov–6 Dec 2026');
  await mode('Day').click();
  assert.equal(await heading(),'Sunday, 6 December 2026');
  await pop.getByRole('button',{name:'Use my location'}).click();
  await pop.locator('.weather-periods > span').filter({hasText:/Morning.*4°/}).waitFor();
  assert.equal(outgoing.length,1);
  assert.equal(outgoing[0].searchParams.get('lat'),'51.50');
  assert.ok(await pop.getByRole('link',{name:'MET Norway'}).isVisible());
  await pop.getByRole('button',{name:'Choose city'}).click();
  await pop.locator('[data-weather-city-input]').fill('Vienna');
  await pop.getByRole('button',{name:'Search',exact:true}).click();
  await pop.getByText('Vienna',{exact:true}).waitFor();
  await dismiss();
  await page.getByRole('button',{name:'Next week',exact:true}).click();
  await badge.click();
  assert.equal(await heading(),'7–13 Dec 2026');
  await dismiss();
  for(let n=0;n<3;n++)await page.getByRole('button',{name:'Next week',exact:true}).click();
  await badge.click();
  assert.equal(await heading(),'28 Dec 2026–3 Jan 2027');
  assert.match(await pop.getByRole('status').innerText(),/unavailable/);
  assert.equal(await pop.locator('.weather-range').count(),0);
  await dismiss();
  await page.evaluate(()=>{
    const key='unbound-days-v1-weather-cache-met-v1',old=JSON.parse(localStorage.getItem(key));
    old.savedAt=Date.now()-4*3600000;old.refreshAfter=Date.now()-1000;localStorage.setItem(key,JSON.stringify(old));
  });
  delayForecast=true;const before=outgoing.length;
  await page.reload();
  const todayButton=page.locator('.bookmark-today'),calendarCover=page.locator('.cover-tab[data-section=calendar]');
  await todayButton.or(calendarCover).first().waitFor();
  if(await calendarCover.isVisible())await calendarCover.click();
  await todayButton.click();
  await page.getByRole('button',{name:/Open the day/}).click();
  assert.equal(await page.locator('[data-ritual-weather]').count(),0);
  await page.getByRole('dialog',{name:'Open the day'}).getByRole('textbox',{name:'Priority 1'}).fill('Synthetic priority while forecast loads');
  for(let n=0;n<100&&!releaseForecast;n++)await new Promise(resolve=>setTimeout(resolve,25));
  assert.equal(typeof releaseForecast,'function');delayForecast=false;releaseForecast();
  await page.waitForFunction(()=>Date.now()-JSON.parse(localStorage.getItem('unbound-days-v1-weather-cache-met-v1')).savedAt<60000);
  assert.equal(await page.getByRole('dialog',{name:'Open the day'}).getByRole('textbox',{name:'Priority 1'}).inputValue(),'Synthetic priority while forecast loads');
  assert.equal(outgoing.length,before+1,'stale weather automatically refreshes exactly once');
  console.log(`${width}×${height}: selected dates, Day/Week defaults, dated rows, GPS and manual city, and forecast limits passed`);
  await page.close();
 }
}finally{await browser.close();}
