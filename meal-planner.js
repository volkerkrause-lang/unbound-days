import {shoppingCaptureItems} from './quick-capture.js?v=0.4.542';
import {pageDictation} from './dictation.js?v=0.4.542';
import {renderCookGuide,installCookGuide,buildCookGuide} from './cook-guide.js?v=0.4.542';
import {readAIClipboardImage} from './personal-ai-image.js?v=0.4.542';
import {featureHelpIcon} from './feature-help.js?v=0.4.542';
import {aiPhotoButton,openAIPhotoSource} from './personal-ai-photo-source.js?v=0.4.542';
import {getPersonalAIProvider,personalAIOptions,setPersonalAIProvider} from './personal-ai.js?v=0.4.542';
import {mealAIPrompt,mealAILaunch,parseAIRecipe,pantryMealPrompt} from './meal-ai.js?v=0.4.542';
import {compactSharedPhoto} from './shared-page-photos.js?v=0.4.542';
const DATA_KEY = 'meal-planner:data';
const SLOTS = ['Breakfast', 'Lunch', 'Dinner', 'Snack', 'Dessert'];
export const recipeCategories=['Breakfast','Lunch','Dinner','Snacks','Desserts','Sides','Sauces','Drinks','Uncategorised'];
const categorySymbol={'Breakfast':'☀','Lunch':'◒','Dinner':'♨','Snacks':'✦','Desserts':'♡','Sides':'◈','Sauces':'♧','Drinks':'♢','Uncategorised':'◇'};
export const recipeCategory=value=>recipeCategories.includes(value)?value:'Uncategorised';
const categoryKey=value=>recipeCategory(value).toLowerCase();
// A bundled illustrative photo fills this common recipe's empty image slot.
// Never write it into the recipe or replace a user's actual photo.
export function recipeImage(recipe){
  return recipe?.image||(/^(?:homemade\s+)?thai red curry paste$/iu.test(String(recipe?.title||'').trim())?new URL('./assets/recipe-thai-red-curry-paste.jpg',import.meta.url).href:'');
}
const SOURCES = [
  ['BBC Good Food', 'https://www.bbcgoodfood.com/search?q='],
  ['Olive Magazine', 'https://www.olivemagazine.com/search/'],
  ['The Guardian', 'https://www.theguardian.com/tone/recipes'],
  ['Jamie Oliver', 'https://www.jamieoliver.com/search/'],
  ['Simply Recipes', 'https://www.simplyrecipes.com/search?q='],
  ['NHS Better Health', 'https://www.nhs.uk/healthier-families/recipes/']
];

const empty = () => ({ recipes: [], meals: [], batches: [], pantry: [], manualShopping: [], view: 'cookbook', week: weekStart(new Date()), selectedRecipe: '' });
function weekStart(date) { const d=new Date(date); d.setHours(12,0,0,0); d.setDate(d.getDate()-((d.getDay()+6)%7)); return d.toISOString().slice(0,10); }
function dateShift(value, days) { const d=new Date(`${value}T12:00:00`); d.setDate(d.getDate()+days); return d.toISOString().slice(0,10); }
function parseData(entries) { try { const value=JSON.parse(entries[DATA_KEY]||'null'); return value&&Array.isArray(value.recipes)&&Array.isArray(value.meals)?{...empty(),...value}:empty(); } catch { return empty(); } }
export function parseRecipeIngredient(raw) {
  const text=String(raw||'').trim();
  const match=text.match(/^((?:\d+\s+)?(?:\d+(?:\.\d+)?(?:\/\d+)?|[¼½¾⅓⅔⅛⅜⅝⅞]))\s*(.*)$/u);
  if(!match)return {raw:text,amount:null,unit:'',food:text};
  const token=match[1].replace(/\s+/gu,' '), parts=token.split(' ');
  const fraction=part=>{if(part.includes('/')){const [a,b]=part.split('/').map(Number);return b?a/b:null;}if(/^[¼½¾⅓⅔⅛⅜⅝⅞]$/u.test(part))return {'¼':.25,'½':.5,'¾':.75,'⅓':1/3,'⅔':2/3,'⅛':.125,'⅜':.375,'⅝':.625,'⅞':.875}[part];return Number(part);};
  const amount=parts.length===2?Number(parts[0])+fraction(parts[1]):fraction(parts[0]);
  if(!Number.isFinite(amount))return {raw:text,amount:null,unit:'',food:text};
  const rest=match[2].trim(),first=rest.match(/^([a-zA-Z]+)\b\s*(.*)$/u),units=new Set(['cup','cups','c','tbsp','tablespoon','tablespoons','tsp','teaspoon','teaspoons','g','gram','grams','kg','ml','millilitre','millilitres','l','litre','litres','oz','ounce','ounces','lb','lbs','pound','pounds','clove','cloves','can','cans','tin','tins','piece','pieces','handful','handfuls','pinch','pinches','bunch','bunches','sprig','sprigs','slice','slices','pack','packs','stalk','stalks']);
  const unit=first&&units.has(first[1].toLowerCase())?first[1].toLowerCase():'';
  return {raw:text,amount,unit,food:(unit?first[2]:rest).trim()};
}
export function buildShoppingRows(meals, recipes, pantry=[]) {
  const available=new Set(pantry.map(x=>String(x).trim().toLowerCase()).filter(Boolean)), rows=new Map();
  for(const meal of meals||[]){
    if(meal.batchId)continue;
    const recipe=(recipes||[]).find(r=>r.id===meal.recipeId);if(!recipe)continue;
    const scale=Math.max(1,Number(meal.portions)||1)/Math.max(1,Number(meal.baseYield)||recipe.yield||1);
    for(const ingredient of recipe.ingredients||[]){
      const parsed=ingredient.amount===undefined?parseRecipeIngredient(ingredient.raw):ingredient;
      const food=(parsed.food||parsed.raw).trim();if(available.has(food.toLowerCase()))continue;
      const key=`${food.toLowerCase()}|${parsed.unit||''}`,row=rows.get(key)||{food,unit:parsed.unit||'',amount:0,raw:parsed.raw,known:parsed.amount!=null};
      if(parsed.amount!=null)row.amount+=parsed.amount*scale;else row.known=false;
      rows.set(key,row);
    }
  }
  return [...rows.values()];
}
// Both the visible checklist and its share action use the same pantry and tick state.
export function remainingShoppingLines(d) {
  const rows=buildShoppingRows(d.meals,d.recipes,d.pantry||[]);
  return [...rows.filter(x=>!d.shoppingChecked?.[(x.food+'|'+x.unit).toLowerCase()]).map(x=>x.known&&x.amount?`${Number(x.amount.toFixed(2))} ${x.unit?x.unit+' ':''}${x.food}`:x.raw),
    ...(d.manualShopping||[]).filter((_,i)=>!d.manualShoppingChecked?.[i])];
}
const isRecipeIllustration=image=>typeof image==='string'&&image.length<=245800&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]+$/u.test(image);
const safeWebUrl=value=>{try{const url=new URL(value);return ['http:','https:'].includes(url.protocol)&&!url.username&&!url.password?url.href:'';}catch{return '';}};
function cleanRecipe(input, makeId) {
  return {id:input.id||makeId(), category:recipeCategory(input.category), title:String(input.title||'Untitled recipe').trim().slice(0,160), image:isRecipeIllustration(input.image)?input.image:safeWebUrl(input.image||''), sourceUrl:safeWebUrl(input.sourceUrl||''), sourceName:String(input.sourceName||'').slice(0,120), description:String(input.description||'').slice(0,600), prepTime:Number(input.prepTime)||0, cookTime:Number(input.cookTime)||0, yield:Number(input.yield)||2, cuisine:String(input.cuisine||'').slice(0,80), ingredients:(input.ingredients||[]).map(x=>typeof x==='string'?parseRecipeIngredient(x):{...x,raw:String(x.raw||'').slice(0,300)}).filter(x=>x.raw), instructions:(input.instructions||[]).map(x=>String(x).trim()).filter(Boolean).slice(0,80), notes:String(input.notes||'').slice(0,3000), favourite:!!input.favourite, rating:Number(input.rating)||0, createdAt:input.createdAt||new Date().toISOString(),...(input.guideLayout?{guideLayout:input.guideLayout}:{})};
}

function canonicalRecipeUrl(value){
  try{const url=new URL(value);url.hash='';for(const key of [...url.searchParams.keys()])if(/^utm_/iu.test(key)||['fbclid','gclid'].includes(key.toLowerCase()))url.searchParams.delete(key);return url.href.replace(/\/$/u,'').toLowerCase();}catch{return '';}
}
export function isDuplicateRecipe(existing,candidate){
  const sameSource=canonicalRecipeUrl(existing.sourceUrl)===canonicalRecipeUrl(candidate.sourceUrl);
  const sameTitle=String(existing.title||'').trim().replace(/\s+/gu,' ').toLocaleLowerCase('en-GB')===String(candidate.title||'').trim().replace(/\s+/gu,' ').toLocaleLowerCase('en-GB');
  return sameSource&&sameTitle&&!!canonicalRecipeUrl(candidate.sourceUrl);
}

// Use the same conservative ingredient-list parsing as Shopping List.
export function pantryEntries(value,existing=[]){
 const parsed=shoppingCaptureItems(String(value||'')).map(x=>x.trim()).filter(Boolean);
 if(parsed.length>100||parsed.some(x=>x.length>120))throw Error('Enter up to 100 ingredients, 120 characters each.');
 const seen=new Set(existing.map(x=>String(x).trim().toLocaleLowerCase('en-GB')));
 return parsed.filter(x=>{const key=x.toLocaleLowerCase('en-GB');if(seen.has(key))return false;seen.add(key);return true;});
}

// Portable recipe-only import. File contents never become part of the application
// source, are not sent to a recipe provider and cannot replace a notebook.
export function planCookbookImport(raw,payload,makeId){
 if(!payload||payload.format!=='ringbound-cookbook-import-v1'||!Array.isArray(payload.recipes)||payload.recipes.length>100||
    !Array.isArray(payload.removals||[])||(payload.removals||[]).length>100)throw Error('Choose a Ringbound cookbook file.');
 const d=parseData({[DATA_KEY]:raw});
 if(raw){let original;try{original=JSON.parse(raw);}catch{throw Error('Existing cookbook needs recovery.');}
  if(!original||!Array.isArray(original.recipes)||!Array.isArray(original.meals))throw Error('Existing cookbook needs recovery.');
 }
 const validId=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(value);
 const titleKey=value=>String(value||'').trim().normalize('NFKC').toLocaleLowerCase('en-GB');
 const textList=(v,max)=>Array.isArray(v)&&v.length>0&&v.length<=max&&v.every(x=>typeof x==='string'&&x.trim()&&x.length<=300);
 const added=[],removed=[],skipped=[],photos=[];
 for(const item of payload.removals||[]){
  if(!item||!validId(item.id)||typeof item.title!=='string'||!item.title.trim()||item.title.length>160)throw Error('Invalid cookbook removal.');
  const old=d.recipes.find(r=>r.id===item.id);
  if(old){if(titleKey(old.title)!==titleKey(item.title)||old.removedFromCookbook)continue;old.removedFromCookbook=true;}
  else d.recipes.push({id:item.id,title:item.title,ingredients:[],instructions:[],removedFromCookbook:true});
  if(d.selectedRecipe===item.id)d.selectedRecipe='';removed.push(item.title);
 }
 for(const item of payload.recipes){
  if(!item||typeof item.title!=='string'||!item.title.trim()||item.title.length>160||!textList(item.ingredients,100)||!textList(item.instructions,80)||
   !Number.isInteger(item.yield)||item.yield<1||item.yield>100||!item.sourceUrl||!safeWebUrl(item.sourceUrl))throw Error('A cookbook recipe is incomplete.');
  if(item.image!==undefined&&item.image!==''&&!isRecipeIllustration(item.image))throw Error('A cookbook picture is not a supported compact JPEG.');
  const existing=d.recipes.find(r=>validId(item.id)&&r.id===item.id)||d.recipes.find(r=>!r.removedFromCookbook&&isDuplicateRecipe(r,item))||d.recipes.find(r=>!r.removedFromCookbook&&titleKey(r.title)===titleKey(item.title));
  if(existing){
   // Only a verified matching recipe may receive a missing picture; user photos, edits and tombstones always win.
   if(!existing.removedFromCookbook&&!existing.image&&isRecipeIllustration(item.image)&&
      (validId(item.id)&&existing.id===item.id&&titleKey(existing.title)===titleKey(item.title)||isDuplicateRecipe(existing,item))){
    existing.image=item.image;photos.push(existing.title);
   }else skipped.push(item.title);
   continue;
  }
  // Stable, validated IDs let the same private import converge on different devices. Never replace a matching existing ID.
  const recipe=cleanRecipe({id:validId(item.id)?item.id:undefined,createdAt:typeof item.createdAt==='string'&&Number.isFinite(Date.parse(item.createdAt))?new Date(item.createdAt).toISOString():undefined,title:item.title,image:item.image||'',category:item.category,sourceUrl:item.sourceUrl,sourceName:item.sourceName,description:item.description,prepTime:item.prepTime,cookTime:item.cookTime,yield:item.yield,cuisine:item.cuisine,ingredients:item.ingredients,instructions:item.instructions,notes:item.notes},makeId);
  if(!validId(recipe.id)||d.recipes.some(r=>r.id===recipe.id))throw Error('Could not create a unique recipe.');
  d.recipes.push(recipe);added.push(recipe.title);
 }
 return {data:d,added,removed,skipped,photos};
}
export function createMealPlanner({getState,getCookScope=getState,save,saveEntries,cookbookSync,recoverRecipes,render:renderApp,esc,makeId,toast,onCalendarMeal=()=>{},onShoppingIngredients=()=>0,onShareIngredients=()=>{}}) {
  if(globalThis.document?.querySelectorAll)installCookGuide(document,{getScope:getCookScope,getEditContext:cookEditContext});
  let importError='', selectedMealId='', cookbookFilter='all', pantryMode=false;
  const shoppingFeedback=new WeakMap();
  const categoryOptions=value=>recipeCategories.map(c=>`<option ${recipeCategory(value)===c?'selected':''}>${c}</option>`).join('');
  function confirmShopping(button,result){
    const previous=shoppingFeedback.get(button);if(previous)clearTimeout(previous.timer);
    const original=previous?.original||button.innerHTML, operation={original,timer:null};
    shoppingFeedback.set(button,operation);
    button.setAttribute('aria-live','polite');
    const current=()=>shoppingFeedback.get(button)===operation&&button.isConnected;
    const finish=(count,wasPending=false)=>{
      if(!current())return;
      button.disabled=false;
      button.classList.toggle('mp-added-confirmation',count>=0);
      button.textContent=count<0?'Not saved':count?(wasPending?'✓ Saved to Shopping List':'✓ Added to Shopping List'):'✓ Already on list';
      operation.timer=setTimeout(()=>{if(!current())return;button.innerHTML=original;button.classList.remove('mp-added-confirmation');shoppingFeedback.delete(button);},3500);
    };
    if(result&&typeof result.then==='function'){
      button.classList.remove('mp-added-confirmation');button.textContent='Save pending';button.disabled=true;
      Promise.resolve(result).then(count=>finish(count,true),()=>finish(-1,true));
    }else finish(result);
  }
  function applyCookbookFilter(root){
    const query=root.querySelector('[data-mp-filter]')?.value.trim().toLowerCase()||'';
    let count=0;
    root.querySelectorAll('.mp-recipe-card').forEach(card=>{card.hidden=!(cookbookFilter==='all'||card.dataset.category===cookbookFilter)||!card.textContent.toLowerCase().includes(query);if(!card.hidden)count++;});
    const empty=root.querySelector('[data-mp-filter-empty]');if(empty)empty.hidden=count>0;
    root.querySelectorAll('[data-mp-category]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mpCategory===cookbookFilter)));
  }
  const aiDrafts=new WeakMap(),photoWork=new WeakMap();
  const data=()=>parseData(getState().entries);
  const visibleRecipes=d=>d.recipes.filter(r=>!r.removedFromCookbook).slice().reverse();
  const calendarDrafts=new WeakMap();
  const calendarDraft=form=>calendarDrafts.get(form);
  const isCalendarPanel=panel=>panel.matches('[data-meal-ai-calendar],[data-meal-web-calendar]');
  function pickCalendarDraft(panel,recipe){
    if(!isCalendarPanel(panel))return;
    const form=panel.closest('form'),select=form?.elements.mealRecipeId;
    if(!select)return;
    select.querySelector('[data-draft-recipe]')?.remove();
    const existing=[...select.options].find(option=>option.value===recipe.id);
    if(existing)calendarDrafts.delete(form);
    else{
      calendarDrafts.set(form,recipe);
      const option=new Option(recipe.title,recipe.id);
      option.dataset.draftRecipe='';
      select.add(option);
    }
    select.value=recipe.id;
    updateCalendarPreview(form,{autoTitle:true});
    const notice=form.querySelector('[data-meal-save-notice]');
    notice.hidden=false;notice.textContent=existing?'This recipe is already in My cookbook. Tap Save meal to schedule it.':'Save meal adds this recipe to My cookbook too.';
  }
  async function saveCalendarRecipe(form,recipeId){
    const d=data();
    if(d.recipes.some(r=>r.id===recipeId))return true;
    const draft=calendarDraft(form);
    if(!draft||draft.id!==recipeId)return false;
    if(photoWork.has(draft))await photoWork.get(draft);
    if(calendarDraft(form)!==draft)return false;
    d.recipes.push(draft);
    d.selectedRecipe='';d.view='cookbook';
    return persistRecipe(d);
  }
  const persist=next=>{getState().entries[DATA_KEY]=JSON.stringify(next);save();};
  // A recipe (especially one with an image) may exceed localStorage. Wait for
  // the verified IndexedDB fallback before saying it is saved.
  const persistRecipe=async next=>{
    const value=JSON.stringify(next);
    if(saveEntries)return await saveEntries({[DATA_KEY]:value});
    getState().entries[DATA_KEY]=value;return save()!==false;
  };
  async function removeFromCookbook(recipeId){
    const snapshot=data(), recipe=visibleRecipes(snapshot).find(r=>r.id===recipeId);
    if(!recipe)return false;
    const state=getState(),linked=snapshot.meals.some(m=>m.recipeId===recipe.id)||
      (snapshot.batches||[]).some(b=>b.recipeId===recipe.id)||[...(state.events||[]),...(state.cachedGoogle||[])].some(e=>e.mealPlannerRecipeId===recipe.id);
    if(!window.confirm(linked?`Remove “${recipe.title}” from My cookbook? Existing planned meals and batches will keep their recipe.`:`Remove “${recipe.title}” from My cookbook on your devices? Older backups will not restore it automatically.`))return false;
    if(state!==getState())return false;
    const d=data(),current=visibleRecipes(d).find(r=>r.id===recipeId);if(!current)return false;
    // The stable recipe ID remains as a deletion receipt, including for future Drive sync.
    current.removedFromCookbook=true;
    if(d.selectedRecipe===current.id)d.selectedRecipe='';
    if(!await persistRecipe(d)){toast('Could not remove this recipe. Try again.');return false;}
    toast('Recipe removed from My cookbook.');return true;
  }
  document.addEventListener('change',async event=>{
    const input=event.target;if(!input.matches?.('[data-mp-import-cookbook]'))return;
    const file=input.files?.[0];input.value='';if(!file)return;
    const state=getState(),raw=state.entries[DATA_KEY];input.disabled=true;
    try{
      if(file.size>2*1024*1024)throw Error('Choose a cookbook file smaller than 2 MB.');
      const payload=JSON.parse(await file.text());
      if(state!==getState()||!input.isConnected||state.entries[DATA_KEY]!==raw)throw Error('Cookbook changed. Choose the file again.');
      const plan=planCookbookImport(raw,payload,makeId);
      if(!plan.added.length&&!plan.removed.length&&!plan.photos.length){toast('These recipes and pictures are already in your cookbook.');return;}
      const message=['Update this notebook’s cookbook?',plan.added.length?'Add '+plan.added.length+' recipe(s): '+plan.added.join(', '):'',
        plan.photos.length?'Add pictures to '+plan.photos.length+' matching saved recipe(s): '+plan.photos.join(', '):'',
        plan.removed.length?'Remove '+plan.removed.length+' older recipe(s): '+plan.removed.join(', '):'',
        plan.skipped.length?plan.skipped.length+' existing recipe(s) will stay unchanged.':'','All other notebook data stays unchanged.'].filter(Boolean).join('\n\n');
      if(!window.confirm(message))return;
      if(state!==getState()||state.entries[DATA_KEY]!==raw)return;
      if(!await persistRecipe(plan.data))throw Error('Could not save cookbook. The file remains unchanged.');
      if(state===getState()){renderApp();toast(plan.added.length+' recipes added · '+plan.photos.length+' pictures updated · '+plan.removed.length+' removed.');}
    }catch(error){if(state===getState())toast(error.message||'Could not read cookbook file.');}
    finally{if(input.isConnected)input.disabled=false;}
  });
  function cookEditContext(id,portions,button){
    const form=button.closest('#event-form'),notebook=getState(),scope=getCookScope();
    let recipe=data().recipes.find(r=>r.id===id);
    if(!recipe)return null;
    const active=()=>getState()===notebook&&getCookScope()===scope&&(!form||form.isConnected&&form.closest('dialog')?.open&&form.elements.mealRecipeId.value===id);
    const sections=()=>buildCookGuide(recipe);
    const prepNotes=g=>g.preparation.filter(text=>!g.preparationSteps.some(step=>step.text===text||step.text.startsWith(text)));
    const rows=kind=>{
      const g=sections(),base=recipe.yield||2;
      const choices={
        ingredients:{label:'ingredients',rows:recipe.ingredients.map(i=>typeof i==='string'?i:i.raw),hint:'One ingredient per line, quantities for the original '+base+' servings. Planned portions will be scaled automatically.',max:100,maxLength:300},
        equipment:{label:'equipment',rows:g.equipment,hint:'One item per line. This replaces the suggested equipment list.',max:80,maxLength:300},
        prep:{label:'preparation',rows:[...prepNotes(g),...g.preparationSteps.map(x=>x.text)],hint:'One preparation step per line, in the order you want to do them.',max:80,maxLength:1200},
        process:{label:'cooking steps',rows:g.cookingSteps.map(x=>x.text),hint:'One cooking step per line. Include any exact times and temperatures you need.',max:80,maxLength:1200}
      };
      return choices[kind];
    };
    return {active,rows,save:async(kind,lines)=>{
      if(!active())return null;
      const d=data(),latest=d.recipes.find(r=>r.id===id);
      if(!latest||JSON.stringify(latest)!==JSON.stringify(recipe))return null;
      const g=sections(),layout={...(latest.guideLayout||{})};
      if(kind==='ingredients')latest.ingredients=lines.map(parseRecipeIngredient);
      else if(kind==='equipment'){layout.equipment=lines;latest.guideLayout=layout;}
      else if(kind==='prep'||kind==='process'){
        const prep=kind==='prep'?lines:g.preparationSteps.map(x=>x.text);
        const cooking=kind==='process'?lines:g.cookingSteps.map(x=>x.text);
        if(prep.length+cooking.length>80)throw Error('Use no more than 80 preparation and cooking steps in total.');
        // Preserve explicitly supplied equipment separately when converting the
        // method to an exact user-selected preparation/cooking boundary.
        if(!Array.isArray(layout.equipment)&&latest.instructions.some(i=>/^Equipment:/iu.test(i)))layout.equipment=g.equipment;
        layout.preparationCount=prep.length;layout.preparationNotes=kind==='prep'?[]:prepNotes(g);
        latest.instructions=[...prep,...cooking];latest.guideLayout=layout;
      }else return null;
      if(!await persistRecipe(d)||!active())return null;
      recipe=data().recipes.find(r=>r.id===id);
      if(!recipe)return null;
      if(form)updateCalendarPreview(form);
      else renderApp();
      return renderCookGuide(recipe,{esc,portions,ingredients:shoppingLines(recipe,portions),image:recipeImage(recipe),editable:true});
    }};
  }
  const shoppingLines=(recipe,portions,pantry=[],batchId='')=>buildShoppingRows([{recipeId:recipe.id,portions,baseYield:recipe.yield,batchId}],[recipe],pantry).map(row=>row.known&&row.amount?`${Number(row.amount.toFixed(2))} ${row.unit?row.unit+' ':''}${row.food}`:row.raw);
  const dayShoppingRows=events=>{
    const d=data(),byEvent=new Map(d.meals.filter(m=>m.calendarEventId).map(m=>[m.calendarEventId,m])),byId=new Map(d.meals.map(m=>[m.id,m]));
    const meals=events.filter(e=>e.mealPlannerRecipeId).map(e=>({
      recipeId:e.mealPlannerRecipeId,portions:e.mealPlannerPortions,
      batchId:(byEvent.get(e.id)||byId.get(e.mealPlannerId))?.batchId
    }));
    return buildShoppingRows(meals,d.recipes,d.pantry).map(row=>row.known&&row.amount?`${Number(row.amount.toFixed(2))} ${row.unit?row.unit+' ':''}${row.food}`:row.raw);
  };
  function recipeShareInfo(recipe,portions){
    return {title:recipe.title,portions,ingredients:shoppingLines(recipe,portions),instructions:[...(recipe.instructions||[])],notes:recipe.notes||'',image:recipeImage(recipe)};
  }
  const dayShoppingRecipes=events=>{
    const d=data();
    return events.filter(e=>e.mealPlannerRecipeId).map(e=>{
      const recipe=d.recipes.find(r=>r.id===e.mealPlannerRecipeId);
      return recipe?recipeShareInfo(recipe,Math.max(1,Number(e.mealPlannerPortions)||recipe.yield||1)):null;
    }).filter(Boolean);
  };
  const listCover=(meals,recipes)=>recipeImage(recipes.find(r=>recipeImage(r)&&meals.some(m=>!m.batchId&&m.recipeId===r.id)));
  const dayShoppingCover=events=>{const d=data();return listCover(events.map(e=>({recipeId:e.mealPlannerRecipeId,batchId:d.meals.find(m=>m.calendarEventId===e.id||m.id===e.mealPlannerId)?.batchId})),d.recipes);};
  const recipePreview=(recipe,portions=recipe?.yield,batchId='')=>{
    if(!recipe)return '';
    const lines=shoppingLines(recipe,portions,[],batchId),needed=shoppingLines(recipe,portions,data().pantry,batchId);
    return `<article class="mp-calendar-recipe">${recipeImage(recipe)?`<img class="mp-calendar-photo" src="${esc(recipeImage(recipe))}" alt="" referrerpolicy="no-referrer">`:''}<div class="mp-calendar-recipe-title"><h3>${esc(recipe.title)}</h3><p class="mp-recipe-meta">${recipe.prepTime?`Prep ${recipe.prepTime} min · `:''}${recipe.cookTime?`Cook ${recipe.cookTime} min · `:''}Serves ${esc(portions)}</p><details class="mp-calendar-photo-fold" ${recipeImage(recipe)?'':'open'}><summary><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="9" r="1.5"/><path d="m4 17 5-5 4 4 3-3 4 4"/></svg> ${recipeImage(recipe)?'Photo':'Add a photo'}</summary><div class="mp-calendar-photo-actions"><label class="mp-recipe-photo-file">${recipeImage(recipe)?'Change photo':'Choose photo'}<input type="file" accept="image/*" aria-label="Choose recipe photo" data-meal-calendar-photo-file="${esc(recipe.id)}"></label>${aiPhotoButton('data-meal-calendar-photo-ai','Create image with AI')}</div></details></div>
      ${batchId?'':renderCookGuide(recipe,{esc,portions,ingredients:lines,image:recipeImage(recipe),editable:true})}
      <section class="mp-recipe-section mp-recipe-ingredients"><h4>Ingredients &amp; shopping list</h4>${batchId?'<p>Prepared portions — no additional ingredients needed.</p>':lines.length?`<ul class="mp-calendar-ingredients">${lines.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'<p>No ingredients saved.</p>'}
      ${needed.length?`<div class="mp-calendar-shopping-actions"><div class="mp-recipe-action-wrap mp-recipe-action-main"><button type="button" class="mp-button mp-calendar-shopping" data-meal-shopping="${esc(recipe.id)}" data-meal-portions="${esc(portions)}"><span aria-hidden="true">＋</span> Add ingredients to Shopping List</button>${featureHelpIcon('recipe-shopping-add','mp-action-help')}</div><span class="mp-recipe-action-wrap mp-recipe-action-link"><button type="button" class="mp-text-button" data-meal-share="${esc(recipe.id)}" data-meal-portions="${esc(portions)}">Share meal shopping list</button>${featureHelpIcon('recipe-shopping-share','mp-action-help')}</span></div>`:''}${needed.length<lines.length?'<p class="mp-muted">Items already in My kitchen will not be added.</p>':''}</section>
      <details class="mp-recipe-section mp-recipe-method"><summary>Method</summary>${recipe.instructions?.length?`<ol>${recipe.instructions.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`:'<p>No cooking steps saved.</p>'}</details>${recipe.notes?`<details class="mp-recipe-section mp-recipe-notes"><summary>Recipe notes</summary><p>${esc(recipe.notes)}</p></details>`:''}</article>`;
  };
  const updateCalendarPreview=(form,{autoTitle=false}={})=>{
    const fields=form?.elements, target=form?.querySelector('[data-meal-calendar-preview]');
    if(!fields?.mealRecipeId||!target)return;
    const draft=calendarDraft(form),selected=fields.mealRecipeId.value;
    const recipe=draft?.id===selected?draft:data().recipes.find(r=>r.id===selected);
    if(autoTitle&&recipe){
      if(!fields.title.value.trim()||fields.title.value===form.dataset.previousMealTitle)fields.title.value=recipe.title;
      if(!form.dataset.id)fields.mealPortions.value=recipe.yield||2;
    }
    form.dataset.previousMealTitle=recipe?.title||'';
    form.dataset.mealPreviewPortions=fields.mealPortions.value;
    target.innerHTML=recipe&&recipe!==draft?recipePreview(recipe,Math.max(1,Number(fields.mealPortions.value)||recipe.yield||1)):'';
    const fold=target.closest('[data-meal-preview-fold]');if(fold){fold.hidden=!recipe||recipe===draft;if(autoTitle||!form.dataset.mealPreviewInitialised){fold.open=!!recipe&&recipe!==draft;form.dataset.mealPreviewInitialised='true';}}
    updateRecipePicker(form,recipe,draft);
  };
  const recipeOptions=(selected='',recipes=data().recipes)=>recipes.filter(r=>!r.removedFromCookbook||r.id===selected).map(r=>`<option value="${esc(r.id)}" ${r.id===selected?'selected':''}>${esc(r.title)}</option>`).join('');
  const recipePickerRows=(recipes,selected)=>recipes.filter(r=>!r.removedFromCookbook||selected===r.id).slice().reverse().map(r=>`<div class="mp-picker-item"><button type="button" class="mp-picker-row" data-meal-pick-recipe="${esc(r.id)}" aria-pressed="${r.id===selected}">${recipeImage(r)?`<img src="${esc(recipeImage(r))}" alt="" loading="lazy" referrerpolicy="no-referrer">`:'<span class="mp-picker-placeholder" aria-hidden="true">✦</span>'}<span><span class="mp-picker-title">${esc(r.title)}</span><small>${r.yield?'Serves '+esc(r.yield):'Saved recipe'}${Number(r.prepTime||0)+Number(r.cookTime||0)?' · '+(Number(r.prepTime||0)+Number(r.cookTime||0))+' min':''}</small></span><span class="mp-picker-selected" aria-hidden="true">${r.id===selected?'✓':'›'}</span></button>${!r.removedFromCookbook&&r.id!==selected?`<button type="button" class="mp-picker-delete" data-meal-remove-recipe="${esc(r.id)}" aria-label="Remove recipe: ${esc(r.title)}" title="Remove from cookbook">✕</button>`:''}</div>`).join('')||'<p class="mp-muted">Your saved recipes will appear here.</p>';
  function updateRecipePicker(form,recipe,draft){
    const picker=form.querySelector('[data-meal-picker]');
    if(!picker)return;
    const list=data().recipes;
    if(draft&&!list.some(r=>r.id===draft.id))list.push(draft);
    picker.querySelector('[data-meal-picker-title]').textContent=recipe?.title||'Choose a saved recipe';
    picker.querySelector('[data-meal-picker-count]').textContent=visibleRecipes(data()).length+' saved recipe'+(visibleRecipes(data()).length===1?'':'s');
    picker.querySelector('[data-meal-picker-rows]').innerHTML=recipePickerRows(list,recipe?.id);
    picker.querySelector('[data-meal-picker-message]').textContent='';
    const search=picker.querySelector('[data-meal-picker-search]');if(search){search.closest('label').hidden=visibleRecipes(data()).length<6;filterCalendarRecipes(search);}
  }
  function refreshCalendarCookbook(form){
    const select=form?.elements.mealRecipeId;if(!select||calendarDraft(form))return;
    const selected=select.value;
    select.innerHTML='<option value="">Choose a saved recipe</option>'+recipeOptions(selected);
    select.value=selected;
    updateCalendarPreview(form);
  }
  const cookbookCloudPanel=()=>cookbookSync?`<details class="mp-cookbook-cloud"><summary>Sync cookbook with your Google Drive</summary><p>Enable on each device using the same Google account. Recipes and saved photos stay on this device and changed recipes are backed up to your private Drive. Use the same Ringbound notebook and Google account on your other devices.</p><small>${esc(cookbookSync.scopeLabel?.()||'This notebook')}</small><div class="mp-actions"><button type="button" class="mp-button mp-light" data-mp-cloud-sync>${cookbookSync.enabled()?'Sync now':'Enable cookbook sync'}</button><button type="button" class="mp-text-button" data-mp-cloud-pause ${cookbookSync.enabled()?'':'hidden'}>Pause sync</button><label class="mp-button mp-light mp-cookbook-import">Import cookbook<input type="file" accept=".json,application/json" data-mp-import-cookbook aria-label="Import cookbook file"></label>${recoverRecipes?`<button type="button" class="mp-text-button" data-mp-recover-recipes>Recover missing recipes</button>`:''}</div><small data-mp-cloud-status role="status">${esc(cookbookSync.status()||'Saved on this device')}</small></details>`:'';
  function recipePicker(recipes,recipe,recipeId,required){
    const count=recipes.filter(r=>!r.removedFromCookbook).length;
    return `<div class="wide mp-cookbook-choice" data-meal-picker><div class="mp-cookbook-heading"><span>📖 My cookbook</span><small data-meal-picker-count>${count} saved recipe${count===1?'':'s'}</small></div>
      <select name="mealRecipeId" ${required?'required':''} class="mp-native-recipe" aria-hidden="true" tabindex="-1"><option value="">Choose a saved recipe</option>${recipeOptions(recipeId,recipes)}</select>
      <details data-meal-picker-disclosure ${!recipeId&&count?'open':''}><summary><span data-meal-picker-title>${esc(recipe?.title||'Choose a saved recipe')}</span><span aria-hidden="true">⌄</span></summary><label class="mp-meal-search" ${count<6?'hidden':''}>Find a saved recipe<input type="search" data-meal-picker-search placeholder="Search recipes" data-no-writing-tools></label><div class="mp-picker-rows" data-meal-picker-rows>${recipePickerRows(recipes,recipeId)}</div></details>
      <p class="mp-picker-message" data-meal-picker-message role="status"></p>${cookbookSync?`<div class="mp-calendar-cloud"><button type="button" data-mp-cloud-sync data-mp-calendar-sync aria-label="Sync cookbook with Google Drive" title="Sync cookbook with Google Drive">↻ Sync recipes</button><small data-mp-cloud-status role="status">${esc(cookbookSync.status()||(cookbookSync.enabled()?'Saved locally · Drive sync pending.':'Saved locally · Drive backup not enabled.'))}</small></div>`:''}</div>`;
  }
  function filterCalendarRecipes(input){
    const query=input.value.trim().toLowerCase();
    input.closest('[data-meal-picker]').querySelectorAll('.mp-picker-item').forEach(row=>{row.hidden=!row.textContent.toLowerCase().includes(query);});
  }
  document.addEventListener('input',event=>{if(event.target.matches?.('[data-meal-picker-search]'))filterCalendarRecipes(event.target);});
  document.addEventListener('invalid',event=>{
    if(!event.target.matches?.('#event-form [name=mealRecipeId]'))return;
    event.preventDefault();const picker=event.target.closest('[data-meal-picker]');
    const details=picker.querySelector('details');details.open=true;details.querySelector('summary').focus();
    picker.querySelector('[data-meal-picker-message]').textContent='Choose a recipe or create a new one first.';
  },true);
  document.addEventListener('click',async event=>{
    const remove=event.target.closest?.('[data-meal-remove-recipe]');
    if(remove){
      event.preventDefault();const form=remove.closest('form');if(!form||calendarDraft(form))return;
      remove.disabled=true;const saved=await removeFromCookbook(remove.dataset.mealRemoveRecipe);
      if(form.isConnected){remove.disabled=false;if(saved)refreshCalendarCookbook(form);}
      return;
    }
    const row=event.target.closest?.('[data-meal-pick-recipe]');if(!row)return;
    const form=row.closest('form'),select=form?.elements.mealRecipeId;
    if(!select||![...select.options].some(o=>o.value===row.dataset.mealPickRecipe))return;
    select.value=row.dataset.mealPickRecipe;
    const disclosure=row.closest('details');
    select.dispatchEvent(new Event('input',{bubbles:true}));
    select.dispatchEvent(new Event('change',{bubbles:true}));
    disclosure.open=false;disclosure.querySelector('summary').focus({preventScroll:true});
  });
  const calendarIcon=()=>'<svg class="event-meal-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3v5a3 3 0 0 0 6 0V3M8 3v18m11 0V3c-3 0-4 4-4 7v3h4"/></svg>';
  function aiPanel(calendar=false){
    const provider=getPersonalAIProvider(),pantry=!calendar&&pantryMode, prompt=pantry?pantryMealPrompt(data().pantry):mealAIPrompt;
    return `<details class="mp-ai-recipe" data-meal-ai-panel${calendar?' data-meal-ai-calendar':''}${pantry?' data-meal-ai-pantry open':''}>
      <summary><span aria-hidden="true">✦</span> Create recipe with AI${featureHelpIcon('recipe-ai','mp-recipe-help')}</summary>
      <div class="mp-ai-content">
        <p>${pantry?'Your AI suggests five dishes using what you have, then creates your chosen recipe and a picture of the finished meal if supported.':'Open your AI, describe your meal, then copy its recipe and paste it here.'}</p>
        <details class="mp-ai-provider-options" ${provider?'':'open'}><summary>AI provider</summary><label>Your AI<select data-meal-ai-provider>${personalAIOptions(provider).replace('Ask each time','Choose your AI')}</select></label></details>
        <div class="mp-actions"><button type="button" class="mp-button" data-meal-ai-launch>${provider==='other'?'Copy recipe prompt':'Copy recipe prompt &amp; open AI'}</button><button type="button" class="mp-button mp-light" data-meal-ai-paste>Paste recipe</button></div>
        <p class="mp-muted" role="status" data-meal-ai-status></p>
        <details class="mp-ai-extra"><summary>Paste recipe manually</summary><label>Recipe text from your AI<textarea data-meal-ai-text data-no-writing-tools autocapitalize="off" rows="4" maxlength="50000" spellcheck="false"></textarea></label><button type="button" class="mp-button mp-light" data-meal-ai-read>Review recipe</button></details>
        <details class="mp-ai-extra"><summary>Show recipe prompt</summary><label>Recipe prompt<textarea rows="4" readonly>${esc(prompt)}</textarea></label></details>
        <div data-meal-ai-review></div>
      </div>
    </details>`;
  }
  function webPanel(calendar=false){
    return `<details class="mp-ai-recipe mp-web-recipe" data-meal-web-panel${calendar?' data-meal-web-calendar':''}>
      <summary><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></svg> Find recipes on the web${featureHelpIcon('recipe-web','mp-recipe-help')}</summary>
      <div class="mp-ai-content">
        <label>What would you like to cook?<input type="search" data-meal-web-query maxlength="200" placeholder="e.g. easy chicken paella"></label>
        <button type="button" class="mp-button" data-meal-web-search>Search in browser ↗</button>
        <p>Found a recipe? Copy the page link, then come back here.</p>
        <button type="button" class="mp-button mp-light" data-meal-web-paste>Paste link &amp; import</button>
        <details class="mp-ai-extra"><summary>Enter link manually</summary><label>Recipe page link<input type="text" inputmode="url" data-meal-web-url data-no-writing-tools autocapitalize="off" spellcheck="false" maxlength="2048" placeholder="https://…"></label><button type="button" class="mp-button mp-light" data-meal-web-import>Import recipe</button></details>
        <p class="mp-muted" role="status" data-meal-ai-status></p>
        <div data-meal-ai-review></div>
      </div>
    </details>`;
  }
  function reviewRecipe(panel,recipe,{web=false,alreadySaved=false}={}){
    const review=panel.querySelector('[data-meal-ai-review]');
    aiDrafts.set(panel,recipe);
    pickCalendarDraft(panel,recipe);
    review.innerHTML=`<h3>${esc(recipe.title)}</h3><p>Serves ${esc(recipe.yield)}${web&&recipe.sourceUrl?` · <a href="${esc(recipe.sourceUrl)}" target="_blank" rel="noopener noreferrer">Original recipe ↗</a>`:''}</p>${web&&recipe.image?`<img class="mp-ai-preview-image" src="${esc(recipe.image)}" alt="" referrerpolicy="no-referrer">`:''}<label class="mp-category-editor">Recipe category<select data-meal-recipe-category ${alreadySaved?'disabled':''}>${categoryOptions(recipe.category)}</select></label> ${web||alreadySaved?'':`<section class="mp-ai-photo-return"><h4>Meal photo <small>Optional</small></h4><p>${panel.hasAttribute('data-meal-ai-pantry')?'Copy the picture your AI created, then paste it here.':'Already have a meal photo? Paste or choose it here.'}</p><div class="mp-actions"><button type="button" class="mp-button mp-light" data-meal-ai-photo-paste>Paste meal photo</button><label class="mp-recipe-photo-file">Choose photo<input type="file" accept="image/*" aria-label="Choose meal photo" data-meal-ai-photo-file></label></div><img class="mp-ai-preview-image" data-meal-ai-image-preview alt="Meal illustration" hidden><p class="mp-muted" role="status" data-meal-ai-photo-status></p></section>`}<section class="mp-recipe-section mp-recipe-ingredients"><h4>Ingredients</h4><ul>${recipe.ingredients.map(x=>`<li>${esc(x.raw)}</li>`).join('')}</ul></section><details class="mp-recipe-section mp-recipe-method"><summary>Method</summary><ol>${recipe.instructions.map(x=>`<li>${esc(x)}</li>`).join('')}</ol></details>${recipe.notes?`<section class="mp-recipe-section mp-recipe-notes"><h4>Notes</h4><p>${esc(recipe.notes)}</p></section>`:''}<div class="mp-actions">${web?'':aiPhotoButton('data-meal-ai-image','Create meal image with AI')}${alreadySaved&&isCalendarPanel(panel)?'':`<button type="button" class="mp-button" data-meal-ai-save>${alreadySaved?'Open in My cookbook':'Save to My cookbook'}</button>`}</div>`;
    review.scrollIntoView({block:'nearest'});
    panel.querySelector('[data-meal-ai-status]').textContent=alreadySaved?'This recipe is already in My cookbook.':'Recipe ready to review. Nothing has been saved yet.';
  }
  function receiveRecipePhoto(panel,load){
    const recipe=aiDrafts.get(panel),state=getState();
    if(!recipe||photoWork.has(recipe))return;
    const active=()=>panel.isConnected&&state===getState()&&aiDrafts.get(panel)===recipe;
    const status=panel.querySelector('[data-meal-ai-photo-status]'),preview=panel.querySelector('[data-meal-ai-image-preview]');
    if(!status||!preview)return;
    const controls=[...panel.querySelectorAll('[data-meal-ai-photo-paste],[data-meal-ai-photo-file],[data-meal-ai-image],[data-meal-ai-save]')];
    controls.forEach(c=>c.disabled=true);
    status.textContent='Adding meal photo…';
    const work=(async()=>{
      try{
        const file=await load();
        if(!active())return;
        const jpeg=await compactSharedPhoto(file);
        if(!active())return;
        recipe.image='data:image/jpeg;base64,'+jpeg;
        preview.src=recipe.image;preview.hidden=false;status.textContent='Photo added. Save the recipe when ready.';
      }catch(err){
        if(active())status.textContent=err?.name==='NotAllowedError'?'Paste was not allowed. Try again or choose the downloaded photo.':err.message||'Could not paste the photo. Choose the downloaded photo instead.';
      }finally{controls.forEach(c=>c.disabled=false);photoWork.delete(recipe);}
    })();
    photoWork.set(recipe,work);
  }
  document.addEventListener('change',event=>{
    const input=event.target;
    if(!input.matches?.('[data-meal-ai-photo-file]'))return;
    const file=input.files?.[0];input.value='';
    const panel=input.closest('[data-meal-ai-panel]');
    if(panel&&file)receiveRecipePhoto(panel,()=>file);
  });
  document.addEventListener('paste',event=>{
    const section=event.target.closest?.('.mp-ai-photo-return');
    if(!section)return;
    const file=[...(event.clipboardData?.files||[])].find(f=>f.type.startsWith('image/'));
    if(file){event.preventDefault();receiveRecipePhoto(section.closest('[data-meal-ai-panel]'),()=>file);}
  });
  function publicRecipeLink(raw){
    const text=String(raw||'').trim();
    if(!text||text.length>2048)throw Error('Copy the address of a recipe page, not the recipe text.');
    let url;
    try{url=new URL(text);}catch{throw Error('Paste the full link to the recipe page.');}
    if(url.protocol!=='https:'||url.username||url.password)throw Error('Use a public recipe link that starts with https://.');
    url.hash='';
    return url.href;
  }
  async function fetchWebRecipe(raw){
    const url=publicRecipeLink(raw);
    const response=await fetch('/api/recipe-import',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({url})});
    const result=await response.json().catch(()=>null);
    if(!response.ok||!result?.recipe)throw Error(result?.message||'Could not read the recipe. Check the link or try another page.');
    const recipe=cleanRecipe({...result.recipe,sourceUrl:result.url||url,sourceName:result.sourceName||new URL(url).hostname.replace(/^www\./u,'')},makeId);
    if(!recipe.ingredients.length||!recipe.instructions.length)throw Error('This page didn’t provide both ingredients and method. Try another recipe page.');
    return recipe;
  }
  document.addEventListener('keydown',event=>{
    if(event.key!=='Enter'||event.isComposing)return;
    const input=event.target,panel=input.closest?.('[data-meal-web-panel]');
    const control=input.matches?.('[data-meal-web-query]')?'[data-meal-web-search]':input.matches?.('[data-meal-web-url]')?'[data-meal-web-import]':'';
    if(!panel||!control)return;
    event.preventDefault();panel.querySelector(control)?.click();
  });
  document.addEventListener('click',async event=>{
    const button=event.target.closest?.('[data-meal-web-search],[data-meal-web-paste],[data-meal-web-import]');
    const panel=button?.closest('[data-meal-web-panel]');
    if(!panel||panel.dataset.importing)return;
    const status=panel.querySelector('[data-meal-ai-status]'),field=panel.querySelector('[data-meal-web-url]'),manual=field.closest('details');
    if(button.hasAttribute('data-meal-web-search')){
      const query=panel.querySelector('[data-meal-web-query]');
      if(!query.value.trim()){query.focus();status.textContent='Enter a dish or ingredients to search for.';return;}
      const search=new URL('https://www.google.com/search');
      search.searchParams.set('q',query.value.trim()+' recipe');
      window.open(search.href,'_blank','noopener,noreferrer');
      status.textContent='Copy the link from the recipe page, then return here to import it.';
      return;
    }
    const state=getState(),active=()=>panel.isConnected&&state===getState();
    panel.dataset.importing='true';button.disabled=true;
    try{
      if(button.hasAttribute('data-meal-web-paste')){
        try{field.value=await navigator.clipboard.readText();}
        catch{throw Error('Can’t read the clipboard here. Paste the recipe link into the box below.');}
      }
      if(!active())return;
      status.textContent='Reading recipe…';
      const recipe=await fetchWebRecipe(field.value);
      if(!active())return;
      const same=visibleRecipes(data()).find(r=>canonicalRecipeUrl(r.sourceUrl)===canonicalRecipeUrl(recipe.sourceUrl));
      manual.open=false;reviewRecipe(panel,same||recipe,{web:true,alreadySaved:!!same});
    }catch(err){
      if(active()){status.textContent=err.message;manual.open=true;field.focus();}
    }finally{delete panel.dataset.importing;button.disabled=false;}
  });
  document.addEventListener('change',event=>{
    if(event.target.matches('[data-meal-recipe-category]')){
      const recipe=aiDrafts.get(event.target.closest('[data-meal-ai-panel],[data-meal-web-panel]'));if(recipe)recipe.category=recipeCategory(event.target.value);return;
    }
    if(!event.target.matches('[data-meal-ai-provider]'))return;
    event.target.closest('[data-meal-ai-panel]').querySelector('[data-meal-ai-launch]').textContent=event.target.value==='other'?'Copy recipe prompt':'Copy recipe prompt & open AI';
  });
  document.addEventListener('click',async event=>{
    const button=event.target.closest?.('button[data-meal-ai-launch],button[data-meal-ai-paste],button[data-meal-ai-read],button[data-meal-ai-image],button[data-meal-ai-photo-paste],button[data-meal-ai-save]');
    const sharingButton=event.target.closest?.('button[data-meal-share]');
    if(sharingButton){
     event.preventDefault();
     const d=data(),recipe=d.recipes.find(r=>r.id===sharingButton.dataset.mealShare);
     if(recipe){
      const portions=Number(sharingButton.dataset.mealPortions)||recipe.yield;
      const items=shoppingLines(recipe,portions,d.pantry);
      if(items.length)onShareIngredients(recipe.title+' · shopping list',items,{coverPhoto:recipeImage(recipe),day:sharingButton.dataset.mealDay||sharingButton.closest('form')?.elements.date?.value,recipe:recipeShareInfo(recipe,portions)});
      else toast('Nothing to buy for this recipe.');
     }
     return;
    }
    const shoppingButton=event.target.closest?.('button[data-meal-shopping]');
    if(shoppingButton){
      const d=data(),recipe=d.recipes.find(r=>r.id===shoppingButton.dataset.mealShopping);
      if(recipe){
        const count=onShoppingIngredients(shoppingLines(recipe,Number(shoppingButton.dataset.mealPortions)||recipe.yield,d.pantry),{coverPhoto:recipeImage(recipe)});
        confirmShopping(shoppingButton,count);
      }
      return;
    }
    const panel=button?.closest('[data-meal-ai-panel],[data-meal-web-panel]');
    if(!panel)return;
    const state=getState(), active=()=>panel.isConnected&&state===getState();
    const status=panel.querySelector('[data-meal-ai-status]'), manual=panel.querySelector('[data-meal-ai-text]');
    if(button.hasAttribute('data-meal-ai-launch')){
      const provider=panel.querySelector('[data-meal-ai-provider]').value,prompt=panel.hasAttribute('data-meal-ai-pantry')?pantryMealPrompt(data().pantry):mealAIPrompt,launch=mealAILaunch(provider,prompt);
      if(!launch){panel.querySelector('.mp-ai-provider-options').open=true;panel.querySelector('[data-meal-ai-provider]').focus();status.textContent='Choose your AI first.';return;}
      let copied;try{copied=navigator.clipboard?.writeText?.(prompt)||Promise.reject(Error('No clipboard'));}catch(err){copied=Promise.reject(err);}
      if(launch.url)try{window.open(launch.url,'_blank','noopener,noreferrer');}catch{}
      setPersonalAIProvider(provider);
      try{await copied;if(active())status.textContent=launch.prefilled?'Send the recipe prompt in ChatGPT. If it opens blank, paste the copied prompt.':'Recipe prompt copied. Paste it into '+(launch.url?launch.name:'your AI')+'.';}
      catch{if(active())status.textContent=launch.prefilled?'The recipe prompt is included in the link. If needed, copy it from Show recipe prompt.':'Open Show recipe prompt to copy it manually.';}
      return;
    }
    if(button.hasAttribute('data-meal-ai-paste')||button.hasAttribute('data-meal-ai-read')){
      if(button.disabled)return;
      button.disabled=true;
      try{const text=button.hasAttribute('data-meal-ai-paste')?await navigator.clipboard.readText():manual.value;if(active())reviewRecipe(panel,cleanRecipe(parseAIRecipe(text),makeId));}
      catch(err){if(active()){status.textContent=err instanceof DOMException||err instanceof TypeError?'Clipboard unavailable. Paste the recipe into the box below.':err.message;manual.closest('details').open=true;manual.focus();}}
      finally{button.disabled=false;}
      return;
    }
    const recipe=aiDrafts.get(panel);if(!recipe)return;
    if(button.hasAttribute('data-meal-ai-photo-paste')){receiveRecipePhoto(panel,()=>readAIClipboardImage());return;}
    if(button.hasAttribute('data-meal-ai-image')){
      openAIPhotoSource({title:'Create a meal illustration',isActive:()=>active()&&aiDrafts.get(panel)===recipe,
        onPhoto:({dataURL})=>{recipe.image=dataURL;const image=panel.querySelector('[data-meal-ai-image-preview]');if(!image)return false;image.src=dataURL;image.hidden=false;return true;}});
      return;
    }
    const d=data(), fromCalendar=isCalendarPanel(panel);
    const recipeSelect=fromCalendar?panel.closest('form')?.elements.mealRecipeId:null;
    if(fromCalendar&&!recipeSelect)return;
    if(button.disabled)return;
    button.disabled=true;
    if(!d.recipes.some(r=>r.id===recipe.id)){recipe.category=recipeCategory(panel.querySelector('[data-meal-recipe-category]')?.value||recipe.category);d.recipes.push(recipe);}
    d.selectedRecipe=fromCalendar?'':recipe.id;d.view='cookbook';
    try{
      if(!await persistRecipe(d)){if(active())status.textContent='Recipe not saved. Try again or export your notebook if storage is full.';return;}
    }catch(err){if(active())status.textContent='Recipe not saved: '+err.message;return;}
    finally{button.disabled=false;}
    if(!active())return;
    aiDrafts.delete(panel);
    if(fromCalendar){
      const form=recipeSelect.form;
      const existingOption=[...recipeSelect.options].find(o=>o.value===recipe.id);
      if(existingOption)delete existingOption.dataset.draftRecipe;else recipeSelect.add(new Option(recipe.title,recipe.id));
      recipeSelect.querySelector('[data-draft-recipe]')?.remove();
      recipeSelect.value=recipe.id;
      calendarDrafts.delete(form);
      updateCalendarPreview(form,{autoTitle:true});
      panel.querySelector('[data-meal-ai-review]').replaceChildren();status.textContent='';if(manual)manual.value='';panel.open=false;
      const notice=form.querySelector('[data-meal-save-notice]');
      if(notice){notice.hidden=false;notice.textContent='Recipe saved in My cookbook. Tap Save meal to schedule it.';}
      toast('Recipe saved in My cookbook.');
    }else{pantryMode=false;renderApp();toast('Recipe saved to My cookbook.');}
  });
  function calendarFields(event={}, {recipeRequired=false}={}){
    cookbookSync?.queue();
    const recipes=data().recipes, recipeId=event.mealPlannerRecipeId||'',recipe=recipes.find(r=>r.id===recipeId);
    const slot=event.mealPlannerSlot||'Dinner',portions=event.mealPlannerPortions||recipe?.yield||2;
    const choices=`${recipePicker(recipes,recipe,recipeId,recipeRequired)}<div class="mp-calendar-discovery">${aiPanel(true)}${webPanel(true)}</div>`;
    return `<fieldset class="wide event-meal-details"><legend>${calendarIcon()} Choose your meal</legend>
      <div class="mp-calendar-intro"><strong>What shall we cook?</strong><span>Pick a favourite or discover something delicious.</span></div>
      ${recipe?'<details class="mp-change-recipe"><summary>Change recipe</summary>'+choices+'</details>':choices}
      ${recipeId&&!recipe?'<p class="mp-error">The linked recipe is not available in this notebook. Choose a saved recipe or create it again.</p>':''}
      <p class="mp-saved-notice" data-meal-save-notice role="status" hidden></p>
      <div class="form-grid event-meal-fields">
        <label>Meal type<select name="mealSlot">${SLOTS.map(x=>`<option ${x===slot?'selected':''}>${x}</option>`).join('')}</select></label>
        <label>Meal portions<input name="mealPortions" type="number" min="1" max="100" value="${esc(portions)}"></label>
      </div>
      <details class="wide mp-meal-preview-fold" data-meal-preview-fold ${recipe?'open':'hidden'}><summary>Recipe, ingredients &amp; cooking</summary><div data-meal-calendar-preview>${recipePreview(recipe,portions)}</div></details>
    </fieldset>`;
  }
  function calendarPhotoContext(target){
    const form=target.closest('#event-form'),state=getState(),id=form?.elements.mealRecipeId?.value;
    const recipe=data().recipes.find(r=>r.id===id);
    if(!form||!recipe)return null;
    const active=()=>form.isConnected&&getState()===state&&form.elements.mealRecipeId.value===id;
    const store=async dataURL=>{
      if(!active()||!isRecipeIllustration(dataURL))return false;
      const d=data(),latest=d.recipes.find(r=>r.id===id);
      if(!latest||latest.image!==recipe.image){toast('This recipe photo changed. Reopen the meal to try again.');return false;}
      latest.image=dataURL;
      if(!await persistRecipe(d)){toast('Recipe photo was not saved. Try again.');return false;}
      if(active())updateCalendarPreview(form);
      toast('Photo saved to My cookbook.');return true;
    };
    return {active,store};
  }
  document.addEventListener('change',async event=>{
    const input=event.target;if(!input.matches?.('[data-meal-calendar-photo-file]'))return;
    const context=calendarPhotoContext(input),file=input.files?.[0];input.value='';
    if(!context||!file)return;
    input.disabled=true;
    try{await context.store('data:image/jpeg;base64,'+await compactSharedPhoto(file));}
    catch(err){if(context.active())toast(err.message||'Could not save the photo.');}
    finally{input.disabled=false;}
  });
  document.addEventListener('click',event=>{
    const b=event.target.closest?.('[data-meal-calendar-photo-ai]');if(!b)return;
    const context=calendarPhotoContext(b);if(!context)return;
    openAIPhotoSource({title:'Create a recipe illustration',isActive:context.active,onPhoto:({dataURL})=>context.store(dataURL)});
  });
  document.addEventListener('change',event=>{
    if(event.target.matches('#event-form [name=mealRecipeId]'))updateCalendarPreview(event.target.form,{autoTitle:true});
    else if(event.target.matches('#event-form [name=mealPortions]')&&event.target.form.dataset.mealPreviewPortions!==event.target.value)updateCalendarPreview(event.target.form);
  });
  // Update as portions are typed; don't replace a shopping/share button during
  // the blur/change immediately preceding its click on touch screens.
  document.addEventListener('input',event=>{if(event.target.matches?.('#event-form [name=mealPortions]'))updateCalendarPreview(event.target.form);});
  const fmt=value=>{const d=new Date(`${value}T12:00:00`);return d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'});};
  const deleteIcon='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7m4-7v7"/></svg>';
  const recipeDelete=(r,detail=false)=>r.removedFromCookbook?'':`<button type="button" class="mp-delete-recipe" data-mp-delete="${esc(r.id)}" aria-label="Delete recipe: ${esc(r.title)}" title="Delete recipe">${deleteIcon}${detail?'<span>Delete recipe</span>':''}</button>`;
  const recipeCard=r=>`<article class="mp-recipe-card" data-category="${categoryKey(r.category)}"><button class="mp-card-main" data-mp-open="${esc(r.id)}">${recipeImage(r)?`<img src="${esc(recipeImage(r))}" alt="" loading="lazy" referrerpolicy="no-referrer">`:`<span class="mp-food-art" aria-hidden="true">${categorySymbol[recipeCategory(r.category)]}</span>`}<span class="mp-card-copy"><strong>${esc(r.title)}</strong><small class="mp-category-tag">${recipeCategory(r.category)}</small><small>${r.prepTime+r.cookTime?`${r.prepTime+r.cookTime} min · `:''}${esc(r.sourceName||'My recipe')}</small></span></button><button class="mp-favourite" data-mp-favourite="${esc(r.id)}" aria-label="${r.favourite?'Remove favourite':'Add favourite'}" aria-pressed="${r.favourite}">${r.favourite?'♥':'♡'}</button>${recipeDelete(r)}</article>`;
  function weekView(d){const days=Array.from({length:7},(_,i)=>dateShift(d.week,i));return `<section class="mp-panel mp-week-panel"><div class="mp-week-head"><div><p class="mp-kicker">YOUR WEEK</p><h2>${fmt(days[0])} – ${fmt(days[6])}</h2></div><div class="mp-actions"><button class="mp-button mp-light" data-mp-week="-7">‹ Previous</button><button class="mp-button mp-light" data-mp-week="7">Next ›</button></div></div><div class="mp-week-grid">${days.map(day=>`<div class="mp-day"><h3>${fmt(day)}</h3>${SLOTS.map(slot=>{const m=d.meals.find(x=>x.date===day&&x.slot===slot);return `<section class="mp-slot" data-slot="${slot.toLowerCase()}"><small>${slot}</small>${m?`<button class="mp-planned" data-mp-open-meal="${esc(m.id)}"><strong>${esc(m.title)}</strong><span>${m.portions} portions</span></button><button class="mp-remove" data-mp-remove-meal="${esc(m.id)}" aria-label="Remove ${esc(m.title)}">×</button>`:'<span class="mp-empty-slot">—</span>'}</section>`}).join('')}</div>`).join('')}</div><div class="mp-actions mp-week-actions"><button class="mp-button" data-mp-form="meal">+ Plan a meal</button><button class="mp-button mp-light" data-mp-calendar>Send planned meals to Calendar</button></div>${d.addMeal?`<form class="mp-meal-form" data-mp-meal-form><label>Recipe or prepared portion<select name="source" required><option value="">Choose a recipe</option><optgroup label="Recipes">${visibleRecipes(d).map(r=>`<option value="recipe:${esc(r.id)}" ${'recipe:'+r.id===d.selectedToPlan?'selected':''}>${esc(r.title)}</option>`).join('')}</optgroup>${d.batches?.some(b=>b.remaining>0)?`<optgroup label="Prepared portions">${d.batches.filter(b=>b.remaining>0).map(b=>`<option value="batch:${esc(b.id)}">${esc(d.recipes.find(r=>r.id===b.recipeId)?.title||'Recipe')} · ${b.remaining} portions left (${esc(b.location)})</option>`).join('')}</optgroup>`:''}</select></label><label>Date<input type="date" name="date" value="${esc(d.week)}" required></label><label>Meal<select name="slot">${SLOTS.map(s=>`<option>${s}</option>`).join('')}</select></label><label>Portions<input type="number" name="portions" min="1" max="100" value="2" required></label><button class="mp-button" ${d.recipes.length?'':'disabled'}>Add to plan</button><button type="button" class="mp-button mp-light" data-mp-cancel>Cancel</button>${d.recipes.length?'':'<p class="mp-muted">Save a recipe first, then you can add it to your week.</p>'}</form>`:''}</section>`;}
  function kitchenView(d){const recipe=d.recipes.find(r=>r.id===d.cookingRecipe);return `<section class="mp-panel mp-kitchen-panel"><p class="mp-kicker">WHAT’S IN YOUR KITCHEN?</p><h2>My kitchen</h2><p class="mp-muted">Make the most of what you already have at home.</p><section class="mp-kitchen-ingredients"><h3>Ingredients I have</h3><form data-mp-pantry-form class="mp-pantry-add"><label>Ingredients<textarea name="item" rows="2" maxlength="8000" data-no-quick-delete required placeholder="Pepper, salt, turmeric, paprika…"></textarea></label><div class="mp-pantry-add-actions"><button type="button" class="mp-button mp-light" data-mp-pantry-dictate aria-pressed="false"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3m-3 0h6"/></svg> Dictate</button><button type="submit" class="mp-button">Add ingredients</button></div><small data-mp-pantry-status role="status">Say ingredients in a list, or use the keyboard microphone. Review before adding.</small><small data-mp-pantry-preview aria-live="polite"></small></form>${d.pantry.length?`<ul class="mp-pantry-list">${d.pantry.map((x,i)=>`<li>${esc(x)}<button class="mp-remove" data-mp-remove-pantry="${i}" aria-label="Remove ${esc(x)}">×</button></li>`).join('')}</ul><button class="mp-button mp-find-pantry" data-mp-find-pantry>✦ Find recipes with these ingredients using AI</button><p class="mp-muted">Your AI suggests five dishes, then you choose a recipe to save.</p>`:'<p class="mp-empty">Add a few staples to start your kitchen list.</p>'}</section><section class="mp-kitchen-leftovers"><div class="mp-form-heading"><h3>Food already cooked</h3><button class="mp-button" data-mp-form="batch">+ Save cooked portions</button></div><p class="mp-muted">Record portions in your fridge or freezer. Plan them as leftovers without buying the ingredients again. Check storage times for food safety.</p>${d.cookingRecipe?`<form class="mp-meal-form" data-mp-batch-form><label>Recipe<select name="recipeId" required>${visibleRecipes(d).map(r=>`<option value="${esc(r.id)}" ${r.id===d.cookingRecipe?'selected':''}>${esc(r.title)}</option>`).join('')}</select></label><label>Cooked on<input name="date" type="date" value="${new Date().toISOString().slice(0,10)}" required></label><label>Portions made<input name="portions" type="number" min="1" max="100" value="4" required></label><label>Storage<select name="location"><option>Fridge</option><option>Freezer</option><option>Other</option></select></label><button class="mp-button">Save portions</button><button type="button" class="mp-button mp-light" data-mp-cancel>Cancel</button></form>`:''}${d.batches?.length?`<div class="mp-batch-list">${d.batches.map(b=>`<article class="mp-batch"><div><strong>${esc(d.recipes.find(r=>r.id===b.recipeId)?.title||'Saved recipe')}</strong><small>${esc(b.location)} · cooked ${esc(b.date)} · ${b.remaining} of ${b.portions} portions remaining</small></div><button class="mp-remove" data-mp-delete-batch="${esc(b.id)}" aria-label="Remove batch">×</button></article>`).join('')}</div>`:'<p class="mp-empty">No cooked portions saved yet.</p>'}</section></section>`;}
  function shopping(d){const rows=buildShoppingRows(d.meals,d.recipes,d.pantry),cover=listCover(d.meals,d.recipes);const categories=['Produce','Dairy & eggs','Meat & fish','Bakery','Cupboard','Frozen','Other'];const categoryOf=s=>/milk|cheese|yoghurt|yogurt|butter|cream|egg/iu.test(s)?'Dairy & eggs':/chicken|beef|pork|fish|salmon|turkey|lamb/iu.test(s)?'Meat & fish':/bread|roll|pitta|bagel/iu.test(s)?'Bakery':/frozen/iu.test(s)?'Frozen':/onion|tomato|pepper|carrot|potato|spinach|garlic|lemon|apple|banana|herb|courgette|broccoli/iu.test(s)?'Produce':/flour|rice|pasta|oil|salt|sugar|stock|spice|tin|canned|beans|lentils/iu.test(s)?'Cupboard':'Other';return `<section class="mp-panel mp-shopping-panel"><p class="mp-kicker">READY FOR THE SHOP</p><div class="mp-form-heading mp-shopping-heading"><div><h2>Shopping list</h2><p class="mp-muted">Ingredients from your planned meals, minus what you already have.</p></div><button class="mp-button mp-share-main" type="button" data-mp-share-shopping><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3m-4 4 4-4 4 4M6 10H4v11h16V10h-2"/></svg><span>Share list</span></button></div>${cover?`<img class="mp-calendar-photo" src="${esc(cover)}" alt="Meal shopping list cover" referrerpolicy="no-referrer">`:''}${categories.map(cat=>{const items=rows.filter(x=>categoryOf(x.food)===cat);return items.length?`<div class="mp-shop-group" data-shop-category="${esc(cat)}"><h3><span class="mp-shop-group-dot" aria-hidden="true"></span>${cat}</h3>${items.map(x=>`<label class="mp-shop-item"><input type="checkbox" data-mp-shop-check="${esc((x.food+'|'+x.unit).toLowerCase())}" ${d.shoppingChecked?.[(x.food+'|'+x.unit).toLowerCase()]?'checked':''}><span>${x.known&&x.amount?`${Number(x.amount.toFixed(2))} ${esc(x.unit)} `:''}${esc(x.food)}${!x.known?` <small>(check recipe quantity)</small>`:''}</span></label>`).join('')}</div>`:''}).join('')||'<p class="mp-empty">Plan meals with recipes to build your list.</p>'}<form data-mp-add-manual class="mp-inline-form"><label>Add another item<input name="item" maxlength="120" placeholder="e.g. kitchen roll" required></label><button class="mp-button">Add</button></form>${d.manualShopping?.length?`<div class="mp-shop-group" data-shop-category="Added by you"><h3><span class="mp-shop-group-dot" aria-hidden="true"></span>Added by you</h3>${d.manualShopping.map((x,i)=>`<label class="mp-shop-item"><input type="checkbox" data-mp-manual-check="${i}" ${d.manualShoppingChecked?.[i]?'checked':''}><span>${esc(x)}</span></label>`).join('')}</div>`:''}</section>`;}
  function render(){
    const d=data(),view=d.view||'cookbook',recipes=visibleRecipes(d);
    const tabs=[['cookbook','My cookbook'],['week','Meal plan'],['shopping','Shopping list'],['discover','Discover recipes'],['kitchen','My kitchen']];
    let body='';
    if(d.editingRecipe) body=recipeForm(d.editingRecipe==='new'?{}:d.editingRecipe==='preview'?d.previewRecipe||{}:d.recipes.find(r=>r.id===d.editingRecipe)||{});
    else if(d.selectedRecipe){const recipe=d.recipes.find(r=>r.id===d.selectedRecipe);body=recipe?detail(recipe,d.meals.find(m=>m.id===selectedMealId&&m.recipeId===recipe.id)):'<p class="mp-empty">This recipe is no longer in your cookbook.</p>';}
    else if(view==='discover') body=`<section class="mp-panel"><div class="mp-discover-heading"><div><p class="mp-kicker">A GOOD PLACE TO START</p><h2>Find a recipe you’ll want to cook</h2><p class="mp-muted">Search trusted recipe sites, then bring a recipe into your private cookbook.</p></div><span class="mp-illustration" aria-hidden="true">✿</span></div>${aiPanel()}${webPanel()}<div class="mp-source-grid">${SOURCES.map(([name,url])=>`<a class="mp-source" href="${esc(url)}" target="_blank" rel="noopener noreferrer"><strong>${esc(name)}</strong><span>Open recipe search ↗</span></a>`).join('')}</div></section>${recipes.length?`<section class="mp-panel"><div class="mp-form-heading"><h2>Recently saved</h2><button class="mp-text-button" data-mp-view="cookbook">View cookbook →</button></div><div class="mp-recipe-grid">${recipes.slice(0,4).map(recipeCard).join('')}</div></section>`:''}`;
    else if(view==='cookbook') body=`<section class="mp-panel mp-cookbook"><div class="mp-form-heading"><div><p class="mp-kicker">FAVOURITES FROM YOUR KITCHEN</p><h2>My cookbook</h2><p class="mp-muted">${recipes.length} saved recipe${recipes.length===1?'':'s'}</p></div><details class="mp-aux"><summary>More ways to add</summary><button class="mp-text-button" data-mp-form="recipe">Enter manually</button><button class="mp-text-button" data-mp-view="discover">Browse recipe websites</button></details></div><div class="mp-discovery-pair">${aiPanel()}${webPanel()}</div><nav class="mp-category-nav" aria-label="Recipe categories">${[['all','All recipes','✿'],...recipeCategories.map(c=>[categoryKey(c),c,categorySymbol[c]])].map(([key,title,symbol])=>`<button type="button" class="mp-category-chip" data-mp-category="${key}" aria-pressed="${cookbookFilter===key}"><span aria-hidden="true">${symbol}</span>${title}<small>${key==='all'?recipes.length:recipes.filter(r=>categoryKey(r.category)===key).length}</small></button>`).join('')}</nav><label class="mp-search"><span class="sr-only">Search cookbook</span><input type="search" data-mp-filter placeholder="Search your cookbook"></label>${recipes.length?`<div class="mp-recipe-grid">${recipes.map(r=>recipeCard(r).replace('class="mp-recipe-card"','class="mp-recipe-card"'+(cookbookFilter!=='all'&&categoryKey(r.category)!==cookbookFilter?' hidden':''))).join('')}</div><p data-mp-filter-empty class="mp-empty" ${recipes.some(r=>cookbookFilter==='all'||categoryKey(r.category)===cookbookFilter)?'hidden':''}>No recipes in this selection yet.</p>`:'<p class="mp-empty">Create your first recipe with AI or import one from the web.</p>'}</section>`;
    else if(view==='week') body=weekView(d);
    else if(view==='kitchen') body=kitchenView(d);
    else body=shopping(d);
    return `<div class="meal-planner"><header class="mp-header"><div><p class="mp-kicker">COOK · PLAN · ENJOY</p><h2>Meal &amp; Recipe Planner</h2></div><span class="mp-header-art" aria-hidden="true"><svg viewBox="0 0 64 64" width="54" height="54" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="33" cy="32" r="17" fill="#fffaf0"/><circle cx="33" cy="32" r="12" stroke="#b88a5c"/><path d="M9 9v13q0 8 5 8t5-8V9M14 9v46M54 9q-7 5-7 22h7M54 9v46"/><path d="M29 35q4-13 12-9-3 8-12 9Zm0 0-3 4" stroke="#658363"/></svg></span></header><nav class="mp-tabs" aria-label="Meal planner">${tabs.map(([key,title])=>`<button class="${view===key?'active':''}" aria-current="${view===key?'page':'false'}" data-mp-view="${key}">${title}</button>`).join('')}</nav>${importError?`<p class="mp-error" role="status">${esc(importError)}</p>`:''}${body}${view==='cookbook'&&!d.editingRecipe&&!d.selectedRecipe?cookbookCloudPanel():''}</div>`;
  }
  function recipeForm(r={}){return `<section class="mp-panel"><div class="mp-form-heading"><div><p class="mp-kicker">YOUR COOKBOOK</p><h2>${r.id?'Edit recipe':'Add a recipe'}</h2></div><button class="mp-button mp-light" type="button" data-mp-cancel>Cancel</button></div><form data-mp-recipe-form="${esc(r.id||'')}"><div class="mp-form-grid"><label>Recipe name<input name="title" value="${esc(r.title||'')}" required maxlength="160" placeholder="A favourite for busy evenings"></label><label>Category<select name="category">${categoryOptions(r.category)}</select></label><label>Recipe source URL<input name="sourceUrl" type="url" value="${esc(r.sourceUrl||'')}" placeholder="https://..."></label><div><label>Image URL<input name="image" type="url" value="${esc(isRecipeIllustration(r.image)?'':r.image||'')}" placeholder="Optional image from the source"></label>
   <input type="hidden" name="imageAI" value="${isRecipeIllustration(r.image)?esc(r.image):''}">${aiPhotoButton('data-mp-photo-ai')}
   <div class="unbound-ai-photo-staged" data-mp-staged-image ${isRecipeIllustration(r.image)?'':'hidden'}><img alt="Recipe illustration" ${isRecipeIllustration(r.image)?`src="${esc(r.image)}"`:''}><span>Illustration</span><button type="button" class="mp-button mp-light" data-mp-remove-ai-photo>Remove</button></div></div><label>Prep time (minutes)<input name="prepTime" type="number" min="0" max="1440" value="${r.prepTime||''}"></label><label>Cooking time (minutes)<input name="cookTime" type="number" min="0" max="1440" value="${r.cookTime||''}"></label><label>Serves<input name="yield" type="number" min="1" max="100" value="${r.yield||2}" required></label><label class="mp-wide">Ingredients <small>One per line. Keep the original quantities, e.g. 2 tbsp olive oil.</small><textarea name="ingredients" rows="7" required>${esc((r.ingredients||[]).map(i=>i.raw).join('\n'))}</textarea></label><label class="mp-wide">Method <small>One step per line.</small><textarea name="instructions" rows="7">${esc((r.instructions||[]).join('\n'))}</textarea></label><label class="mp-wide">Notes<textarea name="notes" rows="3">${esc(r.notes||'')}</textarea></label></div><div class="mp-actions"><button class="mp-button">Save recipe</button></div></form></section>`;}
  function detail(r,meal){const portions=meal?.portions||r.yield;return `<section class="mp-panel mp-detail"><button class="notebook-back" data-mp-back>Back to Meal Planner</button>${recipeImage(r)?`<img class="mp-detail-image" src="${esc(recipeImage(r))}" alt="" referrerpolicy="no-referrer">`:''}<p class="mp-kicker">${esc(r.sourceName||'MY COOKBOOK')}</p><h2>${esc(r.title)}</h2><label class="mp-category-editor">Category<select data-mp-recipe-category="${esc(r.id)}">${categoryOptions(r.category)}</select></label><p class="mp-muted mp-recipe-meta">${r.prepTime?`Prep ${r.prepTime} min · `:''}${r.cookTime?`Cook ${r.cookTime} min · `:''}Serves ${portions}</p>${r.sourceUrl?`<p><a href="${esc(r.sourceUrl)}" target="_blank" rel="noopener noreferrer">View original recipe ↗</a></p>`:''}<div class="mp-detail-actions"><div class="mp-primary-actions${meal?.batchId?' mp-single-action':''}"><button class="mp-button" data-mp-plan="${esc(r.id)}">Add to meal plan</button>${meal?.batchId?'':`<div class="mp-recipe-action-wrap mp-recipe-action-main"><button class="mp-button mp-light" data-meal-shopping="${esc(r.id)}" data-meal-portions="${esc(portions)}">Add ingredients to Shopping List</button>${featureHelpIcon('recipe-shopping-add','mp-action-help')}</div>`}</div>${meal?.batchId?'':`<span class="mp-recipe-action-wrap mp-recipe-action-link"><button type="button" class="mp-text-button" data-meal-share="${esc(r.id)}" data-meal-day="${esc(meal?.date||'')}" data-meal-portions="${esc(portions)}">Share meal shopping list</button>${featureHelpIcon('recipe-shopping-share','mp-action-help')}</span>`}<details class="mp-aux"><summary>More options</summary><button class="mp-text-button" data-mp-batch="${esc(r.id)}">Save cooked portions</button><button class="mp-text-button" data-mp-edit="${esc(r.id)}">Edit recipe</button></details>${recipeDelete(r,true)}</div>${renderCookGuide(r,{esc,portions,ingredients:shoppingLines(r,portions),image:recipeImage(r),editable:true})}<section class="mp-recipe-section mp-recipe-ingredients"><h3>Ingredients &amp; shopping list</h3><ul class="mp-ingredients">${shoppingLines(r,portions).map(i=>`<li>${esc(i)}</li>`).join('')}</ul></section><details class="mp-recipe-section mp-recipe-method"><summary>Method</summary><ol>${r.instructions.map(i=>`<li>${esc(i)}</li>`).join('')||'<li>Add cooking steps when you edit this recipe.</li>'}</ol></details>${r.notes?`<section class="mp-recipe-section mp-recipe-notes"><h3>Your notes</h3><p>${esc(r.notes)}</p></section>`:''}</section>`;}
  async function handle(dataSet){const d=data();const key=Object.keys(dataSet).find(k=>k.startsWith('mp'));if(!key)return false;
    if(Object.hasOwn(dataSet,'mpCloudSync')){await cookbookSync?.run();return true;}
    if(Object.hasOwn(dataSet,'mpCloudPause')){cookbookSync?.pause();return true;}
    if(Object.hasOwn(dataSet,'mpRecoverRecipes')){await recoverRecipes?.();return true;}
    if('mpPhotoAi' in dataSet||'mpRemoveAiPhoto' in dataSet){
      const form=document.querySelector('[data-mp-recipe-form]'),base=getState();
      if(!form)return true;
      const stage=form.querySelector('[data-mp-staged-image]');
      if('mpRemoveAiPhoto' in dataSet){form.elements.imageAI.value='';stage.hidden=true;stage.querySelector('img').removeAttribute('src');return true;}
      openAIPhotoSource({title:'Create a recipe illustration',isActive:()=>form.isConnected&&getState()===base,
        onPhoto:({dataURL})=>{form.elements.imageAI.value=dataURL;form.elements.image.value='';stage.querySelector('img').src=dataURL;stage.hidden=false;return true;}});
      return true;
    }
    if(dataSet.mpPantryDictate!==undefined){
      const form=document.querySelector('[data-mp-pantry-form]'),field=form?.querySelector('textarea[name=item]'),button=form?.querySelector('[data-mp-pantry-dictate]'),status=form?.querySelector('[data-mp-pantry-status]');
      if(!field||!button)return true;
      const speech=pageDictation();
      if(!speech){status.textContent='Use the microphone on your keyboard to dictate.';field.focus();return true;}
      // Use the shared progressive recognition controller on every device.
      field.blur();field.setSelectionRange(field.value.length,field.value.length);
      speech.start(field,button,{focusField:false,continuous:true,maxLength:8000,inactivityMs:30000,isActive:()=>form.isConnected,
        onStateChange:state=>{if(!status.isConnected)return;status.textContent=({starting:'Starting microphone…',preparing:'Preparing recognition in the background…',processing:'Microphone off. Finishing last phrase; tap Dictate again to continue.',listening:'Listening… tap Dictate again to stop.',reconnecting:'Keep speaking… reconnecting microphone.',idle:'Review your ingredients, then tap Add ingredients.',error:'Use the keyboard microphone or tap Dictate to retry.'})[state]||'';},
        onMessage:message=>{if(status.isConnected)status.textContent=message;}});
      return true;
    }
    if(dataSet.mpFindPantry!==undefined){if(!d.pantry.length)return true;pantryMode=true;d.selectedRecipe='';d.view='discover';persist(d);renderApp();document.querySelector('[data-meal-ai-pantry]')?.scrollIntoView({block:'nearest'});return true;}
    if(dataSet.mpShareShopping!==undefined||dataSet.mpCopyShopping!==undefined){
      const lines=remainingShoppingLines(d);
      if(!lines.length){toast('There are no remaining shopping items.');return true;}
      if(dataSet.mpShareShopping!==undefined){onShareIngredients('Meal planner · shopping list',lines,{coverPhoto:listCover(d.meals,d.recipes)});return true;}
      try{await navigator.clipboard.writeText(`Ringbound shopping list\n${lines.map(x=>'• '+x).join('\n')}`);toast('Shopping list copied. Paste it wherever you need it.');}catch{toast('Could not copy the list on this device.');}
      return true;
    }
    if(dataSet.mpShoppingIngredients){
      const recipe=d.recipes.find(r=>r.id===dataSet.mpShoppingIngredients);if(!recipe)return true;
      const rows=buildShoppingRows([{recipeId:recipe.id,portions:recipe.yield}],d.recipes,d.pantry);
      const count=await onShoppingIngredients(rows.map(row=>row.known&&row.amount?`${Number(row.amount.toFixed(2))} ${row.unit?row.unit+' ':''}${row.food}`:row.raw),{coverPhoto:recipeImage(recipe)});
      toast(count<0?'Shopping list save could not be confirmed.':count?`Added ${count} ingredient${count===1?'':'s'} to Shopping List.`:'No new ingredients to add. Check your pantry or Shopping List.');return true;
    }
    if(dataSet.mpCategory){cookbookFilter=dataSet.mpCategory;const root=document.querySelector('.mp-cookbook');if(root)applyCookbookFilter(root);return true;}
    if(dataSet.mpView){pantryMode=false;selectedMealId='';d.view=dataSet.mpView;d.selectedRecipe='';persist(d);renderApp();return true;}
    if(Object.hasOwn(dataSet,'mpBack')){d.selectedRecipe='';persist(d);renderApp();return true;}
    if(dataSet.mpOpenMeal){const meal=d.meals.find(m=>m.id===dataSet.mpOpenMeal);if(meal){selectedMealId=meal.id;d.selectedRecipe=meal.recipeId;persist(d);renderApp();}return true;}
    if(dataSet.mpOpen){selectedMealId='';d.selectedRecipe=dataSet.mpOpen;persist(d);renderApp();return true;}
    if(dataSet.mpForm==='recipe'){d.view='cookbook';d.selectedRecipe='';d.editingRecipe='new';d.previewRecipe=null;persist(d);renderApp();document.querySelector('[data-mp-recipe-form] [name=title]')?.focus();return true;}
    if(dataSet.mpForm==='meal'){d.addMeal=true;d.view='week';persist(d);renderApp();return true;}
    if(dataSet.mpForm==='batch'){d.cookingRecipe='';d.view='kitchen';persist(d);renderApp();return true;}
    if(dataSet.mpBatch){d.cookingRecipe=dataSet.mpBatch;d.view='kitchen';persist(d);renderApp();return true;}
    if(Object.hasOwn(dataSet,'mpCancel')){d.selectedRecipe='';d.editingRecipe='';d.previewRecipe=null;d.addMeal=false;persist(d);renderApp();return true;}
    if(dataSet.mpFavourite){const r=d.recipes.find(x=>x.id===dataSet.mpFavourite);if(r){r.favourite=!r.favourite;persist(d);renderApp();}return true;}
    if(dataSet.mpEdit){const r=d.recipes.find(x=>x.id===dataSet.mpEdit);if(r){d.view='cookbook';d.selectedRecipe='';d.editingRecipe=r.id;persist(d);renderApp();}return true;}
    if(dataSet.mpDelete){if(await removeFromCookbook(dataSet.mpDelete))renderApp();return true;}
    if(dataSet.mpWeek){d.week=dateShift(d.week,Number(dataSet.mpWeek));persist(d);renderApp();return true;}
    if(dataSet.mpRemoveMeal){const old=d.meals.find(m=>m.id===dataSet.mpRemoveMeal);if(old?.batchId){const batch=d.batches.find(b=>b.id===old.batchId);if(batch)batch.remaining=Math.min(batch.portions,batch.remaining+old.portions);}d.meals=d.meals.filter(m=>m.id!==dataSet.mpRemoveMeal);persist(d);renderApp();return true;}
    if(dataSet.mpDeleteBatch){const batch=d.batches.find(b=>b.id===dataSet.mpDeleteBatch);if(batch&&batch.remaining!==batch.portions){toast('This batch has allocated portions. Remove those meals before deleting it.');return true;}d.batches=d.batches.filter(b=>b.id!==dataSet.mpDeleteBatch);persist(d);renderApp();return true;}
    if(dataSet.mpRemovePantry!==undefined){d.pantry.splice(Number(dataSet.mpRemovePantry),1);persist(d);renderApp();return true;}
    if(dataSet.mpPlan){d.view='week';d.selectedRecipe='';d.selectedToPlan='recipe:'+dataSet.mpPlan;d.addMeal=true;persist(d);renderApp();document.querySelector('[data-mp-meal-form]')?.scrollIntoView({behavior:'smooth',block:'center'});return true;}
    if(Object.hasOwn(dataSet,'mpCalendar')){onCalendarMeal(d.meals.filter(m=>m.date>=d.week&&m.date<dateShift(d.week,7)));return true;}
    return false;
  }
  async function submit(event){const form=event.target;if(!form.matches('[data-mp-search],[data-mp-recipe-form],[data-mp-pantry-form],[data-mp-add-manual],[data-mp-meal-form],[data-mp-batch-form]'))return false;event.preventDefault();const d=data();
    if(form.matches('[data-mp-search]')){const q=new FormData(form).get('q')?.toString().trim();if(!q)return true;d.recipeSearch=q;persist(d);const url=new URL(SOURCES[0][1]+encodeURIComponent(q));window.open(url.href,'_blank','noopener');return true;}
    if(form.matches('[data-mp-recipe-form]')){const values=Object.fromEntries(new FormData(form));const existing=d.recipes.find(r=>r.id===form.dataset.mpRecipeForm);const recipe=cleanRecipe({...existing,...values,image:values.image||values.imageAI,ingredients:String(values.ingredients||'').split(/\r?\n/u).map(parseRecipeIngredient),instructions:String(values.instructions||'').split(/\r?\n/u)},makeId);if(existing){if(JSON.stringify(existing.instructions)!==JSON.stringify(recipe.instructions)&&recipe.guideLayout){const {preparationCount,preparationNotes,...rest}=recipe.guideLayout;delete existing.guideLayout;delete recipe.guideLayout;if(Object.keys(rest).length)recipe.guideLayout=rest;}Object.assign(existing,recipe);}else d.recipes.push(recipe);d.previewRecipe=null;d.editingRecipe='';d.view='cookbook';d.selectedRecipe=recipe.id;if(!await persistRecipe(d)){toast('Recipe not saved. Try again.');return true;}toast('Recipe saved to My cookbook.');renderApp();return true;}
    if(form.matches('[data-mp-pantry-form]')){pageDictation()?.dismiss();let items;try{items=pantryEntries(new FormData(form).get('item'),d.pantry);}catch(err){form.querySelector('[data-mp-pantry-status]').textContent=err.message;return true;}if(!items.length){toast('No new ingredients to add.');return true;}const next={...d,pantry:[...d.pantry,...items]};const button=form.querySelector('[type=submit]');if(button)button.disabled=true;try{if(await persistRecipe(next)){renderApp();toast(items.length===1?'1 ingredient added.':items.length+' ingredients added.');}else toast('Ingredients could not be saved. Your text is kept.');}finally{if(button?.isConnected)button.disabled=false;}return true;}
    if(form.matches('[data-mp-add-manual]')){const item=String(new FormData(form).get('item')||'').trim();if(item)d.manualShopping=[...(d.manualShopping||[]),item];persist(d);renderApp();return true;}
    if(form.matches('[data-mp-meal-form]')){const values=Object.fromEntries(new FormData(form)),[kind,sourceId]=String(values.source||'').split(':');let recipe,batch=null;if(kind==='recipe')recipe=d.recipes.find(r=>r.id===sourceId);if(kind==='batch'){batch=d.batches.find(b=>b.id===sourceId);recipe=d.recipes.find(r=>r.id===batch?.recipeId);}if(!recipe){toast('Choose a recipe or prepared portion.');return true;}const portions=Math.max(1,Number(values.portions)||recipe.yield),previous=d.meals.find(m=>m.date===values.date&&m.slot===values.slot);if(previous?.batchId){const priorBatch=d.batches.find(b=>b.id===previous.batchId);if(priorBatch)priorBatch.remaining=Math.min(priorBatch.portions,priorBatch.remaining+previous.portions);}if(batch&&portions>batch.remaining){toast(`Only ${batch.remaining} prepared portions remain.`);return true;}d.meals=d.meals.filter(m=>!(m.date===values.date&&m.slot===values.slot));if(batch)batch.remaining-=portions;d.meals.push({id:makeId(),recipeId:recipe.id,title:recipe.title,date:values.date,slot:values.slot,portions,baseYield:recipe.yield,batchId:batch?.id||''});d.addMeal=false;d.selectedToPlan='';d.view='week';persist(d);renderApp();return true;}
    if(form.matches('[data-mp-batch-form]')){const values=Object.fromEntries(new FormData(form)),recipe=d.recipes.find(r=>r.id===values.recipeId),portions=Math.max(1,Number(values.portions)||1);if(!recipe){toast('Choose a recipe first.');return true;}d.batches.push({id:makeId(),recipeId:recipe.id,date:values.date,portions,remaining:portions,location:values.location||'Fridge'});d.cookingRecipe='';d.view='kitchen';persist(d);renderApp();toast('Cooked portions recorded.');return true;}
    return false;
  }
  document.addEventListener('submit',event=>{if(event.target.closest('.meal-planner'))submit(event).catch(err=>{importError=err.message;renderApp();});});
  document.addEventListener('change',async event=>{const target=event.target;if(!target.closest('.meal-planner'))return;const d=data();if(target.matches('[data-mp-recipe-category]')){const r=d.recipes.find(r=>r.id===target.dataset.mpRecipeCategory);if(!r)return;const old=recipeCategory(r.category);r.category=recipeCategory(target.value);target.disabled=true;try{if(!await persistRecipe(d)){target.value=old;toast('Could not save category. Try again.');}else toast('Recipe category saved.');}finally{target.disabled=false;}return;}if(target.matches('[data-mp-shop-check]')){d.shoppingChecked={...(d.shoppingChecked||{}),[target.dataset.mpShopCheck]:target.checked};persist(d);}else if(target.matches('[data-mp-manual-check]')){d.manualShoppingChecked={...(d.manualShoppingChecked||{}),[target.dataset.mpManualCheck]:target.checked};persist(d);}});
  document.addEventListener('input',event=>{const target=event.target;if(target.matches('[data-mp-pantry-form] textarea')){const preview=target.form?.querySelector('[data-mp-pantry-preview]');if(preview){try{const items=pantryEntries(target.value,data().pantry);preview.textContent=items.length?'Ready to add: '+items.join(' · '):'';}catch(error){preview.textContent=error.message;}}}if(!target.matches('.meal-planner [data-mp-filter]'))return;applyCookbookFilter(target.closest('.mp-cookbook'));});
  return {render,handle,recipeCount:()=>visibleRecipes(data()).length,confirmedRecipeCount:meta=>{try{const value=meta?.base?.entries?.[DATA_KEY],decoded=typeof value==='string'?JSON.parse(value):value;const recipes=Array.isArray(meta?.partialRecipeBase)?meta.partialRecipeBase:decoded?.recipes;return Array.isArray(recipes)?recipes.filter(r=>!r.removedFromCookbook).length:'not checked';}catch{return 'not checked';}},dayShoppingRows,dayShoppingCover,dayShoppingRecipes,updateCalendarPreview,refreshCalendarCookbook,saveCalendarRecipe,open(){cookbookSync?.queue();const d=data();selectedMealId='';if(!d.editingRecipe&&(d.view!=='cookbook'||d.selectedRecipe)){d.view='cookbook';d.selectedRecipe='';persist(d);}},recipeOptions,calendarFields,calendarIcon,addCalendarMeal({eventId='',calendarEventId='',recipeId,date,slot='Dinner',portions=2}){const d=data(),recipe=d.recipes.find(r=>r.id===recipeId);if(!recipe||!/^\d{4}-\d{2}-\d{2}$/u.test(date||''))return null;const existing=d.meals.find(m=>eventId&&(m.id===eventId||m.eventId===eventId));const meal={...existing,id:existing?.id||makeId(),eventId,calendarEventId:calendarEventId||existing?.calendarEventId||'',recipeId,title:recipe.title,date,slot:SLOTS.includes(slot)?slot:'Dinner',portions:Math.max(1,Number(portions)||recipe.yield),baseYield:recipe.yield};if(existing)Object.assign(existing,meal);else d.meals.push(meal);d.view='cookbook';d.selectedRecipe='';d.week=weekStart(new Date(`${date}T12:00:00`));persist(d);renderApp();return meal.id;},addCalendarMeals(meals){const d=data();for(const item of meals){const recipe=d.recipes.find(r=>r.id===item.recipeId);if(!recipe)continue;const existing=d.meals.find(m=>m.id===item.id||m.eventId===item.id);const meal={...existing,id:existing?.id||item.id||makeId(),eventId:item.id||'',calendarEventId:item.calendarEventId||existing?.calendarEventId||'',recipeId:recipe.id,title:recipe.title,date:item.date,slot:SLOTS.includes(item.slot)?item.slot:'Dinner',portions:Math.max(1,Number(item.portions)||recipe.yield),baseYield:recipe.yield};if(existing)Object.assign(existing,meal);else d.meals.push(meal);}persist(d);renderApp();}};
}
