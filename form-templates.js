import {parseDefinition,formAccent,formPageStyle,formSectionLayout,formSpacerSize} from './planning-builder.js?v=0.4.379';
import {FORMULA_OPERATIONS,isSummaryFormula,formulaSources,acceptsFormulaOperand,formulaParts,readFormNumber} from './form-calculations.js?v=0.4.379';
import {TABLE_COLUMN_TYPES,TABLE_TOTALS,tableFormulaFields,TABLE_ROW_OPERATIONS,tableCalculationSources,tableIsNumeric} from './form-tables.js?v=0.4.379';
import {RULE_ACTIONS,ruleConditions,canTrackProgress,readRuleDayWindow} from './form-rules.js?v=0.4.379';

// String-backed records participate in existing recovery, account and Drive sync.
const prefix='planning-template:',folderPrefix='planning-folder:';
const clone=x=>structuredClone(x);
export function records(entries,kind='template'){
 const p=kind==='folder'?folderPrefix:prefix;
 return Object.entries(entries).filter(([key])=>key.startsWith(p)).flatMap(([key,value])=>{try{const record=JSON.parse(value);return record&&!record.deleted&&record.id&&record.name?[record]:[];}catch{return [];}});
}
export function putRecord(entries,record,kind='template'){
 const name=String(record.name||'').trim();if(!name)throw Error('Give it a name.');
 const next={...clone(record),name,updatedAt:new Date().toISOString()};
 entries[(kind==='folder'?folderPrefix:prefix)+record.id]=JSON.stringify(next);return next;
}
export function folderDescendants(entries,id){
 const folders=records(entries,'folder'),ids=new Set([id]);let changed=true;
 while(changed){changed=false;for(const f of folders)if(ids.has(f.parent)&&!ids.has(f.id)){ids.add(f.id);changed=true;}}
 return ids;
}
export function moveFolder(entries,id,parent){
 if(parent&&folderDescendants(entries,id).has(parent))throw Error('A folder cannot be moved inside itself.');
 const f=records(entries,'folder').find(x=>x.id===id);if(!f)throw Error('Folder not found.');
 return putRecord(entries,{...f,parent},'folder');
}
export function templateFromDefinition(id,name,description,definition,parent=''){
 return {id,name,description,parent,version:1,definition:clone({...definition,title:name,presentation:'form'})};
}
const fileFormat='unbound-smart-form-template',transferLimit=256*1024;
const plain=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const textWithLimit=(value,limit)=>typeof value==='string'?value.slice(0,limit).trim():'';
const layoutId=value=>typeof value==='string'&&/^[A-Za-z0-9-]{1,100}$/.test(value)?value:'';
const option=(value,choices)=>typeof value==='string'&&Object.hasOwn(choices,value);
const selectable=['checklist','dropdown','status','multiple-choice'];
const transferError=()=>Error('This file has an unsupported or invalid Smart Form layout.');
export function templateDefinitionForTransfer(source,name){
 if(!plain(source)||source.version!==1||!Array.isArray(source.components)||source.components.length>100)throw transferError();
 const components=source.components.map(raw=>{
  if(!plain(raw)||!layoutId(raw.id)||typeof raw.type!=='string')throw transferError();
  const component={id:raw.id,type:raw.type,title:textWithLimit(raw.title,120)||'Component'};
  const accent=formAccent(raw.accent);if(accent)component.accent=accent;
  const sectionLayout=formSectionLayout(raw.sectionLayout);if(raw.type==='heading'&&sectionLayout)component.sectionLayout=sectionLayout;
  if(['wide','compact','tall'].includes(raw.size))component.size=raw.size;
  if(raw.type==='spacer'&&formSpacerSize(raw.spacing))component.spacing=raw.spacing;
  if(raw.type==='rating'&&['stars','percentage','levels'].includes(raw.ratingStyle))component.ratingStyle=raw.ratingStyle;
  if(raw.type==='currency'&&['GBP','EUR','USD'].includes(raw.unit))component.unit=raw.unit;
  if(raw.type==='reference-budget'&&raw.budgetAmount==='actual')component.budgetAmount='actual';
  if(raw.type==='date'&&raw.showCountdown===true)component.showCountdown=true;
  if(raw.type==='checklist'&&['daily','weekly','monthly'].includes(raw.cadence))component.cadence=raw.cadence;
  if(selectable.includes(raw.type)&&raw.items!=null){
   if(!Array.isArray(raw.items)||raw.items.length>100)throw transferError();
   component.items=raw.items.map(item=>{
    if(!plain(item)||!layoutId(item.id))throw transferError();
    return {id:item.id,label:textWithLimit(item.label,120)};
   });
  }
  if(raw.type==='table'&&raw.columns!=null){
   if(!Array.isArray(raw.columns)||raw.columns.length>8)throw transferError();
   component.columns=raw.columns.map(column=>{
    if(!plain(column)||!layoutId(column.id)||!option(column.type,TABLE_COLUMN_TYPES))throw transferError();
    const clean={id:column.id,label:textWithLimit(column.label,120),type:column.type};
    if(column.hidden===true)clean.hidden=true;
    if(tableIsNumeric(column)&&option(column.aggregate,TABLE_TOTALS))clean.aggregate=column.aggregate;
    if(column.type==='number'&&column.runningTotal===true)clean.runningTotal=true;
    return clean;
   });
   const numeric=tableCalculationSources(component.columns).map(col=>col.id);
   for(const [i,col] of component.columns.entries()){
    const calc=raw.columns[i].calc;
    if(col.type!=='calculated'||!plain(calc)||!option(calc.operation,TABLE_ROW_OPERATIONS))continue;
    col.calc={operation:calc.operation};
    for(const part of ['left','right'])if(numeric.includes(calc[part]))col.calc[part]=calc[part];
   }
  }
  return component;
 });
 const layout={version:1,title:name,presentation:'form',components};
 const pageStyle=formPageStyle(source.pageStyle);if(Object.keys(pageStyle).length)layout.pageStyle=pageStyle;
 if(!parseDefinition(JSON.stringify(layout)))throw transferError();
 const fields=new Map(components.map(field=>[field.id,field]));
 for(const field of tableFormulaFields('',components,()=>''))fields.set(field.id,field);
 for(let i=0;i<components.length;i++){
  const field=components[i],raw=source.components[i];
  if(field.type==='calculation'&&plain(raw.formula)&&option(raw.formula.op,FORMULA_OPERATIONS)){
   const {op}=raw.formula;field.formula={op};
   if(isSummaryFormula(op))field.formula.sources=formulaSources(raw.formula.sources).filter(id=>id!==field.id&&acceptsFormulaOperand(fields.get(id),op));
   for(const key of formulaParts(op)){
    const id=raw.formula[key];
    if(typeof id==='string'&&id!==field.id&&acceptsFormulaOperand(fields.get(id),op,key))field.formula[key]=id;
   }
  }
  if(['date','deadline','milestone'].includes(field.type)&&typeof raw.calendarTimeSource==='string'&&fields.get(raw.calendarTimeSource)?.type==='time')field.calendarTimeSource=raw.calendarTimeSource;
  if(field.type==='progress'&&typeof raw.progressSource==='string'&&canTrackProgress(fields.get(raw.progressSource)))field.progressSource=raw.progressSource;
  if(plain(raw.rule)&&option(raw.rule.action,RULE_ACTIONS)){
   const {source,condition,action,compare}=raw.rule,trigger=fields.get(typeof source==='string'?source:'');
   if(trigger?.id!==field.id&&option(condition,ruleConditions(trigger)||{})){
    const rule={source,condition,action};
    if(condition==='choice'&&trigger.items?.some(item=>item.id===compare))rule.compare=compare;
    if(['above','below','equal'].includes(condition)&&typeof compare==='string'&&compare.length<=64&&readFormNumber(compare).ok)rule.compare=compare;
    if(condition==='withinDays'&&typeof compare==='string'&&compare.length<=8&&readRuleDayWindow(compare)!==null)rule.compare=compare;
    field.rule=rule;
   }
  }
 }
 return layout;
}
function makeTransferRecord(data){
 if(!plain(data))throw transferError();
 const name=textWithLimit(data.name,120);
 if(!name)throw Error('The template needs a name.');
 return {name,description:textWithLimit(data.description,1000),definition:templateDefinitionForTransfer(data.definition,name)};
}
export function exportTemplateFile(record){
 const json=JSON.stringify({format:fileFormat,version:1,template:makeTransferRecord(record)},null,2);
 if(new TextEncoder().encode(json).length>transferLimit)throw Error('This template is too large to export.');
 return json;
}
export function importTemplateFile(json){
 if(typeof json!=='string'||new TextEncoder().encode(json).length>transferLimit)throw Error('Choose a Smart Form template file no larger than 256 KB.');
 let parsed;try{parsed=JSON.parse(json);}catch{throw Error('This is not a readable template JSON file.');}
 if(parsed?.format!==fileFormat||parsed.version!==1)throw Error('Choose a Smart Form template exported from Ringbound.');
 return makeTransferRecord(parsed.template);
}

export function createTemplateLibrary({entries,save,render,id,esc,openModal,closeModal,builder,current,toast,download,notebookIdentity=()=>entries(),blocked=()=>false}){
 let folder='',query='';
 const templates=()=>records(entries()),folders=()=>records(entries(),'folder');
 const find=(key,kind)=>records(entries(),kind).find(x=>x.id===key);
 const path=f=>{const names=[],seen=new Set();while(f&&!seen.has(f)){seen.add(f);const r=find(f,'folder');if(!r)break;names.unshift(r.name);f=r.parent;}return names.join(' / ');};
 const destinations=(selected='',exclude='')=>`<option value="">My Forms</option>${folders().filter(f=>!exclude||!folderDescendants(entries(),exclude).has(f.id)).map(f=>`<option value="${esc(f.id)}" ${selected===f.id?'selected':''}>${esc(path(f.id))}</option>`).join('')}`;
 const form=(title,operation,key,body,button='Save')=>openModal(title,`<form id="template-library-form" data-operation="${operation}" data-id="${esc(key||'')}">${body}<div id="form-error" class="error-text" role="alert"></div><div class="modal-footer"><button type="button" class="secondary" data-action="close-modal">Cancel</button><button class="primary" type="submit">${button}</button></div></form>`);
 const nameFields=(r={})=>`<label>Name<input name="name" maxlength="120" required value="${esc(r.name||'')}"</label><label>Description (optional)<textarea name="description" maxlength="1000">${esc(r.description||'')}</textarea></label><label>Folder<select name="parent">${destinations(r.parent??folder)}</select></label>`;
 function html(){
  if(folder&&!find(folder,'folder'))folder='';
  const matches=templates().filter(t=>query?(t.name+' '+(t.description||'')).toLowerCase().includes(query.toLowerCase()):(t.parent||'')===folder);
  const icon=(name)=>`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">${name==='export'?'<path d="M9 3h6v8h4l-7 6-7-6h4V3M4 15v6h16v-6"/>':name.includes('delete')?'<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>':name.includes('duplicate')?'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>':name.includes('move')?'<path d="M12 3v18M3 12h18M8 7l4-4 4 4M8 17l4 4 4-4M7 8l-4 4 4 4m10-8 4 4-4 4"/>':name==='folder-plus'?'<path d="M3 20V5h7l2 3h9v12H3Zm9-9v6m-3-3h6"/>':name==='new'?'<path d="M5 3h10l4 4v14H5V3Zm7 7v8m-4-4h8"/>':'<path d="m4 16 12-12 4 4L8 20H4v-4Zm10-10 4 4"/>'}</svg>`;
  const action=(name,key,label)=>`<button class="text-action template-icon-action" title="${label}" aria-label="${label}" data-template-${name}="${esc(key)}">${icon(name)}</button>`;
  return `<section class="my-template-library"><h2><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 3h15v18H5zM2 6h6M2 10h6M2 14h6M2 18h6M11 7h6M11 11h6"/></svg> Reusable templates</h2><p class="planner-guide">Reusable templates. Opening one creates a separate planning sheet.</p><div class="planner-toolbar"><button class="secondary" data-template-folder="">My Forms</button>${folder?`<button class="secondary" data-template-folder="${esc(find(folder,'folder')?.parent||'')}">Up a folder</button><span>${esc(path(folder))}</span>`:''}<button class="secondary" data-template-new-folder>${icon('folder-plus')} New Folder</button><button class="secondary" data-custom-new>${icon('new')} New Form</button><button type="button" class="secondary" data-template-import>Import template</button></div><label>Search saved templates<input type="search" id="my-template-search" value="${esc(query)}" data-no-writing-tools></label><div id="my-template-results">${results()}</div></section>`;
  function results(){return `<div class="template-folders">${!query?folders().filter(f=>(f.parent||'')===folder).map(f=>`<div><button class="secondary" data-template-folder="${esc(f.id)}"><span class="folder-art" aria-hidden="true" style="--folder-colour:${/^#[0-9a-f]{6}$/i.test(f.colour||'')?f.colour:['#718b80','#8a7894','#a58351','#68889c'][[...f.id].reduce((n,c)=>n+c.charCodeAt(0),0)%4]}"></span><span>${esc(f.name)}</span></button>${action('folder-rename',f.id,'Rename')}${action('folder-move',f.id,'Move')}${action('folder-delete',f.id,'Delete')}</div>`).join(''):''}</div><h3 class="template-location-label">${query?'Search results':folder?esc(path(folder)):'Unfiled forms'}</h3><div class="planner-cards">${matches.map(t=>`<article class="template-card"><button class="planner-card" data-template-use="${esc(t.id)}"><strong>${esc(t.name)}</strong><span>${esc(t.description||'')}</span><small>${esc((t.definition?.components||[]).map(c=>c.title).join(' · '))}</small></button><div>${action('edit',t.id,'Edit layout')}${action('rename',t.id,'Rename / details')}${action('duplicate',t.id,'Duplicate')}${action('move',t.id,'Move')}${action('export',t.id,'Export template')}${action('delete',t.id,'Delete')}</div></article>`).join('')||'<p class="planner-guide">No templates here yet. Use Save as Template in Build Your Own.</p>'}</div>`;}
 }
 function handle(data){
  if('templateImport'in data){
   form('Import a template','import','',`<p>Choose a layout file exported from Ringbound. This adds a new reusable template without replacing any saved forms. It does not open a new sheet.</p><label>Template JSON file<input type="file" name="templateFile" accept=".json,application/json" required></label><label>Folder<select name="parent">${destinations(folder)}</select></label>`,'Import template');
   return true;
  }
  if(data.templateExport){
   const r=find(data.templateExport);if(r)form('Export template','export',r.id,`<p><strong>${esc(r.name)}</strong></p><p>Only the layout is exported, not filled-in answers, handwriting, recordings or links to saved records. Names, labels, option text and rule settings are included. Review them before sharing.</p>`,'Download JSON');
   return true;
  }
  if('templateSave'in data){const key=current();form('Save as Template','save',key,`<div class="custom-template-save-intro"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h11v13H9zM5 7H4v14h13v-1M12 7h5m-5 4h5"/></svg><div><strong>Keep the layout for next time</strong><p>Your filled-in answers stay in this form.</p></div></div>`+nameFields({name:entries()[`form:${key}:title`]||'My form'}),'Save template');return true;}
  if(data.templateUpdate){const r=find(data.templateUpdate);if(r)form('Update reusable template','update',r.id,`<p>This replaces the template layout with this sheet’s layout. Existing filled sheets remain unchanged.</p>${nameFields(r)}<label><input type="checkbox" name="confirmed" required> Replace the saved template</label>`);return true;}
  if('templateSaveSheet'in data){builder.requireDefinition(current());builder.finish(current());save();render();toast('Sheet saved. Check the notebook save status for backup progress.');return true;}
  if('templateFolder'in data){folder=data.templateFolder;query='';refreshResults();return true;}
  if('templateNewFolder'in data){form('New Folder','folder-new','',`<label>Folder name<input name="name" maxlength="120" required autofocus></label><label>Colour<input type="color" name="colour" value="${['#718b80','#8a7894','#a58351','#68889c'][folders().length%4]}"></label><label>Parent folder<select name="parent">${destinations(folder)}</select></label>`);return true;}
  for(const [field,kind,op] of [['templateFolderRename','folder','rename'],['templateFolderMove','folder','move'],['templateFolderDelete','folder','delete'],['templateRename','template','rename'],['templateMove','template','move'],['templateDelete','template','delete']]){
   if(!(field in data))continue;const r=find(data[field],kind);if(!r)return true;
   const operation=kind+'-'+op;
   if(operation==='template-delete'){
    if(blocked())throw Error('Reload the notebook before deleting this template.');
    form('Delete '+esc(r.name),operation,r.id,'<p>Delete this reusable layout? Forms already made from it stay in your notebook.</p>','Delete template');
    return true;
   }
   if(op==='delete')form('Delete '+r.name,operation,r.id,`<p>${kind==='folder'?'Delete this folder and its subfolders? Choose what happens to the templates inside.':'Delete this reusable template? Existing planning sheets are preserved.'}</p>${kind==='folder'?`<label>Templates<select name="contents"><option value="move">Move to another folder</option><option value="delete">Delete templates too</option></select></label><label>Move to<select name="parent">${destinations('',r.id)}</select></label>`:''}<label><input type="checkbox" name="confirmed" required> Confirm deletion</label>`);
   else if(op==='move')form('Move '+r.name,operation,r.id,`<label>Destination<select name="parent">${destinations(r.parent,kind==='folder'?r.id:'')}</select></label>`);
   else form('Rename '+r.name,operation,r.id,kind==='folder'?`<label>Name<input name="name" required maxlength="120" value="${esc(r.name)}"></label><label>Colour<input type="color" name="colour" value="${/^#[0-9a-f]{6}$/i.test(r.colour||'')?r.colour:'#718b80'}"></label>`:nameFields(r));return true;
  }
  if(data.templateDuplicate){const r=find(data.templateDuplicate);if(r){putRecord(entries(),{...r,id:id(),name:r.name+' copy'});save();render();}return true;}
  if(data.templateUse||data.templateEdit){const r=find(data.templateUse||data.templateEdit);if(r){const key=builder.create(r.name,{...clone(r.definition),presentation:'form'});if(data.templateEdit){entries()[`form:${key}:template-edit`]=r.id;entries()[`form:${key}:layout-edit`]='yes';save();render();toast('Editing a separate draft. Choose Update Template when ready.');}}return true;}
  return false;
 }
 function submit(formElement,data){
  if(formElement.id!=='template-library-form')return false;
  const op=formElement.dataset.operation,key=formElement.dataset.id;
  if(data.parent&&!find(data.parent,'folder'))throw Error('That folder no longer exists.');
  if(op==='export'){
   const record=find(key);if(!record)throw Error('Template no longer exists.');
   const json=exportTemplateFile(record),filename=record.name.replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,75)||'smart-form';
   download?.(filename+'.unbound-template.json',json,'application/json');
   closeModal();return true;
  }
  if(op==='import'){
   if(blocked())throw Error('Reload the notebook before importing.');
   const file=data.templateFile,identity=notebookIdentity(),submitButton=formElement.querySelector('[type=submit]');
   if(!file?.size||file.size>transferLimit||typeof file.text!=='function')throw Error('Choose a Smart Form template file no larger than 256 KB.');
   if(submitButton.disabled)return true;
   submitButton.disabled=true;
   file.text().then(raw=>{
    if(!formElement.isConnected||!formElement.closest('dialog')?.open)return;
    if(blocked()||notebookIdentity()!==identity)throw Error('The notebook changed before the import finished.');
    if(data.parent&&!find(data.parent,'folder'))throw Error('That folder no longer exists.');
    const record=importTemplateFile(raw),storage=entries(),recordId=id();
    if(Object.hasOwn(storage,prefix+recordId))throw Error('Could not create a new template. Please try again.');
    putRecord(storage,templateFromDefinition(recordId,record.name,record.description,record.definition,data.parent));
    if(save()===false){delete storage[prefix+recordId];throw Error('The new template could not be saved.');}
    folder=data.parent||'';query='';closeModal();render();toast('Template imported. No new sheet was created.');
   }).catch(error=>{const message=formElement.querySelector('#form-error');if(message)message.textContent=error.message;})
     .finally(()=>{submitButton.disabled=false;});
   return true;
  }
  if(op==='template-delete'){
   if(blocked())throw Error('Reload the notebook before deleting this template.');
   const storage=entries(),current=find(key);
   if(!current)throw Error('This template no longer exists.');
   const previous=storage[prefix+key];
   putRecord(storage,{...current,deleted:true});
   if(save({acceptRecoveryMirror:true,skipGoogleTaskSync:true})===false){
    storage[prefix+key]=previous;throw Error('The template could not be deleted. Reload and try again.');
   }
   closeModal();render();toast('Reusable template removed.');return true;
  }
  if(op==='save'){const definition={...builder.requireDefinition(key),presentation:'form'};putRecord(entries(),templateFromDefinition(id(),data.name,data.description,definition,data.parent));entries()[`form:${key}:custom-definition`]=JSON.stringify(definition);entries()[`form:${key}:layout-edit`]='no';}
  else if(op==='update'){if(!data.confirmed)throw Error('Confirm replacement.');const r=find(key);if(!r)throw Error('Template no longer exists.');putRecord(entries(),{...r,...data,definition:clone({...builder.requireDefinition(current()),title:data.name,presentation:'form'})});}
  else if(op==='folder-new')putRecord(entries(),{id:id(),name:data.name,parent:data.parent,colour:data.colour},'folder');
  else {const kind=op.startsWith('folder-')?'folder':'template',r=find(key,kind);if(!r)throw Error('Item no longer exists.');
   if(op.endsWith('-delete')){if(!data.confirmed)throw Error('Confirm deletion.');if(kind==='folder'){const descendants=folderDescendants(entries(),key);for(const t of templates())if(descendants.has(t.parent))putRecord(entries(),data.contents==='delete'?{...t,deleted:true}:{...t,parent:data.parent||''});for(const f of folders())if(descendants.has(f.id))putRecord(entries(),{...f,deleted:true},'folder');}else putRecord(entries(),{...r,deleted:true});}
   else if(op==='folder-move')moveFolder(entries(),key,data.parent);
   else putRecord(entries(),{...r,...data},kind);
  }
  if(op==='update')builder.finish(current());
  save();closeModal();if(op==='folder-new'){refreshResults();}else render();toast('Saved.');return true;
 }
 function refreshResults(){const root=document.querySelector('#my-template-results'),library=root?.closest('.my-template-library');if(!root||!library)return;const holder=document.createElement('div');holder.innerHTML=html();const next=holder.querySelector('.my-template-library');if(!next)return;const toolbar=library.querySelector('.planner-toolbar'),nextToolbar=next.querySelector('.planner-toolbar');if(toolbar&&nextToolbar)toolbar.replaceChildren(...nextToolbar.childNodes);const nextResults=next.querySelector('#my-template-results');if(nextResults)root.replaceChildren(...nextResults.childNodes);}
 function input(target){if(target.id!=='my-template-search')return;query=target.value;refreshResults();}
 return {html,handle,submit,input,reset:()=>{folder='';query='';}};
}
