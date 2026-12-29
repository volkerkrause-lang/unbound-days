// Internal primitive only: NEVER expose as a browser action. The future
// trusted account-deletion orchestrator must derive userId from fresh
// authentication, not client input. D1 batch executes atomically.
export async function purgeReminderProjection(db,userId,{now=Date.now()}={}){
 if(typeof userId!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(userId)||!Number.isSafeInteger(now)||now<0)throw Error('Invalid verified account');
 const q=(sql,...args)=>db.prepare(sql).bind(...args);
 await db.batch([
  q('INSERT OR IGNORE INTO push_account_fences(user_id,fenced_at) VALUES(?,?)',userId,now),
  q('DELETE FROM push_deliveries WHERE user_id=?',userId),
  q('DELETE FROM push_schedules WHERE user_id=?',userId),
  q('DELETE FROM push_devices WHERE user_id=?',userId)
 ]);
 return {fenced:true};
}
