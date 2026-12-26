# Plant by Plant development audit

26 December 2026. The development Supabase Data API returned HTTP 402
(`exceed_egress_quota`) on a zero-row, public-publishable-key request.
The old Plant by Plant saved each plant and journal entry as a notebook JSON
string, including inline JPEG bytes. Its shared save function used localStorage
first, then the notebook's IndexedDB mirror. New records depended on ordinary
Supabase notebook synchronisation; photos increased the notebook payload. This
explains why a local plant can be absent on another device during the outage.
Actual mobile and iPad browser records were not remotely inspected; the specific
Flaming Katy record's local persistence cannot be confirmed without those devices.

The revised tool uses the existing scope and IndexedDB-backed notebook patch
path. Valid real AI results immediately save a plant (keeping an ID in the
handoff); example results still require the user to choose them. Legacy
compressed JPEGs migrate to a separate, notebook-scoped media database only
after confirmed durable writes. Plant and journal metadata retain hashed
references, preserving original IDs and all care and history. Existing images
are not removed from old backups or cloud records.

The connected Google Drive account (existing drive.file grant) can carry garden
records independently of Supabase. Immutable record revisions contain parent
hashes; a persistent acknowledged baseline drives incremental merges. Private
photo files are content addressed and uploaded separately through the existing
authenticated Drive session. No new permissions, secret keys or public links.
Same-field conflicts retain both copies rather than silently overwrite. The
garden displays pending status and retries on open/resume/reconnect and during
foreground use; no manual visit to Account is required. Old record metadata
remains compatible with the normal notebook sync. A record can sync even if
the associated photo is missing or temporarily fails to upload. The app never
deletes remote garden objects when archiving records. Drive history is bounded
for listing safety; older versions remain recoverable, rather than compacted
destructively.

Google Drive must be connected to the same Ringbound notebook and same Google
account on each device; Dropbox/OneDrive/Box backup support is not presumed to
provide equivalent live sync. No automatic iCloud or third-party AI access.
Photographs sent directly to an external AI cannot be retrieved by Ringbound.
Two verified CC0 reference photos are bundled and labelled; remaining unknown
species use a neutral placeholder until the user adds a photo. Journal updates
and care checks remain local-first. The calendar projects the same care
records, not duplicate Google appointments. Browser speech synthesis is used
for the short contextual guides without a paid service.

Tests: `tests/verdant-storage.test.mjs` covers two-device metadata/image sync,
failed photo retry, no duplicate revisions, archival, concurrent edit merges,
retained conflict versions, failed cache writes, care outcomes and shared
calendar scheduling. Actual authenticated cross-device Drive synchronisation
and physical iOS/Android PWA behaviour require device confirmation.
