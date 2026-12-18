import {personalAIProviders,getPersonalAIProvider,setPersonalAIProvider,personalAIOptions,personalAIAsksEveryTime} from './personal-ai.js?v=1';

const maxImage=16*1024*1024;
const imageTypes=['image/png','image/jpeg','image/webp','image/avif','image/gif','image/heic','image/heif'];
const byExtension={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',avif:'image/avif',gif:'image/gif',heic:'image/heic',heif:'image/heif'};
let activeDialog;
function dialog(title,body){
 if(activeDialog?.open)activeDialog.close();
 const d=document.createElement('dialog');d.className='personal-ai-dialog';d.setAttribute('aria-label',title);
 d.innerHTML='<header><div><p class="personal-ai-kicker">UNBOUND · MY AI</p><h2></h2></div><button type="button" class="personal-ai-close" aria-label="Close">×</button></header>'+body;
 d.querySelector('h2').textContent=title;
 d.querySelector('.personal-ai-close').addEventListener('click',()=>d.close());
 d.addEventListener('close',()=>{if(activeDialog===d)activeDialog=null;d.remove();},{once:true});
 document.body.append(d);activeDialog=d;d.showModal();return d;
}
export function openPersonalAISettings(onSaved){
 const d=dialog('My AI',`<p>Choose the AI Unbound opens for you. You’ll use the account you’re already signed in to. No API key or account connection is needed.</p>
 <form class="personal-ai-form"><label>Default AI on this device<select name="provider">${personalAIOptions(getPersonalAIProvider())}</select></label><button type="submit" class="personal-ai-primary">Save choice</button></form>
 <p class="personal-ai-small">For images, choose an AI that can generate them, such as ChatGPT or Gemini.</p><p role="status" data-ai-setting-status></p>`);
 d.querySelector('form').addEventListener('submit',e=>{
  e.preventDefault();
  const id=e.currentTarget.elements.provider.value;
  if(setPersonalAIProvider(id)){d.querySelector('[data-ai-setting-status]').textContent=id?personalAIProviders[id].name+' is your default on this device.':'Unbound will ask which AI to open.';onSaved?.();}
 });
}
function imagePrompt(description){
 if(!description)return 'Help me create an image for Unbound. Ask me what I want the image to show, then generate it. I will copy the image itself, or download it, and add it to Unbound.';
 return 'Create an image for Unbound based on this description:\n\n'+description+'\n\nGenerate and display the actual image inline, not a text description, code block, or link. I’ll use your built-in image Copy or Download action to add it to Unbound.';
}
function normaliseImage(file){
 if(!file||file.size===0||file.size>maxImage)throw Error('Choose a photo under 16 MB.');
 const type=file.type.toLowerCase()||byExtension[file.name.split('.').at(-1).toLowerCase()];
 if(!imageTypes.includes(type))throw Error('Choose a PNG, JPEG or another supported photo file.');
 return type===file.type?file:new File([file],file.name,{type});
}
function chatgptPromptURL(provider,prompt){
 const url=new URL(provider.url);
 url.searchParams.set('q',prompt);
 // Longer encoded prompts can be truncated when mobile apps open a link.
 return url.href.length<=2000?url.href:'';
}
export function openPersonalAIImage({title='Create an image with AI',prefillChatGPT=false,isActive=()=>true,onImage}){
 const preferred=getPersonalAIProvider(),selected=personalAIProviders[preferred]?.images?preferred:'';
 const d=dialog(title,`<p>Make the image in your own AI, then bring it back here. Unbound doesn’t use an API key or send your notebook to the AI.</p>
 <form class="personal-ai-form">
  <label>Image AI<select name="provider" required>${personalAIOptions(selected,true)}</select></label>
  <label class="personal-ai-check"><input type="checkbox" name="remember" ${!personalAIAsksEveryTime()&&(!preferred||preferred===selected)?'checked':''}> Use this AI by default</label>
  <label>What should the image show? <small>(optional)</small><textarea name="description" rows="2" maxlength="1000" placeholder="e.g. A clearly labelled illustration of the liver"></textarea></label>
  <button class="personal-ai-primary" data-ai-launch type="submit">Copy prompt &amp; open AI</button>
  <p class="personal-ai-small" data-ai-launch-hint></p>
 </form>
 <details class="personal-ai-prompt"><summary>Show prompt</summary><label>Prompt<textarea readonly rows="3" data-ai-image-prompt></textarea></label></details>
 <section class="personal-ai-return">
  <strong>Bring the image back</strong>
  <p data-ai-return-hint>Copy the image itself in your AI, then tap <b>Paste image</b>. If the AI only offers a download, use <b>Choose saved image</b>.</p>
  <div class="personal-ai-actions"><button type="button" data-ai-paste>Paste image</button><label class="personal-ai-file">Choose saved image<input aria-label="Choose saved image" type="file" accept="image/png,image/jpeg,image/webp,image/avif,image/gif,image/heic,image/heif"></label></div>
 </section><p class="personal-ai-status" data-ai-image-status role="status"></p>`);
 const form=d.querySelector('form'),choice=form.elements.provider,description=form.elements.description,
   preview=d.querySelector('[data-ai-image-prompt]'),status=d.querySelector('[data-ai-image-status]'),
   paste=d.querySelector('[data-ai-paste]'),file=d.querySelector('input[type=file]');
 const launchHint=d.querySelector('[data-ai-launch-hint]'),returnHint=d.querySelector('[data-ai-return-hint]');
 const prefilledURL=()=>prefillChatGPT&&choice.value==='chatgpt'?chatgptPromptURL(personalAIProviders.chatgpt,preview.value):'';
 let busy=false;
 const ready=()=>activeDialog===d&&d.open&&isActive();
 function update(){
  preview.value=imagePrompt(description.value.trim());
  launchHint.textContent=prefilledURL()?'Opens ChatGPT with these image instructions filled in. Tap Send there. If your app opens a blank chat, paste the copied prompt.':
   choice.value==='other'?'Open your AI, paste the prompt and send it.':'Paste the copied prompt into your AI and send it.';
  returnHint.innerHTML=choice.value==='chatgpt'?
   'In ChatGPT, press and hold the image and choose <b>Copy</b>. Back here, tap <b>Paste image</b>. If Copy is missing, save the image and tap <b>Choose saved image</b>.':
   'Copy the image itself, not the chat message. Back here, tap <b>Paste image</b>. If there’s no image Copy option, download it and tap <b>Choose saved image</b>.';
  form.querySelector('[data-ai-launch]').textContent=choice.value==='other'?'Copy prompt for your AI':
   personalAIProviders[choice.value]?'Copy prompt & open '+personalAIProviders[choice.value].name:'Copy prompt & open AI';
 }
 choice.addEventListener('change',update);description.addEventListener('input',update);update();
 form.addEventListener('submit',e=>{
  e.preventDefault();if(!ready())return;
  const provider=personalAIProviders[choice.value];
  if(!provider?.images)return;
  if(form.elements.remember.checked)setPersonalAIProvider(choice.value);
  let copy;
  try{copy=navigator.clipboard?.writeText?.(preview.value)||Promise.reject(Error());}catch(err){copy=Promise.reject(err);}
  const filled=prefilledURL();
  if(provider.url)try{window.open(filled||provider.url,'_blank','noopener,noreferrer');}catch{}
  void copy.then(()=>{if(ready())status.textContent=filled?
   'Prompt copied as a backup. In ChatGPT, tap Send. If it opens blank, paste first.':
   'Prompt copied. Paste it into '+provider.name+' and send it.';})
   .catch(()=>{if(ready())status.textContent=filled?
    'The prompt was included in the ChatGPT link. If the chat opens blank, use Show prompt to copy it manually.':
    'Couldn’t copy automatically. Tap Show prompt and copy it yourself.';});
 });
 async function receive(load){
  if(busy||!ready())return;
  busy=true;paste.disabled=true;file.disabled=true;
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
  void receive(async()=>{
   if(!navigator.clipboard?.read)throw Error('This browser can’t paste image files directly. Choose the downloaded image instead.');
   const items=await navigator.clipboard.read();
   for(const item of items){
    const type=imageTypes.find(t=>item.types.includes(t));
    if(type){const blob=await item.getType(type);return new File([blob],'AI image.'+(type==='image/jpeg'?'jpg':type.split('/')[1]),{type});}
   }
   throw Error('There is no image on the clipboard. Copy the image itself, or download it and choose the file here.');
  });
 });
 file.addEventListener('change',()=>{const picked=file.files?.[0];file.value='';if(picked)void receive(()=>picked);});
 d.addEventListener('paste',e=>{
  if(e.target.closest?.('input:not([type=file]), textarea'))return;
  const picked=[...e.clipboardData?.files||[]].find(f=>imageTypes.includes(f.type));
  if(picked){e.preventDefault();void receive(()=>picked);}
 });
}
