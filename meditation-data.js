// Original Ringbound educational material, not copied from another app.
// General wellbeing, not diagnosis or a treatment programme.
import {courseLessons,lessonDurationSeconds,lessonVideoPrompt} from './meditation-course.js?v=0.4.488';
export const meditationLessons=courseLessons.map(l=>({...l,time:lessonDurationSeconds(l)+' sec',text:l.blocks.map(b=>b.text).join(' '),prompt:lessonVideoPrompt(l)}));
export const meditationSessions=[
 {id:'first',title:'A gentle beginning',category:'Beginner',minutes:3,image:'sun',description:'A welcoming first practice, with no pressure to feel a particular way.',cues:['Find a comfortable place. Let your eyes rest open or closed.','Notice the support underneath you. There is nothing to solve right now.','Choose an anchor: a natural breath, the feeling of your feet, or a sound.','When thoughts appear, notice them and gently return.','Feel the room around you. When you are ready, let the practice end.']},
 {id:'breath',title:'Return to your breath',category:'Focus',minutes:5,image:'ripple',description:'Gently practise directing attention to a single anchor.',cues:['Sit comfortably. Allow breathing to remain natural.','Notice where your breath is easiest to feel. Or choose an external sound.','If attention wanders, acknowledge it and return without judgement.','Continue at your own pace. Every return is part of the practice.','Let go of the anchor and notice your surroundings.']},
 {id:'ground',title:'A moment to ground',category:'Reset',minutes:3,image:'leaf',description:'Reconnect with your surroundings between busy moments.',cues:['Keep your eyes open if you wish. Feel the ground or chair supporting you.','Notice a colour or shape in your surroundings.','Listen to a nearby sound without having to identify it.','Let the senses come and go. Rest your attention on your feet.','Take the next moment at your own pace.']},
 {id:'body',title:'A gentle body scan',category:'Unwind',minutes:10,image:'hill',description:'Observe bodily sensations from feet to shoulders.',cues:['Settle in a comfortable position, eyes open or closed.','Notice your feet and the contact with the ground. Nothing needs to change.','Bring awareness gently towards your legs and hips.','Notice your hands, arms and shoulders; adjust whenever you wish.','Let attention encompass the whole body, then return to the room.']},
 {id:'kindness',title:'A kinder moment',category:'Kindness',minutes:5,image:'heart',description:'A little space for patience and self-compassion.',cues:['Settle and notice the support underneath you.','Think of a small wish for yourself: may I meet this moment with kindness.','Let any feelings or thoughts come and go. There is no required emotion.','If you wish, offer a gentle wish to someone you care about.','Rest quietly and return to your surroundings.']},
 {id:'morning',title:'Morning clarity',category:'Beginner',minutes:5,image:'sun',description:'Start the day by noticing what is here, before making a plan.',cues:['Notice the light, sounds and sensations of this morning.','Choose a steady anchor and rest your attention there.','If plans appear, recognise them gently; they can wait.','Choose a simple intention for how you want to meet the day.','Return to your surroundings and begin in your own time.']},
 {id:'evening',title:'Set the day down',category:'Unwind',minutes:10,image:'cloud',description:'Make a little room between the day and the evening.',cues:['Find a comfortable spot and feel the support underneath you.','Notice any remaining thoughts about the day. You need not follow them.','Choose a steady sound or natural breath as your anchor.','Allow the day to be as it was. Rest without needing to achieve anything.','When you are ready, notice your surroundings and end the practice.']},
 {id:'silent',title:'Silent practice',category:'Timer',minutes:10,image:'ripple',description:'A quiet space with your chosen duration and optional closing chime.',cues:['Find a comfortable place. Let the practice be your own.']}
];
export const sessionById=id=>meditationSessions.find(s=>s.id===id)||meditationSessions[0];
export const meditationDuration=minutes=>Math.max(1,Math.min(60,Math.round(Number(minutes)||5)));
export const meditationElapsed=(state,now=Date.now())=>Math.min(state.totalMs,Math.max(0,state.elapsedMs+(state.running?Math.max(0,now-state.startedAt):0)));
export const meditationCue=(session,elapsed,total)=>session.cues[Math.min(session.cues.length-1,Math.floor(Math.max(0,elapsed)/Math.max(1,total)*session.cues.length))];
const dateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const timeKey=d=>String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
export const meditationDateKey=dateKey;
export function meditationEvent({day,time,sessionId,minutes,repeat,reminder},id){
 const start=new Date(day+'T'+time);
 if(!Number.isFinite(+start)||dateKey(start)!==day||timeKey(start)!==time)throw Error('Choose a valid date and time.');
 const duration=meditationDuration(minutes),end=new Date(+start+duration*60000),s=sessionById(sessionId);
 return {id,title:'Meditation · '+s.title,date:day, time,endDate:dateKey(end),endTime:timeKey(end),lastDate:timeKey(end)==='00:00'?day:dateKey(end),repeat:['daily','weekly'].includes(repeat)?repeat:'none',allDay:false,category:'personal',notes:'Ringbound Meditation · '+duration+' min',source:'meditation',meditationSessionId:s.id,meditationMinutes:duration,reminder:reminder==='5'?'5':''};
}
export function meditationLogs(entries){
 return Object.entries(entries||{}).filter(([k])=>k.startsWith('note:meditation:log:')).flatMap(([k,value])=>{
  try{const r=JSON.parse(value);return r&&r.id===k.slice('note:meditation:log:'.length)&&/^\d{4}-\d{2}-\d{2}$/.test(r.day)&&Number.isFinite(r.seconds)&&r.seconds>0&&r.seconds<=3600&&meditationSessions.some(s=>s.id===r.session)?[r]:[];}catch{return [];}
 }).sort((a,b)=>String(b.completedAt).localeCompare(String(a.completedAt)));
}
export function meditationStats(logs,today=new Date()){
 const days=Array.from({length:7},(_,i)=>{const d=new Date(today);d.setDate(d.getDate()-6+i);const day=dateKey(d);return {day,label:d.toLocaleDateString('en-GB',{weekday:'short'}),seconds:logs.filter(l=>l.day===day).reduce((n,l)=>n+l.seconds,0)};});
 const month=dateKey(today).slice(0,7);
 return {days,weekSeconds:days.reduce((n,d)=>n+d.seconds,0),monthSeconds:logs.filter(l=>l.day.startsWith(month)).reduce((n,l)=>n+l.seconds,0),totalSeconds:logs.reduce((n,l)=>n+l.seconds,0),sessions:logs.length,daysPractised:new Set(logs.map(l=>l.day)).size};
}
