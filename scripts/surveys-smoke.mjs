// Isolated end-to-end browser fixture; real SQL permissions are covered in tests/surveys.test.mjs.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const origin=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173').origin;
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage'],...(process.env.UNBOUND_TEST_PROXY?{proxy:{server:process.env.UNBOUND_TEST_PROXY}}:{})});
const id='eac476b2-0e12-4115-a2b9-8440c4418447';
const viewports=[{width:390,height:844},{width:820,height:1180},{width:1180,height:820},{width:1440,height:900}];
async function checkLayouts(page,selector){
 for(const layout of viewports){
  await page.setViewportSize(layout);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'no horizontal overflow at '+layout.width);
  const card=page.locator(selector).first();
  await card.waitFor({state:"visible"});
  assert.equal(await card.isVisible(),true);
  const box=await card.boundingBox();assert.ok(box.width<=layout.width&&box.x>=0);
 }
}
const user={id:'00000000-0000-4000-8000-000000000042',email:'survey-owner@example.test',aud:'authenticated',app_metadata:{provider:'email',providers:['email']},user_metadata:{}};
const session={access_token:'synthetic.access.token',refresh_token:'synthetic-refresh',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user};
let survey=null,answers=[],publicAccountRequests=0;
const drafts=new Map();
let enableAdvanced=false;
async function page(owner){
 const ctx=await browser.newContext({viewport:owner?{width:1440,height:900}:{width:390,height:844},hasTouch:!owner,serviceWorkers:'block',ignoreHTTPSErrors:!!process.env.UNBOUND_TEST_PROXY});
 if(owner)await ctx.addInitScript(session=>{
  localStorage.setItem('sb-msgitgnzgfrsaxgklohy-auth-token',JSON.stringify(session));
  Object.defineProperty(navigator,'share',{value:async payload=>{globalThis.__surveyShare=payload;}});
  window.print=()=>{globalThis.__surveyPrint=true;};
 },session);
 await ctx.route('https://msgitgnzgfrsaxgklohy.supabase.co/**',async route=>{
  const req=route.request(),path=new URL(req.url()).pathname;
  const send=(data,status=200)=>route.fulfill({status,contentType:'application/json',headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'},body:JSON.stringify(data)});
  if(!owner&&(req.headers().authorization||path.startsWith('/auth/')))publicAccountRequests++;
  if(path==='/auth/v1/user'&&owner)return send(user);
  if(path==='/rest/v1/surveys'&&owner)return send(req.headers().accept?.includes('object+json')?survey:survey?[survey]:[]);
  if(path==='/rest/v1/survey_answers'&&owner)return send(answers);
  if(path==='/rest/v1/survey_drafts'&&owner)return send([...drafts.values()]);
  if(path==='/rest/v1/rpc/save_survey_draft'&&owner){
   const p=req.postDataJSON(), prior=drafts.get(p.p_id);
   if((prior?.revision||0)!==p.p_expected)return send({message:'draft_conflict'},400);
   const revision=p.p_expected+1;drafts.set(p.p_id,{id:p.p_id,revision,body:p.p_body});return send(revision);
  }
  if(path==='/rest/v1/rpc/delete_survey_draft'&&owner){
   const p=req.postDataJSON();if(drafts.get(p.p_id)?.revision!==p.p_expected)return send(null);
   drafts.delete(p.p_id);return send(true);
  }
  if(path==='/rest/v1/rpc/survey_definition_contract'&&owner)return enableAdvanced?send(2):send({code:'PGRST202'},404);
  if(['/rest/v1/rpc/create_survey','/rest/v1/rpc/create_survey_v2'].includes(path)&&owner){
   const p=req.postDataJSON();survey={id,title:p.p_title,intro:p.p_intro,questions:p.p_questions,open:true,responses:0,contract:path.endsWith("_v2")?2:1};return send(id);
  }
  if(['/rest/v1/rpc/read_shared_survey','/rest/v1/rpc/read_shared_survey_v2'].includes(path))return send(survey?.open&&survey.contract===(path.endsWith('_v2')?2:1)?{title:survey.title,intro:survey.intro,questions:survey.questions}:null);
  if(['/rest/v1/rpc/submit_survey','/rest/v1/rpc/submit_survey_v2'].includes(path)&&survey?.open&&survey.contract===(path.endsWith('_v2')?2:1)){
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
 const ogImage=await owner.locator('meta[property="og:image"]').getAttribute('content');
 const cover=await owner.request.get(origin+new URL(ogImage).pathname);
 assert.equal(cover.ok(),true);assert.match(cover.headers()['content-type'],/image\/jpeg/);
 assert.ok((await cover.body()).length<300000);
 await owner.getByRole('link',{name:'Back to notebook'}).waitFor();
 await checkLayouts(owner,'.workflow-cards');
 const navigation=owner.getByRole('navigation',{name:'Survey Studio sections'});
 await navigation.getByRole('button',{name:'Overview',exact:true}).waitFor();
 assert.equal(await navigation.getByRole('button',{name:'Overview',exact:true}).getAttribute('aria-current'),'page');
 await navigation.getByRole('button',{name:'Responses',exact:true}).click();
 await owner.getByRole('heading',{name:'Responses',exact:true}).waitFor();
 await navigation.getByRole('button',{name:'Overview',exact:true}).click();
 await owner.getByRole('heading',{name:'Survey Studio',exact:true}).waitFor();
 await checkLayouts(owner,'.studio-welcome');
 if(process.env.SURVEY_SCREENSHOTS){
  await owner.screenshot({path:'/tmp/survey-studio-overview.png',fullPage:true});
  await owner.setViewportSize(viewports[0]);
  await owner.screenshot({path:'/tmp/survey-studio-overview-mobile.png',fullPage:true});
  await owner.setViewportSize(viewports[3]);
 }
 await owner.getByRole('button',{name:'View an example'}).click();
 await owner.getByRole('heading',{name:'Sample results'}).waitFor();
 await owner.getByText('Most selected: In the park (67%)').waitFor();
 assert.equal(await owner.locator('.chart-donut').count(),1);
 await checkLayouts(owner,'.chart-card');
 if(process.env.SURVEY_SCREENSHOTS){
  await owner.screenshot({path:'/tmp/unbound-survey-desktop.png',fullPage:true});
  await owner.setViewportSize(viewports[0]);
  await owner.screenshot({path:'/tmp/unbound-survey-phone.png',fullPage:true});
  await owner.setViewportSize(viewports[3]);
 }
 await owner.getByRole('button',{name:'Design my own survey'}).click();
 await owner.getByLabel('Survey title').fill('Saturday plans');
 await owner.getByLabel('Introduction (optional)').fill('Help plan Saturday.');
 await owner.getByRole('button',{name:'Next: Add questions'}).click();
 assert.equal(await owner.getByRole('button',{name:/^Checkboxes Select/}).count(),0,'old backend keeps only legacy types');
 await owner.getByLabel('Question text').fill('Do you like the plan?');
 await owner.getByRole('button',{name:/^Rating Choose/}).click();
 await owner.getByLabel('Question text').nth(1).fill('How useful is it?');
 await owner.getByRole('button',{name:/^Written answer Answer/}).click();
 await owner.getByLabel('Question text').nth(2).fill('Anything missing?');
 assert.equal(await owner.getByLabel('Answer type').nth(2).inputValue(),'text');
 await owner.locator('fieldset').nth(2).getByRole('button',{name:/move up/i}).click();
 assert.equal(await owner.getByLabel('Question text').nth(1).inputValue(),'Anything missing?');
 await owner.locator('fieldset').nth(1).getByRole('button',{name:/move down/i}).click();
 // Keyboard operation keeps grip focus and announces the new ordinal.
 await owner.getByRole('button',{name:'Reorder question 3'}).press('ArrowUp');
 assert.equal(await owner.getByLabel('Question text').nth(1).inputValue(),'Anything missing?');
 await owner.getByRole('button',{name:'Reorder question 2'}).press('ArrowDown');
 assert.equal(await owner.getByLabel('Question text').nth(2).inputValue(),'Anything missing?');
 const dragPoints=async(page,from,to)=>{
  const target=page.locator('[data-question]').nth(to);
  const handle=page.getByRole('button',{name:'Reorder question '+(from+1)});
  await handle.scrollIntoViewIfNeeded();
  const grip=await handle.boundingBox(),card=await target.boundingBox();
  return [{x:grip.x+grip.width/2,y:grip.y+grip.height/2},
   {x:card.x+card.width/2,y:card.y+card.height/2}];
 };
 const mouseDrag=async(from,to)=>{
  const [a,b]=await dragPoints(owner,from,to);
  await owner.mouse.move(a.x,a.y);await owner.mouse.down();
  await owner.mouse.move(b.x,b.y,{steps:8});await owner.mouse.up();
 };
 await mouseDrag(2,1);
 assert.equal(await owner.getByLabel('Question text').nth(1).inputValue(),'Anything missing?');
 await mouseDrag(1,2);
 assert.equal(await owner.getByLabel('Question text').nth(2).inputValue(),'Anything missing?');
 // Real browser touch pointer input, on a narrow viewport.
 const touch=await owner.context().newCDPSession(owner);
 await touch.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
 await owner.setViewportSize(viewports[0]);
 await owner.getByRole('button',{name:'Reorder question 2'}).evaluate(el=>window.scrollBy(0,el.getBoundingClientRect().top-125));
 const [ta,tb]=await dragPoints(owner,1,2);
 assert.ok(tb.y<viewports[0].height&&tb.y>0,'touch drop target fits in view');
 await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[ta]});
 await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:(ta.x+tb.x)/2,y:(ta.y+tb.y)/2}]});
 await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[tb]});
 await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 assert.equal(await owner.getByLabel('Question text').nth(2).inputValue(),'How useful is it?');
 await touch.send('Emulation.setTouchEmulationEnabled',{enabled:false});
 await owner.getByRole('button',{name:'Reorder question 3'}).press('ArrowUp');
 await checkLayouts(owner,'#survey-editor fieldset');
 await owner.getByText('Draft saved to cloud',{exact:true}).waitFor();
 await owner.reload();
 await owner.getByRole('button',{name:'Edit draft'}).click();
 assert.equal(await owner.getByLabel('Survey title').inputValue(),'Saturday plans');
 await owner.getByRole('button',{name:'Next: Add questions'}).click();
 assert.equal(await owner.getByLabel('Question text').nth(2).inputValue(),'Anything missing?');
 await owner.getByRole('button',{name:'Continue to review'}).click();
 await owner.getByRole('heading',{name:'Review & publish'}).waitFor();
 const publish=owner.getByRole('button',{name:'Publish blank survey'});
 assert.equal(await publish.isEnabled(),true);
 assert.equal(await owner.getByRole('button',{name:/try submitting|send response/i}).count(),0);
 await owner.getByText('Preview what recipients will see').click();
 assert.equal(await owner.getByRole('radio',{name:'Yes',exact:true}).isDisabled(),true);
 await checkLayouts(owner,'.survey-preview');
 await owner.getByRole('button',{name:'Back to questions'}).click();
 assert.equal(await owner.getByLabel('Question text').nth(2).inputValue(),'Anything missing?');
 await owner.getByRole('button',{name:'Continue to review'}).click();
 assert.equal(await owner.locator('.survey-preview').getAttribute('open'),null,'preview is optional');
 await owner.setViewportSize(viewports[0]);
 owner.once('dialog',dialog=>dialog.accept());await publish.click();
 const link=await owner.getByLabel('Survey link').inputValue();
 assert.equal(link,origin+'/surveys.html#s='+id);
 assert.equal(answers.length,0,'publishing did not submit an owner answer');
 const whatsappText=new URL(await owner.getByRole('link',{name:'Share via WhatsApp'}).getAttribute('href')).searchParams.get('text');
 assert.equal(whatsappText.split('\n').at(-1),link);
 assert.match(whatsappText,/Saturday plans[^]*Help plan Saturday[^]*3 questions/);
 await owner.getByRole('button',{name:'More sharing options'}).click();
 assert.equal(await owner.evaluate(()=>globalThis.__surveyShare.url),link);
 assert.match(await owner.evaluate(()=>globalThis.__surveyShare.text),/estimated/);
 assert.equal(new URL(await owner.getByRole('link',{name:'Share by email'}).getAttribute('href')).searchParams.get('body').split('\n').at(-1),link);
 assert.equal(await owner.getByRole('button',{name:'Back to surveys'}).isVisible(),true);
 await owner.getByRole('button',{name:'Show QR code',exact:true}).click();
 const qr=owner.getByRole('img',{name:'QR code for the public survey link'});
 await qr.waitFor();
 const png=await qr.evaluate(canvas=>canvas.toDataURL('image/png'));
 assert.match(png,/^data:image\/png;base64,/);
 if(process.env.UNBOUND_QR_DECODER){
  const pixels=await qr.evaluate(canvas=>({width:canvas.width,height:canvas.height,rgba:[...canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data]}));
  const {default:decode}=await import(process.env.UNBOUND_QR_DECODER);
  assert.equal(decode(new Uint8ClampedArray(pixels.rgba),pixels.width,pixels.height)?.data,link);
 }
 await owner.getByRole('button',{name:'Hide QR code',exact:true}).click();
 assert.equal(await qr.isVisible(),false);

 await checkLayouts(owner,'.sharing');
 const visitor=await page(false);visitor.on('pageerror',e=>errors.push(e.message));
 await visitor.goto(link);
 assert.equal(await visitor.getByRole('navigation',{name:'Survey Studio sections'}).isVisible(),false);
 assert.equal(await visitor.getByRole('progressbar').getAttribute('value'),'0');
 assert.equal(await visitor.locator('input:checked').count(),0);
 await visitor.getByRole('radio',{name:'Yes',exact:true}).check();
 await visitor.getByRole('radio',{name:'4',exact:true}).check();
 await visitor.getByLabel('Your answer').fill('<b>More seats</b>');
 assert.equal(await visitor.getByRole('progressbar').getAttribute('value'),'3');
 await checkLayouts(visitor,'.question-card');
 await visitor.setViewportSize(viewports[0]);
 await visitor.getByRole('button',{name:'Send response'}).click();
 await visitor.getByRole('heading',{name:'Thank you!'}).waitFor();
 await owner.getByRole('button',{name:'Refresh results'}).click();
 await owner.getByText('Average: 4.0 / 5').waitFor();
 assert.equal(await owner.locator('.bar-fill').count(),7);
 await owner.getByText('Most selected: Yes (100%)').waitFor();
 await checkLayouts(owner,'.chart-card');
 await owner.locator('.comments').getByText('<b>More seats</b>',{exact:true}).waitFor();
 await owner.locator('#individual-response').getByText('<b>More seats</b>',{exact:true}).waitFor();
 const downloaded=owner.waitForEvent('download');
 await owner.getByRole('button',{name:'Export CSV',exact:true}).click();
 const file=await downloaded;
 assert.equal(file.suggestedFilename(),'saturday-plans-responses.csv');
 assert.match(await readFile(await file.path(),'utf8'),/"1","Yes","4","<b>More seats<\/b>"/);
 await owner.getByRole('button',{name:'Print report',exact:true}).click();
 assert.equal(await owner.evaluate(()=>globalThis.__surveyPrint),true);
 await owner.emulateMedia({media:'print'});
 assert.equal(await owner.locator('.sharing').isVisible(),false);
 assert.equal(await owner.locator('.chart-card').first().isVisible(),true);
 await owner.emulateMedia({media:'screen'});
 assert.equal(await owner.locator('.comments b').count(),0);
 owner.once('dialog',dialog=>dialog.accept());await owner.getByRole('button',{name:'Close responses'}).click();
 await owner.getByText('This survey is no longer accepting responses.').waitFor();
 await visitor.reload();await visitor.getByRole('heading',{name:'Survey unavailable'}).waitFor();
 await owner.getByRole('button',{name:'Back to surveys'}).click();
 await owner.getByRole('heading',{name:'Saturday plans',exact:true}).first().waitFor();
 await owner.getByLabel('Search surveys').fill('no match');
 await owner.getByText('No matching surveys').waitFor();
 await owner.getByLabel('Search surveys').fill('Saturday');
 await owner.getByLabel('View',{exact:true}).selectOption('list');
 assert.equal(await owner.locator('#survey-list.list-view').count(),1);
 owner.once('dialog',dialog=>dialog.accept());
 await owner.getByRole('button',{name:'Delete draft',exact:true}).click();
 await owner.getByRole('button',{name:'Delete draft',exact:true}).waitFor({state:'detached'});
 assert.equal(survey.title,'Saturday plans');
 await owner.getByRole('button',{name:'Templates',exact:true}).click();
 await owner.getByRole('heading',{name:'Survey templates'}).waitFor();
 assert.equal(await owner.locator('.survey-template').count(),10);
 await checkLayouts(owner,'.template-grid');
 await owner.getByRole('button',{name:'Use Teaching session feedback template'}).click();
 await owner.getByLabel('Survey title').fill('My training feedback');
 await owner.getByRole('button',{name:'Next: Add questions'}).click();
 assert.equal(await owner.getByLabel('Question text').nth(0).inputValue(),'How clearly were the main ideas explained?');
 await owner.getByLabel('Question text').nth(0).fill('How clear was the demonstration?');
 assert.equal(survey.title,'Saturday plans','applying a template must not change a published survey');
 enableAdvanced=true;
 answers.length=0;
 const author=await page(true);
 author.on('pageerror',e=>errors.push(e.message));
 await author.goto(origin+'/surveys.html');
 await author.getByRole('button',{name:'Create a survey'}).click();
 await author.getByLabel('Survey title').fill('Typed survey');
 await author.getByRole('button',{name:'Next: Add questions'}).click();
 await author.getByLabel('Question text').fill('Which colours?');
 await author.getByLabel('Answer type').selectOption('multi');
 await author.getByLabel('Options (two to six, one per line)').fill('Green\nBronze');
 await author.getByRole('button',{name:/^Date Pick/}).click();
 await author.getByLabel('Question text').nth(1).fill('Preferred date?');
 await author.getByRole('checkbox',{name:'Required question'}).nth(1).uncheck();
 await author.getByRole('button',{name:/^Number Enter/}).click();
 await author.getByLabel('Question text').nth(2).fill('How many?');
 await author.getByRole('button',{name:/^Short text A few/}).click();
 await author.getByLabel('Question text').nth(3).fill('Another detail?');
 await author.getByRole('checkbox',{name:'Required question'}).nth(3).uncheck();
 await author.getByRole('button',{name:/^Dropdown Choose/}).click();
 await author.getByLabel('Question text').nth(4).fill('Pick one answer?');
 await author.getByRole('button',{name:'Continue to review'}).click();
 author.once('dialog',dialog=>dialog.accept());
 await author.getByRole('button',{name:'Publish blank survey'}).click();
 const typedLink=await author.getByLabel('Survey link').inputValue();
 assert.equal(typedLink,link+'&v=2');
 const typedGuest=await page(false);
 typedGuest.on('pageerror',e=>errors.push(e.message));
 await typedGuest.goto(typedLink);
 await typedGuest.getByLabel('Your number').fill('0');
 await typedGuest.getByLabel('Your selection').selectOption('0');
 await typedGuest.getByRole('button',{name:'Send response'}).click();
 await typedGuest.getByText('Please answer question 1.').waitFor();
 await typedGuest.getByRole('checkbox',{name:'Green'}).check();
 await typedGuest.getByRole('checkbox',{name:'Bronze'}).check();
 assert.equal(await typedGuest.getByRole('progressbar').getAttribute('value'),'3');
 await typedGuest.getByRole('button',{name:'Send response'}).click();
 await typedGuest.getByRole('heading',{name:'Thank you!'}).waitFor();
 assert.deepEqual(answers[0].answers,[[0,1],null,0,null,0]);
 await author.getByRole('button',{name:'Refresh results'}).click();
 await author.getByText('Average: 0 · 1 answer').waitFor();
 assert.equal(await author.locator('.chart-card').filter({hasText:'Which colours?'}).locator('.chart-donut').count(),0,'multi-select is not a pie chart');
 await author.locator('#individual-response').getByText('Green; Bronze',{exact:true}).waitFor();
 await author.getByRole('button',{name:'Show QR code'}).click();
 await author.getByRole('img',{name:'QR code for the public survey link'}).waitFor();
 assert.deepEqual(errors,[]);assert.equal(publicAccountRequests,0);
 console.log('Survey design, public phone submission, owner charts/sharing, and closing passed with synthetic backend.');
}finally{await browser.close();}
