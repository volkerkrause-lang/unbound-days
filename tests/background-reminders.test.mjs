import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
  BACKGROUND_REMINDER_DEFAULTS,
  backgroundReminderStatus,
  renderBackgroundReminderSettings,
} from '../background-reminders.js';

test('background reminders default off even on a fully capable browser', () => {
  assert.deepEqual(BACKGROUND_REMINDER_DEFAULTS, {
    enabled: false, appointments: false, birthdays: false,
  });
  assert.equal(Object.isFrozen(BACKGROUND_REMINDER_DEFAULTS), true);
  const capable = backgroundReminderStatus({
    secureContext: true, serviceWorker: true, pushManager: true, notification: true,
  });
  assert.equal(capable.browserSupported, true);
  assert.equal(capable.configured, false);
  assert.equal(capable.active, false);
  assert.equal(capable.status, 'setup-required');
  assert.equal(capable.enabled, false);
});

test('insecure or unsupported browsers do not enable background notifications', () => {
  assert.equal(backgroundReminderStatus().browserSupported, false);
  assert.equal(backgroundReminderStatus({
    secureContext: false, serviceWorker: true, pushManager: true, notification: true,
  }).browserSupported, false);
  assert.equal(backgroundReminderStatus({
    secureContext: true, serviceWorker: true, pushManager: true, notification: false,
  }).browserSupported, false);
});

test('restored settings cannot claim delivery or turn on absent transport', () => {
  const html = renderBackgroundReminderSettings({
    enabled: true, appointments: true, birthdays: true, configured: true,
  });
  assert.match(html, /Setup required/);
  assert.match(html, /not available yet/);
  assert.match(html, /usual reminders still work while Ringbound is open/);
  assert.match(html, /Home Screen/);
  assert.match(html, /granting permission/);
  assert.equal((html.match(/type="checkbox" disabled/g) || []).length, 3);
  assert.doesNotMatch(html, /\bchecked\b/);
  assert.doesNotMatch(html, /data-action|requestPermission|subscribe\(/);
  assert.match(html, /Appointment reminders/);
  assert.match(html, /Birthday reminders/);
});

test('permission requested only after authenticated setup and explicit enable, never on check or denial',async()=>{
 const {createBackgroundReminderController}=await import('../background-reminders.js');
 const m=new Map(),storage={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};
 let prompts=0,subscribes=0,calls=[];
 const notification={permission:'default',requestPermission:async()=>{prompts++;notification.permission='denied';return 'denied'}};
 const nav={serviceWorker:{ready:Promise.resolve({pushManager:{getSubscription:async()=>null,subscribe:async()=>{subscribes++}}})},onLine:true};
 const controller=createBackgroundReminderController({scope:'fixture',getToken:async()=>'*synthetic*',getRecords:()=>[],storage,nav,notification,secure:true,pushSupported:true,origin:'https://unbound-development.pages.dev',fetcher:async(_url,init)=>{const b=JSON.parse(init.body);calls.push(b.action);return new Response(JSON.stringify(b.action==='config'?{ok:true,publicKey:'A'.repeat(87)}:{ok:true,devices:[]}))}});
 await controller.enable();assert.equal(prompts,0);
 await controller.check();assert.deepEqual(calls,['config','list']);assert.equal(prompts,0);
 await controller.enable();await controller.enable();assert.equal(prompts,1);assert.equal(subscribes,0);assert.equal(controller.state().active,false);
});

test('minimal reminder projection includes existing recurrence, exceptions and completion without other notebook records',async()=>{
 const {reminderProjection}=await import('../background-reminders.js'),day='2099-01-02';
 const result=reminderProjection([{id:'one',source:'notebook-reminder',date:day,time:'10:00',repeat:'weekly',title:'Fixture',reminder:'0',exdates:['2099-01-09']},{id:'two',source:'appointment',date:day,time:'10:00',title:'Must not send'}],{'reminder-status:one:2099-01-16':'completed','diary:fixture':'Must not send'},'Europe/London');
 assert.equal(result.length,1);assert.deepEqual(result[0].skip,['2099-01-09','2099-01-16']);assert.equal(result[0].zone,'Europe/London');
});

test('remote device removal does not claim success when the server is unreachable',async()=>{
 const {createBackgroundReminderController}=await import('../background-reminders.js');
 const m=new Map(),storage={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};
 const notification={permission:'granted'},nav={serviceWorker:{ready:Promise.resolve({pushManager:{getSubscription:async()=>null}})},onLine:true};
 let fail=true;
 const controller=createBackgroundReminderController({scope:'remote-device-fixture',getToken:async()=>'*synthetic*',getRecords:()=>[],storage,nav,notification,secure:true,pushSupported:true,origin:'https://unbound-development.pages.dev',fetcher:async(_url,init)=>{
  const b=JSON.parse(init.body);
  if(b.action==='config')return new Response(JSON.stringify({ok:true,publicKey:'A'.repeat(87)}));
  if(b.action==='list')return new Response(JSON.stringify({ok:true,devices:[{id:'other-phone',preferences:{enabled:true}}]}));
  if(fail)throw Error('offline');
  return new Response(JSON.stringify({ok:true}));
 }});
 await controller.check();
 assert.equal(await controller.remove('other-phone'),false);
 assert.equal(controller.state().devices.length,1);
 assert.match(controller.state().message,/Could not remove that device/);
 fail=false;
 assert.equal(await controller.remove('other-phone'),true);
 assert.equal(controller.state().devices.length,0);
 assert.equal(controller.state().message,'Device disconnected.');
});

test('at-start Reading Room reminders project only opted-in minimal delivery records',async()=>{
 const {reminderProjection}=await import('../background-reminders.js'),day='2099-01-02';
 const book={source:'reading-room',id:'book-fixture',title:'Read · Fixture',date:day,time:'18:00',reminder:'0',repeat:'weekly',readingURL:'https://www.audible.co.uk/pd/B012345678',exdates:['2099-01-09']};
 const rows=reminderProjection([book,{...book,id:'off',reminder:''},{...book,id:'early',reminder:'5'},{...book,id:'deleted',deleted:true}],{},'Europe/London');
 assert.equal(rows.length,1);assert.equal(rows[0].id,'book-fixture');assert.equal(rows[0].time,'18:00');assert.deepEqual(rows[0].skip,['2099-01-09']);assert.ok(!JSON.stringify(rows).includes('https:'));
});
