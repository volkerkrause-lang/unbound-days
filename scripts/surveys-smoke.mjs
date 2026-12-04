// Isolated end-to-end browser fixture; real SQL permissions are covered in tests/surveys.test.mjs.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const origin=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173').origin;
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage'],...(process.env.UNBOUND_TEST_PROXY?{proxy:{server:process.env.UNBOUND_TEST_PROXY}}:{})});
const id='eac476b2-0e12-4115-a2b9-8440c4418447';
const user={id:'00000000-0000-4000-8000-000000000042',email:'survey-owner@example.test',aud:'authenticated',app_metadata:{provider:'email',providers:['email']},user_metadata:{}};
const session={access_token:'synthetic.access.token',refresh_token:'synthetic-refresh',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user};
let survey=null,answers=[],publicAccountRequests=0;
async function page(owner){
 const ctx=await browser.newContext({viewport:owner?{width:1440,height:900}:{width:390,height:844},hasTouch:!owner,serviceWorkers:'block',ignoreHTTPSErrors:!!process.env.UNBOUND_TEST_PROXY});
 if(owner)await ctx.addInitScript(session=>localStorage.setItem('sb-msgitgnzgfrsaxgklohy-auth-token',JSON.stringify(session)),session);
 await ctx.route('https://msgitgnzgfrsaxgklohy.supabase.co/**',async route=>{
  const req=route.request(),path=new URL(req.url()).pathname;
  const send=(data,status=200)=>route.fulfill({status,contentType:'application/json',headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'},body:JSON.stringify(data)});
  if(!owner&&(req.headers().authorization||path.startsWith('/auth/')))publicAccountRequests++;
  if(path==='/auth/v1/user'&&owner)return send(user);
  if(path==='/rest/v1/surveys'&&owner)return send(req.headers().accept?.includes('object+json')?survey:survey?[survey]:[]);
  if(path==='/rest/v1/survey_answers'&&owner)return send(answers);
  if(path==='/rest/v1/rpc/create_survey'&&owner){
   const p=req.postDataJSON();survey={id,title:p.p_title,intro:p.p_intro,questions:p.p_questions,open:true,responses:0};return send(id);
  }
  if(path==='/rest/v1/rpc/read_shared_survey')return send(survey?.open?{title:survey.title,intro:survey.intro,questions:survey.questions}:null);
  if(path==='/rest/v1/rpc/submit_survey'&&survey?.open){
   answers.push({answers:req.postDataJSON().p_answers});survey.responses=answers.length;return send(true);
  }
  if(path==='/rest/v1/rpc/close_survey'&&owner){survey.open=false;return send(true);}
  return send({message:'unexpected endpoint'},404);
 });
 return ctx.newPage();
}
try{
 const owner=await page(true);
 const errors=[];owner.on('pageerror',e=>errors.push(e.message));
 await owner.goto(origin+'/surveys.html');
 await owner.getByRole('button',{name:'Design a survey'}).click();
 await owner.getByLabel('Survey title').fill('Saturday plans');
 await owner.getByLabel('Question text').fill('Do you like the plan?');
 await owner.getByRole('button',{name:'Add question'}).click();
 await owner.getByLabel('Question text').nth(1).fill('How useful is it?');
 await owner.getByRole('button',{name:'Add question'}).click();
 await owner.getByLabel('Question text').nth(2).fill('Anything missing?');
 await owner.getByLabel('Answer type').nth(2).selectOption('text');
 await owner.getByRole('button',{name:'Preview survey'}).click();
 await owner.getByText(/preview.*not saved/i).waitFor();
 owner.once('dialog',dialog=>dialog.accept());await owner.getByRole('button',{name:'Publish survey'}).click();
 const link=await owner.getByLabel('Survey link').inputValue();
 assert.equal(link,origin+'/surveys.html#s='+id);
 assert.equal(decodeURIComponent(await owner.getByRole('link',{name:'WhatsApp'}).getAttribute('href')),'https://wa.me/?text=Saturday plans '+link);
 assert.match(decodeURIComponent(await owner.getByRole('link',{name:'Email'}).getAttribute('href')),/#s=/);
 const visitor=await page(false);visitor.on('pageerror',e=>errors.push(e.message));
 await visitor.goto(link);
 await visitor.getByRole('radio',{name:'Yes',exact:true}).check();
 await visitor.getByRole('radio',{name:'4',exact:true}).check();
 await visitor.getByLabel('Your answer').fill('<b>More seats</b>');
 assert.equal(await visitor.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await visitor.getByRole('button',{name:'Send response'}).click();
 await visitor.getByRole('heading',{name:'Thank you!'}).waitFor();
 await owner.getByRole('button',{name:'Refresh results'}).click();
 await owner.getByText('Average: 4.0 / 5').waitFor();
 assert.equal(await owner.locator('meter').count(),7);
 await owner.getByText('<b>More seats</b>',{exact:true}).waitFor();
 assert.equal(await owner.locator('.comments b').count(),0);
 owner.once('dialog',dialog=>dialog.accept());await owner.getByRole('button',{name:'Close responses'}).click();
 await owner.getByText('This survey is no longer accepting responses.').waitFor();
 await visitor.reload();await visitor.getByRole('heading',{name:'Survey unavailable'}).waitFor();
 assert.deepEqual(errors,[]);assert.equal(publicAccountRequests,0);
 console.log('Survey design, public phone submission, owner charts/sharing, and closing passed with synthetic backend.');
}finally{await browser.close();}
