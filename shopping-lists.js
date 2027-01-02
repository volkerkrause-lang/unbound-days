// Central private shopping lists use existing notebook-only tasks. Meal sources
// are stable per calendar day; legacy entries are left intact for recovery.
import {shoppingItems,addShoppingItems,localShoppingLists} from './tasks.js?v=0.4.546';
const canonical=x=>String(x??'').normalize('NFKC').trim().replace(/\s+/gu,' ').toLocaleLowerCase('en-GB');
const validDay=x=>/^\d{4}-\d{2}-\d{2}$/u.test(x||'')&&Number.isFinite(Date.parse(x+'T12:00:00Z'))&&new Date(x+'T12:00:00Z').toISOString().slice(0,10)===x;
const stableKey=value=>{let h=14695981039346656037n;for(const c of value){h=BigInt.asUintN(64,(h^BigInt(c.codePointAt(0)))*1099511628211n);}return h.toString(16).padStart(16,'0');};
export const isShoppingListTitle=title=>/^(?:shopping list|meal shopping\s*·.*)$/iu.test(String(title||'').trim())||/·\s*shopping list$/iu.test(String(title||'').trim());
export const mealListId=day=>validDay(day)?'shopping-meal-'+day:'';
export const shoppingRecord=(state,listId)=>listId&&(state.settings.taskLists||[]).find(l=>l.id===listId&&l.shoppingSource&&!l.googleList)||null;
export const listItems=(state,listId='')=>listId?shoppingItems(state,listId):shoppingItems(state);
export const privateLists=state=>(state.settings.taskLists||[]).filter(l=>l.shoppingSource&&!l.googleList);
export function createPrivateList(state,id,title,source='planning',day=''){
 if(!id||state.settings.taskLists?.some(l=>l.id===id))return shoppingRecord(state,id);
 const list={id,title:String(title).trim().slice(0,100)||'Shopping List',colour:'#985239',shoppingSource:source,...(source==='meal'?{shoppingMealDay:day}:{})};
 (state.settings.taskLists??=[]).push(list);return list;
}
export function pantryItems(state){
 try{const p=JSON.parse(state.entries?.['meal-planner:data']||'{}').pantry;return Array.isArray(p)?p.filter(x=>typeof x==='string'):[];}catch{return [];}
}
// Only exact normalised names/known leading quantities, not substring guesses.
// A pantry match describes an item being present, not a verified quantity.
const pantryName=x=>canonical(x).replace(/^\d+(?:[.,/]\d+)?\s*(?:kg|g|ml|l|tsp|tbsp|grams?|litres?|millilitres?|cups?|tins?|cans?|packs?|pieces?|cloves?)?\s+(?:of\s+)?/u,'').replace(/\s*[·,]\s*(?:\d.*)$/u,'').replace(/^(?:a|an)\s+/u,'').replace(/^(?:pinch|handful|sprig|dash) of /u,'').replace(/\b(?:tomatoes|potatoes|onions|eggs|apples|bananas|carrots|lemons|limes|peppers|mushrooms|cloves|cucumbers|courgettes)\b/gu,m=>m.endsWith('toes')?m.slice(0,-2):m.slice(0,-1)).replace(/\byogurt\b/gu,'yoghurt');
// Shared checklists may encode a quantity in the visible body. Accept
// the complete wording or its exact food name for voice tick-off.
export function shoppingVoiceCandidates(items){
 return items.flatMap(item=>{
  const title=String(item.title??item.body??'').trim(),short=title.replace(/^\d+(?:[.,/]\d+)?\s*(?:kg|g|ml|l|tsp|tbsp|cups?|tins?|cans?|packs?|pieces?|cloves?)?\s+(?:of\s+)?/iu,'').replace(/\s*·\s*\d.*$/u,'').trim();
  const clean=short.replace(/[,;(]\s*(?:finely|roughly|thinly|thickly|chopped|diced|sliced|peeled|grated|minced|crushed|divided|to taste|optional|for garnish|at room temperature)\b.*$/iu,'').trim();
  const plurals={tomato:'tomatoes',potato:'potatoes',onion:'onions',egg:'eggs',apple:'apples',banana:'bananas',carrot:'carrots',lemon:'lemons',lime:'limes',pepper:'peppers',mushroom:'mushrooms',cucumber:'cucumbers',courgette:'courgettes',shallot:'shallots',strawberry:'strawberries',blueberry:'blueberries'};
  const last=clean.match(/\b[\p{L}]+$/u)?.[0]?.toLowerCase();
  const variant=plurals[last]||Object.keys(plurals).find(k=>plurals[k]===last);
  const alias=variant?clean.slice(0,-last.length)+variant:'';
  return [...new Set([title,short,clean,alias].filter(Boolean))].map(name=>({...item,title:name}));
 });
}
export const inPantry=(title,pantry)=>{const key=pantryName(title);return !!key&&pantry.some(p=>pantryName(p)===key);};
export function shoppingLine(row){
 return row.known&&row.amount?String(Number(row.amount.toFixed(2)))+' '+(row.unit?row.unit+' ':'')+row.food:row.raw||row.food;
}
// Combine exact ingredient names and compatible units without guessing
// conversions between volume, weight, packs or unspecified quantities.
const units={kg:['g',1000],g:['g',1],gram:['g',1],grams:['g',1],l:['ml',1000],litre:['ml',1000],litres:['ml',1000],ml:['ml',1],millilitre:['ml',1],millilitres:['ml',1],tablespoon:['tbsp',1],tablespoons:['tbsp',1],tbsp:['tbsp',1],teaspoon:['tsp',1],teaspoons:['tsp',1],tsp:['tsp',1],cup:['cups',1],cups:['cups',1],clove:['cloves',1],cloves:['cloves',1],tin:['tins',1],tins:['tins',1],can:['tins',1],cans:['tins',1]};
export const shoppingOriginKey=row=>canonical(row.food)+'|'+canonical(row.unit);
export function combineShoppingRows(rows){
 const groups=new Map();
 for(const row of rows){
  if(!canonical(row.food))continue;
  const unit=canonical(row.unit),conversion=Object.hasOwn(units,unit)?units[unit]:[unit,1],key=canonical(row.food)+'|'+conversion[0];
  const old=groups.get(key)||{...row,unit:conversion[0],amount:0,known:true,originals:[]};
  old.originals.push(row);
  if(row.known&&Number.isFinite(row.amount))old.amount+=row.amount*conversion[1];else old.known=false;
  groups.set(key,old);
 }
 return [...groups.values()];
}
export function materializeMealList(state,day,rows,legacyChecks={},title='',readdRows=[]){
 const listId=mealListId(day);if(!listId)return {listId:'',changed:false};
 let list=shoppingRecord(state,listId),changed=false;
 if(!list&&rows.length){list=createPrivateList(state,listId,title||'Meals · '+day,'meal',day);changed=true;}
 if(!list)return {listId:'',changed:false};
 const prior=new Map(state.tasks.filter(t=>t.listId===listId&&t.shoppingOriginKey).map(t=>[t.shoppingOriginKey,t]));
 const readd=new Set(combineShoppingRows(readdRows).map(shoppingOriginKey));
 // Materialisation is idempotent, keeps tombstones and manual edits, and
 // updates quantities for the same planned ingredient without resetting ticks.
 for(const row of combineShoppingRows(rows)){
  const key=shoppingOriginKey(row);
  if(!canonical(row.food))continue;
  const line=shoppingLine(row),quantity=row.known&&row.amount?String(Number(row.amount.toFixed(2)))+(row.unit?' '+row.unit:''):'';
  const old=prior.get(key);
  if(old){if(old.archived&&!old.deleted&&readd.has(key)){old.archived=false;old.done=false;old.title=row.food;old.shoppingQuantity=quantity;delete old.shoppingEdited;delete old.shoppingVoiceChecked;changed=true;}else if(!old.deleted&&!old.archived&&!old.shoppingEdited&&old.shoppingQuantity!==quantity){old.shoppingQuantity=quantity;changed=true;}continue;}
  const done=row.originals.every(original=>{
    const tickKey='meal-shopping:'+day+':'+shoppingLine(original).toLowerCase().replace(/\s+/gu,' ');
    return state.entries[tickKey]==='true'||(!Object.hasOwn(state.entries,tickKey)&&legacyChecks[canonical(original.food)+'|'+canonical(original.unit)]===true);
  });
  state.tasks.push({id:listId+'-'+stableKey(key),title:row.food,shoppingQuantity:quantity,shoppingOriginKey:key,listId,notes:'',done,date:'',time:'',priority:'time'});
  changed=true;
 }
 return {listId,changed};
}
// The former Meal Planner's hand-added items had no date/list identity. Move
// them to the existing general list once, keeping their original checked state.
export function migrateManualShopping(state,planner){
 if(state.entries['shopping:manual-import:v1']==='true')return false;
 const manual=Array.isArray(planner?.manualShopping)?planner.manualShopping:[];
 if(!manual.length)return false;
 const existing=listItems(state);
 manual.forEach((value,i)=>{
  const title=String(value??'').trim();if(!title)return;
  const done=planner.manualShoppingChecked?.[i]===true;
  if(existing.some(t=>canonical(t.title)===canonical(title)&&t.done===done))return;
  const previous=state.tasks.length;
  let counter=0;addShoppingItems(state,[title],()=> 'shopping-manual-'+stableKey(canonical(title)+'|'+i+'|'+counter++));
  if(state.tasks.length>previous)state.tasks.at(-1).done=done;
 });
 state.entries['shopping:manual-import:v1']='true';return true;
}
// Only combine pending items whose names and units match exactly. Quantity
// arithmetic for planned meals is performed by buildShoppingRows.
export function addUniqueShopping(state,listId,titles,makeId,ideaId=''){
 const pending=new Set(listItems(state,listId).filter(x=>!x.done).map(x=>canonical(x.title)));
 const fresh=[];
 for(const text of titles){const key=canonical(text);if(key&&!pending.has(key)){pending.add(key);fresh.push(text);}}
 if(fresh.length)addShoppingItems(state,fresh,makeId,ideaId,listId);
 return fresh.length;
}
