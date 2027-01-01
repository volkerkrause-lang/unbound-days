import {reminderInstant} from './calendar.js?v=0.4.531';
// A date-only, local-first planner. These are prompts to inspect a plant, not
// prescriptions to water/fertilise: plant condition always takes priority.
const DAY_MS = 86400000;

export function dateKey(date = new Date()) {
  if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const [y,m,d] = date.split('-').map(Number);
    const parsed = new Date(date + 'T00:00:00Z');
    if (parsed.getUTCFullYear() === y && parsed.getUTCMonth() + 1 === m && parsed.getUTCDate() === d) return date;
    throw new RangeError('Invalid care date');
  }
  const value = date instanceof Date ? date : new Date(date);
  if (!Number.isFinite(value.getTime())) throw new RangeError('Invalid care date');
  return [String(value.getFullYear()).padStart(4,'0'),String(value.getMonth()+1).padStart(2,'0'),String(value.getDate()).padStart(2,'0')].join('-');
}

export function plusDays(date,days) {
  const timestamp = Date.parse(dateKey(date) + 'T00:00:00Z');
  return new Date(timestamp + days * DAY_MS).toISOString().slice(0,10);
}

function interval(value, fallback, minimum=1, maximum=730) {
  if (value === null || value === undefined || value === '') return fallback;
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? Math.min(maximum,Math.max(minimum,Math.round(num))) : fallback;
}

const care = (kind, label, days, tip) => ({kind,label,interval:days,tip});
const isCold = (season) => /autumn|winter|cold|cool/i.test(String(season || ''));

export function carePlan(plant = {}) {
  const profile = plant.profile || {};
  const winter = isCold(plant.season);
  const light = String(plant.light || plant.room || plant.location || '').toLowerCase();
  const outside = /outdoor|patio|garden|outside/.test(light);
  const low = /low|shade|dark/.test(light);
  const sunny = !low && !/indirect/.test(light) && /sun|direct|bright|outdoor|outside|patio/.test(light);
  const size = interval(plant.potSize ?? plant.potSizeCm, 15, 4, 100);
  const terracotta = /terra.?cotta|unglazed|clay/i.test(plant.potMaterial || plant.material || '');
  const sizeFactor = size <= 10 ? .75 : size >= 24 ? 1.25 : 1;
  const waterDays = interval(profile.waterDays,7);
  const waterInterval = Math.min(120,Math.max(2,Math.round(waterDays * (winter ? 1.55 : 1) * (low ? 1.25 : sunny ? .8 : 1) * sizeFactor * (terracotta ? .8 : 1))));
  const feedInterval = interval(profile.feedDays,28,0);
  const mistInterval = interval(profile.mistDays,0,0);
  const rawRepot = profile.repotDays ?? profile.repot;
  const repotInterval = interval(rawRepot,180,30);
  const plan = [
    care('water','Check watering',waterInterval,
      'Check the soil and pot drainage first. Water only when appropriate for this species; if still damp, snooze. ' +
      (outside ? 'Consider rainfall before watering.' : winter ? 'Many plants use less water in cooler, darker months.' : 'Check more often in hot or dry weather.')),
  ];
  if (feedInterval) plan.push(care('feed',winter ? 'Review feeding' : 'Check feeding',
    Math.min(365, Math.round(feedInterval * (winter ? 2 : low ? 1.5 : 1))),
    winter ? 'Many plants need little or no fertiliser in autumn and winter. Feed only if this species is actively growing and needs it.' :
      'Check growth and the species’ needs. If appropriate, use a suitable fertiliser as directed on its label; avoid feeding a stressed plant.'));
  if (!outside) plan.push(care('rotate','Check rotation',14,'If light comes from one side, consider gently rotating the pot to encourage even growth. Some plants prefer a stable orientation.'));
  if (mistInterval > 0) plan.push(care('mist','Check humidity',Math.max(3,mistInterval),
    'Check the species’ humidity requirements. Misting is optional and does not provide sustained humidity; avoid keeping foliage wet or causing fungal problems.'));
  plan.push(care('prune','Pruning review',winter ? 60 : 30,'Look for dead or damaged growth and check the right pruning season for this species. Do not prune healthy growth simply because a reminder is due.'));
  plan.push(care('repot','Repotting review',repotInterval,
    'Check whether roots are crowded, drainage is poor or growing medium has deteriorated. Repot only when needed and in the appropriate season.'));
  plan.push(care('pests','Inspect leaves for pests',14,'Check leaves and stems, including undersides, for pests or signs of stress.'));
  plan.push(care('conditions','Review growing conditions',90,'Check light, temperature and humidity as the season changes.'));
  const custom=Array.isArray(plant.customCare)?plant.customCare:[];for(const c of custom){if(c&&/^custom-[a-zA-Z0-9_-]{1,100}$/.test(c.kind)&&typeof c.label==='string'&&c.label.trim())plan.push(care(c.kind,c.label.slice(0,100),interval(c.interval,14),'Check this personalised activity.'));}
  for(const task of plan){const preference=plant.careSettings?.[task.kind];if(preference&&Number.isFinite(Number(preference.interval))&&Number(preference.interval)>0)task.interval=interval(preference.interval,task.interval);}
  // Explicit user activities may be enabled even where the species guidance
  // suggests no regular misting/feeding. Zero misting never creates a reminder.
  for(const [kind,label,tip] of [['feed','Check feeding','Feed only if suitable for active growth.'],['mist','Check humidity','Misting is optional; check the species first.']]){
    const pref=plant.careSettings?.[kind];if(pref?.enabled===true&&Number(pref.interval)>0&&!plan.some(t=>t.kind===kind))plan.push(care(kind,label,interval(pref.interval,14),tip));
  }
  return plan.filter(t=>plant.careSettings?.[t.kind]?.enabled!==false&&!(t.kind==='mist'&&Number(plant.careSettings?.mist?.interval)===0));
}

export function plantCareReminder(plant,kind){
  const pref=plant.careSettings?.[kind],time=pref?.reminderTime,zone=pref?.reminderTimeZone;
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time||'')||typeof zone!=='string'||!zone)return {};
  try{new Intl.DateTimeFormat('en',{timeZone:zone});}catch{return {};}
  return {reminderTime:time,reminderTimeZone:zone};
}

export function plantTasks(plant, today = new Date()) {
  const current = dateKey(today);
  const created = plant.createdDate || current;
  return carePlan(plant).map(task => ({
    ...task,
    ...plantCareReminder(plant,task.kind),
    due: plant.dueOverrides?.[task.kind] ||
      (plant.lastCare?.[task.kind] ? plusDays(plant.lastCare[task.kind],task.interval) : plant.staggerInitialCare&&task.kind!=='water'?plusDays(created,task.interval):dateKey(created)),
  })).sort((a,b)=>a.due.localeCompare(b.due));
}

export function applyCareAction(plant,kind,action,today = new Date(),options={}) {
  const task=plantTasks(plant,today).find(item=>item.kind===kind);
  if(!task||!['done','snooze','watered','damp','checked','skip','reschedule'].includes(action))return plant;
  if(options.expectedDue&&options.expectedDue!==task.due)return plant;
  const date=dateKey(today),dueOverrides={...plant.dueOverrides},lastCare={...plant.lastCare};
  const legacy=options.expectedDue===undefined&&['done','snooze','damp','watered'].includes(action);
  if(legacy&&['snooze','damp','watered'].includes(action)&&kind!=='water')return plant;
  const snooze=['snooze','damp','reschedule'].includes(action);
  if(snooze){let next;try{next=options.nextDate?dateKey(options.nextDate):plusDays(date,2);}catch{return plant;}if(next===task.due||next<date)return plant;dueOverrides[kind]=next;}
  else {lastCare[kind]=date;delete dueOverrides[kind];}
  const history=[...(Array.isArray(plant.history)?plant.history:[])];
  const entry={kind,action:legacy?(snooze?'snooze':'done'):action,date};
  if(!legacy){entry.id=kind+':'+task.due+':'+history.filter(h=>h.kind===kind).length;entry.due=task.due;entry.previousLastCare=plant.lastCare?.[kind]||null;entry.previousOverride=plant.dueOverrides?.[kind]||null;entry.nextDue=snooze?dueOverrides[kind]:plusDays(date,task.interval);if(history.some(h=>h.id===entry.id))return plant;}
  history.push(entry);return {...plant,lastCare,dueOverrides,history};
}
export function correctCareAction(plant,index){
 const history=[...(plant.history||[])],old=history[index];if(!old)return plant;
 // Later care on the same activity supersedes this occurrence; only correct
 // the log in that case. Never undo the later schedule.
 const next={...plant,history:history.filter((_,i)=>i!==index),lastCare:{...plant.lastCare},dueOverrides:{...plant.dueOverrides}};
 if(old.id&&!history.slice(index+1).some(h=>h.kind===old.kind)){
  if(old.previousLastCare)next.lastCare[old.kind]=old.previousLastCare;else delete next.lastCare[old.kind];
  if(old.previousOverride)next.dueOverrides[old.kind]=old.previousOverride;else delete next.dueOverrides[old.kind];
 }return next;
}

// Calendar is a read-only projection of opted-in garden records. It never
// generates appointments, Google Tasks or additional notebook task records.
export function projectVerdantCalendar(entries, today = new Date()) {
  const current = dateKey(today), byDay = new Map();
  if(entries?.['verdant:calendar-enabled']==='false')return byDay;
  for (const [key,value] of Object.entries(entries || {})) {
    if (!key.startsWith('verdant:plant:')) continue;
    try {
      const plant = JSON.parse(value);
      if (!plant || plant.showInCalendar !== true || plant.sample || plant.isSample ||
          plant.archived || typeof plant.id !== 'string' || plant.id.startsWith('verdant-sample-') ||
          key !== 'verdant:plant:' + plant.id || !plant.name || !plant.profile) continue;
      for (const task of plantTasks(plant,current)) {
        if(plant.careSettings?.[task.kind]?.calendar===false)continue;
        // Uncompleted past-due checks are surfaced today; no alarm is inferred
        // for future cycles until the current check is actually completed.
        const due = dateKey(task.due);
        const date = due < current ? current : due;
        if (!byDay.has(date)) byDay.set(date,[]);
        byDay.get(date).push({...task,due,plantId:plant.id,plantName:String(plant.name),photoId:plant.coverPhotoId||plant.photos?.find(p=>p.photoId)?.photoId||'',scientific:plant.profile.scientific,overdue:due < current});
      }
    } catch {
      // A malformed imported plant must not stop the calendar rendering.
    }
  }
  return byDay;
}

// Each enabled plant care check contributes only its currently pending date.
// A completion/snooze changes that date in the plant history; no ordinary
// task or appointment is generated and no future cycle is assumed.
export function projectVerdantReminders(entries,today=new Date()){
 const result=[];
 for(const [key,value] of Object.entries(entries||{})){
  if(!key.startsWith('verdant:plant:'))continue;
  try{
   const plant=JSON.parse(value);
   if(!plant||plant.sample||plant.isSample||plant.archived||!plant.name||!plant.profile||
      !/^[A-Za-z0-9_-]{1,90}$/.test(plant.id||'')||plant.id.startsWith('verdant-sample-')||key!=='verdant:plant:'+plant.id)continue;
   for(const task of plantTasks(plant,today)){
    const id='plant_'+plant.id+'_'+task.kind;
    if(!/^[A-Za-z0-9_-]{1,128}$/.test(id)||!task.reminderTime||reminderInstant(task.due,task.reminderTime,task.reminderTimeZone)===null)continue;
    result.push({id,title:(task.label+' · '+plant.name).slice(0,200),date:task.due,lastDate:task.due,time:task.reminderTime,repeat:'none',source:'notebook-reminder',reminder:'0',reminderTimeZone:task.reminderTimeZone,reminderEnabled:true});
   }
  }catch{}
 }
 return result;
}
