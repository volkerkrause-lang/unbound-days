import {test} from 'node:test';
import assert from 'node:assert/strict';
import {accountPrivacySummary} from '../account-ui.js';
test('account privacy summary explains storage, optional integrations, link sharing, export and deletion',()=>{
 const text=accountPrivacySummary();
 for(const item of ['Your privacy &amp; data','saves your writing on this device','synchronises supported notebook data','only if you choose','Back up and export','sharing link','account deletion','support@ringbound.uk','development preview'])assert.ok(text.includes(item));
 assert.ok(text.includes('<details'));assert.ok(text.includes('<summary>'));
 assert.ok(!text.includes('absolutely safe'));assert.ok(!text.includes('GDPR compliant'));
});
