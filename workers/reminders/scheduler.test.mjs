import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {reminderApi,verifyReminderUser} from '../../functions/api/reminders.js';
import {runScheduler,sendPush} from './scheduler.js';
import {purgeReminderProjection} from './account-purge.js';
const origin='https://unbound-development.pages.dev',now=Date.parse('2027-01-02T10:00:05Z');
const mkDB=()=>{
 const db=new DatabaseSync(':memory:');db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));db.exec(readFileSync(new URL('./account-purge.sql',import.meta.url),'utf8'));
 const wrap=(sql,args)=>({
  all:async()=>({results:db.prepare(sql).all(...args)}),
  first:async()=>db.prepare(sql).get(...args)||null,
  run:async()=>({meta:{changes:Number(db.prepare(sql).run(...args).changes)}})
 });
 return {prepare:sql=>({bind:(...args)=>wrap(sql,args)}),batch:async stmts=>{db.exec('BEGIN');try{const result=[];for(const s of stmts)result.push(await s.run());db.exec('COMMIT');return result}catch(e){db.exec('ROLLBACK');throw e}},db};
};
const fixture=()=>({RINGBOUND_REMINDERS_ENABLED:'true',RINGBOUND_REMINDERS_DB:mkDB(),RINGBOUND_REMINDER_CIPHER_KEY:Buffer.alloc(32,7).toString('base64url'),RINGBOUND_VAPID_PUBLIC_KEY:'synthetic',RINGBOUND_VAPID_PRIVATE_KEY:'synthetic'});
const req=(body,requestOrigin=origin)=>new Request(origin+'/api/reminders',{method:'POST',headers:{Origin:requestOrigin,'Content-Type':'application/json'},body:JSON.stringify(body)});
const api=async(env,body,user='owner-a',at=now)=>{const response=await reminderApi(req(body),env,{now:at,verify:async()=>user});return {status:response.status,...await response.json()}};
const preferences={zone:'Europe/London',quietStart:'',quietEnd:'',enabled:true,overdue:true,details:true};
const sub=n=>({endpoint:'https://fcm.googleapis.com/fcm/send/fixture'+n,keys:{p256dh:'A'.repeat(87),auth:'B'.repeat(22)}});
const record={id:'reminder',day:'2027-01-02',time:'10:00',zone:'Europe/London',repeat:'daily',enabled:true,skip:[],title:'Example reminder'};
test('private API owner/device separation, idempotent CAS edits and stale cancellation tombstones',async()=>{
 const e=fixture();
 assert.equal((await reminderApi(req({action:'config'},'https://evil.test'),e,{verify:async()=>{throw Error('must not verify')}})).status,404);
 assert.equal((await api(e,{action:'config'},null)).status,401);
 assert.equal((await api(e,{action:'register',deviceId:'phone',preferences,subscription:sub(1)})).status,200);
 assert.equal((await api(e,{action:'register',deviceId:'other',preferences,subscription:sub(1)},'owner-b')).status,409);
 assert.deepEqual((await api(e,{action:'list'},'owner-b')).devices,[]);
 assert.equal((await api(e,{action:'remove-device',deviceId:'phone'},'owner-b')).status,200);
 assert.equal((await api(e,{action:'list'})).devices.length,1);
 let a=await api(e,{action:'schedule',baseRevision:0,reminder:record});assert.equal(a.revision,1);
 a=await api(e,{action:'schedule',baseRevision:0,reminder:record});assert.equal(a.revision,1);
 assert.equal((await api(e,{action:'schedule',baseRevision:0,reminder:{...record,time:'11:00'}})).status,409);
 a=await api(e,{action:'schedule',baseRevision:1,reminder:{...record,time:'11:00'}});assert.equal(a.revision,2);
 assert.equal((await api(e,{action:'cancel',baseRevision:1,reminderId:record.id})).status,409);
 a=await api(e,{action:'cancel',baseRevision:2,reminderId:record.id});assert.equal(a.revision,3);
 assert.equal((await api(e,{action:'schedule',baseRevision:1,reminder:record})).status,409);
 assert.equal((await api(e,{action:'cancel',baseRevision:0,reminderId:'unknown'})).revision,1);
 assert.equal((await api(e,{action:'schedule',baseRevision:0,reminder:{...record,id:'unknown'}})).status,409);
 assert.ok(!JSON.stringify(e.RINGBOUND_REMINDERS_DB.db.prepare('SELECT * FROM push_devices').all()).includes(sub(1).endpoint));
});
test('scheduler delivers same occurrence at most once per device, invalid subscription cleanup, next recurrence',async()=>{
 const e=fixture();
 await api(e,{action:'register',deviceId:'phone',preferences,subscription:sub(1)});
 await api(e,{action:'register',deviceId:'ipad',preferences:{...preferences,details:false},subscription:sub(2)});
 await api(e,{action:'schedule',baseRevision:0,reminder:record});
 const messages=[];
 const send=async(s,m)=>{messages.push([s.endpoint,m]);return s.endpoint.endsWith('2')?410:201};
 const first=await runScheduler(e,{now,send});assert.equal(first.accepted,1);assert.equal(first.invalid,1);assert.equal(messages.length,2);
 assert.equal(messages.find(m=>m[0].endsWith('1'))[1].body,record.title);
 assert.equal(messages.find(m=>m[0].endsWith('2'))[1].body,'Something to remember.');
 await runScheduler(e,{now:now+1000,send});assert.equal(messages.length,2);
 const list=await api(e,{action:'list'});assert.equal(list.devices.length,1);assert.equal(list.schedules[0].nextDue,Date.parse('2027-01-03T10:00:00Z'));
});
test('edited/deleted schedule does not send old due notification; quiet hours deferred only with opt-in',async()=>{
 const e=fixture();
 await api(e,{action:'register',deviceId:'phone',preferences:{...preferences,quietStart:'09:00',quietEnd:'11:00'},subscription:sub(1)});
 await api(e,{action:'schedule',baseRevision:0,reminder:record});
 let sent=0;const send=async()=>{sent++;return 201};
 await runScheduler(e,{now,send});assert.equal(sent,0);
 await api(e,{action:'cancel',baseRevision:1,reminderId:record.id});
 await runScheduler(e,{now:Date.parse('2027-01-02T11:00:05Z'),send});assert.equal(sent,0);
});
test('actual library produces encrypted RFC8291 payload with ephemeral synthetic VAPID and recipient keys',async()=>{
 const kp=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
 const priv=await crypto.subtle.exportKey('jwk',kp.privateKey),pub=Buffer.from(await crypto.subtle.exportKey('raw',kp.publicKey)).toString('base64url');
 const rx=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
 const subscription={endpoint:'https://fcm.googleapis.com/fcm/send/test-only',expirationTime:null,keys:{p256dh:Buffer.from(await crypto.subtle.exportKey('raw',rx.publicKey)).toString('base64url'),auth:Buffer.alloc(16,17).toString('base64url')}};
 const message={kind:'ringbound-reminder',title:'Ringbound reminder',body:'Synthetic fixture only',day:'2027-01-02',tag:'abc123'};
 const out=await sendPush(subscription,message,{subject:'mailto:support@ringbound.uk',publicKey:pub,privateKey:priv.d},async(endpoint,init)=>{
  assert.equal(endpoint,subscription.endpoint);assert.equal(init.redirect,'error');assert.equal(init.method,'POST');
  const h=new Headers(init.headers);assert.equal(h.get('content-encoding'),'aes128gcm');assert.ok(h.get('authorization').startsWith('vapid '));
  assert.ok(!Buffer.from(init.body).includes(Buffer.from(message.body)));return new Response(null,{status:201})
 });
 assert.equal(out,201);
});

test('atomic account projection purge is isolated, idempotent and blocks stale authenticated writes',async()=>{
 const e=fixture(), db=e.RINGBOUND_REMINDERS_DB;
 const a='00000000-0000-4000-8000-000000000001',b='00000000-0000-4000-8000-000000000002';
 for(const [user,n] of [[a,1],[b,2]]){
  assert.equal((await api(e,{action:'register',deviceId:'phone',preferences,subscription:sub(n)},user)).status,200);
  assert.equal((await api(e,{action:'schedule',baseRevision:0,reminder:record},user)).status,200);
  assert.equal((await api(e,{action:'test',deviceId:'phone'},user)).status,'queued');
 }
 await assert.rejects(purgeReminderProjection(db,'not-a-verified-uuid'));
 // Capture exact writes from a former authenticated session before the fence.
 const stored=Object.fromEntries(['push_devices','push_schedules','push_deliveries'].map(t=>[t,db.db.prepare('SELECT * FROM '+t+' WHERE user_id=?').all(a)[0]]));
 await purgeReminderProjection(db,a,{now});await purgeReminderProjection(db,a,{now:now+10});
 for(const table of Object.keys(stored)){
  assert.equal(db.db.prepare('SELECT count(*) AS n FROM '+table+' WHERE user_id=?').get(a).n,0);
  assert.ok(db.db.prepare('SELECT count(*) AS n FROM '+table+' WHERE user_id=?').get(b).n>0);
  const v=Object.values(stored[table]);
  assert.throws(()=>db.db.prepare('INSERT OR IGNORE INTO '+table+' VALUES('+v.map(()=>'?').join(',')+')').run(...v),/account fenced/);
 }
 assert.equal((await api(e,{action:'register',deviceId:'phone',preferences,subscription:sub(1)},a)).status,410);
 assert.equal((await api(e,{action:'schedule',baseRevision:0,reminder:record},a)).status,410);
 assert.equal((await api(e,{action:'test',deviceId:'phone'},a)).status,410);
 assert.equal((await api(e,{action:'purge',userId:b},b)).status,400);
 const sent=[];await runScheduler(e,{now,send:async(s,m)=>{sent.push(s.endpoint);return 201}});
 assert.ok(sent.length>0&&sent.every(x=>x.endsWith('2')));
 assert.equal(db.db.prepare('SELECT fenced_at FROM push_account_fences WHERE user_id=?').get(a).fenced_at,now);
});
test('purging after claim but before push submission suppresses the claimed job',async()=>{
 const e=fixture(),db=e.RINGBOUND_REMINDERS_DB;
 const a='00000000-0000-4000-8000-000000000001';
 await api(e,{action:'register',deviceId:'phone',preferences,subscription:sub(1)},a);
 await api(e,{action:'schedule',baseRevision:0,reminder:record},a);
 const prepare=db.prepare;let interleaved=false;
 db.prepare=sql=>{
  const stmt=prepare(sql);
  if(!sql.startsWith('SELECT 1 FROM push_deliveries j JOIN'))return stmt;
  return {bind:(...args)=>{const query=stmt.bind(...args);return {...query,first:async()=>{
   assert.equal(db.db.prepare("SELECT count(*) AS n FROM push_deliveries WHERE user_id=? AND status='claimed'").get(a).n,1);
   await purgeReminderProjection(db,a,{now});interleaved=true;return query.first();
  }}}};
 };
 let sent=0;await runScheduler(e,{now,send:async()=>{sent++;return 201}});
 assert.equal(interleaved,true);assert.equal(sent,0);
 assert.equal(db.db.prepare('SELECT count(*) AS n FROM push_deliveries WHERE user_id=?').get(a).n,0);
});

test('failed account purge rolls back the fence and all earlier deletions',async()=>{
 const e=fixture(),db=e.RINGBOUND_REMINDERS_DB;
 const a='00000000-0000-4000-8000-000000000001';
 await api(e,{action:'register',deviceId:'phone',preferences,subscription:sub(1)},a);
 await api(e,{action:'schedule',baseRevision:0,reminder:record},a);
 await api(e,{action:'test',deviceId:'phone'},a);
 db.db.exec("CREATE TRIGGER synthetic_purge_failure BEFORE DELETE ON push_devices BEGIN SELECT RAISE(ABORT,'synthetic failure'); END;");
 await assert.rejects(purgeReminderProjection(db,a,{now}),/synthetic failure/);
 assert.equal(db.db.prepare('SELECT count(*) AS n FROM push_account_fences').get().n,0);
 for(const t of ['push_devices','push_schedules','push_deliveries'])assert.ok(db.db.prepare('SELECT count(*) AS n FROM '+t+' WHERE user_id=?').get(a).n>0);
 db.db.exec('DROP TRIGGER synthetic_purge_failure');
 await purgeReminderProjection(db,a,{now});
 assert.equal(db.db.prepare('SELECT count(*) AS n FROM push_account_fences').get().n,1);
});

test('scheduler maintenance uses additive partial time indexes, bounds stale claims and prunes only expired receipts',async()=>{
 const e=fixture(),db=e.RINGBOUND_REMINDERS_DB,sql=db.db,day=86400000;
 // Model an existing installation before the additive index migration.
 sql.exec('DROP INDEX push_delivery_stale_claim; DROP INDEX push_delivery_terminal_expiry');
 const insert=sql.prepare('INSERT INTO push_deliveries VALUES(?,?,?,?,?,?,?,?,?)');
 const add=(id,status,updated)=>insert.run('maintenance-fixture',id,1,'2027-01-02','synthetic',now+day,now+day,status,updated);
 for(let i=0;i<105;i++)add('claim-'+i,'claimed',now-900000-105+i);
 for(let i=0;i<103;i++)add('expired-'+i,['accepted','invalid','failed','suppressed','uncertain'][i%5],now-7*day-103+i);
 add('queued','queued',now-8*day);
 add('recent-claim','claimed',now-900000);
 add('recent-receipt','accepted',now-7*day);
 for(let i=0;i<1000;i++)add('fresh-'+i,'accepted',now-i);
 const explain=(query,...args)=>sql.prepare('EXPLAIN QUERY PLAN '+query).all(...args).map(row=>row.detail).join(' | ');
 assert.match(explain("SELECT rowid FROM push_deliveries WHERE status='claimed' AND updated_at<? ORDER BY updated_at LIMIT ?",now-900000,100),/SCAN push_deliveries/);
 assert.match(explain("SELECT rowid FROM push_deliveries WHERE updated_at<? AND status NOT IN ('queued','claimed') ORDER BY updated_at LIMIT ?",now-7*day,100),/SCAN push_deliveries/);
 const migration=readFileSync(new URL('./maintenance-indexes.sql',import.meta.url),'utf8');
 sql.exec(migration);sql.exec(migration);
 const count=()=>sql.prepare('SELECT count(*) AS n FROM push_deliveries').get().n;
 assert.equal(count(),1211);
 const status=id=>sql.prepare('SELECT status,updated_at FROM push_deliveries WHERE reminder_id=?').get(id);
 const originalPrepare=db.prepare;
 let claimPlan,prunePlan;
 db.prepare=query=>{
  const stmt=originalPrepare(query);
  if(!query.includes('rowid IN (SELECT rowid FROM push_deliveries'))return stmt;
  return {bind:(...args)=>{
   const plan=explain(query,...args);
   if(query.startsWith('UPDATE'))claimPlan=plan;else if(query.startsWith('DELETE'))prunePlan=plan;
   return stmt.bind(...args);
  }};
 };
 const send=async()=>{throw Error('maintenance must not send a push')};
 await runScheduler(e,{now,send});
 assert.match(claimPlan,/SEARCH push_deliveries USING (?:COVERING )?INDEX push_delivery_stale_claim/);
 assert.match(prunePlan,/SEARCH push_deliveries USING (?:COVERING )?INDEX push_delivery_terminal_expiry/);
 assert.equal(count(),1111);
 for(let i=0;i<100;i++)assert.deepEqual({...status('claim-'+i)},{status:'uncertain',updated_at:now});
 for(let i=100;i<105;i++)assert.equal(status('claim-'+i).status,'claimed');
 for(let i=0;i<100;i++)assert.equal(status('expired-'+i),undefined);
 for(let i=100;i<103;i++)assert.ok(status('expired-'+i));
 assert.equal(status('queued').status,'queued');
 assert.equal(status('recent-claim').status,'claimed');
 assert.equal(status('recent-receipt').status,'accepted');
 await runScheduler(e,{now,send});
 assert.equal(count(),1108);
 for(let i=100;i<105;i++)assert.equal(status('claim-'+i).status,'uncertain');
 for(let i=100;i<103;i++)assert.equal(status('expired-'+i),undefined);
 assert.equal(sql.prepare("SELECT count(*) AS n FROM push_deliveries WHERE reminder_id LIKE 'fresh-%'").get().n,1000);
});

test('linked task push carries only a safe local target even when lock-screen text is hidden',async()=>{
 const e=fixture();
 await api(e,{action:'register',deviceId:'device',preferences:{...preferences,details:false},subscription:sub(1)});
 await api(e,{action:'schedule',baseRevision:0,reminder:{...record,id:'task_test-id',repeat:'none'}});
 const messages=[];
 await runScheduler(e,{now,send:async(_sub,message)=>{messages.push(message);return 201}});
 assert.equal(messages.length,1);assert.equal(messages[0].task,'test-id');
 assert.equal(messages[0].body,'Something to remember.');
});

test('opaque imported Google task target is accepted, delivered once, and rescheduled or cancelled by the same ID',async()=>{
 const {projectTaskReminders}=await import('../../task-scheduling.js');
 const {reminderProjection}=await import('../../background-reminders.js');
 const task={id:'gt:synthetic-account:synthetic-list:synthetic-item',title:'A task',date:'2027-01-02',time:'10:15',taskReminder:{minutes:15,zone:'Europe/London'}};
 const e=fixture(),at=now-60000,messages=[],send=async(_sub,m)=>{messages.push(m);return 201};
 const project=async()=>reminderProjection(await projectTaskReminders([task]),{},'Europe/London')[0];
 await api(e,{action:'register',deviceId:'phone',preferences:{...preferences,details:false},subscription:sub(1)},'owner-a',at);
 const before=await project();assert.match(before.id,/^task_g_v1_[a-f0-9]{64}$/);assert.equal(before.time,'10:00');
 const added=await api(e,{action:'schedule',baseRevision:0,reminder:before},'owner-a',at);assert.equal(added.status,200);
 task.time='10:30';const after=await project();assert.equal(after.id,before.id);assert.equal(after.time,'10:15');
 const moved=await api(e,{action:'schedule',baseRevision:added.revision,reminder:after},'owner-a',at);assert.equal(moved.status,200);
 await runScheduler(e,{now,send});assert.equal(messages.length,0);
 await runScheduler(e,{now:now+15*60000,send});await runScheduler(e,{now:now+15*60000+1000,send});assert.equal(messages.length,1);assert.equal(messages[0].task,after.id.slice(5));assert.equal(messages[0].body,'Something to remember.');assert.doesNotMatch(JSON.stringify(messages),/synthetic-account|synthetic-list|synthetic-item/);
 task.time='11:15';const future=await project();const changed=await api(e,{action:'schedule',baseRevision:moved.revision,reminder:future},'owner-a',now+15*60000);assert.equal(changed.status,200);task.taskReminder=null;assert.equal(await project(),undefined);
 assert.equal((await api(e,{action:'cancel',baseRevision:changed.revision,reminderId:future.id},'owner-a',now+15*60000)).status,200);
 await runScheduler(e,{now:now+60*60000,send});assert.equal(messages.length,1);
});
