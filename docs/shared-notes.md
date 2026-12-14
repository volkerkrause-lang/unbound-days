# Shared Notes 
Planning Tools → Shared Wish Lists. Add wishes or notes without leaving the list. Owners create single-use invitation links and share them themselves. Existing invite codes still work. Only signed-in members can read or contribute, and the owner can revoke access. Changes refresh only while Unbound is visible. Concurrent changes to different entries do not overwrite each other; stale edits to the same entry are rejected.
 
Each member can pin the shared note to their own Day view, on every day or on one selected date. Pins are shortcuts to one shared copy, not copied notes or appointments. Nothing is sent or posted automatically.

## Development rollout
1. Run `node --test tests/shared-notes.test.mjs`, the Unbound build and browser smoke tests.
2. Apply `supabase/migrations/202612140001_shared_notes.sql` to Unbound Development only (project reference `msgitgnzgfrsaxgklohy`). It is additive. Do not apply it to MeducateMe or production. The endpoint has one intentionally narrow security-definer function with a fixed empty search path, explicit membership/owner checks and no direct table permissions.
3. With two QA accounts, verify creating a note, joining with a single-use code, coediting, seeing the chosen date/daily pin on a second device, and revoking access. Verify a third non-member cannot read or edit the note. Deploy the app only after the development migration and permission checks succeed.
