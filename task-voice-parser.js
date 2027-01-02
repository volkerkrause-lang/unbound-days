// Deterministic local parser for the three separate task speech stages.
// It never changes a draft itself: the caller presents the result for confirmation.
import {reminderInstant,reminderLocalParts} from './calendar.js?v=0.4.545';
const bad=error=>({ok:false,error});
const clean=value=>String(value??'').toLowerCase().trim()
 .replace(/\b([ap])\s*\.?\s*m\.?\b\.?/g,'$1m')
 .replace(/[-–]/g,' ').replace(/[,;?!]+/g,' ').replace(/\.+$/,'')
 .replace(/\s+/g,' ').trim();
const words=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
const tens={twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90};
const ordinal={first:1,second:2,third:3,fourth:4,fifth:5,sixth:6,seventh:7,eighth:8,ninth:9,tenth:10,eleventh:11,twelfth:12,thirteenth:13,fourteenth:14,fifteenth:15,sixteenth:16,seventeenth:17,eighteenth:18,nineteenth:19,twentieth:20,thirtieth:30};
function number(text,{ord=false}={}){
 const s=text.trim();
 if(/^\d{1,4}$/.test(s))return Number(s);
 if(ord&&/^\d{1,2}(st|nd|rd|th)$/.test(s))return parseInt(s,10);
 if(ord&&Object.hasOwn(ordinal,s))return ordinal[s];
 if(s==='a'||s==='an')return 1;
 if(words.includes(s))return words.indexOf(s);
 const [lead,tail,extra]=s.split(' ');
 if(!extra&&Object.hasOwn(tens,lead)){
  if(!tail)return tens[lead];
  const n=number(tail,{ord});
  if(n>=1&&n<=9)return tens[lead]+n;
 }
 return null;
}
const days=['monday','tuesday','wednesday','thursday','friday','saturday','sunday'];
const months=['january','february','march','april','may','june','july','august','september','october','november','december'];
const key=(year,month,day)=>String(year).padStart(4,'0')+'-'+String(month).padStart(2,'0')+'-'+String(day).padStart(2,'0');
const dateObj=date=>new Date(date+'T12:00:00Z');
const validDate=date=>/^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(+dateObj(date))&&dateObj(date).toISOString().slice(0,10)===date;
const plusDays=(date,n)=>{const d=dateObj(date);d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
const pad=n=>String(n).padStart(2,'0');
function datePhrase(s,today){
 if(s==='today')return today;
 if(s==='tomorrow')return plusDays(today,1);
 if(s==='day after tomorrow'||s==='the day after tomorrow')return plusDays(today,2);
 let match=/^(?:(next|this) )?([a-z]+)$/.exec(s);
 if(match&&days.includes(match[2])){
  const weekday=days.indexOf(match[2]),current=(dateObj(today).getUTCDay()+6)%7;
  if(match[1]==='next')return plusDays(today,7-current+weekday);
  if(match[1]==='this')return weekday>=current?plusDays(today,weekday-current):null;
  return plusDays(today,(weekday-current+7)%7);
 }
 match=/^(\d{4}) (\d{2}) (\d{2})$/.exec(s);
 if(match){const d=key(+match[1],+match[2],+match[3]);return validDate(d)?d:null;}
 // UK day/month phrases only. Numeric locale-ambiguous dates are not inferred.
 match=/^(?:the )?(.+?) (?:of )?([a-z]+)(?: (\d{4}))?$/.exec(s);
 if(match&&months.includes(match[2])){
  const day=number(match[1],{ord:true}),month=months.indexOf(match[2])+1,year=match[3]?+match[3]:+today.slice(0,4);
  if(day===null||day<1||day>31)return null;
  let date=key(year,month,day);
  if(!match[3]&&date<today)date=key(year+1,month,day);
  return validDate(date)?date:null;
 }
 return null;
}
function timePhrase(s){
 if(s==='noon'||s==='midday')return {time:'12:00'};
 if(s==='midnight')return {time:'00:00'};
 if(/^(?:the )?(morning|afternoon|evening|night|tonight)$/.test(s))return {error:'Which exact time? Say, for example, “8 am” or use manual time controls.'};
 const period=/\b(am|pm)$/.exec(s)?.[1]||'';
 if(period)s=s.slice(0,-period.length).trim();
 s=s.replace(/ o['’]?clock$/,'');
 let hour=null,minute=0,explicit24=false;
 const colon=/^(\d{1,2})[:.](\d{2})$/.exec(s);
 if(colon){hour=+colon[1];minute=+colon[2];explicit24=hour>12||colon[1].startsWith('0');}
 else {
  const phrase=/^(half|quarter) (past|to) (.+)$/.exec(s);
  if(phrase){
   const target=number(phrase[3]);
   if(target!==null&&target>=1&&target<=12){
    hour=phrase[2]==='to'?(target+10)%12+1:target;
    minute=phrase[2]==='to'?(phrase[1]==='half'?30:45):(phrase[1]==='half'?30:15);
   }
  }else{
   // A full number is the hour; otherwise try exactly one valid spoken
   // hour/minute split ("one thirty", "twenty three fifteen").
   hour=number(s);explicit24=hour!==null&&(hour>12||/^0\d$/.test(s));
   if(hour===null){
    const parts=s.split(' '),matches=[];
    for(let i=1;i<parts.length;i++){
     const h=number(parts.slice(0,i).join(' ')),minText=parts.slice(i).join(' ').replace(/^(oh|zero) /,''),m=number(minText);
     if(h!==null&&h>=0&&h<=23&&m!==null&&m>=0&&m<=59)matches.push([h,m]);
    }
    if(matches.length===1){[hour,minute]=matches[0];explicit24=hour>12||(/^0\d /.test(s));}
   }
  }
 }
 if(hour===null||hour<0||hour>23||minute<0||minute>59)return {error:'I couldn’t recognise a valid time. Please say an exact time or edit manually.'};
 if(period){
  if(hour<1||hour>12)return {error:'Use either a 12-hour time with am/pm or a 24-hour time.'};
  hour=hour%12+(period==='pm'?12:0);
 }else if(!explicit24&&hour!==0)return {error:'Did you mean am or pm? Please say the time again, or choose it manually.'};
 return {time:pad(hour)+':'+pad(minute)};
}
function checkWall(date,time,zone){
 if(!time)return null;
 const instant=reminderInstant(date,time,zone);
 if(instant===null)return 'That local time does not exist on this date. Please choose another time.';
 // The stored wall-clock has no earlier/later disambiguator. Refuse both
 // occurrences of an overlapping clock minute rather than silently pick one.
 const wall=Date.parse(date+'T'+time+':00Z'),offsets=new Set([-86400000,0,86400000].map(delta=>{
  const at=wall+delta,p=reminderLocalParts(at,zone);
  return Date.parse(p.date+'T'+p.time+':'+p.second+'Z')-at;
 }));
 let matches=0;
 for(const offset of offsets){const p=reminderLocalParts(wall-offset,zone);if(p.date===date&&p.time===time)matches++;}
 return matches>1?'That clock time occurs twice on this date. Please choose a time outside the clock change.':null;
}
export function parseTaskWhen(text,{now=new Date(),zone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'}={}){
 const s=clean(text).replace(/^on /,'');
 if(!s||s.length>180)return bad('Please say a date, optionally followed by an exact time.');
 try{
  const at=+now,today=reminderLocalParts(at,zone).date;
  if(/^(someday|no date|unscheduled)$/.test(s))return {ok:true,date:'',time:''};
  const relative=/^in (.+?) (minutes?|hours?|days?|weeks?)$/.exec(s);
  if(relative){
   const n=number(relative[1]),unit=relative[2].replace(/s$/,'');
   if(!Number.isInteger(n)||n<1||n>365)return bad('Choose a positive interval up to 365.');
   if(unit==='day'||unit==='week')return {ok:true,date:plusDays(today,n*(unit==='week'?7:1)),time:''};
   const p=reminderLocalParts(at+n*(unit==='hour'?3600000:60000),zone),error=checkWall(p.date,p.time,zone);
   return error?bad(error):{ok:true,date:p.date,time:p.time};
  }
  const sep=s.indexOf(' at ');
  let date,time='';
  if(sep>=0){
   date=datePhrase(s.slice(0,sep),today);
   if(!date)return bad('I couldn’t recognise that date. Please say a date or select it manually.');
   const result=timePhrase(s.slice(sep+4));if(result.error)return {...bad(result.error),date};
   time=result.time;
  }else{
   const vague=/^(.+?) (morning|afternoon|evening|night)$/.exec(s);
   if(vague&&datePhrase(vague[1],today))return {...bad('Which exact time? Please say the date and time, or select them manually.'),date:datePhrase(vague[1],today)};
   date=datePhrase(s,today);
   if(!date)return bad('I couldn’t recognise that date. Try “tomorrow at 3 pm”, or select a date manually.');
  }
  const error=checkWall(date,time,zone);
  return error?bad(error):{ok:true,date,time};
 }catch{return bad('The date or local time could not be resolved. Please choose it manually.');}
}
export function parseTaskReminder(text){
 const s=clean(text).replace(/^remind me\s+/,'').replace(/^reminder\s+/,'');
 if(/^(none|no reminder|no reminders|do not remind me|don['’]?t remind me|off)$/.test(s))return {ok:true,minutes:null};
 if(/^(at the time|at task time|at the task time|at time|on time)$/.test(s))return {ok:true,minutes:0};
 const match=/^(.+?) (minutes?|hours?|days?|weeks?) (?:before|earlier)$/.exec(s);
 if(match){
  const n=number(match[1]),factor={minute:1,hour:60,day:1440,week:10080}[match[2].replace(/s$/,'')],minutes=n===null?null:n*factor;
  if(Number.isInteger(minutes)&&minutes>=0&&minutes<=10080)return {ok:true,minutes};
  return bad('Choose a reminder from the task time up to one week before.');
 }
 if(/^(the )?day before$/.test(s))return {ok:true,minutes:1440};
 if(/^(the )?week before$/.test(s))return {ok:true,minutes:10080};
 return bad('Please say, for example, “one hour before”, “at the time”, or “no reminder”.');
}
export function parseTaskRepeat(text){
 const s=clean(text).replace(/^repeat\s+/,'');
 if(/^(none|no repeat|do not repeat|don['’]?t repeat|never|off)$/.test(s))return {ok:true,rule:null};
 const monthly=/^on (?:the )?(.+?)(?: day)? of every month$/.exec(s);
 if(monthly){
  const n=number(monthly[1],{ord:true});
  if(Number.isInteger(n)&&n>=1&&n<=31)return {ok:true,rule:{unit:'month',interval:1,dayOfMonth:n}};
  return bad('Choose a day of the month between 1 and 31.');
 }
 const weekday=/^every ([a-z]+)$/.exec(s);
 if(weekday&&days.includes(weekday[1]))return {ok:true,rule:{unit:'week',interval:1,weekday:days.indexOf(weekday[1])}};
 const simple={hourly:'hour',daily:'day',weekly:'week',monthly:'month',yearly:'year',annually:'year'};
 if(Object.hasOwn(simple,s))return {ok:true,rule:{unit:simple[s],interval:1}};
 let match=/^(?:once (?:a|per) |every )(?:(.+?) )?(hours?|days?|weeks?|months?|years?)$/.exec(s);
 if(match){
  const n=match[1]?number(match[1]):1,unit=match[2].replace(/s$/,'');
  if(Number.isInteger(n)&&n>=1&&n<=365)return {ok:true,rule:{unit,interval:n}};
  return bad('Choose a repeat interval between 1 and 365.');
 }
 return bad('Please say, for example, “every day”, “once a week”, “every Monday”, or “do not repeat”.');
}
