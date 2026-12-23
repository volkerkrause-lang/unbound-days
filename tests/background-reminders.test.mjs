import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
  BACKGROUND_REMINDER_DEFAULTS,
  backgroundReminderStatus,
  renderBackgroundReminderSettings,
} from '../background-reminders.js';

test('background reminders default off even on a fully capable browser', () => {
  assert.deepEqual(BACKGROUND_REMINDER_DEFAULTS, {
    enabled: false, appointments: false, birthdays: false,
  });
  assert.equal(Object.isFrozen(BACKGROUND_REMINDER_DEFAULTS), true);
  const capable = backgroundReminderStatus({
    secureContext: true, serviceWorker: true, pushManager: true, notification: true,
  });
  assert.equal(capable.browserSupported, true);
  assert.equal(capable.configured, false);
  assert.equal(capable.active, false);
  assert.equal(capable.status, 'setup-required');
  assert.equal(capable.enabled, false);
});

test('insecure or unsupported browsers do not enable background notifications', () => {
  assert.equal(backgroundReminderStatus().browserSupported, false);
  assert.equal(backgroundReminderStatus({
    secureContext: false, serviceWorker: true, pushManager: true, notification: true,
  }).browserSupported, false);
  assert.equal(backgroundReminderStatus({
    secureContext: true, serviceWorker: true, pushManager: true, notification: false,
  }).browserSupported, false);
});

test('restored settings cannot claim delivery or turn on absent transport', () => {
  const html = renderBackgroundReminderSettings({
    enabled: true, appointments: true, birthdays: true, configured: true,
  });
  assert.match(html, /Setup required/);
  assert.match(html, /not available yet/);
  assert.match(html, /usual reminders still work while Ringbound is open/);
  assert.match(html, /Home Screen/);
  assert.match(html, /granting permission/);
  assert.equal((html.match(/type="checkbox" disabled/g) || []).length, 3);
  assert.doesNotMatch(html, /\bchecked\b/);
  assert.doesNotMatch(html, /data-action|requestPermission|subscribe\(/);
  assert.match(html, /Appointment reminders/);
  assert.match(html, /Birthday reminders/);
});
