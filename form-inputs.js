// Simple independent values stay in the notebook entries map. Stable option
// IDs preserve existing answers when a designer renames an option.
export const INPUT_COMPONENTS={
 'short-text':{label:'Short text',icon:'T',title:'Short answer',size:'wide'},
 checkbox:{label:'Checkbox',icon:'☐',title:'Done',size:'wide'},
 date:{label:'Date',icon:'▦',title:'Date',size:'wide'},
 time:{label:'Time',icon:'◷',title:'Time',size:'wide'},
 dropdown:{label:'Dropdown',icon:'▾',title:'Choose an option',size:'wide'},
 status:{label:'Status',icon:'●',title:'Status',size:'wide'},
 'multiple-choice':{label:'Multiple choice',icon:'☷',title:'Choose all that apply',size:'wide'},
 slider:{label:'Slider',icon:'↔',title:'Score',size:'wide'}
};
const choiceTypes=new Set(['dropdown','status','multiple-choice']);
export const isChoiceInput=type=>choiceTypes.has(type);
export function defaultInputOptions(type,id){
 if(!isChoiceInput(type))return [];
 const labels=type==='status'?['Not started','In progress','Done']:['Option 1','Option 2'];
 return labels.map((label,index)=>({id:`${id}-option-${index+1}`,label}));
}
export function renderSimpleInput({c,key,entry,esc,polished,deadlineStatus}){
 if(!Object.hasOwn(INPUT_COMPONENTS,c.type))return null;
 const value=entry(key),name=esc(c.title||INPUT_COMPONENTS[c.type].title);
 const answerKey=option=>`${key}:choice:${option.id}`;
 if(['short-text','date','time'].includes(c.type)){
  const type=c.type==='short-text'?'text':c.type;
  const input=`<input type="${type}" aria-label="${name}" ${type==='text'?'maxlength="200" data-sentence-typing autocapitalize="sentences" placeholder="Write a short answer…"':''} data-entry="${key}" data-preserve-case value="${esc(value)}">`;
  if(type!=='date')return input;
  const status=c.showCountdown?(deadlineStatus(value)||'Choose a date'):'';
  return `<div class="custom-date-input">${input}${c.showCountdown?`<output class="deadline-badge ${status.includes('overdue')?'overdue':''}" data-custom-countdown="${esc(key)}">${esc(status||'Choose a date')}</output>`:''}</div>
   ${polished?'':`<details class="custom-input-suggestion"><summary>Suggestions</summary><button type="button" data-custom-date-hint="${c.id}">${c.showCountdown?'Hide days remaining':'Show days remaining'}</button></details>`}`;
 }
 if(c.type==='checkbox')return `<label class="custom-input-check"><input type="checkbox" data-custom-answer="${key}" ${value==='yes'?'checked':''}><span>${name}</span></label>`;
 if(c.type==='slider'){
  const numeric=Math.max(0,Math.min(100,Number(value)||0));
  return `<label class="custom-input-range"><span class="sr-only">${name}</span><input type="range" min="0" max="100" step="1" data-entry="${key}" data-custom-range value="${numeric}"><output>${numeric}</output></label>`;
 }
 const options=c.items||[];
 const visibleOptions=options.map((option,i)=>({...option,label:option.label||`Option ${i+1}`}));
 const editRow=(option,i)=>`<div class="custom-option-row"><input type="text" data-custom-item-label="${esc(c.id)}" data-item="${esc(option.id)}" data-preserve-case aria-label="${c.type==='multiple-choice'?`Option ${i+1} label`:'Option label'}" placeholder="Option ${i+1}" value="${esc(option.label)}" maxlength="100"><button type="button" data-custom-item-remove="${esc(c.id)}" data-item="${esc(option.id)}" aria-label="Remove option ${i+1}">×</button></div>`;
 const add=`<button type="button" class="text-action" data-custom-item-add="${esc(c.id)}">+ Add option</button>`;
 if(c.type==='multiple-choice'){
  if(!polished)return `<div class="custom-option-editor custom-inline-options"><p>Tap a choice to rename it.</p>${options.map(editRow).join('')}${add}</div>`;
  return `<div class="custom-choice-stack">${visibleOptions.map(option=>`<label class="custom-input-check"><input type="checkbox" data-custom-answer="${esc(answerKey(option))}" ${entry(answerKey(option))==='yes'?'checked':''}><span>${esc(option.label)}</span></label>`).join('')}</div>`;
 }
 const select=`<select class="custom-form-select" aria-label="${name}" data-entry="${key}" data-preserve-case><option value="">Choose an option</option>${value&&!options.some(option=>option.id===value)?`<option value="${esc(value)}" disabled selected>Unavailable option</option>`:''}${visibleOptions.map(option=>`<option value="${esc(option.id)}" ${option.id===value?'selected':''}>${esc(option.label)}</option>`).join('')}</select>`;
 return select+(polished?'':`<details class="custom-option-editor"><summary>Edit options</summary>${options.map(editRow).join('')}${add}</details>`);
}
