import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHelpNarrator} from '../feature-help.js';

function fixture(){
 let media,callback=null,cleared=0;
 class Audio{
  constructor(){media=this;this.currentTime=0;this.duration=105;this.paused=true;}
  play(){this.paused=false;return Promise.resolve();}
  pause(){this.paused=true;this.onpause?.();}
  load(){this.currentTime=0;this.onloadedmetadata?.();}
  removeAttribute(){this.src='';}
 }
 const narrator=createHelpNarrator({Audio,setTimeout(fn){callback=fn;return 1;},clearTimeout(){callback=null;cleared++;}});
 return {narrator,get media(){return media;},get pending(){return callback;},get cleared(){return cleared;},stall(){callback?.();}};
}
test('inline audio interruption pauses at the same position and requires user resume',async()=>{
 const f=fixture();f.narrator.play('guide','audio.mp3',{recover:true});await Promise.resolve();
 f.media.currentTime=42;f.media.ontimeupdate();f.media.pause();
 assert.equal(f.narrator.state,'paused');assert.equal(f.narrator.currentTime,42);
 f.narrator.resume();await Promise.resolve();
 assert.equal(f.narrator.state,'playing');assert.equal(f.media.currentTime,42);
 f.narrator.stop();f.media.onpause();assert.equal(f.narrator.state,'idle');assert.equal(f.media.src,'');
});
test('recovering from media error seeks to last heard position; explicit stop cancels recovery',async()=>{
 const f=fixture();f.narrator.play('guide','audio.mp3',{recover:true});await Promise.resolve();
 f.media.currentTime=37;f.media.ontimeupdate();f.media.onerror();
 assert.equal(f.narrator.state,'paused');
 f.narrator.resume();await Promise.resolve();assert.equal(f.media.currentTime,37);assert.equal(f.narrator.state,'playing');
 f.media.onerror();f.narrator.stop();f.media.onloadedmetadata?.();assert.equal(f.narrator.state,'idle');
});
test('short buffering does not interrupt; persistent stall offers resume and reloads at position',async()=>{
 const f=fixture();f.narrator.play('guide','audio.mp3',{recover:true});await Promise.resolve();
 f.media.currentTime=15;f.media.onwaiting();assert.ok(f.pending);
 f.media.onplaying();assert.equal(f.pending,null);assert.equal(f.narrator.state,'playing');
 f.media.onwaiting();f.stall();assert.equal(f.narrator.state,'paused');assert.equal(f.media.currentTime,15);
 f.narrator.resume();await Promise.resolve();assert.equal(f.media.currentTime,15);
 f.media.onwaiting();f.narrator.stop();assert.equal(f.pending,null);assert.equal(f.narrator.state,'idle');
});
test('visibility interruption during startup cannot revive playback via a stale play promise',async()=>{
 let media,started;
 class Audio{constructor(){media=this;this.currentTime=0;}play(){return new Promise(resolve=>{started=resolve;});}pause(){this.paused=true;}removeAttribute(){this.src='';}load(){}}
 const n=createHelpNarrator({Audio});n.play('guide','audio.mp3',{recover:true});n.pause();started();await Promise.resolve();
 assert.equal(n.state,'paused');assert.equal(media.paused,true);n.stop();assert.equal(n.state,'idle');
});
