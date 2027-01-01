import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [name,width,height,touch] of [['desktop',1366,1024,false],['tablet portrait',820,1180,true],['tablet landscape',1180,820,true],['phone',390,844,true]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,timezoneId:'Europe/London',reducedMotion:'reduce',serviceWorkers:'block'});
  const pageErrors=[];
  page.on('pageerror',err=>pageErrors.push(err.message));
  await page.addInitScript(()=>localStorage.setItem('unbound-days-v1-backup-onboarding','deferred'));
  await page.route('**/*',route=>new URL(route.request().url()).origin===new URL(url).origin?route.continue():route.abort());
  await page.goto(url);
  async function openDay(){await page.locator('[data-action="open"]').click();await page.locator('.bookmark-today').click();}
  await openDay();
  const agendaToggle=page.locator('[data-action="toggle-day-agenda"]');
  if(await agendaToggle.getAttribute("aria-expanded")==="false")await agendaToggle.click();
  await page.locator('.day-spread [data-action="add-event"]').click();
  const form=page.locator('#event-form');
  await form.waitFor();
  const maps=form.getByRole('link',{name:'Google Maps'});
  const wa=form.getByRole('link',{name:'Share on WhatsApp'});
  assert.equal(await maps.isVisible(),false);
  assert.equal(await form.locator('[name="reminderChannel"] option[value="email"]').isDisabled(),true);
  const title='Visible notebook appointment';
  const place='Market Hall & Garden';
  const notes='An editable description.';
  const put=(field,value)=>form.locator('[name="'+field+'"]').fill(value);
  await put('title',title);await put('location',place);await put('notes',notes);
  await put('time','14:00');await put('endTime','15:00');
  await form.locator('[name="repeat"]').selectOption('weekly');
  await form.locator('[name="reminder"]').selectOption('30');
  const originalDate=await form.locator('[name="date"]').inputValue();
  assert.equal(await maps.isVisible(),true);
  assert.equal(new URL(await maps.getAttribute('href')).searchParams.get('query'),place);
  assert.equal(await wa.isVisible(),true);
  assert.match(new URL(await wa.getAttribute('href')).searchParams.get('text'),/Visible notebook appointment.*\n.*14:00 to 15:00/);
  assert.equal(await form.locator('.event-label-icon svg').count(),4);
  assert.equal(await form.evaluate(el=>el.clientWidth>=el.scrollWidth-1),true,'Appointment editor should not overflow horizontally.');
  await form.getByRole('button',{name:'Save appointment'}).click();
  await form.waitFor({state:'hidden'});
  const agenda=page.locator('.agenda-item').filter({hasText:title});
  await agenda.waitFor();
  assert.equal(new URL(await agenda.getByRole('link').getAttribute('href')).searchParams.get('query'),place);
  await page.reload();await openDay();
  await agenda.getByRole('button',{name:title,exact:true}).click();
  assert.equal(await form.locator('[name="notes"]').inputValue(),notes);
  assert.equal(await form.locator('[name="reminder"]').inputValue(),'30');
  assert.equal(await form.locator('[name="repeat"]').inputValue(),'weekly');
  assert.equal(await form.locator('[name="date"]').inputValue(),originalDate);
  assert.deepEqual(pageErrors,[]);
  console.log(name+': map, share draft, reminder, icons, responsive form and reload passed.');
  await page.close();
 }
}finally{await browser.close();}
