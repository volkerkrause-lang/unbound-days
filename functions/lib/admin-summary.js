// Bounded aggregate dashboard schema. No user records, credentials or raw provider errors.
const text=(v,n)=>typeof v==='string'&&v.length>0&&v.length<=n;
const date=v=>text(v,40)&&Number.isFinite(Date.parse(v));
export const adminMetricKeys={
 r2:['storage','storageAllowance','classA','classB','overage','reset'],
 d1:['database','databaseLimit','accountLimit','reads','writes','overage','reset'],
 supabase:['database','storage','egress','restriction','overage','reset'],
 github:['repository','actions','artifacts','cache','rateLimit','overage','reset']
};
const statuses=['healthy','watch','action-needed','unavailable'];
export function validateAdminSummary(v){
 if(!v||v.schema!==1||!date(v.updatedAt)||!v.services||!v.costs||!Array.isArray(v.messages)||v.messages.length>50)return null;
 const services={};
 for(const [key,keys] of Object.entries(adminMetricKeys)){
  const s=v.services[key];if(!s||!statuses.includes(s.status)||!(s.asOf===null||date(s.asOf))||!s.metrics)return null;
  const metrics={};for(const k of keys){const m=s.metrics[k];if(m!==undefined&&m!==null&&!text(m,180))return null;metrics[k]=m??null;}
  services[key]={status:s.status,asOf:s.asOf,metrics};
 }
 const costs={};for(const k of ['estimated','charged','overage','reset']){const x=v.costs[k];if(x!==undefined&&x!==null&&!text(x,220))return null;costs[k]=x??null;}
 const seen=new Set(),messages=[];
 for(const m of v.messages){
  if(!m||!text(m.id,100)||!/^[a-z0-9-]+$/.test(m.id)||seen.has(m.id)||!text(m.title,100)||!['r2','d1','supabase','github','google','ringbound','backup','notifications'].includes(m.service)||!date(m.time)||!['information','warning','critical'].includes(m.severity)||!text(m.explanation,350)||!(m.action===undefined||m.action===null||text(m.action,220)))return null;
  seen.add(m.id);messages.push({id:m.id,title:m.title,service:m.service,time:m.time,severity:m.severity,explanation:m.explanation,action:m.action??null});
 }
 // Counts are supplied only by a verified aggregate session/auth source; null is unknown.
 const count=x=>x===null||x===undefined?null:Number.isSafeInteger(x)&&x>=0?x:NaN;
 const active=count(v.users?.active),registered=count(v.users?.registered),sessions=count(v.users?.sessions),heartbeatAt=v.users?.heartbeatAt??null;
 if([active,registered,sessions].some(Number.isNaN)||!(heartbeatAt===null||date(heartbeatAt))||(active!==null&&!heartbeatAt)||(sessions!==null&&!heartbeatAt))return null;
 return {schema:1,updatedAt:v.updatedAt,services,costs,messages,users:{active,registered,sessions,heartbeatAt}};
}
