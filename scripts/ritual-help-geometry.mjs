import assert from 'node:assert/strict';

// The recorded guide must be positioned in the notebook's layout: never
// overlay any agenda, tasks, look-ahead or reflection controls.
export async function assertRitualHelpGeometry(sheet,width,height,playing=false){
 const result=await sheet.evaluate(el=>{
  const hero=el.querySelector('.ritual-paper-cover'),trigger=el.querySelector('[data-inline-feature-help]'),panel=el.querySelector('.feature-help-inline'),main=el.querySelector('.ritual-main-content'),dialog=el.closest('dialog');
  const box=node=>node?.getBoundingClientRect().toJSON();
  return {hero:box(hero),trigger:box(trigger),help:box(panel),main:box(main),
   position:panel&&getComputedStyle(panel).position,role:panel?.getAttribute('role'),popover:panel?.hasAttribute('popover'),
   expanded:trigger?.getAttribute('aria-expanded'),label:trigger?.textContent,collapsed:el.querySelector('[data-ritual-help-slot]')?.hidden,scrims:document.querySelectorAll('.feature-help-scrim').length,
   scrollWidth:dialog.scrollWidth,clientWidth:dialog.clientWidth,headerScroll:dialog.querySelector('.modal-head').scrollWidth,headerWidth:dialog.querySelector('.modal-head').clientWidth};
 });
 assert.ok(result.trigger&&result.help&&result.main,JSON.stringify(result));
 assert.ok(result.hero.right-result.trigger.right<45,'help trigger is aligned below the right edge of the ritual hero');
 assert.ok(result.trigger.top>=result.hero.bottom-1,'help trigger never overlays the illustration');
 assert.equal(result.position,'static','help is part of normal notebook layout');
 assert.equal(result.role,'region');assert.equal(result.popover,false);assert.equal(result.scrims,0);assert.equal(result.expanded,'true');
 assert.ok(result.scrollWidth<=result.clientWidth+2,'no horizontal overflow');
 assert.ok(result.headerScroll<=result.headerWidth+2,'sticky title/Stop controls fit the viewport');
 assert.ok(result.trigger.height>=44&&result.trigger.width>=100&&result.label.includes('Guide & narration'),'right-hand help is a visible, fully tappable labelled button');
 assert.equal(result.collapsed,playing,'listening controls collapse during playback and return after stopping');
 if(playing){assert.equal(result.help.height,0,'no space is used by the collapsed listening panel');assert.equal(await sheet.page().locator('#modal .ritual-header-stop:visible').count(),1);}
 else{assert.ok(result.help.bottom<=result.main.top+1,'compact help is inline before live notebook content on every device');assert.ok(result.help.height<=120,'closed written explanation remains compact');}
}
export async function assertRitualHelpClosed(sheet){
 assert.equal(await sheet.locator('[data-ritual-help-slot]').getAttribute('hidden'),'');
 assert.equal(await sheet.locator('[data-inline-feature-help]').getAttribute('aria-expanded'),'false');
 assert.equal(await sheet.evaluate(el=>el.classList.contains('ritual-help-open')),false);
 assert.equal(await sheet.locator('.ritual-guide-pointer,.ritual-guide-current').count(),0,'arrow is removed when help closes');
 assert.equal(await sheet.page().locator('#modal .ritual-header-stop').count(),0,'header Stop is removed when help closes');
}

export async function assertRitualGuideTarget(page,sheet,mode,seconds,target){
 await page.evaluate(seconds=>{window.recordings.at(-1).currentTime=seconds;},seconds);
 await page.waitForFunction(target=>document.querySelector('.ritual-guide-current')?.dataset.ritualGuideTarget===target,target);
 assert.equal(await sheet.locator('.ritual-guide-pointer').count(),1,'one visible arrow moves between cue targets');
 assert.equal(await sheet.locator('.ritual-guide-pointer').evaluate(el=>el.nextElementSibling?.dataset.ritualGuideTarget),target);
 assert.equal(await sheet.locator('.ritual-guide-pointer').evaluate(el=>getComputedStyle(el).pointerEvents),'none');
 const visuals=await sheet.evaluate(el=>{const frame=getComputedStyle(el.querySelector('.ritual-guide-current')),arrow=el.querySelector('.ritual-guide-pointer svg'),style=getComputedStyle(arrow);return {arrowWidth:arrow.getBoundingClientRect().width,stroke:arrow.getAttribute('stroke-width'),arrowAnimation:style.animationName,frameAnimation:frame.animationName,frameWidth:parseFloat(frame.outlineWidth),reduce:matchMedia('(prefers-reduced-motion:reduce)').matches};});
 assert.ok(visuals.arrowWidth>=32&&Number(visuals.stroke)>=3&&visuals.frameWidth>=3,'arrow and outline are clear at a glance');
 assert.equal(visuals.arrowAnimation,visuals.reduce?'none':'ritual-guide-bob');
 assert.equal(visuals.frameAnimation,visuals.reduce?'none':'ritual-guide-frame');
}
