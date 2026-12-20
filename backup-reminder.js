// Manual-export history is device-local and scoped to the current notebook.
// It must never become part of the synchronised notebook or a backup payload.
export const BACKUP_REMINDER_MS = 14 * 24 * 60 * 60 * 1000;
export const backupReminderKey = scope => scope + '-backup-reminder';

const validTime = (value, now) => Number.isFinite(value) && value >= 0 && value <= now;

function readHistory(storage, scope, now) {
  try {
    const value = JSON.parse(storage.getItem(backupReminderKey(scope)) || '{}');
    return {
      firstSeen: validTime(value?.firstSeen, now) ? value.firstSeen : now,
      lastExport: validTime(value?.lastExport, now) ? value.lastExport : null
    };
  } catch {
    return {firstSeen: now, lastExport: null};
  }
}

function writeHistory(storage, scope, history) {
  try {
    const key = backupReminderKey(scope);
    const next = JSON.stringify(history);
    if (storage.getItem(key) !== next) storage.setItem(key, next);
  } catch {
    // An unavailable storage area must not interfere with saving the notebook
    // or incorrectly suggest that an export was recorded.
  }
}

export function backupReminderDue(history, connected, now = Date.now()) {
  if (connected) return false;
  const baseline = validTime(history?.lastExport, now)
    ? history.lastExport
    : history?.firstSeen;
  return validTime(baseline, now) && now - baseline > BACKUP_REMINDER_MS;
}

export function refreshBackupReminder(storage, scope, {connected, ready = true, now = Date.now()} = {}) {
  if (!ready) return false;
  const history = readHistory(storage, scope, now);
  writeHistory(storage, scope, history);
  return backupReminderDue(history, connected, now);
}

export function recordManualBackup(storage, scope, now = Date.now()) {
  const history = readHistory(storage, scope, now);
  writeHistory(storage, scope, {...history, lastExport: now});
}
