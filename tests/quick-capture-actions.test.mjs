import test from 'node:test';
import assert from 'node:assert/strict';
import {captureDateIn,captureItems,capturePreview,quickCaptureIntent} from '../quick-capture.js';

const now=new Date(2026,11,5,12);
test('recognises a clear shopping list, not arbitrary punctuation',()=>{
 assert.equal(quickCaptureIntent('Shopping: milk, eggs; bread'),'shopping');
 assert.deepEqual(capturePreview('Shopping: milk, eggs; bread','shopping',now),{text:'milk\neggs\nbread',date:'',time:''});
 assert.equal(quickCaptureIntent('Nice thought, really'),'');
 assert.deepEqual(captureItems('- One\n2. Two\n','task'),['One','Two']);
});
test('extracts explicit dates and times without changing the original',()=>{
 assert.deepEqual(capturePreview('Call the dentist tomorrow at 10am','task',now),{text:'Call the dentist',date:'2026-12-06',time:'10:00'});
 assert.deepEqual(capturePreview('Remind me Friday at 6 pm to put the bins out','reminder',now),{text:'put the bins out',date:'2026-12-11',time:'18:00'});
 assert.deepEqual(capturePreview('Pay bill on 12/01/2027 at 17:00','task',now),{text:'Pay bill',date:'2027-01-12',time:'17:00'});
 assert.equal(captureDateIn(now,7),'2026-12-12');
 assert.equal(capturePreview('Pay bill in a week','task',now).date,'2026-12-12');
 assert.equal(capturePreview('Pay bill today','task',now).date,'2026-12-05');
 assert.equal(capturePreview('Pay bill on 31/02/2027','task',now).date,'');
 assert.equal(capturePreview('Call me later','reminder',now).date,'');
});
