import {personalAIProviders,getPersonalAIProvider,setPersonalAIProvider,personalAIAsksEveryTime} from './personal-ai.js?v=0.4.408';
export const learningAIProviders=personalAIProviders;
const pendingKey=scope=>'unbound-learning-ai-pending-v1:'+scope;
const get=(storage,key)=>{try{return storage?.getItem(key)||'';}catch{return '';}};
const put=(storage,key,value)=>{try{if(value)storage?.setItem(key,value);else storage?.removeItem(key);}catch{}};
export const getLearningAIProvider=getPersonalAIProvider;
export {personalAIAsksEveryTime};
export const setLearningAIProvider=(storage,id)=>!personalAIAsksEveryTime(storage)&&setPersonalAIProvider(id,storage);
export function setLearningAIPending(storage,scope,pending,now=Date.now()){
 put(storage,pendingKey(scope),pending?String(now+4*60*60*1000):'');
}
export function hasLearningAIPending(storage,scope,now=Date.now()){
 const expiry=Number(get(storage,pendingKey(scope)));
 return expiry>now&&expiry<=now+4*60*60*1000;
}
export const learningAIPrompt=[
 'Create flashcards for Ringbound from the topic I give you.',
 'If I haven’t already told you what I want to learn and how many cards I need, ask for just the missing details in one short question. Optionally ask the level if it matters. Wait for my answer before making cards. If I say you can choose, suggest 15 cards.',
 'Make a text-only deck, not an image. Write one focused question and one accurate, self-contained answer per card. Use my language, avoid duplicate cards, don’t invent facts or references, and keep each card on one line.',
 'Return one copyable code block labelled tsv. Inside it, start with “# Deck: ” and a short title, then a header with Front and Back separated by a real tab. Use one real tab per card to separate the question and answer. Don’t use commas, tables, numbering, the literal characters backslash-t, or extra columns as separators.',
 'Outside the block write only: “Copy the TSV block, return to Ringbound → Flashcard Studio, and tap Paste cards to create and open your deck.” If your app supports creating a file, you may also attach the same content as a UTF-8 .tsv file.'
].join('\n');
// The deck launch uses only the fixed TSV prompt, never the image prompt or previous clipboard contents.
export function learningAILaunch(provider){
 if(!Object.hasOwn(learningAIProviders,provider))return null;
 const {name,url}=learningAIProviders[provider];
 if(provider!=='chatgpt')return {name,url,prefilled:false};
 const target=new URL(url);
 target.searchParams.set('q',learningAIPrompt);
 return {name,url:target.href,prefilled:true};
}
