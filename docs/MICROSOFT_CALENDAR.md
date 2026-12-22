# Microsoft Calendar development pilot

This release adds an independent **read-only** calendar provider. It does not
change Google credentials, Google calendar settings, notebook backup formats or
Supabase schema. Provider events remain an in-memory projection, not notebook
events. View them in Day, Week, Month and Year and open the original Outlook
appointment to make changes. Microsoft accounts must be connected explicitly
by their owner; no connections occur by default.

## One-time app registration (not performed by this release)

1. As the app developer, register an application in Microsoft Entra for the
   intended personal and organizational account audience.
2. Under Authentication, add a **Single-page application** redirect URI:
   `https://unbound-development.pages.dev/microsoft-calendar-return.html`.
   Only register a production URI when separately deploying production.
3. Add delegated Microsoft Graph permission `Calendars.ReadBasic` (not
   Mail.Read, application-wide access or Calendars.ReadWrite). The client
   requests `offline_access Calendars.ReadBasic` using authorization code
   with PKCE. Do not generate or store a client secret in this web app.
4. Place the public application/client ID in `cloud-config.js` as
   `microsoftCalendarClientId`, or enter it in Settings → Microsoft Calendar
   → Developer setup to test with an independently registered development app.
5. In a test account, verify sign-in, selected calendars, timed and all-day
   appointments, recurring instances, reconnect/disconnect, and account
   changes. Organization policy may restrict consent. Never use a clinical
   calendar to test the feature.

The session is tab-scoped and may require reconnection when the Microsoft
browser refresh grant expires. No token or event cache is saved to the
notebook, Google Drive or Supabase. Each device must authorize independently.
The connection is read-only until write/series conflict handling is separately
implemented and tested. The provider caches current year views briefly and
revalidates after a visible foreground return or refresh. Unknown all-day
time zone encodings are flagged instead of guessed; Microsoft remains the
source of truth. Identical provider occurrences are deduplicated where stable
iCal identifiers prove identity; different provider invitations can still
appear separately, so select one source for a mirrored calendar.

Samsung Calendar is a native client. Google/Microsoft-backed calendars visible
there can be used via the corresponding Unbound connection. Events stored only
on the Samsung device or Samsung account are not directly accessible to this
web app, and it does not move or copy them.

References:
- https://learn.microsoft.com/en-us/graph/auth-register-app-v2
- https://learn.microsoft.com/en-us/graph/api/calendar-list-calendarview
- https://learn.microsoft.com/en-us/graph/permissions-reference
- https://www.samsung.com/uk/support/mobile-devices/how-to-sync-your-google-calendar-on-your-samsung-galaxy-device/
