// Local-only guided cooking. Original recipe remains the authority; never invent cooking
// times, temperatures, equipment settings or doneness instructions.
const safeText=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normalise=value=>String(value??'').trim().replace(/\s+/gu,' ');
const unique=values=>[...new Set(values)];
const equipmentRules=[
  ['Oven',/\b(?:oven|roast|bake)\b/iu],
  ['Hob',/\b(?:hob|stove(?:top)?|bring to (?:a )?boil|simmer|fry)\b/iu],
  ['Microwave',/\bmicrowave\b/iu],['Air fryer',/\bair[- ]fry(?:er)?\b/iu],
  ['Grill',/\bgrill\b/iu],['Slow cooker',/\bslow cooker\b/iu],['Pressure cooker',/\bpressure cooker\b/iu],
  ['Frying pan',/\b(?:frying pan|skillet|fry)\b/iu],['Saucepan',/\b(?:saucepan|simmer)\b/iu],
  ['Pot',/\b(?:large |small |stock )?pot\b/iu],['Wok',/\bwok\b/iu],['Baking tray or tin',/\b(?:baking (?:tray|tin|sheet)|roasting tin)\b/iu],
  ['Mixing bowl',/\b(?:bowl|mixing bowl)\b/iu],['Knife and chopping board',/\b(?:chop|dice|slice|mince|peel|trim|cut)\w*\b/iu],
  ['Whisk',/\bwhisk\b/iu],['Spatula',/\bspatula\b/iu],['Colander or sieve',/\b(?:colander|sieve|drain)\b/iu],
  ['Blender or food processor',/\b(?:blender|food processor|blend|purée|puree)\b/iu],['Grater',/\b(?:grate|zest)\b/iu],
  ['Measuring jug/spoons',/\b(?:ml|litres?|tsp|tbsp|teaspoons?|tablespoons?)\b/iu],
  ['Kitchen scales',/\b\d\s*(?:g|kg|grams?)\b/iu],['Thermometer',/\b(?:thermometer|internal temperature)\b/iu]
];
const prepStart=/^(?:(?:first|then|next)[:,]?\s+)?(?:wash|rinse|scrub|peel|chop|dice|slice|mince|trim|cut|grate|zest|measure|weigh|pat dry|defrost|thaw|soak|prepare|preheat)\b/iu;
const heatWords=/\b(?:cook|fry|bake|boil|roast|simmer|sauté|saute|grill|microwave|heat|stir-fry)\b/iu;
const ingredientPrep=/\b(?:chopped|diced|sliced|minced|peeled|trimmed|grated|zested|crushed|halved|quartered|rinsed|drained|deseeded|thinly sliced|finely chopped)\b/iu;

export function cookingDurations(text){
  // Prefer explicit time units only. Ranges are shown as written and use their
  // lower end as a "check now" timer, never an assertion that food is done.
  const rx=/\b(\d+(?:\.\d+)?)\s*(?:(?:–|—|-|to)\s*(\d+(?:\.\d+)?)\s*)?(seconds?|secs?|minutes?|mins?|hours?|hrs?)\b(?:\s+(?:and\s+)?(\d+(?:\.\d+)?)\s*(minutes?|mins?))?/giu;
  const results=[];
  for(const m of String(text??'').matchAll(rx)){
    const factor=/^h/i.test(m[3])?3600:/^s/i.test(m[3])?1:60;
    const tail=factor===3600&&m[4]?Number(m[4])*60:0;
    const low=Number(m[1])*factor+tail,high=Number(m[2]||m[1])*factor+tail;
    if(low>0&&high>=low&&high<=86400*7)results.push({label:m[0],seconds:low,maxSeconds:high});
  }
  return results;
}
export function cookingTemperatures(text){
  const temperature=/\b\d{2,3}\s*°\s*[CF]\b|\b\d{2,3}\s*(?:degrees?\s*)?(?:Celsius|Fahrenheit)\b|\bgas mark\s*\d(?:\.\d)?\b|\b\d{2,3}\s*°?\s*C\b|\b\d{2,3}\s*°?\s*F\b/giu;
  return unique([...String(text??'').matchAll(temperature)].map(m=>m[0]));
}
export function buildCookGuide(recipe={}){
  const ingredients=(recipe.ingredients||[]).map(x=>normalise(typeof x==='string'?x:x?.raw)).filter(Boolean);
  const instructions=(recipe.instructions||[]).map(normalise).filter(Boolean);
  const explicitEquipment=instructions.filter(i=>/^Equipment:/iu.test(i)).flatMap(i=>i.replace(/^Equipment:\s*/iu,'').split(/[,;]+/u).map(normalise).filter(Boolean));
  const explicitPrep=instructions.filter(i=>/^Prepare:/iu.test(i)).map(i=>i.replace(/^Prepare:\s*/iu,'')).filter(Boolean);
  const cooking= instructions.filter(i=>! /^(Equipment|Prepare):/iu.test(i));
  const corpus=[...ingredients,...instructions].join(' ');
  const hobCorpus=corpus.replace(/\bair[- ]fry(?:er|ing)?\b/giu,'');
  const equipment=equipmentRules.filter(([label,rx])=>rx.test(['Hob','Frying pan'].includes(label)?hobCorpus:corpus)).map(([label])=>label);
  // Ingredient descriptors and leading prep actions form a checklist. Do not
  // pull subsequent instructions out of order: they may depend on earlier steps.
  const prep=explicitPrep.length?explicitPrep:ingredients.filter(i=>ingredientPrep.test(i)).map(i=>'Prepare: '+i);
  const steps=cooking.map((text,i)=>({number:i+1,text,durations:cookingDurations(text),temperatures:cookingTemperatures(text)}));
  for(const step of explicitPrep.length?[]:steps){
    if(!prepStart.test(step.text))break;
    // Take only the first prep clause if the recipe combines preparation and heat.
    const clause=step.text.split(/(?:;|\.\s+|,?\s+then\s+|,?\s+and\s+(?=(?:cook|fry|bake|boil|roast|heat|simmer|grill)\b))/iu)[0];
    if(!heatWords.test(clause))prep.push(clause);
    if(heatWords.test(step.text)||step.durations.length)break;
  }
  return {equipment:unique(explicitEquipment.length?explicitEquipment:equipment),preparation:unique(prep),steps,prepTime:Number(recipe.prepTime)>0?Number(recipe.prepTime):0,cookTime:Number(recipe.cookTime)>0?Number(recipe.cookTime):0};
}
const potIcon='<svg class="cg-pot-icon" viewBox="0 0 48 48" aria-hidden="true" fill="none"><path d="M10 19h28l-2 17a5 5 0 0 1-5 4H17a5 5 0 0 1-5-4Z" fill="#dca979" stroke="currentColor" stroke-width="2.3"/><path d="M7 23h4M37 23h4M8 17h32M15 16c1-6 17-6 18 0M22 11v-2h4v2M17 7c-3-4 3-4 0-7M28 7c-3-4 3-4 0-7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="m16 31 1 4m8-4v4" stroke="#fff3df" stroke-width="2" stroke-linecap="round"/></svg>';
export function renderCookGuide(recipe,{esc=safeText}={}){
  const guide=buildCookGuide(recipe),key=esc(String(recipe.id||recipe.title||'recipe'));
  const items=(rows,kind)=>rows.map((label,i)=>`<label class="cg-check"><input type="checkbox" data-cg-check="${kind}-${i}"><span>${esc(label)}</span></label>`).join('');
  const stepMarkup=step=>`<div class="cg-cook-step" data-cg-step="${step.number-1}"><div class="cg-step-head"><span class="cg-number">${step.number}</span><span class="cg-meta">${step.temperatures.map(t=>`<span class="cg-temp">♨ ${esc(t)}</span>`).join('')}</span></div><p>${esc(step.text)}</p>${step.durations.map((d,i)=>`<div class="cg-timer"><button type="button" data-cg-timer="${step.number}-${i}" data-cg-seconds="${d.seconds}" data-cg-label="${esc(d.label)}" data-cg-range="${d.seconds!==d.maxSeconds}" class="cg-timer-button" aria-label="${esc('Start '+d.label+' timer')}">◷ <span>${d.seconds!==d.maxSeconds?'Check after ':'Timer: '}${esc(d.label)}</span></button><output data-cg-clock="${step.number}-${i}" role="timer"></output></div>`).join('')}</div>`;
  return `<details class="mp-cook-mode cg-guide" data-cg-guide="${key}"><summary>${potIcon}<span><strong>Cook this recipe step by step</strong><small>Get prepared, then cook with a timeline and timers.</small></span></summary>
  <div class="cg-body"><div class="cg-overview">${guide.prepTime?`<span>Preparation <strong>${guide.prepTime} min</strong></span>`:''}${guide.cookTime?`<span>Cooking <strong>${guide.cookTime} min</strong></span>`:''}<span>${guide.steps.length} steps</span></div>
  <section class="cg-equipment"><h4>1. Gather your equipment</h4><p>Suggested from the recipe; check what your kitchen needs.</p>${guide.equipment.length?items(guide.equipment,'equipment'):'<p>No particular equipment was identified. Check the method before starting.</p>'}</section>
  <section class="cg-prep"><h4>2. Prepare before cooking</h4>${guide.preparation.length?items(guide.preparation,'prep'):'<p>Gather and measure the ingredients, then follow the recipe in order.</p>'}<p>Follow the original method where preparation depends on an earlier step.</p></section>
  <section class="cg-process"><h4>3. Let's cook</h4><div class="cg-switch" role="group" aria-label="Cooking view"><button type="button" data-cg-mode="steps" aria-pressed="true">Step by step</button><button type="button" data-cg-mode="timeline" aria-pressed="false">Timeline</button></div>
    <p class="cg-timing-note">Times and temperatures come from the recipe. Timers alert you to check, not that food is necessarily ready. Keep Ringbound open and awake for alerts.</p>
    <div class="cg-step-list" data-cg-steps>${guide.steps.map(stepMarkup).join('')||'<p>No cooking instructions saved.</p>'}</div>
    ${guide.steps.length?`<div class="cg-nav" data-cg-nav><button type="button" data-cg-prev disabled>← Previous</button><span data-cg-progress>Step 1 of ${guide.steps.length}</span><button type="button" data-cg-next ${guide.steps.length===1?'disabled':''}>Next →</button></div>`:''}
    <div class="cg-running-timers" data-cg-running hidden></div><div class="cg-alarm" data-cg-alarm role="status" aria-live="polite"></div>
  </section></div></details>`;
}
export const remainingTimerSeconds=(deadline,now=Date.now())=>Math.max(0,Math.ceil((deadline-now)/1000));
function clockLabel(s){return `${Math.floor(s/3600)?Math.floor(s/3600)+':':''}${String(Math.floor(s/60)%60).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;}
const installs=new WeakSet();
export function installCookGuide(doc=globalThis.document){
  if(!doc||installs.has(doc))return;installs.add(doc);
  const states=new Map(),timers=new Map();let audio,interval;
  const keyOf=guide=>guide.dataset.cgGuide;
  function state(guide){const key=keyOf(guide);if(!states.has(key))states.set(key,{step:0,mode:'steps',checked:new Set()});return states.get(key);}
  function guides(){return [...doc.querySelectorAll('[data-cg-guide]')];}
  function paint(guide){
    const s=state(guide),steps=[...guide.querySelectorAll('[data-cg-step]')];guide.dataset.cgView=s.mode;s.step=Math.max(0,Math.min(s.step,steps.length-1));
    guide.querySelectorAll('[data-cg-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cgMode===s.mode)));
    steps.forEach((el,i)=>el.hidden=s.mode==='steps'&&i!==s.step);
    const nav=guide.querySelector('[data-cg-nav]');if(nav)nav.hidden=s.mode!=='steps';
    const prev=guide.querySelector('[data-cg-prev]'),next=guide.querySelector('[data-cg-next]'),progress=guide.querySelector('[data-cg-progress]');
    if(prev)prev.disabled=s.step===0;if(next)next.disabled=s.step>=steps.length-1;if(progress)progress.textContent=`Step ${s.step+1} of ${steps.length}`;
    guide.querySelectorAll('[data-cg-check]').forEach(b=>b.checked=s.checked.has(b.dataset.cgCheck));
  }
  function timerKey(g,id){return JSON.stringify([keyOf(g),id]);}
  function beep(){try{if(!audio||audio.state!=='running')return;const osc=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;osc.frequency.value=740;gain.gain.setValueAtTime(.08,now);gain.gain.exponentialRampToValueAtTime(.001,now+.4);osc.connect(gain).connect(audio.destination);osc.start(now);osc.stop(now+.45);}catch{}}
  function timerPaint(){
    const now=Date.now();for(const [key,t] of timers){if(!t.done&&t.deadline<=now){t.done=true;beep();}}
    for(const g of guides()){
      const running=g.querySelector('[data-cg-running]');
      if(running){
        const activeTimers=[...g.querySelectorAll('[data-cg-timer]')].map(b=>({id:b.dataset.cgTimer,t:timers.get(timerKey(g,b.dataset.cgTimer))})).filter(({t})=>t&&!t.done);
        running.hidden=!activeTimers.length;
        running.textContent=activeTimers.length?'Running timers · '+activeTimers.map(({id,t})=>`Step ${id.split('-')[0]}: ${clockLabel(remainingTimerSeconds(t.deadline,now))}`).join(' · '):'';
      }
      for(const b of g.querySelectorAll('[data-cg-timer]')){
      const id=b.dataset.cgTimer,t=timers.get(timerKey(g,id)),out=g.querySelector(`[data-cg-clock="${id}"]`);if(!out)continue;
      b.setAttribute('aria-pressed',String(!!t&&!t.done));
      if(t?.done){if(out.textContent!=='Check now'){out.textContent='Check now';const alarm=g.querySelector('[data-cg-alarm]');if(alarm)alarm.textContent=`Timer finished: step ${id.split('-')[0]}. Check your food.`;}}
      else out.textContent=t?clockLabel(remainingTimerSeconds(t.deadline,now)):'';
      const running=!!t&&!t.done,label=b.querySelector('span');
      const caption=running?'Stop timer':(b.dataset.cgRange==='true'?'Check after ':'Timer: ')+b.dataset.cgLabel;
      if(label&&label.textContent!==caption)label.textContent=caption;
      b.setAttribute('aria-label',running?'Stop timer':'Start '+b.dataset.cgLabel+' timer');
      }
    }
    if(![...timers.values()].some(t=>!t.done)){clearInterval(interval);interval=null;}
  }
  doc.addEventListener('toggle',e=>{const g=e.target;if(g?.matches?.('[data-cg-guide]')&&g.open){paint(g);timerPaint();}},true);
  doc.addEventListener('change',e=>{const b=e.target.closest?.('[data-cg-check]'),g=b?.closest('[data-cg-guide]');if(!g)return;const s=state(g);b.checked?s.checked.add(b.dataset.cgCheck):s.checked.delete(b.dataset.cgCheck);});
  doc.addEventListener('click',e=>{const b=e.target.closest?.('button'),g=b?.closest('[data-cg-guide]');if(!g)return;const s=state(g);
    if(b.dataset.cgMode){s.mode=b.dataset.cgMode;paint(g);}
    else if(b.hasAttribute('data-cg-prev')||b.hasAttribute('data-cg-next')){s.step+=b.hasAttribute('data-cg-next')?1:-1;paint(g);}
    else if(b.dataset.cgTimer){const id=b.dataset.cgTimer,key=timerKey(g,id),current=timers.get(key);
      if(current&&!current.done)timers.delete(key);else{const seconds=Number(b.dataset.cgSeconds);if(!Number.isFinite(seconds)||seconds<=0)return;try{const Audio=doc.defaultView?.AudioContext||doc.defaultView?.webkitAudioContext;if(Audio){audio??=new Audio();audio.resume().catch(()=>{});}}catch{}timers.set(key,{deadline:Date.now()+seconds*1000,done:false});}
      timerPaint();if(!interval&&[...timers.values()].some(t=>!t.done))interval=setInterval(timerPaint,250);
    }
  });
  doc.addEventListener('visibilitychange',()=>{if(!doc.hidden)timerPaint();});
  for(const g of guides())paint(g);
}
