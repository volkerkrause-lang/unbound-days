// Summaries are derived from confirmed responses in this account. No external
// service is involved, and written comments are reported, never interpreted.
export function summarizeSurvey(questions,rows){
 const items=questions.map((question,index)=>{
  const at=rows.map(row=>row.answers?.[index]);
  if(['text','short','date'].includes(question.kind)){
   const comments=at.filter(value=>typeof value==='string'&&value.trim());
   return {kind:question.kind,prompt:question.prompt,count:comments.length,comments};
  }
  if(question.kind==='number'){
   const values=at.filter(Number.isFinite);
   return {kind:'number',prompt:question.prompt,count:values.length,values,mean:values.length?values.reduce((a,b)=>a+b,0)/values.length:null};
  }
  const rating=question.kind==='rating',multi=question.kind==='multi';
  const labels=rating?['1','2','3','4','5']:question.options;
  const first=rating?1:0;
  const valid=value=>Number.isInteger(value)&&value>=first&&value<first+labels.length;
  const values=multi?at.filter(Array.isArray).map(row=>[...new Set(row.filter(valid))]).filter(row=>row.length):at.filter(valid);
  const count=values.length;
  const bins=labels.map((label,i)=>{
   const n=values.filter(value=>multi?value.includes(i+first):value===i+first).length;
   return {label,count:n,percent:count?Math.round(n/count*100):0};
  });
  const max=Math.max(...bins.map(b=>b.count),0);
  return {kind:question.kind,prompt:question.prompt,count,bins,top:max?bins.filter(b=>b.count===max):[],
   mean:rating&&count?values.reduce((a,b)=>a+b,0)/count:null};
 });
 return {responses:rows.length,questions:items.length,comments:items.reduce((n,q)=>n+(['text','short'].includes(q.kind)?q.comments.length:0),0),items};
}
