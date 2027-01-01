import {nextOccurrence,quietDelivery,unseal,validateSubscription,hash} from '../../functions/lib/reminder-model.js';
import {buildPushPayload} from '@block65/webcrypto-web-push';
import {reminderApi} from '../../functions/api/reminders.js';
const ttl=86400000,limit=8,maintenanceLimit=100;
const q=(db,sql,...args)=>db.prepare(sql).bind(...args);
const rows=async stmt=>(await stmt.all()).results||[];
const changed=result=>Number(result?.meta?.changes||0);
const identities=d=>[d.user_id,d.reminder_id,d.revision,d.occurrence_day,d.device_id];
const identityWhere='user_id=? AND reminder_id=? AND revision=? AND occurrence_day=? AND device_id=?';
export async function sendPush(subscription,message,vapid,fetcher=fetch){
 const valid=validateSubscription(subscription);
 const init=await buildPushPayload({data:message,options:{ttl:120,urgency:'normal',topic:message.tag.slice(0,32)}},valid,vapid);
 const response=await fetcher(valid.endpoint,{...init,method:'POST',redirect:'error',signal:AbortSignal.timeout(7500)});
 return response.status;
}
export async function runScheduler(env,{now=Date.now(),send=sendPush}={}){
 if(env.RINGBOUND_REMINDERS_ENABLED!=='true'||!env.RINGBOUND_REMINDERS_DB||!env.RINGBOUND_REMINDER_CIPHER_KEY||!env.RINGBOUND_VAPID_PUBLIC_KEY||!env.RINGBOUND_VAPID_PRIVATE_KEY)return {enabled:false};
 const db=env.RINGBOUND_REMINDERS_DB,secret=env.RINGBOUND_REMINDER_CIPHER_KEY;
 const due=await rows(q(db,'SELECT * FROM push_schedules WHERE enabled=1 AND next_due IS NOT NULL AND next_due<=? ORDER BY next_due LIMIT ?',now,limit));
 let enqueued=0,accepted=0,invalid=0;
 for(const r of due){
  const schedule=JSON.parse(r.schedule_json);
  const next=nextOccurrence(schedule,Math.max(now,r.next_due));
  const devices=await rows(q(db,'SELECT device_id,preferences_json FROM push_devices WHERE user_id=? AND enabled=1 LIMIT 12',r.user_id));
  const batch=[];
  for(const device of devices){
   const preference=JSON.parse(device.preferences_json),available=quietDelivery(r.next_due,now,preference);
   batch.push(q(db,`INSERT OR IGNORE INTO push_deliveries(user_id,reminder_id,revision,occurrence_day,device_id,due_at,available_at,status,updated_at)
      SELECT ?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM push_schedules WHERE user_id=? AND reminder_id=? AND revision=? AND enabled=1 AND next_due=?)`,
       r.user_id,r.reminder_id,r.revision,r.next_day,device.device_id,r.next_due,available??now,available===null?'suppressed':'queued',now,r.user_id,r.reminder_id,r.revision,r.next_due));
  }
  batch.push(q(db,'UPDATE push_schedules SET next_due=?,next_day=? WHERE user_id=? AND reminder_id=? AND revision=? AND next_due=?',next?.due??null,next?.day??null,r.user_id,r.reminder_id,r.revision,r.next_due));
  const result=await db.batch(batch);
  enqueued+=result.slice(0,-1).reduce((n,r)=>n+changed(r),0);
 }
 const jobs=await rows(q(db,'SELECT * FROM push_deliveries WHERE status=\'queued\' AND available_at<=? ORDER BY available_at LIMIT ?',now,limit));
 for(const job of jobs){
  const ids=identities(job);
  const current=await q(db,'SELECT s.title_cipher,d.subscription_cipher,d.preferences_json,d.endpoint_hash FROM push_schedules s JOIN push_devices d ON d.user_id=s.user_id WHERE s.user_id=? AND s.reminder_id=? AND s.revision=? AND s.enabled=1 AND d.device_id=? AND d.enabled=1',job.user_id,job.reminder_id,job.revision,job.device_id).first();
  const pref=current?JSON.parse(current.preferences_json):null;
  const isTest=job.reminder_id.startsWith('test_');
  const available=pref?(isTest?(pref.enabled&&now-job.due_at<120000?now:null):quietDelivery(job.due_at,now,pref)):null;
  if(available===null){
   await q(db,`UPDATE push_deliveries SET status='suppressed',updated_at=? WHERE ${identityWhere} AND status='queued'`,now,...ids).run();continue;
  }
  if(available>now){
   await q(db,`UPDATE push_deliveries SET available_at=?,updated_at=? WHERE ${identityWhere} AND status='queued'`,available,now,...ids).run();continue;
  }
  // Claim before contacting the push service. Overlapping cron invocations
  // cannot both deliver. An uncertain transport is not blindly retried.
  const claimed=await q(db,`UPDATE push_deliveries SET status='claimed',updated_at=? WHERE ${identityWhere} AND status='queued' AND EXISTS(SELECT 1 FROM push_schedules WHERE user_id=? AND reminder_id=? AND revision=? AND enabled=1) AND EXISTS(SELECT 1 FROM push_devices WHERE user_id=? AND device_id=? AND enabled=1 AND endpoint_hash=?)`,now,...ids,job.user_id,job.reminder_id,job.revision,job.user_id,job.device_id,current.endpoint_hash).run();
  if(!changed(claimed))continue;
  let status='uncertain';
  try{
   const subscription=await unseal(current.subscription_cipher,secret,job.user_id+'/'+job.device_id);
   const title=pref.details?await unseal(current.title_cipher,secret,job.user_id+'/'+job.reminder_id):'';
   const tag=(await hash(JSON.stringify(ids))).slice(0,32);
   const message={kind:'ringbound-reminder',title:'Ringbound reminder',body:isTest?'Your Ringbound test reminder':title||'Something to remember.',day:job.occurrence_day,tag,...(/^task_[A-Za-z0-9_-]{1,123}$/.test(job.reminder_id)?{task:job.reminder_id.slice(5)}:{})};
   // The async crypto above leaves a window for account purge, edits and
   // device removal. Re-read the exact claim and its current projection before
   // submitting a push. Once the push provider receives it, it cannot be recalled.
   const stillCurrent=await q(db,`SELECT 1 FROM push_deliveries j JOIN push_schedules s ON s.user_id=j.user_id AND s.reminder_id=j.reminder_id AND s.revision=j.revision JOIN push_devices d ON d.user_id=j.user_id AND d.device_id=j.device_id WHERE j.user_id=? AND j.reminder_id=? AND j.revision=? AND j.occurrence_day=? AND j.device_id=? AND j.status='claimed' AND s.enabled=1 AND d.enabled=1 AND s.title_cipher=? AND d.subscription_cipher=? AND d.preferences_json=?`,...ids,current.title_cipher,current.subscription_cipher,current.preferences_json).first();
   if(!stillCurrent){
    await q(db,`UPDATE push_deliveries SET status='suppressed',updated_at=? WHERE ${identityWhere} AND status='claimed'`,now,...ids).run();
    continue;
   }
   const http=await send(subscription,message,{subject:'mailto:support@ringbound.uk',publicKey:env.RINGBOUND_VAPID_PUBLIC_KEY,privateKey:env.RINGBOUND_VAPID_PRIVATE_KEY});
   if(http>=200&&http<300){status='accepted';accepted++}
   else if(http===404||http===410){
    status='invalid';invalid++;
    await q(db,'DELETE FROM push_devices WHERE user_id=? AND device_id=? AND endpoint_hash=?',job.user_id,job.device_id,current.endpoint_hash).run();
   }else status='failed';
  }catch{/* No payload, endpoint or token logging; a lost response is uncertain. */}
  await q(db,`UPDATE push_deliveries SET status=?,updated_at=? WHERE ${identityWhere} AND status='claimed'`,status,now,...ids).run();
 }
 // No blind retry after an interrupted send. Partial time indexes keep
 // both oldest-first sweeps bounded even with a large delivery history.
 await q(db,"UPDATE push_deliveries SET status='uncertain',updated_at=? WHERE rowid IN (SELECT rowid FROM push_deliveries WHERE status='claimed' AND updated_at<? ORDER BY updated_at LIMIT ?)",now,now-900000,maintenanceLimit).run();
 await q(db,"DELETE FROM push_deliveries WHERE rowid IN (SELECT rowid FROM push_deliveries WHERE updated_at<? AND status NOT IN ('queued','claimed') ORDER BY updated_at LIMIT ?)",now-7*ttl,maintenanceLimit).run();
 return {enabled:true,enqueued,accepted,invalid};
}
export default {
 fetch(request,env){return reminderApi(request,env)},
 scheduled(_event,env,ctx){ctx.waitUntil(runScheduler(env).catch(()=>({enabled:false})))}
};
