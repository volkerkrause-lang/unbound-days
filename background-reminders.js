// Background delivery has deliberately not been provisioned. Browser support,
// permission, or a restored settings object cannot turn on an absent service.
export const BACKGROUND_REMINDER_DEFAULTS = Object.freeze({
  enabled: false,
  appointments: false,
  birthdays: false,
});

export function backgroundReminderStatus({
  secureContext = false,
  serviceWorker = false,
  pushManager = false,
  notification = false,
} = {}) {
  return {
    ...BACKGROUND_REMINDER_DEFAULTS,
    browserSupported: Boolean(secureContext && serviceWorker && pushManager && notification),
    configured: false,
    active: false,
    status: 'setup-required',
  };
}

// Keep this informational until there is a verified, authenticated delivery
// service. Do not request permission, subscribe, or store an opt-in prematurely.
export function renderBackgroundReminderSettings(_settings, escape = value => value) {
  const offToggle = label =>
    '<div class="calendar-option"><label><input type="checkbox" disabled> ' +
    escape(label) + '</label></div>';
  return '<section class="settings-section" aria-label="Background notifications">' +
    '<h3>Background notifications</h3>' +
    '<p class="scratch-note"><strong>Setup required.</strong> Notifications when Ringbound is closed are not available yet.</p>' +
    '<fieldset disabled aria-label="Background notification options">' +
    offToggle('Background notifications') +
    offToggle('Appointment reminders') +
    offToggle('Birthday reminders') +
    '</fieldset>' +
    '<p class="scratch-note">Your usual reminders still work while Ringbound is open. ' +
    'On iPhone and iPad, background notifications will require adding Ringbound to your Home Screen and granting permission.</p>' +
    '</section>';
}
