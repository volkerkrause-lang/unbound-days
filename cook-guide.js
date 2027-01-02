// Local-only guided cooking. Original recipe remains the authority; never invent cooking
// times, temperatures, equipment settings or doneness instructions.
const safeText=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normalise=value=>String(value??'').trim().replace(/\s+/gu,' ');
const unique=values=>[...new Set(values)];
const equipmentRules=[
  ['Oven',/\b(?:oven|roast|bake)\b/iu],
  ['Hob',/\b(?:hob|stove(?:top)?|bring to (?:a )?boil|pre[- ]?boil|parboil|blanch|boil|simmer|fry)\b/iu],
  ['Microwave',/\bmicrowave\b/iu],['Air fryer',/\bair[- ]fry(?:er)?\b/iu],
  ['Grill',/\bgrill\b/iu],['Slow cooker',/\bslow cooker\b/iu],['Pressure cooker',/\bpressure cooker\b/iu],
  ['Frying pan',/\b(?:frying pan|skillet|fry)\b/iu],['Saucepan',/\b(?:saucepan|simmer|pre[- ]?boil|parboil|blanch|boil)\b/iu],
  ['Pot',/\b(?:large |small |stock )?pot\b/iu],['Wok',/\bwok\b/iu],['Baking tray or tin',/\b(?:baking (?:tray|tin|sheet)|roasting tin)\b/iu],
  ['Mixing bowl',/\b(?:bowl|mixing bowl)\b/iu],['Knife and chopping board',/\b(?:chop|dice|slice|mince|peel|trim|cut)\w*\b/iu],
  ['Whisk',/\bwhisk\b/iu],['Spatula',/\bspatula\b/iu],['Colander or sieve',/\b(?:colander|sieve|drain)\b/iu],
  ['Blender or food processor',/\b(?:blender|food processor|blend|purée|puree)\b/iu],['Grater',/\b(?:grate|zest)\b/iu],
  ['Measuring jug/spoons',/\b(?:ml|litres?|tsp|tbsp|teaspoons?|tablespoons?)\b/iu],
  ['Kitchen scales',/\b\d\s*(?:g|kg|grams?)\b/iu],['Thermometer',/\b(?:thermometer|internal temperature)\b/iu]
];
const prepStart=/^(?:(?:first|then|next)[:,]?\s+)?(?:wash|rinse|scrub|peel|chop|dice|slice|mince|trim|cut|grate|zest|measure|weigh|pat dry|defrost|thaw|soak|prepare|preheat|pre[- ]?boil|parboil|blanch)\b/iu;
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
  const layout=recipe.guideLayout||{};
  const split=Number.isInteger(layout.preparationCount)&&layout.preparationCount>=0&&layout.preparationCount<=instructions.length?layout.preparationCount:null;
  const toStep=(text,i)=>({number:i+1,text,durations:cookingDurations(text),temperatures:cookingTemperatures(text)});
  if(split!==null){
    const steps=instructions.map(toStep);
    const inferred=buildCookGuide({...recipe,guideLayout:null});
    return {...inferred,equipment:Array.isArray(layout.equipment)?layout.equipment.map(normalise).filter(Boolean):inferred.equipment,preparation:Array.isArray(layout.preparationNotes)?layout.preparationNotes.map(normalise).filter(Boolean):[],preparationSteps:steps.slice(0,split),cookingSteps:steps.slice(split),steps};
  }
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
  // Only move complete, clearly preparatory leading instructions. Later
  // preparation may depend on cooking; retain it in the source order. A
  // mixed step (e.g. "Chop, then fry") stays whole in the cooking method.
  let leading=0;
  for(const step of steps){
    const withoutPrepHeat=step.text.replace(/\b(?:pre[- ]?boil|parboil|blanch|preheat)\b/giu,'');
    if(!prepStart.test(step.text)||heatWords.test(withoutPrepHeat))break;
    leading++;
  }
  const preparationSteps=[...explicitPrep.map(text=>({text,durations:cookingDurations(text),temperatures:cookingTemperatures(text)})),...steps.slice(0,leading)];
  return {equipment:unique(Array.isArray(layout.equipment)?layout.equipment.map(normalise).filter(Boolean):explicitEquipment.length?explicitEquipment:equipment),preparation:unique(prep),preparationSteps,cookingSteps:steps.slice(leading),steps,prepTime:Number(recipe.prepTime)>0?Number(recipe.prepTime):0,cookTime:Number(recipe.cookTime)>0?Number(recipe.cookTime):0};
}
const potIcon='<svg class="cg-pot-icon" viewBox="0 0 48 48" aria-hidden="true" fill="none"><path d="M10 19h28l-2 17a5 5 0 0 1-5 4H17a5 5 0 0 1-5-4Z" fill="#dca979" stroke="currentColor" stroke-width="2.3"/><path d="M7 23h4M37 23h4M8 17h32M15 16c1-6 17-6 18 0M22 11v-2h4v2M17 7c-3-4 3-4 0-7M28 7c-3-4 3-4 0-7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="m16 31 1 4m8-4v4" stroke="#fff3df" stroke-width="2" stroke-linecap="round"/></svg>';
export function renderCookGuide(recipe,{esc=safeText,portions=recipe?.yield,ingredients,image='',editable=false}={}){
  const lines=ingredients||((recipe.ingredients||[]).map(i=>normalise(typeof i==='string'?i:i?.raw)).filter(Boolean));
  const guide=buildCookGuide({...recipe,ingredients:lines});
  // Progress is local to this recipe revision/portion count. A changed recipe
  // cannot inherit the old ingredient checkmarks or timer labels.
  let revision=2166136261;for(const char of JSON.stringify([lines,recipe.instructions||[],recipe.guideLayout||null]))revision=Math.imul(revision^char.charCodeAt(0),16777619);
  const key=esc(String(recipe.id||recipe.title||'recipe')+'|'+String(portions||'')+'|'+(revision>>>0).toString(16));
  const items=(rows,kind)=>rows.map((label,i)=>`<label class="cg-check"><input type="checkbox" data-cg-check="${kind}-${i}"><span>${esc(label)}</span></label>`).join('');
  const badges=step=>step.temperatures.map(t=>`<span class="cg-temp">♨ ${esc(t)}</span>`).join('');
  const timerMarkup=(step,key,label)=>step.durations.map((d,i)=>`<div class="cg-timer"><button type="button" data-cg-timer="${key}-${i}" data-cg-phase="${esc(label)}" data-cg-seconds="${d.seconds}" data-cg-label="${esc(d.label)}" data-cg-range="${d.seconds!==d.maxSeconds}" class="cg-timer-button" aria-label="${esc('Start '+d.label+' timer')}">◷ <span>${d.seconds!==d.maxSeconds?'Check after ':'Timer: '}${esc(d.label)}</span></button><output data-cg-clock="${key}-${i}" role="timer"></output></div>`).join('');
  const prepNotes=guide.preparation.filter(text=>!guide.preparationSteps.some(step=>step.text===text||step.text.startsWith(text)));
  const prepMarkup=guide.preparationSteps.map((step,i)=>`<div class="cg-prep-step"><label class="cg-check"><input type="checkbox" data-cg-check="prep-step-${i}"><span>${esc(step.text)}</span></label><div class="cg-meta">${badges(step)}</div>${timerMarkup(step,'p'+(i+1),'Preparation '+(i+1))}</div>`).join('');
  const stepMarkup=(step,i)=>`<article class="cg-cook-step" data-cg-step="${i}"><div class="cg-step-head"><span class="cg-number">${String(i+1).padStart(2,'0')}</span><span class="cg-step-caption">COOKING STEP ${i+1}</span><span class="cg-meta">${badges(step)}</span></div><p>${esc(step.text)}</p>${timerMarkup(step,'c'+(i+1),'Step '+(i+1))}</article>`;
  const stageIcon=path=>`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
  const sections=[['ingredients','Ingredients',stageIcon('M4 10h16l-2 10H6L4 10Zm4 0 4-6 4 6M10 13v4m4-4v4')],['equipment','Equipment',stageIcon('M4 9h15v8a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V9Zm15 3h3M2 9h19M8 6h7m-4-3v3')],['prep','Preparation',stageIcon('M4 20 2 18 11 9l2 2-9 9Zm8-11 8-7c1 4-1 7-5 10l-3-3Z')],['process','Cooking',stageIcon('M12 3c1 4-3 5-2 9 2-1 3-3 4-5 4 4 6 7 4 11-2 5-10 5-12 0-2-4 1-7 3-9 0 3 1 4 3 5')]];
  const editIcon='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 16-1 5 5-1L20 8l-4-4L4 16ZM14 6l4 4"/></svg>';
  const sectionHead=(index,title,caption)=>`<div class="cg-section-head"><span class="cg-section-number">${String(index).padStart(2,'0')}</span><div><h3 tabindex="-1">${title}</h3><p>${caption}</p></div>${editable?`<button type="button" class="cg-edit" data-cg-edit="${sections[index-1][0]}" aria-label="Edit ${sections[index-1][1]}" title="Edit ${sections[index-1][1]}">${editIcon}</button>`:''}</div>`;
  return `<div class="cg-launch-wrap"><button type="button" class="cg-launch" data-cg-launch>${potIcon}<span><strong>Cook this recipe step by step</strong><small>Ingredients, equipment, preparation and cooking</small></span><span class="cg-launch-arrow" aria-hidden="true">›</span></button>
  <div class="cg-running-timers" data-cg-running hidden></div><div class="cg-alarm" data-cg-preview-alarm role="status" aria-live="polite"></div>
  <template data-cg-template><article class="cg-guide cg-full" data-cg-guide="${key}" data-cg-recipe-id="${esc(recipe.id||'')}" data-cg-portions="${esc(portions||'')}">
  <header class="cg-screen-hero">${image?`<img src="${esc(image)}" alt="" referrerpolicy="no-referrer">`:''}<div class="cg-hero-copy"><span class="cg-kicker">RINGBOUND • IN THE KITCHEN</span><h2>${esc(recipe.title||'Your recipe')}</h2><div class="cg-overview">${portions?`<span>Serves <strong>${esc(portions)}</strong></span>`:''}${guide.prepTime?`<span>Prep <strong>${guide.prepTime} min</strong></span>`:''}${guide.cookTime?`<span>Cook <strong>${guide.cookTime} min</strong></span>`:''}</div></div></header>
  <nav class="cg-stage-nav" aria-label="Cooking stages">${sections.map(([id,label,icon],i)=>`<button type="button" data-cg-jump="${id}"><span aria-hidden="true">${icon}</span><span>${i+1}. ${label}</span></button>`).join('')}</nav>
  <div class="cg-body"><section class="cg-ingredients" data-cg-section="ingredients">${sectionHead(1,'Gather your ingredients','Tick each item as you get it ready.')}<div class="cg-check-progress" data-cg-check-progress="ingredients" aria-live="polite"></div><div class="cg-check-list">${lines.length?items(lines,'ingredients'):'<p>No ingredients saved. Check the original recipe.</p>'}</div></section>
  <section class="cg-equipment" data-cg-section="equipment">${sectionHead(2,'Get your equipment ready',Array.isArray(recipe.guideLayout?.equipment)?'Your equipment checklist.':'Suggested from the recipe; check what your kitchen needs.')}<div class="cg-check-progress" data-cg-check-progress="equipment" aria-live="polite"></div><div class="cg-check-list">${guide.equipment.length?items(guide.equipment,'equipment'):'<p>No particular equipment was identified. Check the method before starting.</p>'}</div></section>
  <section class="cg-prep" data-cg-section="prep">${sectionHead(3,'Prepare before cooking','Keep ingredients organised before you begin.')}<div class="cg-check-progress" data-cg-check-progress="prep" aria-live="polite"></div><div class="cg-check-list">${items(prepNotes,'prep')}${prepMarkup||(!prepNotes.length?'<p>Measure the ingredients and follow the recipe in order.</p>':'')}</div><p class="cg-timing-note">Preparation that depends on earlier cooking stays in the method below.</p></section>
  <section class="cg-process" data-cg-section="process">${sectionHead(4,"Let's cook",'Take your time and enjoy the process.')}<div class="cg-process-control"><div class="cg-switch" role="group" aria-label="Cooking view"><button type="button" data-cg-mode="steps" aria-pressed="true">Step by step</button><button type="button" data-cg-mode="timeline" aria-pressed="false">All steps</button></div><span data-cg-progress></span></div>
    <div class="cg-progress-track" role="progressbar" aria-label="Cooking progress" aria-valuemin="0" aria-valuemax="${guide.cookingSteps.length||1}" aria-valuenow="0"><span></span></div>
    <p class="cg-timing-note">Times and temperatures come from the recipe; the method is unchanged when portions change. Timers alert you to check, not that food is necessarily ready. Keep Ringbound open and awake for alerts.</p>
    <div class="cg-step-list" data-cg-steps>${guide.cookingSteps.map(stepMarkup).join('')||'<p>No further cooking instructions saved. Check the original method.</p>'}</div>
    ${guide.cookingSteps.length?`<div class="cg-nav" data-cg-nav><button type="button" data-cg-prev disabled>← Previous</button><button type="button" data-cg-next ${guide.cookingSteps.length===1?'disabled':''}>Next →</button></div>`:''}
  </section></div></article></template></div>`;
}
export const remainingTimerSeconds=(deadline,now=Date.now())=>Math.max(0,Math.ceil((deadline-now)/1000));
function clockLabel(s){return `${Math.floor(s/3600)?Math.floor(s/3600)+':':''}${String(Math.floor(s/60)%60).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;}
const installs=new WeakSet();
export function installCookGuide(doc=globalThis.document,{getScope=()=>doc,getEditContext=()=>null}={}){
  if(!doc||installs.has(doc))return;installs.add(doc);
  const states=new Map(),timers=new Map();let audio,interval,activeDialog=null,openedFrom=null,watch=null,scope=getScope(),editContext=null;
  const syncScope=()=>{const current=getScope();if(current===scope)return;scope=current;states.clear();timers.clear();clearInterval(interval);interval=null;for(const strip of doc.querySelectorAll('[data-cg-running]')){strip.replaceChildren();strip.hidden=true;}for(const alarm of doc.querySelectorAll('[data-cg-preview-alarm],[data-cg-alarm]'))alarm.textContent='';if(activeDialog?.open)activeDialog.close();};
  const keyOf=guide=>guide.dataset.cgGuide;
  function state(guide){const key=keyOf(guide);if(!states.has(key))states.set(key,{step:0,mode:'steps',checked:new Set()});return states.get(key);}
  function guides(){return [...doc.querySelectorAll('[data-cg-guide]')];}
  function paint(guide){
    const s=state(guide),steps=[...guide.querySelectorAll('[data-cg-step]')];guide.dataset.cgView=s.mode;s.step=Math.max(0,Math.min(s.step,steps.length-1));
    guide.querySelectorAll('[data-cg-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cgMode===s.mode)));
    steps.forEach((el,i)=>el.hidden=s.mode==='steps'&&i!==s.step);
    const nav=guide.querySelector('[data-cg-nav]');if(nav)nav.hidden=s.mode!=='steps';
    const prev=guide.querySelector('[data-cg-prev]'),next=guide.querySelector('[data-cg-next]'),progress=guide.querySelector('[data-cg-progress]');
    if(prev)prev.disabled=s.step===0;if(next)next.disabled=s.step>=steps.length-1;if(progress)progress.textContent=steps.length?`Step ${s.step+1} of ${steps.length}`:'No cooking steps';
    const bar=guide.querySelector('.cg-progress-track');if(bar){bar.setAttribute('aria-valuenow',String(steps.length?s.step+1:0));bar.firstElementChild.style.width=(steps.length?(s.step+1)/steps.length*100:0)+'%';}
    guide.querySelectorAll('[data-cg-check]').forEach(b=>b.checked=s.checked.has(b.dataset.cgCheck));
    for(const section of guide.querySelectorAll('[data-cg-check-progress]')){
      const checks=[...section.closest('[data-cg-section]').querySelectorAll('[data-cg-check]')],done=checks.filter(b=>b.checked).length;
      section.textContent=checks.length?`${done} of ${checks.length} ready`:'';section.classList.toggle('cg-ready',checks.length>0&&done===checks.length);
    }

  }
  function timerKey(g,id){return JSON.stringify([keyOf(g),id]);}
  function beep(){try{if(!audio||audio.state!=='running')return;const osc=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;osc.frequency.value=740;gain.gain.setValueAtTime(.08,now);gain.gain.exponentialRampToValueAtTime(.001,now+.4);osc.connect(gain).connect(audio.destination);osc.start(now);osc.stop(now+.45);}catch{}}
  const recipeOwner=g=>g.dataset.cgRecipeId||keyOf(g);
  const hasRecipeTimer=g=>[...timers.values()].some(t=>!t.done&&t.owner===recipeOwner(g));
  function paintTimerStrip(strip,active,now){
    strip.hidden=!active.length;
    const fresh=new Set(active.map(([key])=>key));
    for(const row of [...strip.children])if(!fresh.has(row.dataset.cgRunningKey))row.remove();
    for(const [key,t] of active){
      let row=[...strip.children].find(el=>el.dataset.cgRunningKey===key);
      if(!row){
        row=doc.createElement('div');row.className='cg-running-row';row.dataset.cgRunningKey=key;
        const label=doc.createElement('span'),clock=doc.createElement('output'),stop=doc.createElement('button');
        label.className='cg-running-label';label.textContent=t.title+' · '+t.phase;
        clock.setAttribute('role','timer');stop.type='button';stop.dataset.cgStop=key;stop.textContent='Stop';
        stop.setAttribute('aria-label','Stop '+t.title+' '+t.phase+' timer');
        row.append(label,clock,stop);strip.append(row);
      }
      const clock=row.querySelector('output'),value=clockLabel(remainingTimerSeconds(t.deadline,now));
      if(clock.textContent!==value)clock.textContent=value;
    }
  }
  function timerPaint(){
    syncScope();const now=Date.now();for(const t of timers.values()){if(!t.done&&t.deadline<=now){t.done=true;beep();}}
    const active=[...timers].filter(([,t])=>!t.done);
    for(const strip of doc.querySelectorAll('[data-cg-running]'))paintTimerStrip(strip,active,now);
    // Only announce each completed timer once in the foreground recipe view.
    const alarm=activeDialog?.open?activeDialog.querySelector('[data-cg-alarm]'):[...doc.querySelectorAll('[data-cg-preview-alarm]')].find(el=>el.parentElement?.getClientRects().length);
    const finished=[...timers.values()].filter(t=>t.done&&!t.notified);
    if(activeDialog?.open&&alarm?.textContent==='Stop this recipe’s running timers before editing it.'&&!hasRecipeTimer(activeDialog.querySelector('[data-cg-guide]')))alarm.textContent='';
    if(alarm&&finished.length){alarm.textContent='Timer finished: '+finished.map(t=>t.title+' · '+t.phase).join('; ')+'. Check your food.';for(const t of finished)t.notified=true;}
    for(const g of guides()){
      for(const b of g.querySelectorAll('[data-cg-timer]')){
      const id=b.dataset.cgTimer,t=timers.get(timerKey(g,id)),out=g.querySelector(`[data-cg-clock="${id}"]`);if(!out)continue;
      b.setAttribute('aria-pressed',String(!!t&&!t.done));
      if(t?.done){out.textContent='Check now';}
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
  doc.addEventListener('change',e=>{const b=e.target.closest?.('[data-cg-check]'),g=b?.closest('[data-cg-guide]');if(!g)return;const s=state(g);b.checked?s.checked.add(b.dataset.cgCheck):s.checked.delete(b.dataset.cgCheck);paint(g);});
  function openScreen(button){
    syncScope();if(activeDialog)return;
    const template=button.parentElement?.querySelector('template[data-cg-template]');if(!template)return;
    const dialog=doc.createElement('dialog');dialog.className='cg-screen';dialog.setAttribute('aria-label','Step by step cooking');
    dialog.innerHTML='<header class="cg-screen-bar"><button type="button" data-cg-back aria-label="Back to recipe">← <span>Recipe</span></button><strong>Cooking guide</strong><button type="button" data-cg-back aria-label="Close cooking guide">×</button></header><div class="cg-screen-status"><div class="cg-running-timers" data-cg-running hidden></div><div class="cg-alarm" data-cg-alarm role="status" aria-live="polite"></div></div><div class="cg-screen-scroll"></div>';
    dialog.querySelector('.cg-screen-scroll').append(template.content.cloneNode(true));
    openedFrom=button;activeDialog=dialog;doc.body.append(dialog);dialog.showModal();
    const guide=dialog.querySelector('[data-cg-guide]');editContext=getEditContext(guide.dataset.cgRecipeId,Number(guide.dataset.cgPortions),button);paint(guide);timerPaint();
    dialog.querySelector('[data-cg-back]').focus({preventScroll:true});
    const parent=button.closest('dialog'),sourceForm=button.closest('form');
    // Background cookbook refreshes may replace the preview's button while
    // we are cooking. Keep the open snapshot unless its account or actual
    // underlying editor changes.
    watch=new MutationObserver(()=>{syncScope();if(dialog.open&&(parent&&!parent.open||sourceForm&&!sourceForm.isConnected))dialog.close();});
    watch.observe(doc.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
    dialog.addEventListener('close',()=>{watch?.disconnect();watch=null;dialog.remove();activeDialog=null;editContext=null;timerPaint();const prior=openedFrom;openedFrom=null;if(prior?.isConnected&&(!parent||parent.open))prior.focus({preventScroll:true});},{once:true});
  }
  function editSection(guide,kind){
    syncScope();
    const context=editContext,dialog=activeDialog;
    if(!context||!dialog?.open||!context.active())return;
    if(dialog.querySelector('.cg-edit-form'))return;
    if(hasRecipeTimer(guide)){const alarm=dialog.querySelector('[data-cg-alarm]');if(alarm)alarm.textContent='Stop this recipe’s running timers before editing it.';return;}
    const section=guide.querySelector('[data-cg-section="'+kind+'"]');
    const draft=context.rows(kind);if(!section||!draft)return;
    const form=doc.createElement('form');form.className='cg-edit-form';
    form.innerHTML='<label><strong></strong><small></small><textarea rows="5" data-no-quick-delete data-no-writing-tools></textarea></label><div class="cg-edit-actions"><button type="button" data-cg-edit-cancel>Cancel</button><button type="submit" class="cg-edit-save">Save to recipe</button></div><p role="status" class="cg-edit-status"></p>';
    form.querySelector('strong').textContent='Edit '+draft.label;
    form.querySelector('small').textContent=draft.hint;
    const input=form.querySelector('textarea');input.value=draft.rows.join('\n');
    section.querySelector('.cg-section-head').after(form);
    const edit=section.querySelector('[data-cg-edit]');
    const close=()=>{form.remove();edit?.focus({preventScroll:true});};
    form.querySelector('[data-cg-edit-cancel]').addEventListener('click',close);
    input.focus();form.addEventListener('submit',async e=>{
      e.preventDefault();
      if(!context.active()||activeDialog!==dialog)return;
      if(hasRecipeTimer(guide)){form.querySelector('.cg-edit-status').textContent='Stop this recipe’s running timers before saving changes.';return;}
      const rows=input.value.split(/\r?\n/u).map(x=>x.trim()).filter(Boolean),status=form.querySelector('.cg-edit-status');
      if(rows.length>draft.max||rows.some(x=>x.length>draft.maxLength)){status.textContent='Use up to '+draft.max+' lines of '+draft.maxLength+' characters each.';return;}
      if(JSON.stringify(rows)===JSON.stringify(draft.rows)){close();return;}
      form.dataset.cgSaving='true';for(const b of form.querySelectorAll('button'))b.disabled=true;
      try{
        const result=await context.save(kind,rows);
        if(!dialog.open||activeDialog!==dialog||!context.active())return;
        if(!result){status.textContent='Recipe changed or could not be saved. Reopen the recipe and try again.';return;}
        const holder=doc.createElement('div');holder.innerHTML=result;
        const fresh=holder.querySelector('template[data-cg-template]').content.cloneNode(true);
        const scroller=dialog.querySelector('.cg-screen-scroll');scroller.replaceChildren(fresh);
        const updated=scroller.querySelector('[data-cg-guide]');paint(updated);timerPaint();
        const newSection=updated.querySelector('[data-cg-section="'+kind+'"]');newSection.scrollIntoView({block:'start'});newSection.querySelector('[data-cg-edit]')?.focus({preventScroll:true});
        const alarm=dialog.querySelector('[data-cg-alarm]');
        alarm.textContent=(alarm.textContent.startsWith('Timer finished:')?alarm.textContent+' ':'')+'Recipe saved. Checklists reflect the updated recipe.';
      }catch(error){status.textContent=error?.message||'Could not save the recipe. Your changes remain here.';}
      finally{delete form.dataset.cgSaving;if(form.isConnected)for(const b of form.querySelectorAll('button'))b.disabled=false;}
    });
  }
  doc.addEventListener('click',e=>{const b=e.target.closest?.('button');if(!b)return;
    if(b.hasAttribute('data-cg-launch')){e.preventDefault();openScreen(b);return;}
    if(b.hasAttribute('data-cg-back')){b.closest('dialog')?.close();return;}
    if(b.hasAttribute('data-cg-stop')){syncScope();const t=timers.get(b.dataset.cgStop);if(t&&!t.done)timers.delete(b.dataset.cgStop);timerPaint();return;}
    const g=b.closest('[data-cg-guide]');if(!g)return;syncScope();if(g.closest('dialog.cg-screen')&&!activeDialog?.open)return;const s=state(g);
    if(b.dataset.cgEdit){editSection(g,b.dataset.cgEdit);return;}
    if(b.dataset.cgJump){const section=g.querySelector('[data-cg-section="'+b.dataset.cgJump+'"]');section?.scrollIntoView({block:'start',behavior:doc.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});section?.querySelector('h3')?.focus({preventScroll:true});return;}

    if(b.dataset.cgMode){s.mode=b.dataset.cgMode;paint(g);}
    else if(b.hasAttribute('data-cg-prev')||b.hasAttribute('data-cg-next')){s.step+=b.hasAttribute('data-cg-next')?1:-1;paint(g);}
    else if(b.dataset.cgTimer){const id=b.dataset.cgTimer,key=timerKey(g,id),current=timers.get(key);
      if(current&&!current.done)timers.delete(key);else{if(g.querySelector('.cg-edit-form[data-cg-saving]'))return;const seconds=Number(b.dataset.cgSeconds);if(!Number.isFinite(seconds)||seconds<=0)return;try{const Audio=doc.defaultView?.AudioContext||doc.defaultView?.webkitAudioContext;if(Audio){audio??=new Audio();audio.resume().catch(()=>{});}}catch{}timers.set(key,{deadline:Date.now()+seconds*1000,done:false,owner:recipeOwner(g),title:g.querySelector('.cg-hero-copy h2')?.textContent||'Recipe',phase:b.dataset.cgPhase});}
      timerPaint();if(!interval&&[...timers.values()].some(t=>!t.done))interval=setInterval(timerPaint,250);
    }
  });
  doc.addEventListener('visibilitychange',()=>{if(!doc.hidden)timerPaint();});
  for(const g of guides())paint(g);
}
