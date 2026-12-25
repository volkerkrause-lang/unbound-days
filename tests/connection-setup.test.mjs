import test from 'node:test';
import assert from 'node:assert/strict';
import {connectionSetupMarkup,shouldOfferConnections,rememberConnections,connectionSetupKey} from '../connection-setup.js';
import {googleIdentityLoginOptions,googleLoginOptions,googleScopes} from '../google-session.js';
const now=Date.parse('2026-12-25T01:00:00Z');
const user={id:'sample',created_at:'2026-12-25T00:00:00Z'};
const mem=()=>{const m=new Map();return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v),m};};
test('only freshly created, usable accounts see the optional setup once per device/account',()=>{
 const storage=mem(),scope='account-one',options={user,scope,storage,now};
 assert.equal(shouldOfferConnections(options),true);
 assert.equal(rememberConnections(scope,storage),true);
 assert.equal(storage.getItem(connectionSetupKey(scope)),'shown');
 assert.equal(shouldOfferConnections(options),false);
 assert.equal(shouldOfferConnections({...options,scope:'account-two'}),true);
 assert.equal(shouldOfferConnections({...options,scope:'account-two',blocked:true}),false);
 for(const candidate of [null,{id:'sample',created_at:'2026-12-01T00:00:00Z'}, {id:'sample',created_at:'2027-01-01T00:00:00Z'}])
  assert.equal(shouldOfferConnections({...options,user:candidate,scope:'account-three'}),false);
 assert.equal(shouldOfferConnections({...options,storage:{getItem(){throw Error('unavailable');}}}),false);
});
test('setup exposes narrowly scoped Google choices and truthful storage limitations',()=>{
 const html=connectionSetupMarkup({backupProvider:'dropbox',message:'<unsafe>'});
 assert.match(html,/connections-google-drive/);assert.match(html,/connections-google-only/);
 assert.match(html,/existing Dropbox backup choice will not change/);
 assert.match(html,/OneDrive registration is still required/);
 assert.match(html,/not yet a replacement for all live notebook sync/);
 assert.match(html,/&lt;unsafe&gt;/);assert.doesNotMatch(html,/<unsafe>/);
 assert.match(html,/Done \/ set up later/);
 assert.match(html,/data-action="private-connect-onedrive" disabled/);
});
test('setup never labels a legacy or partially connected account as independently ready',()=>{
 assert.match(connectionSetupMarkup({calendar:true,tasks:true,drive:true,independent:false}),/connections-google-drive/);
 const complete=connectionSetupMarkup({calendar:true,tasks:true,drive:true,independent:true});
 assert.doesNotMatch(complete,/connections-google-drive/);assert.match(complete,/connected independently/);
 const partial=connectionSetupMarkup({calendar:true,tasks:true,drive:false,independent:true});
 assert.match(partial,/Add Google Drive/);assert.doesNotMatch(partial,/connections-google-only/);
});
test('new Google signup requires identity only; legacy reconnect retains existing scopes',()=>{
 const newOptions=googleIdentityLoginOptions('https://example.test/');
 assert.equal(newOptions.options.scopes,'openid email profile');
 assert.ok(!newOptions.options.queryParams.access_type);
 for(const scope of googleScopes)assert.ok(googleLoginOptions('https://example.test/',null,true).options.scopes.includes(scope));
});
