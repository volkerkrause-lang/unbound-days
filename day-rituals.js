import { addDays } from './calendar.js?v=0.4.298';

const validDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(value + 'T12:00:00Z'))
  && new Date(value+'T12:00:00Z').toISOString().slice(0,10) === value;
const liveTask = task => task && typeof task.id === 'string' && !task.deleted && !task.archived;

// These are views over the existing dated tasks; don't infer a completion date
// from the due date. "Completed on this page" means the tasks currently ticked.
export function dayRitualTasks(tasks, day) {
  if (!validDate(day)) return {yesterday:[],unfinished:[],completed:[]};
  const active=(Array.isArray(tasks)?tasks:[]).filter(liveTask);
  return {
    yesterday:active.filter(t=>!t.done&&t.date===addDays(day,-1)),
    unfinished:active.filter(t=>!t.done&&t.date===day),
    completed:active.filter(t=>t.done&&t.date===day),
  };
}

export function ritualTaskDate(task, day, mode, destination='next') {
  if (!validDate(day) || !liveTask(task) || task.done) return null;
  if (mode==='open' && task.date===addDays(day,-1)&&destination==='next') return day;
  if (mode==='close' && task.date===day) {
    if(destination==='monday')return ritualWeekday(day)===5?addDays(day,3):null;
    if(destination==='next')return addDays(day,1);
  }
  return null; // stale, already moved or not part of this page
}

export function dayRitualKeys(day) {
  if(!validDate(day))return null;
  return {priorities:[1,2,3].map(n=>`day:${day}:priority:${n}`),intention:`day:${day}:intention`,evening:`day:${day}:evening-note`,opened:`day:${day}:ritual-opened`,closed:`day:${day}:ritual-closed`};
}

// Short, original notebook prompts; no quotes, AI calls or productivity scores.
const openingLines=[
 'Make a little room for what matters.',
 'A good day starts with one manageable step.',
 'Choose what deserves your attention, not everything that asks for it.',
 'Leave some breathing room in your plans.',
 'You can change the plan as the day unfolds.',
 'Take a moment before the day gathers pace.',
 'A thoughtful start is more useful than a perfect plan.',
];
const closingLines=[
 'Set down what can wait. Keep what was good.',
 'There is no need to finish everything to finish the day.',
 'Let the little things you did today count.',
 'Take a breath and give yourself permission to stop.',
 'Notice something worth remembering.',
 'Tomorrow is another page, not another deadline.',
 'A quiet moment to look back and let go.',
];
export function dayRitualLine(day,mode) {
 if(!validDate(day))return '';
 const lines=mode==='close'?closingLines:openingLines;
 return lines[new Date(day+'T12:00:00Z').getUTCDay()];
}
// Turn a task into a focus line without overwriting or marking a task done.
export function ritualPriorityPatch(task, day, entries={}) {
 const keys=dayRitualKeys(day);
 if(!keys||!liveTask(task)||task.done||task.date!==day||!String(task.title||'').trim())return null;
 const title=String(task.title).trim().slice(0,200);
 const canonical=value=>String(value||'').trim().replace(/\s+/gu,' ').toLocaleLowerCase('en-GB');
 if(keys.priorities.some(k=>canonical(entries[k])===canonical(title)))return null;
 const key=keys.priorities.find(k=>!String(entries[k]||'').trim());
 return key?{[key]:title,[key+':done']:'false'}:null;
}

// Small original vector illustrations keep both rituals available offline.
// They are decorative, so the headings and labels remain the accessible cues.
export function dayRitualArt(mode) {
 const morning=mode!=='close';
 if(morning)return `<svg class="ritual-landscape" viewBox="0 0 220 145" preserveAspectRatio="xMaxYMid slice" fill="none" aria-hidden="true" focusable="false">
 <circle class="ritual-sun-glow" cx="136" cy="59" r="39" fill="#F9CC62" opacity=".24"/>
 <circle cx="136" cy="59" r="27" fill="#FFAD50" stroke="#E99A38" stroke-width="1.3"/>
 <g class="ritual-sun-rays" stroke="#D88D3C" stroke-width="1.4" stroke-linecap="round" opacity=".86"><path d="M136 13v8M136 97v8M90 59h8M174 59h8M103 26l6 6M163 86l6 6M169 26l-6 6M109 86l-6 6"/></g>
 <g fill="#FFF9EB" stroke="#C6C9AD" stroke-width=".85"><path class="ritual-cloud ritual-cloud-near" d="M115 42c3-5 10-7 15-3 3-11 22-12 27 0 8-4 14 0 17 6h-59z"/><path class="ritual-cloud ritual-cloud-far" d="M173 25c2-5 7-6 10-3 4-9 16-9 20 0 6-2 10 1 11 5h-41z" opacity=".95"/></g>
 <path d="M0 100 47 63 82 91 119 66 157 102 184 79 220 102v43H0z" fill="#97C5AF"/>
 <path d="M0 108q45-35 97-2t123-12v51H0z" fill="#52A68E"/>
 <path d="M0 128q44-27 91-16t129-1v34H0z" fill="#34785D"/>
 <path d="M100 145c11-12 37-18 55-25-12 2-36 5-49 10l-32 15z" fill="#C3EAD6"/>
 <g stroke="#2C6653" stroke-width="1.8" stroke-linecap="round" opacity=".8"><path d="M24 130v-14m-5 5 5 4 6-7M42 135v-13m-4 4 4 5 5-6M201 126v-12m-4 4 4 5 5-8"/></g>
 <g class="ritual-birds" stroke="#815D48" stroke-width="1.2" stroke-linecap="round"><path d="m76 42 5-3 5 3m11-8 4-2 5 2"/></g></svg>`;
 return `<svg class="ritual-landscape" viewBox="0 0 220 145" preserveAspectRatio="xMaxYMid slice" fill="none" aria-hidden="true" focusable="false">
 <circle class="ritual-moon-glow" cx="151" cy="51" r="39" fill="#F6DDA9" opacity=".08"/>
 <circle cx="151" cy="51" r="33" fill="#F6DDA9" opacity=".09"/>
 <path d="M153 22c-12 9-15 26-4 37 8 8 20 10 29 4-4 12-17 22-31 20-17-2-29-16-27-33 1-13 15-25 33-28z" fill="#FBE4AC" stroke="#FFDDA0" stroke-width="1.1"/>
 <g class="ritual-stars" fill="#FFEDC7"><circle cx="23" cy="27" r="1.3"/><circle cx="49" cy="15" r="1.7"/><circle cx="79" cy="43" r="1.4"/><circle cx="195" cy="26" r="1.7"/><circle cx="207" cy="60" r="1.25"/><circle cx="105" cy="15" r="1.4"/><circle cx="36" cy="73" r="1.4"/></g>
 <g class="ritual-stars" stroke="#FFDDA0" stroke-width="1.3" stroke-linecap="round"><path d="M69 23v8m-4-4h8M190 47v10m-5-5h10M99 61v7m-3.5-3.5h7M18 51v6m-3-3h6"/></g>
 <g class="ritual-night-cloud" fill="#9EABC7" opacity=".9"><path d="M132 56q4-6 12-6 5-13 17-8 9-7 17 5 10-1 15 8l4 3h-65z"/><path d="M137 57h56l-7 3h-43z" fill="#7183A4"/></g>
 <path d="M0 101 42 70 85 99 121 76 162 104 192 79 220 106v39H0z" fill="#797BA2"/>
 <path d="M0 117q44-24 100-13t120-6v47H0z" fill="#515E88"/>
 <path d="M0 128q45-24 105-10t115-6v33H0z" fill="#30486D"/>
 <path d="M0 137q57-14 112-1t108-9v18H0z" fill="#263D60"/>
 <path class="ritual-water-shimmer" d="M85 145c15-12 42-14 68-24-21 4-44 8-59 13l-24 11z" fill="#AEACC7" opacity=".65"/>
 <g class="ritual-village" stroke-linejoin="round">
  <path d="M161 107q22-6 59-2v11h-59z" fill="#31466A" opacity=".8"/>
  <g stroke="#243653" stroke-width=".8">
   <path d="M168 93h13v15h-13z" fill="#9C91A7"/><path d="M165 94l9.5-8 9.5 8z" fill="#384867"/>
   <path d="M174 101h3v7h-3z" fill="#374663"/><path d="M169.5 96h3.5v4h-3.5z" fill="#263653"/>
   <path d="M186 87h15v18h-15z" fill="#B1A1AC"/><path d="M183 88l10.5-10 10.5 10z" fill="#384867"/><path d="M197 80h2.5v6H197z" fill="#435371"/>
   <path d="M192 98h3v7h-3z" fill="#374663"/><path d="M188 91h4v4h-4zM195 91h4v4h-4z" fill="#263653"/>
   <path d="M204 94h13v13h-13z" fill="#8C96AE"/><path d="M201 95l9.5-8 9.5 8z" fill="#354665"/>
   <path d="M210 101h3v6h-3z" fill="#374663"/><path d="M206 96h4v4h-4z" fill="#263653"/>
  </g>
  <g fill="#FFE4A1">
   <path class="ritual-window ritual-window-first" d="M170 96.5h2.5v3h-2.5z"/>
   <path class="ritual-window ritual-window-second" d="M188.5 91.5h3v3h-3zM195.5 91.5h3v3h-3z"/>
   <path class="ritual-window ritual-window-third" d="M206.5 96.5h3v3h-3z"/>
  </g>
 </g>
 <g stroke="#B1C3D5" stroke-width="1.3" stroke-linecap="round" opacity=".65"><path d="M23 135v-10m-4 3 4 4 4-4M195 129v-13m-4 4 4 5 5-6"/></g></svg>`;
}
export function dayRitualStepIcon(mode,step){
 const morning=mode!=='close';
 const paths=morning?[
  'M4 6h16v15H4zM4 10h16M8 3v6M16 3v6M8 14h3M13 14h3M8 17h3',
  'M4 5h16v5H4zM4 10v10h16V10M9 13h6M12 12v5m-2-2 2 2 2-2',
  'M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5M12 11v2l4 2M17 4h3v3',
 ]:[
  'M12 3a9 9 0 1 0 9 9M8 12l3 3 6-7M19 3v4m-2-2h4',
  'M3 6h13v14H3zM7 3v6M12 3v6M7 12h5M15 15h6m-3-3 3 3-3 3',
  'M5 4h14v16H5zM8 8h8M8 12h6M8 16h4M17 18l4-4',
 ];
 const path=paths[step-1];return path?`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${path}"/></svg>`:'';
}


export const ritualWeekday=day=>validDate(day)?new Date(day+'T12:00:00Z').getUTCDay():-1;
export function ritualWeekGlance(day,eventsOn){
 if(ritualWeekday(day)!==1||typeof eventsOn!=='function')return null;
 const seen=new Set(),items=[];
 for(let n=0;n<7;n++){const date=addDays(day,n);for(const e of eventsOn(date)||[]){
  if(!e?.id||seen.has(e.id)||e.deleted||e.source==='notebook-reminder'||e.mealPlannerRecipeId)continue;
  const title=String(e.title||'').trim();if(!title)continue;
  seen.add(e.id);items.push({id:e.id,date,title,time:e.time||''});
 }}
 return {count:items.length,highlights:items.slice(0,3)};
}
const choices={open:{weather:'Weather',meal:'Meal tonight',habits:'Habits',weekly:'Weekly glance'},close:{meal:'Meal tonight',habits:'Habits',tomorrow:'Tomorrow peek',reflection:'Reflection line'}};
export function ritualStripChoices(mode){return choices[mode]||{};}
export function ritualStripPrefs(mode,value){return Object.fromEntries(Object.keys(ritualStripChoices(mode)).map(key=>[key,value?.[mode]?.[key]!==false]));}
