import {readFormNumber,readFormDate} from './form-calculations.js?v=0.4.292';

export const RULE_ACTIONS={show:'Show this component',hide:'Hide this component',highlight:'Highlight this component'};
const checkbox={checked:'is checked',unchecked:'is not checked'};
const numbers={above:'is greater than',below:'is less than',equal:'is equal to'};
const choices={choice:'is'};
const multiChoices={selected:'is selected',notSelected:'is not selected'};
const isMultiChoiceCondition=condition=>Object.hasOwn(multiChoices,condition);
const dates={overdue:'is before today',withinDays:'is due within (days)'};
const milestones={overdue:'is overdue and incomplete',withinDays:'is incomplete and due within (days)',completed:'is complete',incomplete:'is not complete'};
const goals={goalReached:'has reached its target',goalBelow:'is below its target'};
export function goalTrackerProgress(currentRaw,targetRaw){
 const target=readFormNumber(targetRaw),current=readFormNumber(currentRaw);
 if(!target.ok||target.value<=0)return {message:target.code==='empty'?'Set a target to see your progress.':'Enter a target greater than zero.'};
 if(!current.ok&&current.code!=='empty'||current.ok&&current.value<0)return {message:'Enter an amount of zero or more.'};
 const value=current.ok?current.value:0,complete=value>=target.value;
 const percent=complete?100:Math.min(99,Math.round(value/target.value*100));
 return {percent,remaining:complete?0:target.value-value,complete};
}
export function readRuleDayWindow(raw){
 const value=readFormNumber(raw);
 return value.ok&&Number.isInteger(value.value)&&value.value>=0&&value.value<=3650?value.value:null;
}
export const isDateRule=rule=>['overdue','withinDays'].includes(rule?.condition);
export function ruleConditions(field){
 if(field?.type==='checkbox')return checkbox;
 if(['number','currency','percentage','slider'].includes(field?.type))return numbers;
 if(field?.type==='multiple-choice')return multiChoices;
 if(['status','dropdown'].includes(field?.type))return choices;
 if(['date','deadline'].includes(field?.type))return dates;
 if(field?.type==='milestone')return milestones;
 if(field?.type==='goal-tracker')return goals;
 return null;
}
export const canTrackProgress=field=>['checkbox','checklist'].includes(field?.type);

function todayISO(today){
 const pad=n=>String(n).padStart(2,'0');
 return `${today.getFullYear()}-${pad(today.getMonth()+1)}-${pad(today.getDate())}`;
}
export function evaluateRule(target,components,answer,today=new Date()){
 const rule=target.rule;
 if(!rule?.source||rule.source===target.id||!Object.hasOwn(RULE_ACTIONS,rule.action))return '';
 const source=components.find(c=>c.id===rule.source),conditions=ruleConditions(source);
 if(!conditions||!Object.hasOwn(conditions,rule.condition))return '';
 const value=answer(source.id);let matches=false;
 if(rule.condition==='checked'||rule.condition==='unchecked')matches=(value==='yes')===(rule.condition==='checked');
 else if(isMultiChoiceCondition(rule.condition)){
  if(!source.items?.some(item=>item.id===rule.compare))return '';
  matches=(answer(source.id,'value:choice:'+rule.compare)==='yes')===(rule.condition==='selected');
 }else if(rule.condition==='choice'){
  if(!source.items?.some(item=>item.id===rule.compare))return '';
  matches=value===rule.compare;
 }else if(['completed','incomplete'].includes(rule.condition)){
  matches=(answer(source.id,'done')==='yes')===(rule.condition==='completed');
 }else if(source.type==='goal-tracker'){
  const goal=goalTrackerProgress(answer(source.id,'goal-current'),answer(source.id,'goal-target'));
  if(goal.message)return '';
  matches=(rule.condition==='goalReached')===goal.complete;
 }else if(isDateRule(rule)){
  const date=readFormDate(value),now=readFormDate(todayISO(today));
  if(!date.ok||!now.ok)return '';
  const days=date.value-now.value;
  if(rule.condition==='withinDays'){
   const limit=readRuleDayWindow(rule.compare);if(limit===null)return '';
   matches=days>=0&&days<=limit;
  }else matches=days<0;
  if(source.type==='milestone'&&answer(source.id,'done')==='yes')matches=false;
 }else{
  const threshold=readFormNumber(rule.compare),number=readFormNumber(value);
  if(!threshold.ok||!number.ok)return '';
  matches=rule.condition==='above'?number.value>threshold.value:rule.condition==='below'?number.value<threshold.value:number.value===threshold.value;
 }
 if(rule.action==='show')return matches?'':'hidden';
 if(rule.action==='hide')return matches?'hidden':'';
 return matches?'highlight':'';
}
export function progressFor(component,components,answer){
 const source=components.find(field=>field.id===component.progressSource);
 if(!canTrackProgress(source))return null;
 if(source.type==='checkbox')return answer(source.id)==='yes'?100:0;
 const items=source.items||[];
 return items.length?Math.round(100*items.filter(item=>answer(source.id,'checked-'+item.id)==='yes').length/items.length):0;
}
export function describeRule(rule,source){
 const options=ruleConditions(source)||{},condition=Object.hasOwn(options,rule?.condition)?options[rule.condition]:'',action=Object.hasOwn(RULE_ACTIONS,rule?.action)?RULE_ACTIONS[rule.action]:'';
 if(!condition||!action)return 'Choose an answer, a condition and an action.';
 if(isMultiChoiceCondition(rule.condition)){
  const index=(source.items||[]).findIndex(item=>item.id===rule.compare);
  if(index<0)return 'Choose an option.';
  const label=source.items[index].label||`Option ${index+1}`;
  return `If “${label}” ${condition} in ${source.title||'this field'}, ${action.toLowerCase()}.`;
 }
 if(rule.condition==='withinDays'){
  const days=readRuleDayWindow(rule.compare);
  if(days===null)return 'Enter a whole number from 0 to 3650.';
  const window=days===0?'is due today':`is due today or within the next ${days} day${days===1?'':'s'}`;
  return `If ${source.title||'this date'} ${source.type==='milestone'?'is incomplete and ':''}${window}, ${action.toLowerCase()}.`;
 }
 const operand=rule.condition==='choice'?source.items?.find(item=>item.id===rule.compare)?.label:['above','below','equal'].includes(rule.condition)?rule.compare:null;
 if((rule.condition==='choice'||['above','below','equal'].includes(rule.condition))&&(operand==null||operand===''))return 'Choose a comparison value.';
 return `If ${source.title||'this answer'} ${condition}${operand!=null?' '+operand:''}, ${action.toLowerCase()}.`;
}
export function ruleEditor({component,fields,esc}){
 const sources=fields.filter(field=>field.id!==component.id&&ruleConditions(field));
 if(!sources.length&&!component.rule)return '';
 const rule=component.rule||{},source=sources.find(field=>field.id===rule.source);
 const conditions=ruleConditions(source)||{},multiple=source?.type==='multiple-choice';
 const attrs=part=>`data-custom-rule="${component.id}" data-rule-part="${part}"`;
 const select=(obj,current,blank)=>`<option value="">${blank}</option>${Object.entries(obj).map(([value,label])=>`<option value="${esc(value)}" ${current===value?'selected':''}>${esc(label)}</option>`).join('')}`;
 let comparison='';
 if(multiple||rule.condition==='choice'&&source)comparison=`<label>Option<select aria-label="Rule comparison" ${attrs('compare')}>${select(Object.fromEntries((source.items||[]).map((item,i)=>[item.id,item.label||`Option ${i+1}`])),rule.compare,'Choose an option')}</select></label>`;
 if(rule.condition==='withinDays')comparison=`<label>Days ahead<input type="number" min="0" max="3650" step="1" aria-label="Days ahead" ${attrs('compare')} value="${esc(rule.compare??'')}"></label>`;
 if(['above','below','equal'].includes(rule.condition))comparison=`<label>Value<input type="number" step="any" aria-label="Rule comparison" ${attrs('compare')} value="${esc(rule.compare||'')}"></label>`;
 const targets=fields.filter(field=>field.id===component.id||field.id!==source?.id&&(!field.rule||!Object.values(field.rule).some(Boolean)));
 const configured=Boolean(source&&Object.hasOwn(conditions,rule.condition)&&Object.hasOwn(RULE_ACTIONS,rule.action)&&(!multiple||source.items?.some(item=>item.id===rule.compare)));
 const detail=describeRule(rule,source);
 return `<details class="custom-rule-editor"><summary><span class="custom-rule-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 4h8v5H5zM11 15h8v5h-8zM9 9v4h6v2"/></svg></span><span>Conditional behaviour</span><small>${configured?'Rule set':'Optional'}</small></summary>
 <div class="custom-rule-panel">
 <p class="custom-rule-help">Use another answer to show, hide or highlight this field. For example, tick “Needs follow-up” to show “Follow-up notes”.</p>
 <div class="custom-rule-controls">
 <label><span><b>If</b> another field</span><select aria-label="Rule source" ${attrs('source')}>${select(Object.fromEntries(sources.map(field=>[field.id,field.title||'Untitled field'])),rule.source,'Choose a field')}</select></label>
 ${multiple?comparison:''}<label><span>Matches this condition</span><select aria-label="Rule condition" ${attrs('condition')} ${source?'':'disabled'}>${select(conditions,rule.condition,'Choose a condition')}</select></label>${multiple?'':comparison}
 <label><span><b>Then</b> affect this field</span><select aria-label="Rule target" ${attrs('target')} ${source?'':'disabled'}>${targets.map(field=>`<option value="${esc(field.id)}" ${component.id===field.id?'selected':''}>${esc(field.title||'Untitled field')}</option>`).join('')}</select></label>
 <label><span>Action</span><select aria-label="Rule action" ${attrs('action')} ${source&&rule.condition||rule.action?'':'disabled'}>${select(RULE_ACTIONS,rule.action,'Show normally (no rule)')}</select></label></div>
 <div class="custom-rule-readback"><span>Rule preview</span><p class="custom-rule-description" role="status">${esc(!rule.action&&source&&rule.condition?'Choose what happens to this field.':detail)}</p></div>
 </div></details>`;
}
