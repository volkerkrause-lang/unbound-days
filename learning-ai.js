// No provider credentials or notebook content are sent by this handoff.
export const learningAIProviders=Object.freeze({
 chatgpt:{name:'ChatGPT',url:'https://chatgpt.com/'},
 gemini:{name:'Gemini',url:'https://gemini.google.com/app'},
 claude:{name:'Claude',url:'https://claude.ai/new'},
 deepseek:{name:'DeepSeek',url:'https://chat.deepseek.com/'},
 other:{name:'Another AI',url:''}
});
const providerKey='unbound-learning-ai-provider-v1';
const pendingKey=scope=>'unbound-learning-ai-pending-v1:'+scope;
const isProvider=value=>Object.hasOwn(learningAIProviders,value);
const get=(storage,key)=>{try{return storage?.getItem(key)||'';}catch{return '';}};
const put=(storage,key,value)=>{try{if(value)storage?.setItem(key,value);else storage?.removeItem(key);}catch{}};
export function getLearningAIProvider(storage){
 const value=get(storage,providerKey);
 return isProvider(value)?value:'';
}
export function setLearningAIProvider(storage,provider){
 if(isProvider(provider))put(storage,providerKey,provider);
}
export function setLearningAIPending(storage,scope,pending,now=Date.now()){
 put(storage,pendingKey(scope),pending?String(now+4*60*60*1000):'');
}
export function hasLearningAIPending(storage,scope,now=Date.now()){
 const expiry=Number(get(storage,pendingKey(scope)));
 return expiry>now&&expiry<=now+4*60*60*1000;
}
export const learningAIPrompt=[
 'Create flashcards for Unbound from the topic I give you.',
 'If I haven’t already told you what I want to learn and how many cards I need, ask for just the missing details in one short question. Optionally ask the level if it matters. Wait for my answer before making cards. If I say you can choose, suggest 15 cards.',
 'Write one focused question and one accurate, self-contained answer per card. Use my language, avoid duplicate cards, don’t invent facts or references, and keep each card on one line.',
 'Return one copyable code block labelled tsv. Inside it, start with “# Deck: ” and a short title, then a header with Front and Back separated by a real tab. Use one real tab per card to separate the question and answer. Don’t use commas, tables, numbering, the literal characters backslash-t, or extra columns as separators.',
 'Outside the block write only: “Copy the TSV block, return to Unbound → Flashcard Studio, and tap Paste cards to create and open your deck.” If your app supports creating a file, you may also attach the same content as a UTF-8 .tsv file.'
].join('\n');
