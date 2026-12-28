# Account deletion readiness — development only, 28 December 2026

## Verified locally, never against a real person's account

The account deletion interface requires typing DELETE and reauthentication. Server rejection does not delete local data. After confirmed deletion, Ringbound stops the account's current editors and synchronisation and removes only exact account-scoped keys. It covers notebook recovery and history, current and legacy diary attachments, meditation uploads, plant media, Quick Capture drafts, Google Calendar cache, custom desk photographs, scoped local preferences and tab drafts. A per-account local deletion receipt blocks stale sign-ins in another tab on the same browser. It contains only the deleted account identifier and no notebook contents.

Synthetic desktop, iPad and mobile tests exercise the actual account deletion interface with intercepted local mock replies. They demonstrate rejection preserves the notebook, success clears the indicated account, another account is unaffected and the other open browser tab returns to login. Independent IndexedDB tests populate all eight known stores with synthetic account A, account B and ownerless records, prove only A's records disappear, and rerun the cleanup to confirm idempotence. No real account, record, backup or private file was accessed or deleted.

## Boundaries

Ringbound does not own files in the user's Google Drive, OneDrive or Dropbox; deleting a Ringbound account does not delete those files or downloaded exports. A web app cannot remotely wipe another device that is offline. Users are informed about these limitations. If a device-local cleanup fails, the interface warns rather than claiming that all copies were removed, and does not silently clear all site data (which could affect another account or guest notebook). Unassignable legacy guest and ownerless copies are retained, not exposed to a new signed-in account.

## Remaining commercial launch gates

The actual Supabase project is restricted until the next allowance reset. The live delete-account Edge Function, cascading deletion, shared-note/storage membership policies, revoked sessions, row-level security, and data on linked providers still require real isolated synthetic-account verification after service is restored. Do not use the owner's real account or production for a destructive test. Confirm direct API requests as account B cannot read A's records, then delete synthetic A, verify A's credentials are invalidated, B's data and shared records are not inadvertently deleted, and document retention/recovery and personal cloud revocation. Complete the formal privacy notice and retention process before accepting paying customers. This release does not claim the full commercial privacy audit is complete.
