import {projectDebt} from './debt-tracker.js?v=0.4.397';

// A form formula contains only an operation and references to stable field
// IDs. Never execute user-provided code or persist a second copy of a result.
export const FORMULA_OPERATIONS=Object.freeze({
 add:'Add',subtract:'Subtract',multiply:'Multiply',divide:'Divide',percentOf:'Percent of',
 daysBetween:'Days between dates',annual:'Monthly to annual',monthly:'Annual to monthly',
 monthsToSave:'Savings goal: months to reach',monthsToRepay:'Debt: months to repay',ifGreater:'If greater than',sum:'Total selected fields',average:'Average selected fields',min:'Minimum of selected fields',max:'Maximum of selected fields',count:'Count filled numbers'
});
const numericTypes=new Set(['number','currency','percentage']);
export const isNumericField=field=>numericTypes.has(field?.type)||['calculation','table-summary','reference-number','reference-budget'].includes(field?.type);
export const isDateField=field=>['date','deadline'].includes(field?.type);
export const SUMMARY_FIELD_LIMIT=20;
const summaries=new Set(['sum','average','min','max','count']);
export const isSummaryFormula=op=>summaries.has(op);
export function formulaSources(raw){
 if(!Array.isArray(raw))return [];
 return [...new Set(raw.slice(0,SUMMARY_FIELD_LIMIT).filter(id=>typeof id==='string'&&id.length>0&&id.length<=255))];
}
const forecasts=new Set(['monthsToSave','monthsToRepay']);
export const formulaArity=op=>isSummaryFormula(op)?0:op==='ifGreater'?4:forecasts.has(op)?3:['annual','monthly'].includes(op)?1:2;
export const formulaParts=op=>['left','right','third','fourth'].slice(0,formulaArity(op));
export const acceptsFormulaOperand=(field,op,part='left')=>{
 if(op==='daysBetween')return isDateField(field);
 if(!isNumericField(field))return false;
 if(!forecasts.has(op))return true;
 if(op==='monthsToRepay'&&part==='third')return ['percentage','number','calculation','table-summary','reference-number'].includes(field.sourceType||field.type);
 return (field.sourceType||field.type)!=='percentage';
};
export const forecastAssumptions=op=>op==='monthsToSave'?'Estimated months. Assumes fixed monthly contributions, with no interest. Use one currency.':op==='monthsToRepay'?'Estimated months. Assumes monthly payments and a fixed annual rate, with no fees or new borrowing. Use one currency.':'';


const errors={
 comparison:'Choose two fields to compare.',branch:'Choose a field for this outcome.',
 summary:'Choose the fields to summarise.',missing:'Choose two fields.',removed:'A selected field was removed.',empty:'Fill in the source fields.',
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
export function calculateFormResults(fields,readValue,{only}={}){
 const values=new Map(),visiting=new Set(),lookup=new Map(fields.filter(field=>isNumericField(field)||isDateField(field)).map(field=>[field.id,field]));
 const currencyOf=field=>(field?.sourceType||field?.type)==='currency'?field.unit||'GBP':'';
 const differentCurrencies=(a,b)=>!!(currencyOf(a)&&currencyOf(b)&&currencyOf(a)!==currencyOf(b));
 function conditional(formula,depth){
  if(!formula.left||!formula.right)return invalid('comparison');
  const left=lookup.get(formula.left),right=lookup.get(formula.right);
  if(!left||!right)return invalid('removed');
  if(!isNumericField(left)||!isNumericField(right))return invalid('type');
  if(differentCurrencies(left,right)||differentCurrencies(lookup.get(formula.third),lookup.get(formula.fourth)))return invalid('currency');
  const one=resolve(formula.left,depth+1),two=resolve(formula.right,depth+1);
  const invalidInput=[one,two].find(value=>value.code==='cycle')||[one,two].find(value=>!value.ok);
  if(invalidInput)return invalidInput;
  const branch=one.value>two.value?formula.third:formula.fourth;
  if(!branch)return invalid('branch');
  const field=lookup.get(branch);
  if(!field)return invalid('removed');
  if(!isNumericField(field))return invalid('type');
  return resolve(branch,depth+1);
 }

 function summary(formula,depth){
  const references=formulaSources(formula.sources);
  if(!references.length)return invalid('summary');
  const fields=references.map(id=>lookup.get(id));
  if(fields.some(field=>!field))return invalid('removed');
  if(fields.some(field=>!isNumericField(field)))return invalid('type');
  if(formula.op!=='count'&&new Set(fields.map(currencyOf).filter(Boolean)).size>1)return invalid('currency');
  const values=references.map(ref=>resolve(ref,depth+1)).filter(value=>value.code!=='empty');
  const missing=values.find(value=>value.code==='cycle')||values.find(value=>!value.ok);
  if(missing)return missing;
  if(formula.op==='count')return valid(values.length);
  if(!values.length)return invalid('empty');
  const numbers=values.map(value=>value.value);
  let result;
  if(formula.op==='min'||formula.op==='max')result=formula.op==='min'?Math.min(...numbers):Math.max(...numbers);
  else if(formula.op==='average'){
   const scale=Math.max(1,...numbers.map(Math.abs));
   result=Math.max(-1,Math.min(1,numbers.reduce((total,n)=>total+n/scale,0)/numbers.length))*scale;
  }else result=numbers.reduce((a,b)=>a+b,0);
  return Number.isFinite(result)?valid(Object.is(result,-0)?0:result):invalid('range');
 }

 function resolve(id,depth=0){
  if(!id)return invalid('missing');
  if(depth>=128)return invalid('depth');
  if(values.has(id))return values.get(id);
  if(visiting.has(id))return invalid('cycle');
  const field=lookup.get(id);
  if(!field)return invalid('removed');
  if(field.type!=='calculation'){
   const answer=['table-summary','reference-number','reference-budget'].includes(field.type)?(field.read?.()??invalid('empty')):isDateField(field)?readFormDate(readValue(id)):readFormNumber(readValue(id));values.set(id,answer);return answer;
  }
  const formula=field.formula||{},op=formula.op||'add';
  if(!Object.hasOwn(FORMULA_OPERATIONS,op))return invalid('operation');
  if(op==='ifGreater'||isSummaryFormula(op)){
   visiting.add(id);
   let result;try{result=isSummaryFormula(op)?summary(formula,depth):conditional(formula,depth);}finally{visiting.delete(id);}
   if(result.code!=='depth')values.set(id,result);
   return result;
  }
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
 return new Map(fields.filter(f=>f.type==='calculation'&&(!only||only===f.id)).map(f=>[f.id,resolve(f.id)]));
}
const format=new Intl.NumberFormat('en-GB',{maximumSignificantDigits:12});
export const displayFormCalculation=result=>!result?'Choose two fields.':result.ok?format.format(result.value):result.message;
