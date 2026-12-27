import {DEFAULT_GAINS,MAX_SOUND_LAYERS,normalizeTimer} from './nightfall-player.js?v=0.4.429';
const clamp=(n,min,max)=>Math.max(min,Math.min(max,Number(n)));
const number=(v,f)=>Number.isFinite(Number(v))?clamp(v,0,1):f;
const ident=v=>typeof v==='string'&&/^[a-z0-9][a-z0-9-]{0,59}$/.test(v);
const layers=value=>Array.isArray(value)?value.filter(x=>x&&ident(x.id)).filter((x,i,a)=>a.findIndex(y=>y.id===x.id)===i).slice(0,MAX_SOUND_LAYERS).map(x=>({id:x.id,gain:number(x.gain,DEFAULT_GAINS.sound)})):[];
const timers=v=>({story:normalizeTimer(v?.story||{mode:'end'},'story'),sound:normalizeTimer(v?.sound,'sound')});
export function nightfallPreferences(v={}){
 v=v&&typeof v==='object'?v:{};
 const mixes=Array.isArray(v.mixes)?v.mixes.filter(x=>x&&ident(x.id)&&typeof x.name==='string'&&layers(x.layers).length).slice(0,12).map(x=>({id:x.id,name:x.name.trim().slice(0,60),layers:layers(x.layers)})):[];
 const routine=v.routine&&typeof v.routine==='object'?{story:ident(v.routine.story)?v.routine.story:null,layers:layers(v.routine.layers),timers:timers(v.routine.timers),master:number(v.routine.master,DEFAULT_GAINS.master),storyGain:number(v.routine.storyGain,DEFAULT_GAINS.story)}:null;
 const history=Array.isArray(v.history)?v.history.filter(x=>x&&ident(x.id)&&/^\d{4}-\d{2}-\d{2}$/.test(x.day)).slice(0,30).map(x=>({id:x.id,day:x.day})):[];
 return {version:1,historyEnabled:!!v.historyEnabled,history:v.historyEnabled?history:[],syncEnabled:!!v.syncEnabled,favourites:Array.isArray(v.favourites)?[...new Set(v.favourites.filter(ident))].slice(0,40):[],mixes,routine,master:number(v.master,DEFAULT_GAINS.master),storyGain:number(v.storyGain,DEFAULT_GAINS.story),timers:timers(v.timers),soundGains:Object.fromEntries(Object.entries(v.soundGains&&typeof v.soundGains==='object'?v.soundGains:{}).filter(([k])=>ident(k)).slice(0,40).map(([k,g])=>[k,number(g,DEFAULT_GAINS.sound)])),preferredNarrator:typeof v.preferredNarrator==='string'?v.preferredNarrator.slice(0,80):'',backToSleep:ident(v.backToSleep)?v.backToSleep:'moonlit-ocean'};
}
const moods={
 busy:{story:'bookshop',sound:'rain-window',why:'A familiar, quiet bookshop and the soft patter of rain.'},
 stressful:{story:'thousand-moons',sound:'forest-stream',why:'Slow garden imagery and gently flowing water.'},
 comfort:{story:'heather-hills',sound:'hearth',why:'A welcoming cottage and the glow of a fire.'},
 escape:{story:'stars',sound:'deep-stillness',why:'A peaceful journey among stars and a quiet background.'},
 sleepy:{story:null,sound:'moonlit-ocean',why:'A steady, simple sound when you are ready to rest.'}
};
export function nightfallRecommendation(mood,prefs,now=new Date(),catalogue={stories:[],sounds:[]}){
 if(moods[mood])return {...moods[mood]};
 const month=now.getMonth(),season=month===11||month<2?'winter':month<5?'spring':month<8?'summer':'autumn';
 const defaults={winter:['midnight-express','winter-sanctuary'],spring:['thousand-moons','forest-stream'],summer:['lighthouse','summer-evening'],autumn:['bookshop','rain-window']};
 const preferred=catalogue.stories.find(a=>prefs?.preferredNarrator&&a.narrator===prefs.preferredNarrator&&a.ready);
 const fStory=catalogue.stories.find(a=>prefs?.favourites?.includes(a.id)&&a.ready),fSound=catalogue.sounds.find(a=>prefs?.favourites?.includes(a.id)&&a.ready);
 return {story:(preferred||fStory)?.id||defaults[season][0],sound:fSound?.id||defaults[season][1],why:(preferred||fStory||fSound)?'A familiar choice from your favourite sounds or preferred narrator. You can choose anything else.':'A gentle '+season+' evening selection. You can choose anything else.'};
}

// Only ordinary listening preferences may enter notebook sync. Never mood,
// listening history, download status, blobs or private session state.
export function sharedNightfallPreferences(value){
 const {historyEnabled,history,syncEnabled,...ordinary}=nightfallPreferences(value);
 return ordinary;
}
