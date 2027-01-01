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
// Resolve a saved wall-clock reminder in its original IANA zone. An overlap
// uses the earlier instant; a nonexistent spring-forward minute is rejected.
export function reminderLocalParts(at,zone){
 const f=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
 const p=Object.fromEntries(f.formatToParts(new Date(at)).filter(x=>x.type!=='literal').map(x=>[x.type,x.value]));
 return {date:p.year+'-'+p.month+'-'+p.day,time:p.hour+':'+p.minute,second:p.second};
}
export function reminderInstant(day,time,zone){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day||'')||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time||''))return null;
 const wall=Date.parse(day+'T'+time+':00Z');if(!Number.isFinite(wall)||new Date(wall).toISOString().slice(0,10)!==day)return null;
 if(!zone){const local=new Date(day+'T'+time);return dateKey(local)===day&&pad(local.getHours())+':'+pad(local.getMinutes())===time?+local:null;}
 try{
  const offsets=new Set([-86400000,0,86400000].map(delta=>{const at=wall+delta,p=reminderLocalParts(at,zone);return Date.parse(p.date+'T'+p.time+':'+p.second+'Z')-at;}));
  const candidates=[...offsets].map(o=>wall-o).filter(at=>{const p=reminderLocalParts(at,zone);return p.date===day&&p.time===time;});
  return candidates.length?Math.min(...candidates):null;
 }catch{return null;}
}
export const reminderOccurrenceKey=(id,day)=>'reminder-status:'+encodeURIComponent(id)+':'+day;
// Resolve starts rather than days covered by a multi-day entry. Candidate days
// straddle midnight even when the reminder leads the appointment by a day.
export function dueCalendarReminders(events,now=new Date(),previouslyShown=new Map(),scope='',shouldNotify=()=>true){
 const at=now.getTime(),windowMs=60_000,found=[];
 if(!Number.isFinite(at))return found;
 for(const [key,due] of previouslyShown)if(at-due>24*60*60_000)previouslyShown.delete(key);
 for(const event of events){
  if(event.deleted||event.reminderEnabled===false||!event.id||!event.date||!/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(event.time||'')||event.reminder==null||String(event.reminder).trim()==='')continue;
  const minutes=Number(event.reminder);
  if(!Number.isInteger(minutes)||minutes<0||minutes>7*24*60)continue;
  const daysBefore=minutes>=1440&&minutes%1440===0?minutes/1440:0,lead=minutes*60_000;
  const zoned=event.source==='notebook-reminder'&&event.reminderTimeZone;
  const localDay=t=>{try{return zoned?reminderLocalParts(t,event.reminderTimeZone).date:dateKey(new Date(t))}catch{return dateKey(new Date(t))}};
  const candidates=new Set([at-windowMs+1,at].map(t=>daysBefore?addDays(localDay(t),daysBefore):localDay(t+lead)));
  for(const date of candidates){
   if((!event.repeat||event.repeat==='none')&&date!==event.date)continue;
   if(!eventOnDate(event,date)||!shouldNotify(event,date))continue;
   const due=zoned?reminderInstant(date,event.time,event.reminderTimeZone):daysBefore?new Date(`${addDays(date,-daysBefore)}T${event.time}`).getTime():new Date(`${date}T${event.time}`).getTime()-lead;
   const key=JSON.stringify(event.taskRepeatOccurrence?[scope,event.id,date,event.time]:[scope,event.id,date]);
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

// Click-only links: no map request or WhatsApp message is made by viewing the notebook.
export function eventMapsUrl(value){
 const query=String(value??'').trim();
 if(!query)return '';
 try{
  const u=new URL(query);
  if(u.protocol==='https:'&&!u.username&&!u.password&&(
   (['google.com','www.google.com'].includes(u.hostname)&&/^\/maps(?:\/|$)/.test(u.pathname))||
   ['maps.google.com','maps.app.goo.gl'].includes(u.hostname)))return u.href;
 }catch{}
 const url=new URL('https://www.google.com/maps/search/');
 url.searchParams.set('api','1');
 url.searchParams.set('query',query);
 return url.href;
}
export function eventWhatsAppUrl({title,date,time,endDate,endTime}){
 title=String(title??'').trim();
 if(!title||!/^\d{4}-\d{2}-\d{2}$/.test(date??''))return '';
 const day=d=>formatDate(d,{weekday:'short',day:'numeric',month:'short',year:'numeric'});
 const start=day(date)+(time?' at '+time:' (all day)');
 const end=endDate&&endDate!==date&&/^\d{4}-\d{2}-\d{2}$/.test(endDate)?' to '+day(endDate)+(time&&endTime?' at '+endTime:''):time&&endTime?' to '+endTime:'';
 return 'https://wa.me/?text='+encodeURIComponent('Reminder: '+title+'\n'+start+end);
}
export function eventReminderConfig(value,channel,{google=false,linked=false,time=''}={}){
 if(google&&linked&&value==='keep')return {reminder:'keep'};
 if(value===''||value==null)return {reminder:''};
 if(google&&value==='off')return {reminder:'off'};
 if(!/^\d+$/.test(value)||Number(value)>10080)throw Error('Choose a reminder time.');
 if(!google&&!time)throw Error('Add a start time to set a notebook reminder, or choose No reminder.');
 if(google&&['email','both'].includes(channel))return {reminder:value,reminderChannel:channel};
 return {reminder:value,reminderChannel:'calendar'};
}

// A birthday's calendar start date is an occurrence, not a date of birth.
export function birthYearValue(value){
 const s=String(value??'').trim();
 return /^\d{4}$/.test(s)&&Number(s)>=1000?Number(s):null;
}
export function isBirthdayEvent(event){
 return !!event&&((event.eventType==='birthday'&&(!event.birthdayType||['birthday','self'].includes(event.birthdayType)))||event.birthday===true||
  /\b(?:birthdays?|geburtstag)\b/i.test(String(event.title??'')));
}
export function birthdayYearKey(event){
 if(!event?.id)return '';
 const g=event.google;
 if(!g)return 'birthday:year:'+JSON.stringify(['local',event.id]);
 // An instance ID may change every year; interactive edits apply to the series.
 const series=g.series||(g.recurring&&g.id?.replace(/_\d{8}(?:T\d{6}Z)?$/,''))||g.id||event.id;
 return 'birthday:year:'+JSON.stringify(['google',g.calendar,series]);
}
export function birthdayPersonKey(event){
 if(!isBirthdayEvent(event)||!/^\d{4}-\d{2}-\d{2}$/.test(event.date||''))return '';
 const name=String(event.title||'').normalize('NFKC').toLowerCase().trim()
  .replace(/(?:[’']s)?\s+(?:birthday|geburtstag)\s*$/i,'').replace(/\s+/g,' ');
 if(!name||name==='birthday'||name==='happy birthday!'||/\b(?:party|dinner|celebration|weekend|with)\b/.test(name))return '';
 return 'birthday:person:'+JSON.stringify([name,event.date.slice(5)]);
}
export function birthdayYearChanges(event,year){
 const key=birthdayYearKey(event),person=birthdayPersonKey(event);
 return Object.fromEntries([key,person].filter(Boolean).map(k=>[k,year===null?undefined:String(year)]));
}
export function importBirthdayYears(text){
 const changes={},errors=[];let count=0;
 for(const [i,line] of String(text||'').trim().split(/\r?\n/).entries()){
  if(!line.trim()||/^name\tdate of birth$/i.test(line))continue;
  const parts=line.split('\t'),[name,date]=parts.map(x=>x.trim());
  if(parts.length!==2||!name||!/^\d{4}-\d{2}-\d{2}$/.test(date||'')){errors.push('Line '+(i+1)+': use name, a tab, and YYYY-MM-DD.');continue;}
  const y=Number(date.slice(0,4)),d=parseDate(date),key=birthdayPersonKey({title:name+' birthday',date});
  if(!key||dateKey(d)!==date||y<1000||y>new Date().getFullYear()||new Date().getFullYear()-y>150){errors.push('Line '+(i+1)+': invalid name or birth date.');continue;}
  if(changes[key]&&changes[key]!==String(y)){errors.push('Line '+(i+1)+': conflicting birth year.');continue;}
  if(!changes[key])count++;
  changes[key]=String(y);
 }
 return {changes,count,errors};
}
export function eventBirthYear(event,entries={}){
 if(!event)return null;
 const saved=birthYearValue(entries?.[birthdayYearKey(event)]);
 if(saved!==null)return saved;
 if(!isBirthdayEvent(event))return null;
 const person=birthYearValue(entries?.[birthdayPersonKey(event)]);
 if(person!==null)return person;
 const source=birthYearValue(event.birthYear);
 if(source!==null)return source;
 const notes=String(event.notes??'');
 const explicit=notes.match(/^\s*(?:birth year|born)\s*:\s*(\d{4})\s*$/im);
 const dated=notes.match(/^\s*(?:dob|date of birth|birth date|born)\s*:\s*(?:(\d{4})-\d{2}-\d{2}|\d{1,2}[./-]\d{1,2}[./-](\d{4}))\s*$/im);
 return birthYearValue(explicit?.[1]||dated?.[1]||dated?.[2]);
}
export function birthdayAge(event,occurrence,entries={}){
 const y=eventBirthYear(event,entries);
 if(y===null||!/^\d{4}-\d{2}-\d{2}$/.test(occurrence??''))return null;
 const age=Number(occurrence.slice(0,4))-y;
 return age>=0&&age<=150?age:null;
}
export function calendarEventLabel(event,occurrence,entries={}){
 const age=birthdayAge(event,occurrence,entries);
 return age===null?event.title:`${age} · ${event.title}`;
}

// Notifications use the occurrence date, not the date the notice is delivered.
export function birthdayNotificationLabel(event,occurrence,entries={}){
 const age=birthdayAge(event,occurrence,entries);
 return age===null?event.title:`${event.title} · turns ${age}`;
}
export function birthdayNoticesForDay(events,date,entries={}){
 const notices=new Map();
 for(const event of events){
  if(!isBirthdayEvent(event)||event.time||!eventOnDate(event,date)||event.date>date)continue;
  if((!event.repeat||event.repeat==='none')&&event.date!==date)continue;
  const birthYear=eventBirthYear(event,entries);
  // A party, dinner or other one-off event is not a person's birthday reminder.
  if(event.eventType!=='birthday'&&event.birthday!==true&&birthYear===null&&event.repeat!=='yearly'&&!event.google?.recurring)continue;
  if(event.eventType!=='birthday'&&event.birthday!==true&&birthYear===null&&/\b(?:party|dinner|celebration|weekend|with)\b/i.test(event.title||''))continue;
  const name=String(event.title||'').trim().toLowerCase().replace(/[’']s\s+birthdays?$/,' birthday').replace(/\s+/g,' ');
  if(!name)continue;
  const age=birthdayAge(event,date,entries);
  const previous=notices.get(name);
  if(!previous||previous.age===null&&age!==null)notices.set(name,{key:name,event,age,label:birthdayNotificationLabel(event,date,entries)});
 }
 return [...notices.values()];
}

// Direct 24-hour time entry avoids a native scrolling wheel on narrow screens.
export function normalizeAppointmentTime(value){
 const text=String(value??'').trim();
 if(/^\d{1,2}:\d{2}$/.test(text))return text.padStart(5,'0');
 if(/^\d{2}:$/.test(text))return text.slice(0,2);
 if(/^\d{3,4}$/.test(text))return text.slice(0,2)+':'+text.slice(2);
 return text;
}
export const validAppointmentTime=value=>/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(value||'');
export function appointmentEndForDuration(date,time,minutes){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!validAppointmentTime(time)||!Number.isInteger(minutes)||minutes<1||minutes>1440)return null;
 const [h,m,seconds]=time.split(':').map(Number),total=h*60+m+minutes;
 return {endDate:addDays(date,Math.floor(total/1440)),endTime:pad(Math.floor(total%1440/60))+':'+pad(total%60)+(seconds?':'+pad(seconds):'')};
}
