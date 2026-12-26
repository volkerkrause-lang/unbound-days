import {personalAIProviders,getPersonalAIProvider,setPersonalAIProvider,personalAIOptions,personalAIAsksEveryTime} from './personal-ai.js?v=0.4.407';
import {createDictation,pageDictation} from './dictation.js?v=0.4.407';

const maxImage=16*1024*1024;
const imageTypes=['image/png','image/jpeg','image/webp','image/avif','image/gif','image/heic','image/heif'];
const byExtension={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',avif:'image/avif',gif:'image/gif',heic:'image/heic',heif:'image/heif'};
let activeDialog;
function dialog(title,body){
 if(activeDialog?.open)activeDialog.close();
 const d=document.createElement('dialog');d.className='personal-ai-dialog';d.setAttribute('aria-label',title);
 d.innerHTML='<header><div><p class="personal-ai-kicker">RINGBOUND · MY AI</p><h2></h2></div><button type="button" class="personal-ai-close" aria-label="Close">×</button></header>'+body;
 d.querySelector('h2').textContent=title;
 d.querySelector('.personal-ai-close').addEventListener('click',()=>d.close());
 d.addEventListener('close',()=>{if(activeDialog===d)activeDialog=null;d.remove();},{once:true});
 document.body.append(d);activeDialog=d;d.showModal();return d;
}
export function openPersonalAISettings(onSaved){
 const d=dialog('My AI',`<p>Choose the AI Ringbound opens for you. You’ll use the account you’re already signed in to. No API key or account connection is needed.</p>
 <form class="personal-ai-form"><label>Default AI on this device<select name="provider">${personalAIOptions(getPersonalAIProvider())}</select></label><button type="submit" class="personal-ai-primary">Save choice</button></form>
 <p class="personal-ai-small">For images, choose an AI that can generate them, such as ChatGPT or Gemini.</p><p role="status" data-ai-setting-status></p>`);
 d.querySelector('form').addEventListener('submit',e=>{
  e.preventDefault();
  const id=e.currentTarget.elements.provider.value;
  if(setPersonalAIProvider(id)){d.querySelector('[data-ai-setting-status]').textContent=id?personalAIProviders[id].name+' is your default on this device.':'Ringbound will ask which AI to open.';onSaved?.();}
 });
}
function imagePrompt(description){
 if(!description)return 'Help me create an image for Ringbound. Ask me what I want the image to show, then generate it. I will copy the image itself, or download it, and add it to Ringbound.';
 return 'Create an image for Ringbound based on this description:\n\n'+description+'\n\nGenerate and display the actual image inline, not a text description, code block, or link. I’ll use your built-in image Copy or Download action to add it to Ringbound.';
}
function normaliseImage(file){
 if(!file||file.size===0||file.size>maxImage)throw Error('Choose a photo under 16 MB.');
 const type=file.type.toLowerCase()||byExtension[file.name.split('.').at(-1).toLowerCase()];
 if(!imageTypes.includes(type))throw Error('Choose a PNG, JPEG or another supported photo file.');
 return type===file.type?file:new File([file],file.name,{type});
}
// A single explicit clipboard read, reused by recipe imports and the image dialog.
export async function readAIClipboardImage(clipboard=globalThis.navigator?.clipboard){
 if(!clipboard?.read)throw Error('This browser can’t paste image files directly. Choose the downloaded image instead.');
 const items=await clipboard.read();
 for(const item of items){
  const type=imageTypes.find(t=>item.types.includes(t));
  if(type){const blob=await item.getType(type);return normaliseImage(new File([blob],'AI image.'+(type==='image/jpeg'?'jpg':type.split('/')[1]),{type}));}
 }
 throw Error('There is no image on the clipboard. Copy the image itself, or download it and choose the file here.');
}
function chatgptPromptURL(provider,prompt){
 const url=new URL(provider.url);
 url.searchParams.set('q',prompt);
 // Longer encoded prompts can be truncated when mobile apps open a link.
 return url.href.length<=2000?url.href:'';
}
export function openPersonalAIImage({title='Create an image with AI',prefillChatGPT=false,isActive=()=>true,onImage,paper=false}){
 const preferred=getPersonalAIProvider(),selected=personalAIProviders[preferred]?.images?preferred:'';
 const d=dialog(title,`<p class="personal-ai-step" data-ai-step>1 of 2 · Describe</p>
 <form class="personal-ai-form" data-ai-design>
  <div class="personal-ai-description">
   <label for="personal-ai-description">${paper?'Describe your writing paper':'What should the image show?'}</label>
   <div class="personal-ai-writing-tools" role="group" aria-label="Ways to enter the description">
    <button type="button" data-ai-pen title="Write with your device’s handwriting input"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5 4 4M4 20l4-1L21 6l-3-3L5 16Z"/></svg><span>Pen</span></button>
    <button type="button" data-ai-dictate aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8"/></svg><span>Dictate</span></button>
    <button type="button" data-ai-type title="Type with the keyboard"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M5 9h2m3 0h2m3 0h2m-12 3h2m3 0h2m3 0h2M7 15h10"/></svg><span>Type</span></button>
   </div>
   <textarea id="personal-ai-description" name="description" rows="2" maxlength="1000" autocapitalize="sentences" inputmode="text" placeholder="${paper?'e.g. Soft blue ruled paper with a floral border':'e.g. A clearly labelled illustration of the liver'}"></textarea>
   <p class="personal-ai-small" role="status" data-ai-dictate-status></p>
  </div>
  <button class="personal-ai-primary" data-ai-launch type="submit">Copy prompt &amp; open AI</button>
  <div class="personal-ai-quiet-actions">
   <details class="personal-ai-settings-toggle" ${selected?'':'open'}>
    <summary data-ai-provider-label>Choose AI</summary>
    <label>Image AI<select name="provider" required>${personalAIOptions(selected,true)}</select></label>
    <label class="personal-ai-check"><input type="checkbox" name="remember" ${!personalAIAsksEveryTime()&&(!preferred||preferred===selected)?'checked':''}> Use this AI by default</label>
    <details class="personal-ai-prompt"><summary>Show prompt</summary><label>Prompt<textarea readonly rows="3" data-ai-image-prompt></textarea></label></details>
   </details>
   <button class="personal-ai-text" data-ai-have type="button">Already have an image?</button>
  </div>
 </form>
 <section class="personal-ai-return" hidden>
  <p data-ai-return-hint></p>
  <div class="personal-ai-actions"><button class="personal-ai-primary" type="button" data-ai-paste>Paste image</button><label class="personal-ai-file">Choose saved image<input aria-label="Choose saved image" type="file" accept="image/png,image/jpeg,image/webp,image/avif,image/gif,image/heic,image/heif"></label></div>
  <button class="personal-ai-text" data-ai-back type="button">Back to description</button>
 </section><p class="personal-ai-status" data-ai-image-status role="status"></p>`);
 const form=d.querySelector('form'),choice=form.elements.provider,description=form.elements.description,
   preview=d.querySelector('[data-ai-image-prompt]'),status=d.querySelector('[data-ai-image-status]'),
   paste=d.querySelector('[data-ai-paste]'),file=d.querySelector('input[type=file]');
 const returnHint=d.querySelector('[data-ai-return-hint]'),returnStage=d.querySelector('.personal-ai-return'),
  providerToggle=d.querySelector('.personal-ai-settings-toggle'),providerLabel=d.querySelector('[data-ai-provider-label]');
 let phase=0;
 function showStep(returning){
  ++phase;form.hidden=returning;returnStage.hidden=!returning;status.textContent='';
  d.querySelector('[data-ai-step]').textContent=returning?'2 of 2 · Add your image':'1 of 2 · Describe';
  if(returning){stopVoice();paste.focus({preventScroll:true});}
 }
 d.querySelector('[data-ai-have]').addEventListener('click',()=>showStep(true));
 d.querySelector('[data-ai-back]').addEventListener('click',()=>{showStep(false);form.querySelector('[data-ai-launch]').focus({preventScroll:true});});
 const prefilledURL=()=>prefillChatGPT&&choice.value==='chatgpt'?chatgptPromptURL(personalAIProviders.chatgpt,preview.value):'';
 let busy=false;
 const ready=()=>activeDialog===d&&d.open&&isActive();
 const mic=d.querySelector('[data-ai-dictate]'),dictationStatus=d.querySelector('[data-ai-dictate-status]');
 const dictationLabel=mic.querySelector('span');
 let voice;
 const stopVoice=()=>voice?.dismissField(description);
 function voiceState(state){
  const active=['starting','preparing','listening','reconnecting'].includes(state);
  dictationLabel.textContent=active?'Stop dictation':state==='processing'?'Dictate again':'Dictate';
  mic.setAttribute('aria-pressed',String(active));
  if(state!=='error')dictationStatus.textContent={
   starting:'Starting microphone…',preparing:'Preparing recognition…',processing:'Microphone off. Finishing last phrase; tap Dictate again to continue.',listening:'Listening…',reconnecting:'Reconnecting microphone…'
  }[state]||'';
 }
 // Keep the caret on toolbar taps. When corrections are open, avoid
 // focusing a button on pointerdown: dismissing corrections would shift it
 // before pointerup, swallowing taps on Close or Continue.
 d.addEventListener('pointerdown',e=>{
  const button=e.target.closest('button');
  if(button&&(button.closest('.personal-ai-writing-tools')||d.querySelector('.dictation-tools')))e.preventDefault();
 });
 function focusDescription(pen){
  if(!ready()||form.hidden)return;
  stopVoice();
  description.focus({preventScroll:true});
  if(/Android/i.test(navigator.userAgent||''))try{navigator.virtualKeyboard?.show?.();}catch{}
  const ipad=/iPad/i.test(navigator.userAgent||'')||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  dictationStatus.textContent=pen?(ipad?'Write in this field with Apple Pencil Scribble.':'Use your device’s handwriting keyboard in this field.'):'';
 }
 d.querySelector('[data-ai-pen]').addEventListener('click',()=>focusDescription(true));
 d.querySelector('[data-ai-type]').addEventListener('click',()=>focusDescription(false));
 mic.addEventListener('click',()=>{
  if(!ready())return;
  voice=pageDictation()||createDictation({toast:()=>{},identity:()=>document});
  voice.start(description,mic,{focusField:false,continuous:true,toolbarHost:description.parentElement,isActive:()=>ready()&&!form.hidden,maxLength:description.maxLength,
   onStateChange:voiceState,onMessage:message=>{
    if(!ready())return;
    dictationStatus.textContent=message;
    if(!(window.SpeechRecognition||window.webkitSpeechRecognition))description.focus({preventScroll:true});
   }});
 });
 d.addEventListener('close',stopVoice,{once:true});
 function update(){
  preview.value=imagePrompt(paper?'Create a portrait-oriented reusable stationery page for handwriting. Keep the centre pale and uncluttered, use subtle guide lines if requested, and do not include any handwriting, mockup, desk, or text. Paper design: '+description.value.trim():description.value.trim());
  providerLabel.textContent=choice.value?personalAIProviders[choice.value].name+' · Change AI':'Choose AI';
  returnHint.innerHTML=choice.value==='chatgpt'?
   'Press and hold the image in ChatGPT and choose <b>Copy</b>. Then paste it here.':
   'Copy the image itself in your AI, then paste it here.';
  form.querySelector('[data-ai-launch]').textContent=choice.value==='other'?'Copy prompt for your AI':
   personalAIProviders[choice.value]?'Copy prompt & open '+personalAIProviders[choice.value].name:'Copy prompt & open AI';
 }
 choice.addEventListener('invalid',()=>{providerToggle.open=true;});
 choice.addEventListener('change',update);description.addEventListener('input',update);update();
 form.addEventListener('submit',e=>{
  e.preventDefault();if(!ready())return;
  const provider=personalAIProviders[choice.value];
  if(!provider?.images)return;
  stopVoice();
  if(form.elements.remember.checked)setPersonalAIProvider(choice.value);
  let copy;
  try{copy=navigator.clipboard?.writeText?.(preview.value)||Promise.reject(Error());}catch(err){copy=Promise.reject(err);}
  const filled=prefilledURL();
  if(provider.url)try{window.open(filled||provider.url,'_blank','noopener,noreferrer');}catch{}
  showStep(true);
  const launched=phase;
  void copy.then(()=>{if(ready()&&phase===launched)status.textContent=filled?
   'Tap Send in ChatGPT. If the chat opens blank, paste the copied prompt first.':
   'Paste the copied prompt into '+provider.name+' and send it.';})
   .catch(()=>{if(!ready()||phase!==launched)return;
    if(!filled){showStep(false);providerToggle.open=true;d.querySelector('.personal-ai-prompt').open=true;preview.focus();}
    status.textContent=filled?'Tap Send in ChatGPT. If the chat opens blank, go back to copy the prompt under Change AI.':
     'Couldn’t copy automatically. Copy the prompt above and send it in your AI.';});

 });
 async function receive(load){
  if(busy||!ready())return;
  stopVoice();
  ++phase;busy=true;paste.disabled=true;file.disabled=true;
  try{
   const image=normaliseImage(await load());
   if(!ready())return;
   status.textContent='Adding your image…';
   if(await onImage(image)!==true)throw Error('The image wasn’t added. Check the original note or card and try again.');
   if(d.open)d.close();
  }catch(err){
   if(ready())status.textContent=err?.name==='NotAllowedError'?'Paste wasn’t allowed. Try pasting again or choose the downloaded image.':err.message||'Couldn’t read the clipboard. Choose the downloaded image instead.';
  }finally{busy=false;paste.disabled=false;file.disabled=false;}
 }
 paste.addEventListener('click',()=>{
  status.textContent='If your device asks, choose Paste to allow access.';
  void receive(()=>readAIClipboardImage());
 });
 file.addEventListener('change',()=>{const picked=file.files?.[0];file.value='';if(picked)void receive(()=>picked);});
 d.addEventListener('paste',e=>{
  if(e.target.closest?.('input:not([type=file]), textarea'))return;
  const picked=[...e.clipboardData?.files||[]].find(f=>imageTypes.includes(f.type));
  if(picked){e.preventDefault();void receive(()=>picked);}
 });
}
