import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inspectContent} from '../scripts/privacy-release-check.mjs';
test('generic zero-value budget starter passes',()=>{
 const source=readFileSync(new URL('../budget-planner.js',import.meta.url),'utf8');
 assert.deepEqual(inspectContent('budget-planner.js',source),[]);
 assert.ok(inspectContent('budget-planner.js',source.replace("item('Housing',0","item('Housing',12345")).includes('unreviewed budget starter data'));
 assert.ok(inspectContent('budget-planner.js',source.replace("sourceFigures:null","sourceFigures:{demo:1234}")).includes('unreviewed budget starter data'));
});
test('potential secrets block release without printing their values',()=>{
 const fake='gh'+'p_'+'x'.repeat(36);
 assert.deepEqual(inspectContent('example.js',fake),['GitHub access token']);
 const role=Buffer.from(JSON.stringify({role:'service_role'})).toString('base64url');
 assert.deepEqual(inspectContent('example.js','eyJsynthetic'+'.'+role+'.synthetic'),['Supabase service-role JWT']);
 const anon=Buffer.from(JSON.stringify({role:'anon'})).toString('base64url');
 assert.deepEqual(inspectContent('example.js','eyJsynthetic'+'.'+anon+'.synthetic'),[]);
});
