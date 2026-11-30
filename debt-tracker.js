const FREQUENCY_PERIODS={Weekly:52,Fortnightly:26,'Every four weeks':13,Monthly:12,Quarterly:4,'Every six months':2,Annually:1};

export function monthlyRepayment(amount,frequency='Monthly'){
 const periods=FREQUENCY_PERIODS[frequency]||12;
 return Math.round(Number(amount||0)*periods/12);
}

function addPeriod(date,frequency){
 const result=new Date(date),day=result.getDate();
 if(frequency==='Weekly')result.setDate(result.getDate()+7);
 else if(frequency==='Fortnightly')result.setDate(result.getDate()+14);
 else if(frequency==='Every four weeks')result.setDate(result.getDate()+28);
 else {const months={Quarterly:3,'Every six months':6,Annually:12}[frequency]||1;result.setDate(1);result.setMonth(result.getMonth()+months);result.setDate(Math.min(day,new Date(result.getFullYear(),result.getMonth()+1,0).getDate()));}
 return result;
}

function dateValue(value,fallback=new Date()){
 const date=value?new Date(value+'T12:00:00'):new Date(fallback);
 return Number.isNaN(date.getTime())?new Date(fallback):date;
}

/** Nominal APR is applied as APR / payments-per-year; interest rounds to a penny per period. */
export function projectDebt(debt,{extraPerPayment=0,oneOff=0,frequency=debt?.frequency||'Monthly',repayment=debt?.repaymentAmount,asOf=new Date()}={}){
 let balance=Math.max(0,Math.round(Number(debt?.currentBalance||0))),interest=0,repayments=0;
 const principal=balance,amount=Math.max(0,Math.round(Number(repayment??debt?.repaymentAmount??0))),extra=Math.max(0,Math.round(Number(extraPerPayment||0)));
 const periods=FREQUENCY_PERIODS[frequency]||12,rate=Math.max(0,Number(debt?.annualRate||0))/100/periods;
 const hasNext=!!debt?.nextPaymentDate,asOfDate=dateValue(null,asOf),recordedAt=dateValue(debt?.balanceDate,asOfDate),start=hasNext?dateValue(debt.nextPaymentDate,asOfDate):(recordedAt>asOfDate?recordedAt:asOfDate),rows=[];
 let lump=Math.min(balance,Math.max(0,Math.round(Number(oneOff||0))));
 if(lump){balance-=lump;rows.push({date:start,balance,interest:0,payment:lump,oneOff:true});}
 const initialBalanceAfterLump=balance;
 let warning='';
 if(balance>0&&amount+extra===0)warning='Add a regular repayment to estimate when this debt will be cleared.';
 let paymentDate=hasNext?start:addPeriod(start,frequency);
 for(let n=0;balance>0&&n<2400;n++){
  const accrued=Math.round(balance*rate);
  if(amount+extra<=accrued){warning='This repayment does not cover the estimated interest, so the balance will not fall.';break;}
  balance+=accrued;interest+=accrued;
  const payment=Math.min(balance,amount+extra);
  balance=Math.max(0,balance-payment);repayments++;
  rows.push({date:paymentDate,balance,interest:accrued,payment});paymentDate=addPeriod(paymentDate,frequency);
 }
 if(balance>0&&!warning)warning='The repayment estimate exceeds the supported projection period.';
 const completed=balance===0&&principal>0;
 const completionDate=completed?rows.at(-1)?.date||start:null;
 const original=Math.max(0,Number(debt?.originalBalance||0));
 return {principal,oneOff:lump,initialBalanceAfterLump,remainingBalance:balance,repaymentCount:completed?repayments:null,completionDate,totalInterest:interest,totalPaid:rows.reduce((n,row)=>n+row.payment,0),finalPayment:completed?rows.at(-1)?.payment||lump:0,progress:original>0?Math.max(0,Math.min(100,Math.round((1-balance/original)*100))):null,monthlyRepayment:monthlyRepayment(amount+extra,frequency),warning,rows};
}

export function debtOverview(debts,asOf=new Date()){
 const active=(debts||[]).filter(debt=>debt.status!=='settled'&&debt.status!=='deleted');
 const projects=active.map(debt=>{const plan=debt.repaymentPlan;return {debt,projection:plan?projectDebt(debt,{asOf,repayment:plan.repaymentAmount,extraPerPayment:plan.extraPerPayment,oneOff:plan.oneOffPayment,frequency:plan.frequency}):projectDebt(debt,{asOf})};});
 const complete=projects.filter(x=>x.projection.completionDate).sort((a,b)=>a.projection.completionDate-b.projection.completionDate);
 return {debts:active,projects,totalOutstanding:projects.reduce((n,x)=>n+Math.max(0,Number(x.debt.currentBalance||0)),0),monthlyRepayments:projects.reduce((n,x)=>n+x.projection.monthlyRepayment,0),debtFreeDate:complete.length===projects.length&&complete.length?complete.at(-1).projection.completionDate:null,monthlyReleased:projects.filter(x=>x.projection.completionDate).reduce((n,x)=>n+x.projection.monthlyRepayment,0)};
}

export function repaymentTimeline(debts,asOf=new Date()){
 const events=debtOverview(debts,asOf).projects.filter(x=>x.projection.completionDate).map(({debt,projection})=>({id:debt.id,name:debt.name,date:projection.completionDate,monthlyReleased:projection.monthlyRepayment,finalPayment:projection.finalPayment})).sort((a,b)=>a.date-b.date);
 let released=0;
 return events.map(event=>{released+=event.monthlyReleased;return {...event,totalMonthlyReleased:released};});
}
