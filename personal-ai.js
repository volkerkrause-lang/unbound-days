// A remembered shortcut, not an account connection. Never store provider secrets.
export const personalAIProviders=Object.freeze({
 chatgpt:{name:'ChatGPT',url:'https://chatgpt.com/',images:true},
 gemini:{name:'Gemini',url:'https://gemini.google.com/app',images:true},
 claude:{name:'Claude',url:'https://claude.ai/new'},
 deepseek:{name:'DeepSeek',url:'https://chat.deepseek.com/'},
 other:{name:'Another AI',url:'',images:true}
});
const providerKey='unbound-learning-ai-provider-v1'; // Preserve the earlier Flashcard Studio choice.
let temporaryProvider='';
export function personalAIStorage(){try{return globalThis.localStorage;}catch{return undefined;}}
function readPreference(storage){
 try{return storage?storage.getItem(providerKey)||'':temporaryProvider;}catch{return temporaryProvider;}
}
export function getPersonalAIProvider(storage=personalAIStorage()){
 const value=readPreference(storage);
 return Object.hasOwn(personalAIProviders,value)?value:'';
}
export function personalAIAsksEveryTime(storage=personalAIStorage()){return readPreference(storage)==='ask';}
export function setPersonalAIProvider(provider,storage=personalAIStorage()){
 if(provider!==''&&!Object.hasOwn(personalAIProviders,provider))return false;
 temporaryProvider=provider||'ask';
 try{storage?.setItem(providerKey,temporaryProvider);}catch{}
 return true;
}
export function personalAIOptions(selected='',imagesOnly=false){
 return '<option value="">'+(imagesOnly?'Choose an image AI':'Ask each time')+'</option>'+
 Object.entries(personalAIProviders).filter(([,p])=>!imagesOnly||p.images).map(([id,p])=>`<option value="${id}" ${selected===id?'selected':''}>${p.name}</option>`).join('');
}
