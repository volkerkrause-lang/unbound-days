import {getPersonalAIProvider,setPersonalAIProvider,personalAIAsksEveryTime} from '../personal-ai.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseLearningClipboard} from '../learning-import.js';
import {learningAIPrompt,learningAILaunch,getLearningAIProvider,setLearningAIProvider,hasLearningAIPending,setLearningAIPending} from '../learning-ai.js';

test('AI clipboard metadata names a deck without creating an extra card',()=>{
 const raw='Here it is:\n```tsv\n# Deck: Cardiac cycle\nFront\tBack\nWhat closes at S1?\tThe AV valves.\n```\nCopy the block.';
 const {title,cards,errors}=parseLearningClipboard(raw);
 assert.deepEqual(errors,[]);
 assert.equal(title,'Cardiac cycle');
 assert.deepEqual(cards.map(c=>c.sides),[['What closes at S1?','The AV valves.']]);
 assert.match(parseLearningClipboard(learningAIPrompt).errors[0],/copied the AI instructions/);
});

test('provider is remembered independently of a short-lived, notebook-scoped handoff',()=>{
 const mem=new Map(),storage={getItem:key=>mem.get(key),setItem:(key,val)=>mem.set(key,val),removeItem:key=>mem.delete(key)};
 setLearningAIProvider(storage,'gemini');
 setLearningAIProvider(storage,'https://example.com/untrusted');
 assert.equal(getLearningAIProvider(storage),'gemini');
 assert.equal(getPersonalAIProvider(storage),'gemini');
 setPersonalAIProvider('',storage);
 assert.equal(personalAIAsksEveryTime(storage),true);
 setLearningAIProvider(storage,'claude');
 assert.equal(getLearningAIProvider(storage),'');
 setPersonalAIProvider('chatgpt',storage);
 assert.equal(getLearningAIProvider(storage),'chatgpt');
 const t=Date.now();
 setLearningAIPending(storage,'one',true,t);
 assert.ok(hasLearningAIPending(storage,'one',t+100));
 assert.equal(hasLearningAIPending(storage,'two',t+100),false);
 assert.equal(hasLearningAIPending(storage,'one',t+5*60*60*1000),false);
 setLearningAIPending(storage,'one',false,t);
 assert.equal(hasLearningAIPending(storage,'one',t+100),false);
});

test('ChatGPT deck launch embeds only the flashcard prompt; other AIs keep their own link',()=>{
 const launch=learningAILaunch('chatgpt');
 assert.equal(launch.prefilled,true);
 const url=new URL(launch.url);
 assert.equal(url.origin,'https://chatgpt.com');
 assert.equal(url.searchParams.get('q'),learningAIPrompt);
 assert.match(learningAIPrompt,/text-only deck/);
 assert.equal(learningAILaunch('gemini').url,'https://gemini.google.com/app');
 assert.equal(learningAILaunch('constructor'),null);
 assert.match(parseLearningClipboard('Help me create an image for Unbound. Ask me what I want.').errors[0],/image prompt, not flashcards/);
});
