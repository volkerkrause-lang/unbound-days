# Ringbound recovery and deployment checklist

Development verification, 29 December 2026. This is not permission to release publicly, modify production, delete real data or contact external users.

## Before a candidate release
- Verify the exact development project, branch, current deployed release and last known-good **privacy-clean** commit. Never redeploy a historical build containing private source data. Keep a verified private local backup of release code and deployment metadata, exclude personal notebooks, credentials and logs from version control.
- Use disposable browser profiles and synthetic notebooks for testing. Confirm migration compatibility, local save and reload, account isolation, interrupted upload/reconnect, failed restore, old/new file formats and service-worker cache transitions. Test with external network routes blocked or explicitly mocked; do not treat synthetic server checks as live server proof.
- Run privacy checks, build, unit and browser checks. Verify the exact commit, deployed version and actual preview route. No production changes and no public beta if an important CI or real-device security gate remains unresolved.

## Recovery checks
- 22 focused unit tests passed: invalid checksum/scope/format, gzip/legacy format, retained writing and ink, independent account scope, provider failure, concurrency and retention. Actual guest UI restored a 16 MB legacy envelope and a compressed v3 recovery, preserving example writing, tasks and ink. Four responsive legacy recovery layouts preserved conflicting alternatives without repeated download.
- The older full Drive browser fixture timed out waiting for a cloud-save status; its simulated provider uses obsolete canonical-copy assumptions. Do not claim a full provider UI backup passed. Update that fixture and verify actual authorised personal-cloud round-trip on disposable accounts when the server is available. The restore-only browser path and legacy recovery are now CI checks.
- Existing safe recovery behaviour: corrupted primary bytes retained, explicit recovery if both copies unusable, verified backup read-back before retention, immutable private personal-cloud copies, local account-scoped drafts; no real notebook data used in the tests.

## If a release fails
- Stop promotion. Record the version, category of fault and anonymised counts only. Preserve the affected browser's local data; do not clear storage or force a cache wipe as a blanket remedy. Do not ask customers to send private contents or credentials. Recommend local export, where available, before any recovery procedure.
- Roll forward with a narrowly tested fix, or verify prior privacy-clean compatible artifact and restore only the isolated development deployment first. Confirm current storage format, database migrations and service-worker compatibility; do not reverse migrations or restore old cloud snapshots over newer local edits. Test a synthetic notebook through rollback/re-upgrade before approving the procedure. No rollback of a user's current data.
- For future live incidents: block external enrolment for privacy, data-loss or cross-account access problems. Preserve minimal incident evidence securely. Escalate to owner for any external notification or actual infrastructure action. Verify live development Supabase isolation, backup/restore and deletion using disposable accounts after service quota resets; actual browser/device/provider tests remain required before launch.
