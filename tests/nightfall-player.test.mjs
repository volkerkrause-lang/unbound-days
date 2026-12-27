import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createNightfallPlayer,normalizeTimer,timerDeadline,fadeFactor,mixVolumes,readyMedia,MAX_SOUND_LAYERS} from '../nightfall-player.js';
import {nightfallPreferences,sharedNightfallPreferences,nightfallRecommendation} from '../nightfall-preferences.js';
const asset=id=>({id,title:id,src:'./assets/nightfall/audio/'+id+'.mp3',ready:true,duration:240});
function fakeAudio(volumeControl=true){let vol=1;return {paused:true,ended:false,currentTime:0,duration:240,muted:false,handlers:new Map(),
 get volume(){return vol;},set volume(v){if(volumeControl)vol=v;},addEventListener(name,fn){this.handlers.set(name,fn);},removeEventListener(name){this.handlers.delete(name);},
 play(){this.paused=false;this.handlers.get('playing')?.();return Promise.resolve();},pause(){this.paused=true;this.handlers.get('pause')?.();},load(){},removeAttribute(){this.src='';}};}
const setup=(supported=true)=>{let now=Date.parse('2026-12-26T23:45:00Z'),errors=[],audios=[],p=createNightfallPlayer({now:()=>now,makeAudio:()=>{const a=fakeAudio(supported);audios.push(a);return a;},schedule:()=>1,cancel:()=>{},onError:e=>errors.push(e)});return {p,audios,errors,advance(ms){now+=ms;p.reconcile();},now:()=>now};};
test('timer deadlines are absolute, clock time rolls to tomorrow, and end/continuous do not invent deadlines',()=>{
 const date=new Date(2026,11,26,23,45),clock=timerDeadline({mode:'clock',clock:'00:15'},+date);
 assert.equal(new Date(clock).getDate(),27);assert.equal(new Date(clock).getHours(),0);assert.equal(clock-Date.now()>0,clock>Date.now());
 assert.equal(timerDeadline({mode:'seconds'},+date,'story'),+date+30000);assert.equal(timerDeadline({mode:'end'},+date,'story'),null);assert.equal(timerDeadline({mode:'continuous'},+date),null);assert.equal(timerDeadline({mode:'minutes',minutes:15},+date),+date+900000);
 assert.equal(normalizeTimer({minutes:9999,fade:900}).minutes,720);assert.equal(fadeFactor(100000,60,70000),.5);
});
test('story and sound never play together; their independent timer settings are retained when switching',()=>{
 const {p,audios,advance,now}=setup();
 p.setTimer('story',{mode:'minutes',minutes:1,fade:30});p.setTimer('sound',{mode:'minutes',minutes:2,fade:30});
 p.startStory(asset('selene'));assert.equal(p.snapshot().deadlines.story,now()+60000);assert.equal(audios[0].crossOrigin,'anonymous');
 p.addSound(asset('rain-window'));assert.equal(p.snapshot().story,null);assert.equal(audios[0].src,'');assert.equal(audios[1].loop,true);
 const original=p.snapshot().deadlines.sound;assert.equal(original,now()+120000);
 p.pause();advance(61000);assert.equal(p.snapshot().sounds.length,1);assert.equal(p.snapshot().deadlines.sound,original);
 p.resume();p.startStory(asset('selene'));assert.equal(p.snapshot().sounds.length,0);assert.equal(audios[1].src,'');assert.equal(p.snapshot().deadlines.story,now()+60000);
 advance(45000);assert.ok(audios[2].volume<.4);p.pause();advance(16000);assert.equal(p.snapshot().active,false);assert.equal(audios[2].src,'');
 p.addSound(asset('rain-window'));p.setTimer('sound',{mode:'continuous'});advance(120000);assert.equal(p.snapshot().sounds.length,1);p.stop();assert.equal(p.snapshot().active,false);
});
test('sound-only mixes remain available, but play replaces story, and story replaces all sound layers',()=>{
 const {p,audios,errors}=setup();p.startStory(asset('bookshop'));p.startMix([{asset:asset('rain'),gain:.3},{asset:asset('hearth'),gain:.4}]);assert.equal(p.snapshot().story,null);assert.equal(audios[0].src,'');assert.equal(p.snapshot().sounds.length,2);
 p.addSound(asset('hearth'));p.addSound(asset('forest'));
 assert.equal(p.snapshot().sounds.length,MAX_SOUND_LAYERS);assert.equal(p.addSound(asset('ocean')),false);assert.ok(errors.length);
 p.startStory(asset('bookshop'));assert.equal(p.snapshot().sounds.length,0);assert.ok(audios.slice(1,-1).every(a=>a.paused&&a.src===''));
 audios.at(-1).ended=true;audios.at(-1).handlers.get('ended')();assert.equal(p.snapshot().active,false);
 const gains=mixVolumes([1,1,1],{story:1,master:.8,storyActive:true});assert.ok(gains.story+gains.layers.reduce((a,b)=>a+b,0)<=.80001);
 p.stop();
});
test('hardware-controlled volume still permits explicit replacement but refuses parallel sounds',()=>{
 const {p,errors}=setup(false);assert.equal(p.startStory({...asset('bad'),ready:false}),false);assert.equal(readyMedia({...asset('bad'),src:'https://fake.example/bad.mp3'}),false);
 p.startStory(asset('story'));assert.equal(p.snapshot().volumeSupported,false);assert.ok(p.addSound(asset('rain')));assert.equal(p.snapshot().story,null);
 assert.equal(p.addSound(asset('second')),false);assert.equal(p.snapshot().sounds.length,1);assert.ok(errors.length);p.stop();
});
test('bedtime presets retain each choice, timer, volume and screen independently; old combined routines migrate without deleting mixes or favourites',()=>{
 const old=nightfallPreferences({favourites:['selene','rain'],routine:{story:'selene',layers:[{id:'rain',gain:.2},{id:'hearth',gain:.3}],timers:{story:{mode:'end'},sound:{mode:'minutes',minutes:30,fade:30}},master:.55,storyGain:.7},mixes:[{id:'mix',name:'Rain mix',layers:[{id:'rain',gain:.4}]}]});
 assert.equal(old.bedtime.story.id,'selene');assert.equal(old.bedtime.sound.id,'rain');assert.equal(old.bedtime.story.display,'dark');assert.equal(old.bedtime.sound.display,'scene');assert.equal(old.bedtime.sound.timer.minutes,30);assert.equal(old.bedtime.sound.timer.fade,30);assert.equal(old.bedtime.sound.gain,.2);assert.equal(old.bedtime.story.gain,.7);assert.equal(old.mixes.length,1);assert.equal(old.routine.layers.length,2);
 old.bedtime.story.display='scene';old.bedtime.story.timer.mode='minutes';old.bedtime.story.timer.minutes=15;
 const reloaded=nightfallPreferences(JSON.parse(JSON.stringify(old)));assert.equal(reloaded.bedtime.story.display,'scene');assert.equal(reloaded.bedtime.story.timer.minutes,15);assert.equal(reloaded.bedtime.sound.timer.minutes,30);
 assert.deepEqual(sharedNightfallPreferences(reloaded).bedtime,reloaded.bedtime);
});
test('preferences are bounded, sync excludes history and mood; seasonal recommendation is transparent',()=>{
 const p=nightfallPreferences({historyEnabled:true,syncEnabled:true,history:[{id:'rain',day:'2026-12-26'}],favourites:['rain','rain'],mood:'stress',mixes:[{id:'mix',name:'x',layers:[{id:'rain',gain:3},{id:'rain',gain:.25}]}]});
 assert.deepEqual(p.favourites,['rain']);assert.equal(p.mixes[0].layers[0].gain,1);assert.equal(p.history.length,1);
 const s=sharedNightfallPreferences(p);assert.ok(!('history' in s)&&!('syncEnabled' in s)&&!('mood' in s));
 assert.equal(nightfallRecommendation('busy',p).story,'bookshop');assert.ok(nightfallRecommendation('',p,new Date(2026,11,26)).why.includes('winter'));
});
