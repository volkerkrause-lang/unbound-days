# Ringbound development: cloud-independence pilot

Scope: development preview only. No database schema migration, production deployment, DNS change, paid product or central storage migration is part of this pilot.

## Architecture and safety

- The existing version-1 notebook remains the working copy, with a transactional IndexedDB mirror. Recent recovery history migrates to IndexedDB only after verified transaction readback; prior localStorage history is retained when migration fails. An optional per-device Pause notebook sync switch leaves writing and independent Google/manual backups available. Existing account reconciliation, stable IDs, merge conflicts, deletion markers, ink coordinates and prior v2/v3 recovery formats are retained.
- Supabase is still the provider for Ringbound account sign-in, cross-device notebook reconciliation, centrally shared notes/lists, guest capabilities and their permissions, existing Google broker grants, and Box travel integration. Cached local content and direct Google calls must remain useful if it is unavailable. This is not a new authentication or collaboration platform.
- A billing HTTP 402 from the configured project's Auth endpoint becomes a retryable service failure, not an invalid password/session. The former scoped notebook is opened locally only when the same persisted SDK session still exists and the error is transient; the browser does not grant remote access. Actual 401/403 responses are not rewritten. A real sign-out or account change still locks the previous notebook.
- Notebook and shared-note owner network polling use bounded, per-account retry cooldowns. Metadata/delta reconciliation, verified receipts and conflict-cache reuse remain intact. An unavailable incremental endpoint must not trigger a repeated full notebook download. Device statistics are estimated JSON traffic, not billing figures.
- Direct Google Calendar/Tasks session: explicit Google Identity Services consent, same-origin app, access token in memory only, existing Google identity checked before replacing an active connection. The normal Supabase grant is retained. Calendar calls and Google Tasks' existing reconciliation work without notebook cloud service. Short-lived grants need a new user gesture to renew; the direct path never silently falls back to a different Google account. Explicitly submitted Calendar drafts are saved locally before sending, re-openable for review; insert operation IDs are stable, updates retain ETags and ambiguous writes are never blindly replayed. Remote confirmation remains necessary. Existing Google deletes still require actual provider confirmation.
- Optional independent automatic Google OAuth: same-origin Pages Function, authorization-code + PKCE, secure HttpOnly sealed state and refresh cookie, verified Google identity, strict origin and redirect, bounded lifetime, no Supabase session dependency. The browser stores only a transport preference and expected Google identity. Disable by default until configured. This device-scoped session does not replace Ringbound login, and it does not migrate existing refresh grants or automatically reauthorise other devices.
- Separate verified, immutable personal backups use provider-owned storage. SHA-256 content hashes, compression, readback verification, a cap and scope+provider identity namespace prevent duplicate and cross-account copies. A private backup does not replace an acknowledged canonical recovery revision; it can contain locally pending writing. It is an explicit off-device backup, not new live multi-device sync. Manual restore uses existing confirmation and pre-restore copy safeguards. Current notebook content does not include all browser-only assets (e.g. desk gallery) or separately shared pages/linked media bytes. Preserve those independently. Never silently switch, overwrite or remove the old storage source.
- Google Drive already provides app-private attachment references and existing canonical recovery. Dropbox and the optional, unconfigured OneDrive adapter use bounded in-memory authorization; OneDrive is gated by personal Microsoft application registration with Files.ReadWrite.AppFolder. No live migration or provider registration is claimed. A user-owned backup transfer uses the provider directly. Box remains gated by its registration and applicable API entitlement; Amazon Photos is not an eligible generic commercial storage API.

## Enable independent automatic Google renewal (development only)

This is a separate, optional setup requiring an authorized Google Cloud Console project and OAuth credentials. Use a development-specific web OAuth client if possible; add exactly `https://unbound-development.pages.dev/api/google-oauth/callback` as an authorised redirect URI. Review required Calendar/Tasks scopes and optional Drive/Contacts scope and consent/verification requirements. Do not paste credentials into the repository or send them in chat.

Set **preview** Pages bindings/secrets through the authorized dashboard:
- `RINGBOUND_GOOGLE_BROKER_ENABLED=true`
- `RINGBOUND_GOOGLE_BROKER_ORIGIN=https://unbound-development.pages.dev`
- `RINGBOUND_GOOGLE_CLIENT_ID` (client identifier)
- `RINGBOUND_GOOGLE_CLIENT_SECRET` (encrypted secret)
- `RINGBOUND_GOOGLE_COOKIE_KEY` (encrypted secret: cryptographic 32-byte base64url value)

Configure only once the correct origin and consent screen are verified. Keep secrets out of client code and logs. Never derive trust from an unverified notebook ID or a local account hint. After deployment, explicitly choose the same Google account in Settings, test renewal with Supabase blocked, verify read/write on a disposable test calendar and task list, and confirm logout/device change behavior. The old Supabase Google grant is left intact. A separate Google app client may need consent again to see existing app-created Drive files; do not migrate or delete them.

To disable the independent broker, turn off only the development feature flag (or remove its bindings) after warning affected preview users. Existing grants and notebook data are not deleted. The normal Google path remains. Clear the independent session on the device if returning to the legacy broker.

## Validation before central replacement

1. Use synthetic fixture accounts, mock Google/Dropbox/OneDrive endpoints, simulate 402, 429, 5xx, expired tokens, concurrent edits, lost write replies and stale revisions. No personal calendar edits or real cloud data writes in automated tests.
2. Check desktop, iPad portrait/landscape and phone; confirm local scope after expired Auth under outage; verify pending Calendar drafts, local pre-restore recovery, and no incorrect cloud success.
3. When the actual quota resets, collect daily PostgREST/Auth/Storage/edge traffic by organisation/project, then compare revision-only checks, full reads, bytes and cooldowns at each device. Monitor 50/75/90% thresholds; keep spending cap enabled. Avoid running real development tests against a personal notebook.
4. Only then pilot user-owned **live** sync with conditional writes, stable manifest/asset hashes, conflict detection and tombstones on two disposable devices. Copy and verify before any explicit provider switch. Never delete the source. Evaluate per-user upload/download limits and storage policies.
5. Shared collaboration still needs centralized permission/invite and atomic checklist operations. Consider Workers/D1 as a minimal service only after parity, threat modelling, account deletion/export and costs are tested; do not replace Supabase Auth/Realtime/RLS wholesale. R2 is not needed for private copies.

## Rollback

Keep old preview URL and v1 account keys. Export a verified notebook and any separate device-only gallery assets first. To revert this development release, use a new revert commit on the same branch, preserving concurrent changes; do not reset or force-push an unrelated revision. No server data migration is required. Disable the optional broker before rolling back if it has been activated. Older clients ignore the new local private draft and backup selectors; do not clear site storage. Recover pending drafts through the current preview before reinstalling or switching origins. Recent recovery history may be in IndexedDB rather than legacy localStorage after verified migration; retain the current preview and export any copies needed before reverting.

### Private desk photograph sync (development 0.4.376)

The desk picker has an optional **Sync my desk photographs** panel. Enable on
each browser after explicitly confirming the upload of its local gallery to the
connected Google account. It uses the existing scoped Drive session and
private files in that account, never Supabase image storage. Built-in desk
artwork is part of the app; the selected desk and built-in renames/visibility
retain their existing behaviour. Each device can choose its own desk.

The original local IndexedDB stores and photograph SHA-256 IDs remain intact.
Content is uploaded only when the cloud has not seen that hash; edits append
small parent-linked metadata records. An explicit local removal writes a
tombstone, not a destructive cloud delete; remote removals preserve a private
local archive. A missing local image without a tombstone is restored. Concurrent
different changes are surfaced without overwriting either copy. The historic
metadata/listing is bounded and large legacy photographs above 5 MB remain
local for review. Pausing sync keeps all local and cloud copies. A browser linked
to a different Google identity refuses transfer. Google Drive access is
required; no new authorisation scope or automatic notebook backup is enabled
by the desk control. No personal images have been used for development testing.

The transport is a first scoped pilot, not whole-notebook synchronisation.
Synthetic multi-device tests do not establish real account transfer. Use the
same Google identity and connected app across devices. If needed, pause the
gallery feature before reverting through a development-only commit. Do not
clear IndexedDB or delete Drive files to roll back. Existing gallery storage and
notebook backups are unchanged.
