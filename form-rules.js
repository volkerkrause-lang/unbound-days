import {readFormNumber,readFormDate} from './form-calculations.js?v=0.1.2';

export const RULE_ACTIONS={show:'Show this component',hide:'Hide this component',highlight:'Highlight this component'};
const checkbox={checked:'is checked',unchecked:'is not checked'};
const numbers={above:'is greater than',below:'is less than',equal:'is equal to'};
const choices={choice:'is'};
const dates={overdue:'is before today'};
export function ruleConditions(field){
 if(field?.type==='checkbox')return checkbox;
 if(['number','currency','percentage','slider'].includes(field?.type))return numbers;
 if(['status','dropdown'].includes(field?.type))return choices;
 if(['date','deadline'].includes(field?.type))return dates;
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
 else if(rule.condition==='choice'){
  if(!source.items?.some(item=>item.id===rule.compare))return '';
  matches=value===rule.compare;
 }else if(rule.condition==='overdue'){
  const date=readFormDate(value),now=readFormDate(todayISO(today));
  if(!date.ok||!now.ok)return '';
  matches=date.value<now.value;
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
 const operand=rule.condition==='choice'?source.items?.find(item=>item.id===rule.compare)?.label:['above','below','equal'].includes(rule.condition)?rule.compare:null;
 if((rule.condition==='choice'||['above','below','equal'].includes(rule.condition))&&(operand==null||operand===''))return 'Choose a comparison value.';
 return `If ${source.title||'this answer'} ${condition}${operand!=null?' '+operand:''}, ${action.toLowerCase()}.`;
}
export function ruleEditor({component,fields,esc}){
 const sources=fields.filter(field=>field.id!==component.id&&ruleConditions(field));
 if(!sources.length&&!component.rule)return '';
 const rule=component.rule||{},source=sources.find(field=>field.id===rule.source);
 const conditions=ruleConditions(source)||{};
 const attrs=part=>`data-custom-rule="${component.id}" data-rule-part="${part}"`;
 const select=(obj,current,blank)=>`<option value="">${blank}</option>${Object.entries(obj).map(([value,label])=>`<option value="${esc(value)}" ${current===value?'selected':''}>${esc(label)}</option>`).join('')}`;
 let comparison='';
 if(rule.condition==='choice'&&source)comparison=`<label>Option<select aria-label="Rule comparison" ${attrs('compare')}>${select(Object.fromEntries((source.items||[]).map(item=>[item.id,item.label])),rule.compare,'Choose an option')}</select></label>`;
 if(['above','below','equal'].includes(rule.condition))comparison=`<label>Value<input type="number" step="any" aria-label="Rule comparison" ${attrs('compare')} value="${esc(rule.compare||'')}"></label>`;
 return `<details class="custom-rule-editor"><summary>Conditional rule${rule.action?' · configured':''}</summary>
 <p><strong>When</strong> answers change</p><div class="custom-rule-controls">
 <label>If this answer<select aria-label="Rule source" ${attrs('source')}>${select(Object.fromEntries(sources.map(field=>[field.id,field.title||'Untitled field'])),rule.source,'Choose a field')}</select></label>
 <label>Condition<select aria-label="Rule condition" ${attrs('condition')}>${select(conditions,rule.condition,'Choose a condition')}</select></label>${comparison}
 <label>Then<select aria-label="Rule action" ${attrs('action')}>${select(RULE_ACTIONS,rule.action,'Always show normally')}</select></label></div>
 <p class="custom-rule-description">${esc(describeRule(rule,source))}</p></details>`;
}
