export const pad=n=>String(n).padStart(2,'0');
export const dateKey=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
export const parseDate=s=>new Date(Number(s.slice(0,4)),Number(s.slice(5,7))-1,Number(s.slice(8,10)),12);
export const addDays=(s,n)=>{const d=parseDate(s);d.setDate(d.getDate()+n);return dateKey(d);};
export const monday=s=>{const d=parseDate(s);return addDays(s,-((d.getDay()+6)%7));};
export function isoWeek(s){const d=parseDate(s);const u=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));u.setUTCDate(u.getUTCDate()+4-(u.getUTCDay()||7));const year=u.getUTCFullYear();return {year,week:Math.ceil((((u-new Date(Date.UTC(year,0,1)))/86400000)+1)/7)};}
export function monthCells(year,month){const first=`${year}-${pad(month+1)}-01`,start=monday(first);return Array.from({length:42},(_,i)=>addDays(start,i));}
export function eventOnDate(event,date){
  if(event.deleted||date<event.date)return false;
  if(event.until&&date>event.until)return false;
  if(event.exdates?.includes(date))return false;
  if(!event.repeat||event.repeat==='none')return date>=event.date&&date<=(event.lastDate||event.date);
  const a=parseDate(event.date),b=parseDate(date);
  if(event.repeat==='daily')return true;
  if(event.repeat==='weekly')return a.getDay()===b.getDay();
  if(event.repeat==='monthly')return a.getDate()===b.getDate();
  if(event.repeat==='yearly')return a.getMonth()===b.getMonth()&&a.getDate()===b.getDate();
  return false;
}
// Resolve starts rather than days covered by a multi-day entry. Candidate days
// straddle midnight even when the reminder leads the appointment by a day.
export function dueCalendarReminders(events,now=new Date(),previouslyShown=new Map(),scope=''){
 const at=now.getTime(),windowMs=60_000,found=[];
 if(!Number.isFinite(at))return found;
 for(const [key,due] of previouslyShown)if(at-due>24*60*60_000)previouslyShown.delete(key);
 for(const event of events){
  if(event.deleted||!event.id||!event.date||!/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(event.time||'')||event.reminder==null||String(event.reminder).trim()==='')continue;
  const minutes=Number(event.reminder);
  if(!Number.isInteger(minutes)||minutes<0||minutes>7*24*60)continue;
  const daysBefore=minutes>=1440&&minutes%1440===0?minutes/1440:0,lead=minutes*60_000;
  const candidates=new Set([at-windowMs+1,at].map(t=>daysBefore?addDays(dateKey(new Date(t)),daysBefore):dateKey(new Date(t+lead))));
  for(const date of candidates){
   if((!event.repeat||event.repeat==='none')&&date!==event.date)continue;
   if(!eventOnDate(event,date))continue;
   const due=daysBefore?new Date(`${addDays(date,-daysBefore)}T${event.time}`).getTime():new Date(`${date}T${event.time}`).getTime()-lead;
   const key=JSON.stringify([scope,event.id,date]);
   if(!Number.isFinite(due)||at<due||at-due>=windowMs||previouslyShown.has(key))continue;
   previouslyShown.set(key,due);
   found.push({event,date,due});
  }
 }
 return found;
}
export const formatDate=(date,opts={})=>parseDate(date).toLocaleDateString('en-GB',opts);
export function escapeICS(s=''){return String(s).replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');}
export function toICS(events){const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Unbound//Planner//EN','CALSCALE:GREGORIAN'];for(const e of events.filter(e=>!e.deleted&&!e.google)){lines.push('BEGIN:VEVENT',`UID:${e.id}@unbound.local`,`DTSTAMP:${new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'')}`);const day=e.date.replace(/-/g,'');if(!e.time){lines.push(`DTSTART;VALUE=DATE:${day}`,`DTEND;VALUE=DATE:${addDays(e.lastDate||e.date,1).replace(/-/g,'')}`);}else{lines.push(`DTSTART:${day}T${e.time.replace(':','')}00`,`DTEND:${(e.endDate||e.date).replace(/-/g,'')}T${(e.endTime||e.time).replace(':','')}00`);}lines.push(`SUMMARY:${escapeICS(e.title)}`);if(e.notes)lines.push(`DESCRIPTION:${escapeICS(e.notes)}`);if(e.location)lines.push(`LOCATION:${escapeICS(e.location)}`);if(e.repeat&&e.repeat!=='none')lines.push(`RRULE:FREQ=${e.repeat.toUpperCase()}`);if(e.reminder!==''&&e.reminder!=null){lines.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Reminder',`TRIGGER:-PT${Number(e.reminder)}M`,'END:VALARM');}lines.push('END:VEVENT');}lines.push('END:VCALENDAR');return lines.join('\r\n');}
