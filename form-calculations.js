// A form formula contains only an operation and references to stable field
// IDs. Never execute user-provided code or persist a second copy of a result.
export const FORMULA_OPERATIONS=Object.freeze({
 add:'Add',subtract:'Subtract',multiply:'Multiply',divide:'Divide',percentOf:'Percent of'
});
const numericTypes=new Set(['number','currency','percentage']);
export const isNumericField=field=>numericTypes.has(field?.type)||field?.type==='calculation';
const errors={
 missing:'Choose two fields.',removed:'A selected field was removed.',empty:'Fill in the source fields.',
 invalid:'Enter a valid number.',cycle:'These calculations refer to each other.',
 zero:'Cannot divide by zero.',range:'Result is outside the supported range.',
 depth:'This chain of calculations is too long.',operation:'Choose a supported operation.'
};
const invalid=code=>({ok:false,code,message:errors[code]});
const valid=value=>({ok:true,value});
export function readFormNumber(raw){
 if(raw==null||typeof raw==='string'&&!raw.trim())return invalid('empty');
 if(typeof raw!=='number'&&!(typeof raw==='string'&&/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(raw.trim())))return invalid('invalid');
 const value=Number(raw);return Number.isFinite(value)?valid(value):invalid('range');
}
export function calculateFormResults(fields,readValue){
 const values=new Map(),visiting=new Set(),lookup=new Map(fields.filter(isNumericField).map(field=>[field.id,field]));
 function resolve(id,depth=0){
  if(!id)return invalid('missing');
  if(depth>=128)return invalid('depth');
  if(values.has(id))return values.get(id);
  if(visiting.has(id))return invalid('cycle');
  const field=lookup.get(id);
  if(!field)return invalid('removed');
  if(field.type!=='calculation'){
   const answer=readFormNumber(readValue(id));values.set(id,answer);return answer;
  }
  const {op='add',left='',right=''}=field.formula||{};
  if(!Object.hasOwn(FORMULA_OPERATIONS,op))return invalid('operation');
  if(!left||!right)return invalid('missing');
  visiting.add(id);
  const lhs=resolve(left,depth+1),rhs=resolve(right,depth+1);
  visiting.delete(id);
  let result;
  if(!lhs.ok||!rhs.ok){
   result=[lhs,rhs].find(r=>r.code==='cycle')||(!lhs.ok?lhs:rhs);
  }else{
   const a=lhs.value,b=rhs.value;
   if(op==='divide'&&b===0)result=invalid('zero');
   else{
    const value=op==='add'?a+b:op==='subtract'?a-b:op==='multiply'?a*b:op==='divide'?a/b:(a/100)*b;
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
