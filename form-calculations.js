import {projectDebt} from './debt-tracker.js';

// A form formula contains only an operation and references to stable field
// IDs. Never execute user-provided code or persist a second copy of a result.
export const FORMULA_OPERATIONS=Object.freeze({
 add:'Add',subtract:'Subtract',multiply:'Multiply',divide:'Divide',percentOf:'Percent of',
 daysBetween:'Days between dates',annual:'Monthly to annual',monthly:'Annual to monthly',
 monthsToSave:'Savings goal: months to reach',monthsToRepay:'Debt: months to repay'
});
const numericTypes=new Set(['number','currency','percentage']);
export const isNumericField=field=>numericTypes.has(field?.type)||['calculation','table-summary','reference-number'].includes(field?.type);
export const isDateField=field=>['date','deadline'].includes(field?.type);
const forecasts=new Set(['monthsToSave','monthsToRepay']);
export const formulaArity=op=>forecasts.has(op)?3:['annual','monthly'].includes(op)?1:2;
export const formulaParts=op=>['left','right','third'].slice(0,formulaArity(op));
export const acceptsFormulaOperand=(field,op,part='left')=>{
 if(op==='daysBetween')return isDateField(field);
 if(!isNumericField(field))return false;
 if(!forecasts.has(op))return true;
 if(op==='monthsToRepay'&&part==='third')return ['percentage','number','calculation','table-summary','reference-number'].includes(field.sourceType||field.type);
 return (field.sourceType||field.type)!=='percentage';
};
export const forecastAssumptions=op=>op==='monthsToSave'?'Estimated months. Assumes fixed monthly contributions, with no interest. Use one currency.':op==='monthsToRepay'?'Estimated months. Assumes monthly payments and a fixed annual rate, with no fees or new borrowing. Use one currency.':'';


const errors={
 missing:'Choose two fields.',removed:'A selected field was removed.',empty:'Fill in the source fields.',
 invalid:'Enter a valid number.',date:'Enter a valid date.',type:'Choose fields that match this operation.',cycle:'These calculations refer to each other.',
 zero:'Cannot divide by zero.',range:'Result is outside the supported range.',
 currency:'Use amount fields in the same currency.',
 forecastNegative:'Use zero or positive amounts for this estimate.',
 forecastPayment:'Enter a monthly contribution or repayment greater than zero.',
 forecastRate:'Use an annual interest rate between 0% and 100%.',
 forecastInterest:'The payment does not cover the estimated interest.',
 forecastLong:'This payoff is beyond the supported estimate range.',
 depth:'This chain of calculations is too long.',operation:'Choose a supported operation.'
};
const invalid=code=>({ok:false,code,message:errors[code]});
const valid=value=>({ok:true,value});
export function readFormNumber(raw){
 if(raw==null||typeof raw==='string'&&!raw.trim())return invalid('empty');
 if(typeof raw!=='number'&&!(typeof raw==='string'&&/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(raw.trim())))return invalid('invalid');
 const value=Number(raw);return Number.isFinite(value)?valid(value):invalid('range');
}
export function readFormDate(raw){
 if(raw==null||raw==='')return invalid('empty');
 if(typeof raw!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(raw))return invalid('date');
 const date=new Date(raw+'T00:00:00.000Z'),time=date.getTime();
 return Number.isFinite(time)&&date.toISOString().slice(0,10)===raw?valid(time/86400000):invalid('date');
}
function forecastResult(op,inputs,sourceFields){
 const amounts=op==='monthsToSave'?inputs:inputs.slice(0,2);
 if(amounts.some(value=>value<0))return invalid('forecastNegative');
 const currencies=new Set(sourceFields.slice(0,amounts.length).filter(f=>(f.sourceType||f.type)==='currency').map(f=>f.unit||'GBP'));
 if(currencies.size>1)return invalid('currency');
 const minor=amounts.map(value=>Math.round(value*100));
 if(minor.some(value=>!Number.isSafeInteger(value)))return invalid('range');
 const [balance,targetOrPayment,contribution]=minor;
 if(op==='monthsToSave'){
  if(balance>=targetOrPayment)return valid(0);
  return contribution>0?valid(Math.ceil((targetOrPayment-balance)/contribution)):invalid('forecastPayment');
 }
 const annualRate=inputs[2]??0;
 if(annualRate<0||annualRate>100)return invalid('forecastRate');
 if(balance===0)return valid(0);
 if(targetOrPayment<=0)return invalid('forecastPayment');
 if(targetOrPayment<=Math.round(balance*annualRate/1200))return invalid('forecastInterest');
 const forecast=projectDebt({currentBalance:balance,repaymentAmount:targetOrPayment,annualRate,frequency:'Monthly'},{asOf:new Date(2000,0,1,12)});
 return forecast.repaymentCount==null?invalid('forecastLong'):valid(forecast.repaymentCount);
}
export function calculateFormResults(fields,readValue){
 const values=new Map(),visiting=new Set(),lookup=new Map(fields.filter(field=>isNumericField(field)||isDateField(field)).map(field=>[field.id,field]));
 function resolve(id,depth=0){
  if(!id)return invalid('missing');
  if(depth>=128)return invalid('depth');
  if(values.has(id))return values.get(id);
  if(visiting.has(id))return invalid('cycle');
  const field=lookup.get(id);
  if(!field)return invalid('removed');
  if(field.type!=='calculation'){
   const answer=['table-summary','reference-number'].includes(field.type)?field.read():isDateField(field)?readFormDate(readValue(id)):readFormNumber(readValue(id));values.set(id,answer);return answer;
  }
  const formula=field.formula||{},op=formula.op||'add';
  if(!Object.hasOwn(FORMULA_OPERATIONS,op))return invalid('operation');
  const parts=formulaParts(op),references=parts.map(part=>formula[part]||'');
  const chosen=references.filter(Boolean),sourceFields=chosen.map(input=>lookup.get(input));
  if(parts.some((part,i)=>!references[i]&&!(op==='monthsToRepay'&&part==='third')))return parts.length===1?{ok:false,code:'missing',message:'Choose a source field.'}:op==='monthsToSave'?{ok:false,code:'missing',message:'Choose saved amount, target and monthly contribution.'}:invalid('missing');
  if(sourceFields.some(field=>!field))return invalid('removed');
  if(parts.some((part,i)=>references[i]&&!acceptsFormulaOperand(lookup.get(references[i]),op,part)))return invalid('type');
  visiting.add(id);
  const operands=references.map(ref=>ref?resolve(ref,depth+1):valid(0));
  visiting.delete(id);
  let result;
  if(operands.some(answer=>!answer.ok))result=operands.find(answer=>answer.code==='cycle')||operands.find(answer=>!answer.ok);
  else if(forecasts.has(op))result=forecastResult(op,operands.map(answer=>answer.value),sourceFields);
  else{
   const a=operands[0].value,b=operands[1]?.value;
   if(op==='divide'&&b===0)result=invalid('zero');
   else{
    const value=op==='add'?a+b:op==='subtract'?a-b:op==='multiply'?a*b:op==='divide'?a/b:op==='daysBetween'?b-a:op==='annual'?a*12:op==='monthly'?a/12:(a/100)*b;
    result=Number.isFinite(value)?valid(Object.is(value,-0)?0:value):invalid('range');
   }
  }
  // A depth limit only applies to the current path, not to shorter paths.
  if(result.code!=='depth')values.set(id,result);
  return result;
 }
 return new Map(fields.filter(f=>f.type==='calculation').map(f=>[f.id,resolve(f.id)]));
}
const format=new Intl.NumberFormat('en-GB',{maximumSignificantDigits:12});
export const displayFormCalculation=result=>!result?'Choose two fields.':result.ok?format.format(result.value):result.message;
