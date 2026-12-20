import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BACKUP_REMINDER_MS,backupReminderKey,backupReminderDue,refreshBackupReminder,recordManualBackup} from '../backup-reminder.js';

function storage() {
  const records = new Map();
  return {getItem:key=>records.get(key)??null,setItem:(key,value)=>records.set(key,value),records};
}
const day = 24 * 60 * 60 * 1000;
const now = 100 * day;

test('backup reminder is due only after fourteen full days with no connected provider', () => {
  const history = {firstSeen: 0, lastExport: now - BACKUP_REMINDER_MS};
  assert.equal(backupReminderDue(history,false,now),false);
  assert.equal(backupReminderDue(history,false,now+1),true);
  assert.equal(backupReminderDue(history,true,now+day),false);
});

test('first launch starts a grace period without modifying notebook data', () => {
  const local = storage();
  const scope = 'unbound-days-v1';
  local.setItem(scope,'existing notebook');
  assert.equal(refreshBackupReminder(local,scope,{connected:false,ready:false,now}),false);
  assert.equal(local.getItem(backupReminderKey(scope)),null);
  assert.equal(refreshBackupReminder(local,scope,{connected:false,now}),false);
  assert.equal(refreshBackupReminder(local,scope,{connected:false,now:now+BACKUP_REMINDER_MS+1}),true);
  assert.equal(local.getItem(scope),'existing notebook');
});

test('manual export resets the due date only in its notebook scope', () => {
  const local = storage(), a = 'notebook-a', b = 'notebook-b';
  for (const scope of [a,b]) refreshBackupReminder(local,scope,{connected:false,now});
  const later = now+15*day;
  assert.equal(refreshBackupReminder(local,a,{connected:false,now:later}),true);
  recordManualBackup(local,a,later);
  assert.equal(refreshBackupReminder(local,a,{connected:false,now:later}),false);
  assert.equal(refreshBackupReminder(local,b,{connected:false,now:later}),true);
  assert.equal(refreshBackupReminder(local,a,{connected:false,now:later+14*day+1}),true);
});

test('active cloud backup hides any overdue reminder until disconnected', () => {
  const local = storage(), scope = 'notebook';
  refreshBackupReminder(local,scope,{connected:true,now});
  const later = now+15*day;
  assert.equal(refreshBackupReminder(local,scope,{connected:true,now:later}),false);
  assert.equal(refreshBackupReminder(local,scope,{connected:false,now:later}),true);
});

test('malformed or future-dated records and blocked storage do not generate false reminders', () => {
  const local = storage(),scope = 'notebook';
  local.setItem(backupReminderKey(scope),'broken');
  assert.equal(refreshBackupReminder(local,scope,{connected:false,now}),false);
  local.setItem(backupReminderKey(scope),JSON.stringify({firstSeen: now+1,lastExport: now+2}));
  assert.equal(refreshBackupReminder(local,scope,{connected:false,now}),false);
  const blocked = {getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}};
  assert.equal(refreshBackupReminder(blocked,scope,{connected:false,now}),false);
  assert.doesNotThrow(()=>recordManualBackup(blocked,scope,now));
});
