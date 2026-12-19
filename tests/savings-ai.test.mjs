import test from 'node:test';
import assert from 'node:assert/strict';
import {aiModes,savingsPrompt,parseSavingsAI,canonicalOpportunityUrl,opportunityKey} from '../savings-ai.js';
const card={title:'Fixture',provider:'Example provider',group:'cards',description:'A starter',eligibility:'Members',url:'https://example.com/discount',potentialGBP:20.128,verifiedOn:'2026-02-31',expiry:'2028-02-29'};
test('AI handoff has seven modes, only shares allowlisted facts and strips full postcodes and emails',()=>{
 assert.equal(Object.keys(aiModes).length,7);
 const s=savingsPrompt('custom','Look in SE18 6AA, name@example.com',{ postcode:'SE18 6AA',location:'SE18 6AA London',membership:'Greenwich One Card',privateData:'No leak',nhs:true,student:false });
 assert.match(s,/SE18/);assert.doesNotMatch(s,/6AA|name@example.com|No leak|Student or institutional email/);
 assert.match(s,/Greenwich One Card/);assert.match(s,/NHS worker/);
});
test('returned JSON is validated, deduplicated, and never given verified status',()=>{
 const white=canonicalOpportunityUrl('https://WWW.example.com/discount/?utm_source=t&token=x');
 assert.equal(white,opportunityKey(card));assert.equal(white,'https://example.com/discount');
 const parsed=parseSavingsAI('```json\n'+JSON.stringify({opportunities:[card,{...card,url:'https://www.example.com/discount/?gclid=abc'}, {...card,group:'bad'}]})+'\n```');
 assert.equal(parsed.length,1);const [item]=parsed;
 assert.equal(item.potential,20.13);assert.equal(item.verifiedOn,'');assert.equal(item.expiry,'2028-02-29');
 assert.equal(item.imported,true);assert.match(item.badge,/check source/);
});
test('rejects non-public, credentialed, insecure, malformed and oversized input',()=>{
 for(const url of ['javascript:alert(1)','http://example.com','https://x:y@example.com','https://127.0.0.1','https://corp.internal','https://[::1]','https://foo.local:5000'])assert.equal(canonicalOpportunityUrl(url),'',url);
 assert.throws(()=>parseSavingsAI('Not JSON'));
 assert.throws(()=>parseSavingsAI(JSON.stringify({opportunities:Array(21).fill(card)})));
 assert.throws(()=>parseSavingsAI(JSON.stringify({opportunities:[{...card,url:'https://127.0.0.1'}]})));
 assert.deepEqual(parseSavingsAI('{"opportunities":[]}'),[]);
});
