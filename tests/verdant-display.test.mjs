import assert from 'node:assert/strict';
import test from 'node:test';
import {readVerdantDisplayPrefs,writeVerdantDisplayPref,visibleVerdantPlants} from '../verdant.js';
const createStorage=()=>{const data=new Map();return {getItem:key=>data.get(key)||null,setItem:(key,value)=>data.set(key,value)};};
test('Plant by Plant section preferences are persistent scoped UI state and cannot overwrite plant data',()=>{
 const storage=createStorage(),a='notebook-a',b='notebook-b';
 storage.setItem(a,'original notebook');
 writeVerdantDisplayPref(storage,a,'today-upcoming',true);
 writeVerdantDisplayPref(storage,a,'plant-a-journal',false);
 assert.deepEqual([...readVerdantDisplayPrefs(storage,a)],[['today-upcoming',true],['plant-a-journal',false]]);
 assert.equal(readVerdantDisplayPrefs(storage,b).size,0);
 writeVerdantDisplayPref(storage,a,'today-upcoming',false);
 assert.equal(readVerdantDisplayPrefs(storage,a).get('today-upcoming'),false);
 assert.equal(storage.getItem(a),'original notebook');
});
test('invalid or unavailable saved preferences fail safely',()=>{
 const storage=createStorage();storage.setItem('a-verdant-display-v1','{"a":true,"b":"invalid"}');
 assert.deepEqual([...readVerdantDisplayPrefs(storage,'a')],[['a',true]]);
 storage.setItem('a-verdant-display-v1','not json');
 assert.equal(readVerdantDisplayPrefs(storage,'a').size,0);
 const denied={getItem(){throw Error('denied')},setItem(){throw Error('denied')}};
 assert.doesNotThrow(()=>writeVerdantDisplayPref(denied,'a','a',true));
 assert.equal(readVerdantDisplayPrefs(denied,'a').size,0);
});

 test('new gardens are empty and old automatic sample plants remain safely unshown',()=>{
 const sample={id:'verdant-sample-0',sample:true,profile:{id:'monstera'},name:'Swiss cheese plant'};
 const other={...sample,id:'verdant-sample-1',name:'Spider plant'};
 const own={id:'own',name:'My rose',profile:{common:'Rose'},sample:false};
 const entries={'verdant:plant:verdant-sample-0':JSON.stringify(sample),'verdant:plant:verdant-sample-1':JSON.stringify(other),'verdant:plant:own':JSON.stringify(own),sentinel:'keep'};
 assert.deepEqual(visibleVerdantPlants(),[]);
 assert.deepEqual(visibleVerdantPlants(entries),[own]);
 assert.equal(JSON.parse(entries['verdant:plant:verdant-sample-0']).name,'Swiss cheese plant');
});
