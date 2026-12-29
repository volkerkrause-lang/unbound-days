// Development-only, authenticated minimal reminder projection. No service role
// key; the configured Supabase auth endpoint verifies the user's bearer token.
import {reminderIdOk,validateSubscription,validatePreferences,validateSchedule,nextOccurrence,seal,unseal,hash} from '../lib/reminder-model.js';
const ORIGIN='https://unbound-development.pages.dev';
const headers={'Content-Type':'application/json','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const reply=(status,data)=>new Response(JSON.stringify(data),{status,headers});
const q=(db,sql,...args)=>db.prepare(sql).bind(...args);
const changes=r=>Number(r?.meta?.changes||0);
const ok=(data={})=>reply(200,{ok:true,...data});
const err=(status,error)=>reply(status,{ok:false,error});
const tokenOk=s=>typeof s==='string'&&/^Bearer [A-Za-z0-9._-]{20,8192}$/.test(s);
async function readBody(req){
 if(!req.body||!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))throw Error('Invalid request');
 const max=32768,declared=Number(req.headers.get('content-length')||0);
 if(!Number.isFinite(declared)||declared>max)throw Error('Invalid request');
 const reader=req.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});let size=0,body='',timer;
 try{
  await Promise.race([(async()=>{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>max)throw Error('Invalid request');body+=decoder.decode(value,{stream:true})}body+=decoder.decode()})(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Invalid request')),3500)})]);
  const parsed=JSON.parse(body);if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw Error('Invalid request');return parsed;
 }finally{clearTimeout(timer);void reader.cancel().catch(()=>{});}
}
export async function verifyReminderUser(req,env,fetcher=fetch){
 const authorization=req.headers.get('Authorization');
 if(!tokenOk(authorization)||!env.RINGBOUND_REMINDER_AUTH_URL||!env.RINGBOUND_REMINDER_AUTH_KEY||!env.RINGBOUND_OWNER_EMAIL)return null;
 const base=new URL(env.RINGBOUND_REMINDER_AUTH_URL);
 if(base.protocol!=='https:'||!/^([a-z0-9]+)\.supabase\.co$/.test(base.hostname)||base.port||base.username||base.password||base.pathname!=='/'||base.search||base.hash)return null;
 const response=await fetcher(new URL('/auth/v1/user',base),{headers:{Authorization:authorization,apikey:env.RINGBOUND_REMINDER_AUTH_KEY},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(6000)});
 if(!response.ok)return null;
 const user=await response.json();
 if(typeof user?.id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(user.id)||!user.email_confirmed_at||typeof user.email!=='string'||user.email.toLowerCase()!==env.RINGBOUND_OWNER_EMAIL.trim().toLowerCase())return null;
 return user.id;
}
export async function reminderApi(request,env,{now=Date.now(),verify=verifyReminderUser}={}){
 if(new URL(request.url).origin!==ORIGIN||request.headers.get('Origin')!==ORIGIN||request.method!=='POST'||env.RINGBOUND_REMINDERS_ENABLED!=='true'||!env.RINGBOUND_REMINDERS_DB||!env.RINGBOUND_REMINDER_CIPHER_KEY||!env.RINGBOUND_VAPID_PUBLIC_KEY)return err(404,'Background service unavailable');
 const db=env.RINGBOUND_REMINDERS_DB,key=env.RINGBOUND_REMINDER_CIPHER_KEY;
 let user;
 try{user=await verify(request,env)}catch{return err(503,'Account verification unavailable')}
 if(!user)return err(401,'Sign in to the authorised development account');
 let body;try{body=await readBody(request)}catch{return err(400,'Invalid request')}
 const action=body.action,deviceId=body.deviceId;
 try{
  if(await q(db,'SELECT 1 FROM push_account_fences WHERE user_id=?',user).first())return err(410,'Reminder access has been withdrawn');
  if(action==='config')return ok({publicKey:env.RINGBOUND_VAPID_PUBLIC_KEY});
  if(action==='list'){
   const devices=await q(db,'SELECT device_id,preferences_json,updated_at FROM push_devices WHERE user_id=? ORDER BY updated_at DESC LIMIT 12',user).all();
   const schedules=await q(db,'SELECT reminder_id,revision,enabled,next_due,next_day,updated_at FROM push_schedules WHERE user_id=? ORDER BY updated_at DESC LIMIT 500',user).all();
   const recent=await q(db,'SELECT reminder_id,device_id,occurrence_day,status,updated_at FROM push_deliveries WHERE user_id=? ORDER BY updated_at DESC LIMIT 20',user).all();
   return ok({recentDeliveries:recent.results||[],devices:(devices.results||[]).map(x=>({id:x.device_id,preferences:JSON.parse(x.preferences_json),updatedAt:x.updated_at})),schedules:(schedules.results||[]).map(x=>({id:x.reminder_id,revision:x.revision,enabled:!!x.enabled,nextDue:x.next_due,nextDay:x.next_day,updatedAt:x.updated_at}))});
  }
  if(action==='register'){
   if(!reminderIdOk(deviceId))return err(400,'Invalid device');
   const sub=validateSubscription(body.subscription),preference=validatePreferences(body.preferences),endpointHash=await hash(sub.endpoint);
   const attached=await q(db,'SELECT user_id,device_id FROM push_devices WHERE endpoint_hash=?',endpointHash).first();
   if(attached&&(attached.user_id!==user||attached.device_id!==deviceId))return err(409,'This browser subscription is linked to a different device. Disconnect it first.');
   const device=await q(db,'SELECT 1 FROM push_devices WHERE user_id=? AND device_id=?',user,deviceId).first();
   if(!device){const count=await q(db,'SELECT count(*) AS count FROM push_devices WHERE user_id=?',user).first();if(count.count>=12)return err(400,'Remove an old device first')}
   const cipher=await seal(sub,key,user+'/'+deviceId);
   await q(db,'INSERT INTO push_devices(user_id,device_id,endpoint_hash,subscription_cipher,preferences_json,enabled,updated_at) VALUES(?,?,?,?,?,?,?) ON CONFLICT(user_id,device_id) DO UPDATE SET endpoint_hash=excluded.endpoint_hash,subscription_cipher=excluded.subscription_cipher,preferences_json=excluded.preferences_json,enabled=excluded.enabled,updated_at=excluded.updated_at',user,deviceId,endpointHash,cipher,JSON.stringify(preference),Number(preference.enabled),now).run();
   return ok({deviceId});
  }
  if(action==='preferences'){
   if(!reminderIdOk(deviceId))return err(400,'Invalid device');
   const p=validatePreferences(body.preferences),result=await q(db,'UPDATE push_devices SET preferences_json=?,enabled=?,updated_at=? WHERE user_id=? AND device_id=?',JSON.stringify(p),Number(p.enabled),now,user,deviceId).run();
   return changes(result)?ok():err(404,'Device not found');
  }
  if(action==='remove-device'){
   if(!reminderIdOk(deviceId))return err(400,'Invalid device');
   await db.batch([q(db,'DELETE FROM push_devices WHERE user_id=? AND device_id=?',user,deviceId),q(db,"UPDATE push_deliveries SET status='suppressed',updated_at=? WHERE user_id=? AND device_id=? AND status='queued'",now,user,deviceId)]);
   return ok();
  }
  if(action==='schedule'||action==='cancel'){
   const id=body.reminder?.id||body.reminderId,base=body.baseRevision;
   if(!reminderIdOk(id)||id.startsWith('test_')||!Number.isSafeInteger(base)||base<0)return err(400,'Invalid revision');
   const old=await q(db,'SELECT * FROM push_schedules WHERE user_id=? AND reminder_id=?',user,id).first();
   if(action==='cancel'){
    if(!old){
     if(base!==0)return err(409,'Schedule changed on another device');
     const cipher=await seal('',key,user+'/'+id);
     const result=await q(db,"INSERT OR IGNORE INTO push_schedules(user_id,reminder_id,revision,schedule_json,title_cipher,enabled,next_due,next_day,updated_at) VALUES(?,?,1,'{}',?,0,NULL,NULL,?)",user,id,cipher,now).run();
     return changes(result)?ok({revision:1}):err(409,'Schedule changed on another device');
    }
    if(!old.enabled)return ok({revision:old.revision});
    if(old.revision!==base)return err(409,'Schedule changed on another device');
    const cipher=await seal('',key,user+'/'+id);
    const result=await q(db,"UPDATE push_schedules SET revision=revision+1,schedule_json='{}',title_cipher=?,enabled=0,next_due=NULL,next_day=NULL,updated_at=? WHERE user_id=? AND reminder_id=? AND revision=?",cipher,now,user,id,base).run();
    return changes(result)?ok({revision:base+1}):err(409,'Schedule changed on another device');
   }
   const {schedule,title}=validateSchedule(body.reminder);
   const json=JSON.stringify(schedule);
   if(old&&old.schedule_json===json&&Boolean(old.enabled)===schedule.enabled&&(await unseal(old.title_cipher,key,user+'/'+id))===title)return ok({revision:old.revision});
   if((old?.revision||0)!==base)return err(409,'Schedule changed on another device');
   if(!old){const count=await q(db,'SELECT count(*) AS count FROM push_schedules WHERE user_id=?',user).first();if(count.count>=500)return err(400,'Reminder capacity reached')}
   const next=nextOccurrence(schedule,now-120000),cipher=await seal(title,key,user+'/'+id);
   if(old){
    const result=await q(db,'UPDATE push_schedules SET revision=revision+1,schedule_json=?,title_cipher=?,enabled=?,next_due=?,next_day=?,updated_at=? WHERE user_id=? AND reminder_id=? AND revision=?',json,cipher,Number(schedule.enabled),next?.due??null,next?.day??null,now,user,id,base).run();
    return changes(result)?ok({revision:base+1}):err(409,'Schedule changed on another device');
   }
   const result=await q(db,'INSERT OR IGNORE INTO push_schedules(user_id,reminder_id,revision,schedule_json,title_cipher,enabled,next_due,next_day,updated_at) VALUES(?,?,1,?,?,?,?,?,?)',user,id,json,cipher,Number(schedule.enabled),next?.due??null,next?.day??null,now).run();
   return changes(result)?ok({revision:1}):err(409,'Schedule changed on another device');
  }
  if(action==='test'){
   if(!reminderIdOk(deviceId))return err(400,'Invalid device');
   const device=await q(db,'SELECT preferences_json FROM push_devices WHERE user_id=? AND device_id=? AND enabled=1',user,deviceId).first();if(!device)return err(404,'Connect this device first');
   const id='test_'+deviceId,old=await q(db,'SELECT revision,updated_at FROM push_schedules WHERE user_id=? AND reminder_id=?',user,id).first();
   if(old&&now-old.updated_at<120000)return err(429,'Wait two minutes between tests');
   const day=new Date(now).toISOString().slice(0,10),revision=(old?.revision||0)+1,cipher=await seal('Your Ringbound test reminder',key,user+'/'+id);
   const row=JSON.stringify({id,day,time:'00:00',zone:'UTC',repeat:'none',enabled:true,skip:[]});
   await db.batch([
    q(db,'INSERT INTO push_schedules(user_id,reminder_id,revision,schedule_json,title_cipher,enabled,next_due,next_day,updated_at) VALUES(?,?,?,?,?,1,NULL,NULL,?) ON CONFLICT(user_id,reminder_id) DO UPDATE SET revision=excluded.revision,schedule_json=excluded.schedule_json,title_cipher=excluded.title_cipher,updated_at=excluded.updated_at',user,id,revision,row,cipher,now),
    q(db,"INSERT OR IGNORE INTO push_deliveries(user_id,reminder_id,revision,occurrence_day,device_id,due_at,available_at,status,updated_at) VALUES(?,?,?,?,?,?,?,'queued',?)",user,id,revision,day,deviceId,now,now,now)
   ]);
   return ok({status:'queued'});
  }
  return err(400,'Unsupported action');
 }catch{/* Never leak database, token, title, endpoint or key information. */return err(400,'Reminder request could not be saved. Review the settings and try again.')}
}
// Pages uses a private service binding. All delivery keys stay in the
// isolated scheduler Worker, not the Pages build environment.
export async function onRequest({request,env}){
 if(new URL(request.url).origin!==ORIGIN||request.method!=='POST'||request.headers.get('Origin')!==ORIGIN||env.RINGBOUND_REMINDERS_ENABLED!=='true'||!env.RINGBOUND_REMINDERS_SERVICE)
  return err(404,'Background service unavailable');
 try{return await env.RINGBOUND_REMINDERS_SERVICE.fetch(request)}catch{return err(503,'Background service unavailable')}
}
